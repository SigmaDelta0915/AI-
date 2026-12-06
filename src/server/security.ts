import crypto from "crypto";
import net from "net";
import type { Request, Response, NextFunction } from "express";

const LOCAL_SESSION_TTL_MS = 1000 * 60 * 60 * 2; // 2 hours on single-instance local server
const SERVERLESS_SESSION_TTL_MS = 1000 * 60 * 30; // 30 minutes max on stateless serverless functions
const RATE_LIMIT_WINDOW_MS = 1000 * 60 * 15; // 15 minutes
const MAX_AUTH_FAILURES = 5;

function getSessionTtlMs(): number {
  return isServerlessRuntime() ? SERVERLESS_SESSION_TTL_MS : LOCAL_SESSION_TTL_MS;
}

const BLOCKED_PASSCODES = new Set([
  "admin2026",
  "admin",
  "password",
  "12345678",
  "1234",
  "0000",
  "passcode",
  "qwerty",
]);

const ALLOWED_ANILIST_HOSTS = new Set([
  "s4.anilist.co",
  "img.anili.st",
  "anilist.co",
  "www.anilist.co",
  "cdn.anilist.co",
]);

interface PasscodeRecord {
  salt: string;
  hashHex: string;
  source: "env" | "bootstrap" | "rotated";
}

interface RateLimitEntry {
  failures: number;
  firstFailureAt: number;
  blockedUntil: number;
}

export function isServerlessRuntime(): boolean {
  return Boolean(
    process.env.NETLIFY === "true" ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.NETLIFY_LOCAL === "true"
  );
}

// Ephemeral in-memory signing secret fallback when ADMIN_SESSION_SECRET is unset
const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString("hex");

function getSessionSecret(): string {
  const envSecret = process.env.ADMIN_SESSION_SECRET?.trim();
  return envSecret && envSecret.length >= 16 ? envSecret : EPHEMERAL_SESSION_SECRET;
}

function hashPasscode(passcode: string, saltHex?: string): { salt: string; hashHex: string } {
  const salt = saltHex || crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(passcode, salt, 64);
  return { salt, hashHex: derived.toString("hex") };
}

function verifyPasscodeHash(candidate: string, record: PasscodeRecord): boolean {
  try {
    const derived = crypto.scryptSync(candidate, record.salt, 64);
    const expected = Buffer.from(record.hashHex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

class AdminAuthManager {
  private envRecordCache: { rawFingerprint: string; record: PasscodeRecord } | null = null;
  private runtimeRecord: PasscodeRecord | null = null;
  private tokenVersion = 1;
  private rateLimits = new Map<string, RateLimitEntry>();

  private getEnvPasscodeRecord(): PasscodeRecord | null {
    const envPass = process.env.ADMIN_PASSCODE?.trim();
    if (!envPass) return null;

    const fingerprint = crypto.createHash("sha256").update(envPass).digest("hex");
    if (!this.envRecordCache || this.envRecordCache.rawFingerprint !== fingerprint) {
      const { salt, hashHex } = hashPasscode(envPass);
      this.envRecordCache = {
        rawFingerprint: fingerprint,
        record: { salt, hashHex, source: "env" },
      };
    }
    return this.envRecordCache.record;
  }

  private getActiveRecord(): PasscodeRecord | null {
    // Configured process.env.ADMIN_PASSCODE always takes precedence unless rotated in-session
    if (this.runtimeRecord && this.runtimeRecord.source === "rotated") {
      return this.runtimeRecord;
    }
    const envRecord = this.getEnvPasscodeRecord();
    if (envRecord) return envRecord;
    return this.runtimeRecord;
  }

  public getStatus(): {
    configured: boolean;
    canBootstrap: boolean;
    isServerless: boolean;
    envManaged: boolean;
    sessionSecretConfigured: boolean;
    sessionTtlMinutes: number;
  } {
    const envConfigured = Boolean(process.env.ADMIN_PASSCODE?.trim());
    const envSessionSecret = process.env.ADMIN_SESSION_SECRET?.trim();
    const active = this.getActiveRecord();
    const serverless = isServerlessRuntime();
    return {
      configured: Boolean(active),
      // First-run setup claim only allowed in non-serverless runtime when no passcode exists yet
      canBootstrap: !active && !serverless,
      isServerless: serverless,
      envManaged: envConfigured && this.runtimeRecord?.source !== "rotated",
      sessionSecretConfigured: Boolean(envSessionSecret && envSessionSecret.length >= 16),
      sessionTtlMinutes: Math.round(getSessionTtlMs() / 60000),
    };
  }

  public isPasscodeAcceptableForSetup(passcode: string): { ok: boolean; error?: string } {
    const trimmed = passcode.trim();
    if (trimmed.length < 8 || trimmed.length > 128) {
      return { ok: false, error: "パスコードは8文字以上128文字以内で設定してください。" };
    }
    if (BLOCKED_PASSCODES.has(trimmed.toLowerCase())) {
      return { ok: false, error: "推測されやすい既定のパスコードは使用できません。" };
    }
    return { ok: true };
  }

  public bootstrapFirstAdmin(passcode: string): { ok: boolean; error?: string; token?: string; expiresAt?: number } {
    const status = this.getStatus();
    if (status.configured) {
      return { ok: false, error: "管理者パスコードは既に設定されています。" };
    }
    if (!status.canBootstrap) {
      return {
        ok: false,
        error: "本番サーバーレス環境では環境変数 ADMIN_PASSCODE を設定してください。",
      };
    }

    const validation = this.isPasscodeAcceptableForSetup(passcode);
    if (!validation.ok) {
      return { ok: false, error: validation.error };
    }

    const { salt, hashHex } = hashPasscode(passcode.trim());
    this.runtimeRecord = { salt, hashHex, source: "bootstrap" };
    this.tokenVersion += 1;
    const issued = this.issueToken();
    return { ok: true, token: issued.token, expiresAt: issued.expiresAt };
  }

  public verifyLogin(candidate: string): { ok: boolean; error?: string; statusCode?: number; token?: string; expiresAt?: number } {
    const active = this.getActiveRecord();
    if (!active) {
      return {
        ok: false,
        statusCode: 503,
        error: isServerlessRuntime()
          ? "管理者パスコード（環境変数 ADMIN_PASSCODE）が未設定です。Netlify の環境変数を設定してください。"
          : "管理者パスコードが未設定です。初期セットアップを実行してください。",
      };
    }

    if (!candidate || typeof candidate !== "string") {
      return { ok: false, statusCode: 401, error: "パスコードを入力してください。" };
    }

    if (!verifyPasscodeHash(candidate, active)) {
      return { ok: false, statusCode: 401, error: "パスコードが正しくありません。" };
    }

    const issued = this.issueToken();
    return { ok: true, token: issued.token, expiresAt: issued.expiresAt };
  }

  public rotatePasscode(currentCandidate: string, newPasscode: string): { ok: boolean; error?: string; token?: string; expiresAt?: number } {
    const active = this.getActiveRecord();
    if (!active) {
      return { ok: false, error: "管理者パスコードが設定されていません。" };
    }
    if (!currentCandidate || !verifyPasscodeHash(currentCandidate, active)) {
      return { ok: false, error: "現在のパスコードが正しくありません。" };
    }
    const validation = this.isPasscodeAcceptableForSetup(newPasscode);
    if (!validation.ok) {
      return { ok: false, error: validation.error };
    }
    const { salt, hashHex } = hashPasscode(newPasscode.trim());
    this.runtimeRecord = { salt, hashHex, source: "rotated" };
    this.tokenVersion += 1;
    const issued = this.issueToken();
    return { ok: true, token: issued.token, expiresAt: issued.expiresAt };
  }

  public invalidateAllSessions(): void {
    this.tokenVersion += 1;
  }

  public issueToken(): { token: string; expiresAt: number } {
    const now = Date.now();
    const expiresAt = now + getSessionTtlMs();
    const payload = {
      sub: "admin",
      iat: now,
      exp: expiresAt,
      v: this.tokenVersion,
    };
    const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
    const sig = crypto
      .createHmac("sha256", getSessionSecret())
      .update(encodedPayload)
      .digest("base64url");
    return {
      token: `${encodedPayload}.${sig}`,
      expiresAt,
    };
  }

  public verifyToken(authHeader?: string): boolean {
    if (!authHeader || typeof authHeader !== "string" || !authHeader.startsWith("Bearer ")) {
      return false;
    }
    const token = authHeader.slice(7).trim();
    const parts = token.split(".");
    if (parts.length !== 2) return false;
    const [encodedPayload, providedSig] = parts;
    if (!encodedPayload || !providedSig) return false;

    const expectedSig = crypto
      .createHmac("sha256", getSessionSecret())
      .update(encodedPayload)
      .digest("base64url");

    const sigBuf = Buffer.from(providedSig, "utf8");
    const expectedBuf = Buffer.from(expectedSig, "utf8");
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return false;
    }

    try {
      const payload = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8"));
      if (payload.sub !== "admin") return false;
      if (typeof payload.exp !== "number" || Date.now() > payload.exp) return false;
      if (payload.v !== this.tokenVersion) return false;
      return true;
    } catch {
      return false;
    }
  }

  public checkRateLimit(clientKey: string): { allowed: boolean; retryAfterSec?: number } {
    const now = Date.now();
    const entry = this.rateLimits.get(clientKey);
    if (!entry) return { allowed: true };

    if (entry.blockedUntil > now) {
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Math.ceil((entry.blockedUntil - now) / 1000)),
      };
    }

    if (now - entry.firstFailureAt > RATE_LIMIT_WINDOW_MS) {
      this.rateLimits.delete(clientKey);
      return { allowed: true };
    }

    return { allowed: true };
  }

  public recordFailure(clientKey: string): void {
    const now = Date.now();
    if (this.rateLimits.size > 1000) {
      // Bound memory usage
      for (const [k, v] of this.rateLimits.entries()) {
        if (now - v.firstFailureAt > RATE_LIMIT_WINDOW_MS && v.blockedUntil <= now) {
          this.rateLimits.delete(k);
        }
      }
    }

    const existing = this.rateLimits.get(clientKey);
    if (!existing || now - existing.firstFailureAt > RATE_LIMIT_WINDOW_MS) {
      this.rateLimits.set(clientKey, {
        failures: 1,
        firstFailureAt: now,
        blockedUntil: 0,
      });
      return;
    }

    existing.failures += 1;
    if (existing.failures >= MAX_AUTH_FAILURES) {
      existing.blockedUntil = now + RATE_LIMIT_WINDOW_MS;
    }
  }

  public resetFailures(clientKey: string): void {
    this.rateLimits.delete(clientKey);
  }

  // Progressive slowdown per instance to impede automated guessing alongside per-IP rate limiting
  public getFailureDelayMs(clientKey: string): number {
    const entry = this.rateLimits.get(clientKey);
    const count = entry ? entry.failures : 1;
    return Math.min(1600, Math.max(350, count * 350));
  }
}

export const adminAuthManager = new AdminAuthManager();

export function getClientIdentifier(req: Request): string {
  const netlifyIp = req.headers["x-nf-client-connection-ip"];
  if (typeof netlifyIp === "string" && netlifyIp.trim()) {
    return netlifyIp.trim();
  }
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  return req.socket?.remoteAddress || "unknown";
}

export function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!adminAuthManager.verifyToken(authHeader)) {
    res.status(401).json({ error: "認証エラー：有効な管理者セッションが必要です。再ログインしてください。" });
    return;
  }
  next();
}

export function validateSafeImageProxyUrl(rawUrl: string): { valid: boolean; parsed?: URL; error?: string } {
  if (!rawUrl || typeof rawUrl !== "string" || rawUrl.length > 1024) {
    return { valid: false, error: "Invalid image URL parameter." };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { valid: false, error: "Malformed image URL." };
  }

  if (parsed.protocol !== "https:") {
    return { valid: false, error: "Only HTTPS image URLs are allowed." };
  }
  if (parsed.username || parsed.password) {
    return { valid: false, error: "Credentials in URL are not allowed." };
  }
  if (parsed.port && parsed.port !== "443") {
    return { valid: false, error: "Non-standard ports are not allowed." };
  }

  const hostname = parsed.hostname.toLowerCase();
  if (!hostname || net.isIP(hostname) !== 0) {
    return { valid: false, error: "Direct IP addresses are not allowed." };
  }

  const isAllowedHost =
    ALLOWED_ANILIST_HOSTS.has(hostname) ||
    hostname.endsWith(".anilist.co") ||
    hostname.endsWith(".anilistcdn.com");

  if (!isAllowedHost) {
    return { valid: false, error: "Image host is outside the permitted AniList domains." };
  }

  return { valid: true, parsed };
}

export function isValidSafeExternalUrl(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== "string" || rawUrl.length > 1000) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    if (parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase();
    if (!host || host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) {
      return false;
    }
    if (net.isIP(host) !== 0) return false;
    return true;
  } catch {
    return false;
  }
}

export function sanitizeGscTag(rawInput: string): { valid: boolean; tag: string; error?: string } {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { valid: true, tag: "" };
  }

  let candidate = trimmed;
  const metaMatch = trimmed.match(/content\s*=\s*["']([^"']+)["']/i);
  if (metaMatch && metaMatch[1]) {
    candidate = metaMatch[1].trim();
  }

  if (!/^[a-zA-Z0-9_-]{8,128}$/.test(candidate)) {
    return {
      valid: false,
      tag: "",
      error: "Google Search Console 確認タグの形式が不正です（英数字・ハイフン・アンダースコア 8〜128文字）。",
    };
  }

  return { valid: true, tag: candidate };
}
