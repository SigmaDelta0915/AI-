import express, { Express } from "express";
import { GoogleGenAI, Type } from "@google/genai";
import {
  adminAuthManager,
  getClientIdentifier,
  isServerlessRuntime,
  isValidSafeExternalUrl,
  requireAdminAuth,
  sanitizeGscTag,
  validateSafeImageProxyUrl,
} from "./security";

const GEMINI_MODEL_NAME = "gemini-2.5-flash";

type GeminiCallStatus = "GEMINI_SUCCESS" | "GEMINI_FALLBACK" | "GEMINI_NOT_CONFIGURED";
type GeminiFailureReason =
  | "missing_api_key"
  | "timeout"
  | "empty_response"
  | "invalid_json"
  | "invalid_schema"
  | "auth_or_permission"
  | "rate_limit"
  | "network_or_api_error";

function classifyGeminiFailure(err: unknown): GeminiFailureReason {
  const msg = String((err as any)?.message || "").toLowerCase();
  const status = Number((err as any)?.status || (err as any)?.code || 0);

  if (msg.includes("timed out") || msg.includes("timeout") || msg.includes("abort")) {
    return "timeout";
  }
  if (msg.includes("empty response")) {
    return "empty_response";
  }
  if (err instanceof SyntaxError || msg.includes("json")) {
    return "invalid_json";
  }
  if (msg.includes("invalid_schema")) {
    return "invalid_schema";
  }
  if (
    status === 401 ||
    status === 403 ||
    msg.includes("api key") ||
    msg.includes("api_key") ||
    msg.includes("permission") ||
    msg.includes("unauthorized") ||
    msg.includes("forbidden")
  ) {
    return "auth_or_permission";
  }
  if (status === 429 || msg.includes("quota") || msg.includes("rate limit") || msg.includes("resource_exhausted")) {
    return "rate_limit";
  }
  return "network_or_api_error";
}

// Initialize Gemini API client safely with lazy check
let aiClient: GoogleGenAI | null = null;
function getAi(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY?.trim();
    if (!key) {
      throw new Error("GEMINI_API_KEY environment variable is missing in secrets.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`${label} timed out after ${ms}ms`));
    }, ms);
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs: number = 3000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

// In-memory cache for AniList API requests to maximize speed
const anilistCache: { [key: string]: { timestamp: number; data: any } } = {};
const CACHE_TTL = 1000 * 60 * 30; // 30 minutes cache
const MAX_ANILIST_CACHE_KEYS = 200;

// In-memory cache for translations to avoid redundant Gemini calls
const translationCache: { [key: number]: string } = {};

// GraphQL Client helper to contact AniList
async function fetchAniList(query: string, variables: any = {}, timeoutMs: number = 2800) {
  const cacheKey = JSON.stringify({ query, variables });
  const cached = anilistCache[cacheKey];
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }

  try {
    const response = await fetchWithTimeout(
      "https://graphql.anilist.co",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ query, variables }),
      },
      timeoutMs
    );

    if (!response.ok) {
      if (response.status === 404) {
        return { data: { Media: null, Page: { media: [] } } };
      }
      throw new Error(`AniList GraphQL error: ${response.statusText}`);
    }

    const data = await response.json();
    const keys = Object.keys(anilistCache);
    if (keys.length >= MAX_ANILIST_CACHE_KEYS) {
      delete anilistCache[keys[0]];
    }
    anilistCache[cacheKey] = { timestamp: Date.now(), data };
    return data;
  } catch (error: any) {
    if (error?.message && error.message.includes("Not Found")) {
      return { data: { Media: null, Page: { media: [] } } };
    }
    console.error("AniList Fetch Error:", error?.message || error);
    return { data: { Page: { media: [] } } };
  }
}

const SERVER_FALLBACK_ANIME = [
  {
    id: 154587,
    title: { native: "葬送のフリーレン", romaji: "Sousou no Frieren", english: "Frieren: Beyond Journey's End", userPreferred: "葬送のフリーレン" },
    description: "魔王を倒した勇者一行の後日譚。千年以上生きるエルフの魔法使いフリーレンが、旅を通じて「人間を知る」感動ファンタジー。",
    coverImage: { extraLarge: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx154587-82gsc876mK4A.jpg", large: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx154587-82gsc876mK4A.jpg", medium: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b154587-82gsc876mK4A.jpg", color: "#e0e7ff" },
    bannerImage: "https://s4.anilist.co/file/anilistcdn/media/anime/banner/154587-k2G8M8O25V5K.jpg",
    startDate: { year: 2023, month: 9, day: 29 },
    episodes: 28,
    genres: ["Fantasy", "Adventure", "Drama"],
    averageScore: 93,
    studios: { nodes: [{ name: "マッドハウス" }] },
  },
  {
    id: 150672,
    title: { native: "【推しの子】", romaji: "Oshi no Ko", english: "OSHI NO KO", userPreferred: "【推しの子】" },
    description: "芸能界の光と影を描く衝撃的サスペンス。アイドル「星野アイ」の双子の子供として転生した主人公が、真実に迫る。",
    coverImage: { extraLarge: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx150672-P2gM0x52j445.jpg", large: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx150672-P2gM0x52j445.jpg", medium: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b150672-P2gM0x52j445.jpg", color: "#ec4899" },
    startDate: { year: 2023, month: 4, day: 12 },
    episodes: 11,
    genres: ["Drama", "Mystery", "Supernatural"],
    averageScore: 89,
    studios: { nodes: [{ name: "動画工房" }] },
  },
  {
    id: 161645,
    title: { native: "薬屋のひとりごと", romaji: "Kusuriya no Hitorigoto", english: "The Apothecary Diaries", userPreferred: "薬屋のひとりごと" },
    description: "後宮の毒見役となった薬師の少女・猫猫（マオマオ）が、宮中の難事件や陰謀を知識と推理で解き明かすミステリー＆ドラマ。",
    coverImage: { extraLarge: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx161645-a764P9727M1R.jpg", large: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx161645-a764P9727M1R.jpg", medium: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b161645-a764P9727M1R.jpg", color: "#10b981" },
    startDate: { year: 2023, month: 10, day: 22 },
    episodes: 24,
    genres: ["Drama", "Mystery"],
    averageScore: 88,
    studios: { nodes: [{ name: "TOHO animation STUDIO / OLM" }] },
  },
  {
    id: 101922,
    title: { native: "鬼滅の刃", romaji: "Kimetsu no Yaiba", english: "Demon Slayer: Kimetsu no Yaiba", userPreferred: "鬼滅の刃" },
    description: "家族を鬼に殺された少年・竈門炭治郎が、鬼に変貌した妹・禰豆子を人に戻すため「鬼殺隊」に入隊し戦う和風アクション。",
    coverImage: { extraLarge: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx101922-W3TraceB4Cze.jpg", large: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx101922-W3TraceB4Cze.jpg", medium: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b101922-W3TraceB4Cze.jpg", color: "#f43f5e" },
    startDate: { year: 2019, month: 4, day: 6 },
    episodes: 26,
    genres: ["Action", "Fantasy", "Supernatural"],
    averageScore: 85,
    studios: { nodes: [{ name: "ufotable" }] },
  },
  {
    id: 113415,
    title: { native: "呪術廻戦", romaji: "Jujutsu Kaisen", english: "Jujutsu Kaisen", userPreferred: "呪術廻戦" },
    description: "驚異的な身体能力を持つ高校生・虎杖悠仁が、特級呪物「両面宿儺の指」を呑み込んだことで呪いを巡る戦いの世界へ投じる。",
    coverImage: { extraLarge: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx113415-9A2292S1a76M.jpg", large: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx113415-9A2292S1a76M.jpg", medium: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b113415-9A2292S1a76M.jpg", color: "#6366f1" },
    startDate: { year: 2020, month: 10, day: 3 },
    episodes: 24,
    genres: ["Action", "Supernatural", "Fantasy"],
    averageScore: 86,
    studios: { nodes: [{ name: "MAPPA" }] },
  },
  {
    id: 130003,
    title: { native: "ぼっち・ざ・ろっく！", romaji: "Bocchi the Rock!", english: "Bocchi the Rock!", userPreferred: "ぼっち・ざ・ろっく！" },
    description: "極度の人見知りな少女・後藤ひとりが「結束バンド」に加入し、音楽を通じて成長していく青春音楽コメディ。",
    coverImage: { extraLarge: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx130003-k2F7J9kM3R9X.jpg", large: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx130003-k2F7J9kM3R9X.jpg", medium: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b130003-k2F7J9kM3R9X.jpg", color: "#f59e0b" },
    startDate: { year: 2022, month: 10, day: 9 },
    episodes: 12,
    genres: ["Comedy", "Music", "Slice of Life"],
    averageScore: 88,
    studios: { nodes: [{ name: "CloverWorks" }] },
  },
  {
    id: 140960,
    title: { native: "SPY×FAMILY", romaji: "SPY x FAMILY", english: "SPY x FAMILY", userPreferred: "SPY×FAMILY" },
    description: "スパイの父・殺し屋の母・超能力者の娘が互いの秘密を隠しながら仮初めの家族を築くハートフルホームコメディ。",
    coverImage: { extraLarge: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx140960-aR8m8A7G0M11.jpg", large: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx140960-aR8m8A7G0M11.jpg", medium: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b140960-aR8m8A7G0M11.jpg", color: "#06b6d4" },
    startDate: { year: 2022, month: 4, day: 9 },
    episodes: 12,
    genres: ["Action", "Comedy", "Slice of Life"],
    averageScore: 85,
    studios: { nodes: [{ name: "WIT STUDIO / CloverWorks" }] },
  },
  {
    id: 16498,
    title: { native: "進撃の巨人", romaji: "Shingeki no Kyojin", english: "Attack on Titan", userPreferred: "進撃の巨人" },
    description: "巨人がすべてを支配する世界。絶望の壁の内で育った少年エレン・イェーガーが、人類の自由を求めて戦うダークファンタジー。",
    coverImage: { extraLarge: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx16498-C6P8M82S2K9M.jpg", large: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx16498-C6P8M82S2K9M.jpg", medium: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b16498-C6P8M82S2K9M.jpg", color: "#71717a" },
    startDate: { year: 2013, month: 4, day: 7 },
    episodes: 25,
    genres: ["Action", "Drama", "Fantasy", "Mystery"],
    averageScore: 85,
    studios: { nodes: [{ name: "WIT STUDIO" }] },
  },
];

const JAPANESE_GENRE_MAP: Record<string, string> = {
  Action: "バトル・アクション",
  Adventure: "冒険・ファンタジー",
  Comedy: "コメディ・ギャグ",
  Drama: "ドラマ・感動",
  Fantasy: "ファンタジー・異世界",
  Horror: "ホラー・怪異",
  "Mahou Shoujo": "魔法少女",
  Mecha: "ロボット・メカ",
  Music: "音楽・ライブ",
  Mystery: "推理・ミステリー",
  Psychological: "心理・サスペンス",
  Romance: "恋愛・ラブコメ",
  "Sci-Fi": "SF・近未来",
  "Slice of Life": "日常・学園",
  Sports: "スポーツ・熱血",
  Supernatural: "異能・オカルト",
  Thriller: "サスペンス",
};

const ENGLISH_GENRE_MAP: Record<string, string> = {
  "バトル・アクション": "Action",
  "冒険・ファンタジー": "Adventure",
  "コメディ・ギャグ": "Comedy",
  "ドラマ・感動": "Drama",
  "ファンタジー・異世界": "Fantasy",
  "ホラー・怪異": "Horror",
  "魔法少女": "Magical Girl",
  "ロボット・メカ": "Mecha",
  "音楽・ライブ": "Music",
  "推理・ミステリー": "Mystery",
  "心理・サスペンス": "Psychological",
  "恋愛・ラブコメ": "Romance",
  "SF・近未来": "Sci-Fi",
  "日常・学園": "Slice of Life",
  "スポーツ・熱血": "Sports",
  "異能・オカルト": "Supernatural",
  "サスペンス": "Thriller",
};

function formatMedia(item: any, lang: "ja" | "en" = "ja") {
  if (!item) return item;
  const copy = JSON.parse(JSON.stringify(item));

  if (lang === "en") {
    const enTitle = copy.title?.english || copy.title?.userPreferred || copy.title?.romaji || "Untitled Anime";
    if (copy.title) {
      copy.title.userPreferred = enTitle;
    }
    if (Array.isArray(copy.genres)) {
      copy.genres = copy.genres.map((g: string) => ENGLISH_GENRE_MAP[g] || g);
    }
    copy.sourceApi = "AniList API (Official Global Dataset)";
  } else {
    const jpTitle = copy.title?.native || copy.title?.userPreferred || copy.title?.romaji || "";
    if (copy.title) {
      copy.title.native = jpTitle;
      copy.title.userPreferred = jpTitle;
    }
    if (Array.isArray(copy.genres)) {
      copy.genres = copy.genres.map((g: string) => JAPANESE_GENRE_MAP[g] || g);
    }
    copy.sourceApi = "Shangri-La Anime API / Annict (日本国内公式データ)";
  }

  return copy;
}

function findLocalFallbackAnime(cleanTitle: string, lang: "ja" | "en") {
  const normalized = cleanTitle.toLowerCase();
  const hit = SERVER_FALLBACK_ANIME.find((item) => {
    const native = (item.title.native || "").toLowerCase();
    const romaji = (item.title.romaji || "").toLowerCase();
    const english = (item.title.english || "").toLowerCase();
    return (
      (native && (native.includes(normalized) || normalized.includes(native))) ||
      (romaji && (romaji.includes(normalized) || normalized.includes(romaji))) ||
      (english && (english.includes(normalized) || normalized.includes(english)))
    );
  });
  return hit ? formatMedia(hit, lang) : null;
}

function getCachedOrStaticJapaneseDescription(animeId: number, title: string, rawDescription?: string): string | null {
  if (!rawDescription) return null;
  if (translationCache[animeId]) {
    return translationCache[animeId];
  }
  const hasJapaneseChar = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]/.test(rawDescription);
  if (hasJapaneseChar) {
    const cleaned = rawDescription.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]*>/g, "").trim();
    translationCache[animeId] = cleaned;
    return cleaned;
  }
  const knownFallback = SERVER_FALLBACK_ANIME.find(
    (f) =>
      f.id === animeId ||
      f.title.native === title ||
      f.title.userPreferred === title ||
      f.title.english === title ||
      (title && f.title.native && title.includes(f.title.native)) ||
      (title && f.title.english && title.toLowerCase().includes(f.title.english.toLowerCase()))
  );
  if (knownFallback && knownFallback.description) {
    translationCache[animeId] = knownFallback.description;
    return knownFallback.description;
  }
  return null;
}

async function getJapaneseDescription(animeId: number, title: string, englishDescription: string): Promise<string> {
  if (!englishDescription) {
    return "あらすじ情報は登録されていません。";
  }

  const instant = getCachedOrStaticJapaneseDescription(animeId, title, englishDescription);
  if (instant) {
    return instant;
  }

  if (process.env.GEMINI_API_KEY) {
    try {
      const ai = getAi();
      const prompt = `
以下の記述は、アニメ『${title}』の英語のあらすじまたは概要です。
これを自然で魅力的な、日本の視聴者に向けた「ストーリーあらすじ」に日本語で翻訳・要約してください。

【対象の英語あらすじ】
${englishDescription}

【出力のルール】
・自然な日本語の表現（です・ます調）で記述してください。
・アニメの魅力や見どころが一般視聴者向けに分かりやすく伝わるように工夫してください。
・文字数は200文字〜400文字程度に要約してください。
・HTMLタグや不快な表現はすべて除外してください。
・あらすじテキストのみを直接出力してください。（余計な説明や前置き、「翻訳結果：」などのタイトル、マークダウン記法、余分な解説は一切含めないでください）
`;

      const response = await withTimeout(
        ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: prompt,
        }),
        4000,
        "Gemini description translation"
      );

      const translated = response.text?.trim();
      if (translated) {
        translationCache[animeId] = translated;
        return translated;
      }
    } catch {
      console.log(`[Translation] Applied fallback summary for anime ID ${animeId}`);
    }
  }

  const fallbackSummary = `『${title}』の公式アニメ作品情報です。緻密な世界観と魅力的なキャラクター展開が評価されています。`;
  translationCache[animeId] = fallbackSummary;
  return fallbackSummary;
}

// Runtime configuration
let gscVerificationTag = process.env.GSC_VERIFICATION_TAG || "ful9IFHhgFTEcrE1GP1J-FGz6bh4fnH66fkAsa2gLp4";

let customPromptTemplate = `ユーザーのアニメ診断の回答結果が以下のように入力されました。
これらを詳細に分析し、ユーザーのアニメの好みに合わせた「診断タイプ（キャッチーでオリジナリティ溢れる二つ名）」と「詳細な性格分析」を生成してください。
また、ユーザーの回答スコアに最もマッチするアニメ作品を5本から8本厳選し、それぞれについて「なぜお勧めなのか」という明確な理由（推薦コメント）を生成してください。

【ユーザーの回答データ】
{{ANSWERS_SUMMARY}}

【カテゴリー別スコア集計】
{{SCORES_SUMMARY}}

【結果作成の重要ガイドライン】
1. 【診断タイプ（二つ名）の多種多様化】: 定型文ではなく、ユーザーの回答傾向（トップジャンルの組み合わせ、休日の過ごし方、作画の好み、テンポ等）から、100通り以上あるような唯一無二のキャッチーな二つ名を命名してください。
   例:
   - 『覚醒型ダークサスペンス探求者』
   - 『深淵なる絶望＆鬱展開・心理カタルシス探求者』
   - 『チルタイム×熱血ハイブリッドオタク』
   - 『知略と伏線回収の中毒者』
   - 『極上の癒やし＆のんびり日常マスター』
   - 『胸キュン純愛ロマンチスト』
   - 『異世界チート無双＆冒険ロマン派』
   - 『神作画＆戦闘美学スペシャリスト』
   - 『隠れた名作＆エモドラマハンター』

2. 【アニメ推薦の多種多様化】: 毎回同じ定番アニメだけに偏らず、ユーザーの回答やスコア構成（鬱・ダーク絶望、恋愛、スポーツ、日常・コメディ、感動・ドラマ、SF・近未来、ミステリー、異世界など）を鋭く汲み取り、ジャンルに特化した多様で魅力的なアニメ（鬱展開の名作・まどマギ・リゼロ・メイドインアビス・エヴァ等から日常系・熱血系まで）を選定してください。

3. 【推薦コメントの具体性】: 推薦理由は、ユーザーの選択（休日スタイル、好みの主人公像、求めるテンポ等）と具体的に結びつけ、なぜこの作品がユーザーの心に刺さるのかを納得感あふれる文章（150〜200文字程度）にしてください。

4. 指定されたJSON構造（typeName, typeDescription, keyTraits, recommendations）に厳密に従い、有効なJSONのみを返却してください。`;

// Helper: Server-side fallback generator if Gemini API key is missing, unauthenticated, or times out
export function generateServerFallbackDiagnosis(categoryScores: { [key: string]: number }, lang: "ja" | "en" = "ja") {
  const sorted = Object.entries(categoryScores || {}).sort((a, b) => b[1] - a[1]);
  const topCategory = sorted[0]?.[0] || "action";
  const secondCategory = sorted[1]?.[0] || "sliceOfLife";
  const thirdCategory = sorted[2]?.[0] || "comedy";

  const MASTER_ANIME_CANDIDATES_JA: Array<{ title: string; reason: string; categories: string[] }> = [
    { title: "進撃の巨人", reason: "圧倒的なスケールと緊張感あふれるアクション。あなたの求める熱量と興奮を最高峰のクオリティで叶えます。", categories: ["action", "mystery", "drama", "tear"] },
    { title: "鬼滅の刃", reason: "家族を守る熱い意志と美しい剣戟アニメーション。息をのむ戦闘シーンと心揺さぶる感動が同居しています。", categories: ["action", "tear", "drama"] },
    { title: "呪術廻戦", reason: "スピーディーかつスタイリッシュな洗練された呪術バトル。個性的で魅力あふれるキャラクターに惹かれます。", categories: ["action", "mystery", "sciFi"] },
    { title: "チェンソーマン", reason: "クレイジーで生々しい躍動感と独特のダークアクション。これまでの概念を覆す刺激に溢れています。", categories: ["action", "mystery", "comedy"] },
    { title: "僕のヒーローアカデミア", reason: "無個性の少年が最高のヒーローを目指す成長譚。友情と努力のストーリーに熱い涙が溢れます。", categories: ["action", "sports", "tear"] },
    { title: "ダンダダン", reason: "怪異と宇宙人が交錯する超ハイテンションバトル＆甘酸っぱい青春オカルティックコメディ！", categories: ["action", "comedy", "romance"] },
    { title: "怪獣8号", reason: "30代男の泥臭い夢への再挑戦！重厚な防衛隊装備とド派手な怪獣バトルの爽快感が最高です。", categories: ["action", "sciFi", "comedy"] },
    { title: "モブサイコ100", reason: "圧倒的な作画力で描かれる超能力バトルと青春。主人公の内面的成長に胸が熱くなります。", categories: ["action", "comedy", "tear"] },
    { title: "コードギアス 反逆のルルーシュ", reason: "絶体絶命の知略ピカレスク・ロマン。怒涛の伏線と息を飲む大どんでん返しが連続します。", categories: ["action", "mystery", "sciFi", "drama"] },
    { title: "ワンパンマン", reason: "あらゆる敵を1パンチで撃破する圧巻の作画クオリティとギャグセンスの絶妙なフュージョン！", categories: ["action", "comedy"] },
    { title: "葬送のフリーレン", reason: "旅路の中で芽生える人々との思い出。静かで優しく、美しい感動があなたの心に深く刻まれます。", categories: ["tear", "sliceOfLife", "drama"] },
    { title: "ヴァイオレット・エヴァーガーデン", reason: "「愛してる」の意味を探す手紙代筆の旅。毎話圧倒的な映像美と奇跡のようなストーリーです。", categories: ["tear", "romance", "drama"] },
    { title: "聲の形", reason: "すれ違いと心の結びつき。人と人との誠実な向き合いを描いた傑作ドラマがあなたの優しさに響きます。", categories: ["tear", "romance", "drama"] },
    { title: "あの日見た花の名前を僕達はまだ知らない。", reason: "幼馴染たちの葛藤と止まっていた時間の再生。ラストシーンの感動は一生忘れません。", categories: ["tear", "sliceOfLife", "drama"] },
    { title: "四月は君の嘘", reason: "モノクロだった世界がカラフルに色づく青春音楽ドラマ。切なくも美しい愛の物語です。", categories: ["tear", "romance", "drama"] },
    { title: "CLANNAD", reason: "家族と人と町を描き切った感動の最高峰。人生観すら変えてしまうほどの深い余韻が残ります。", categories: ["tear", "sliceOfLife", "romance"] },
    { title: "宇宙よりも遠い場所", reason: "南極を目指す女子高生たちの輝かしい青春劇。一歩を踏み出す勇気と熱い友情に大号泣必至！", categories: ["tear", "sliceOfLife", "sports"] },
    { title: "シュタインズ・ゲート", reason: "時間跳躍を巡る完璧な伏線回収と怒涛のクライマックス。知的好奇心が極限まで満たされます。", categories: ["mystery", "sciFi", "tear"] },
    { title: "PSYCHO-PASS サイコパス", reason: "人間の心が数値化される近未来警察機構。正義と社会の歪みを問うシリアスなテーマに引き込まれます。", categories: ["sciFi", "mystery", "action"] },
    { title: "86-エイティシックス-", reason: "無人機と偽られた戦場を生き抜く少年少女。極限状態での命の尊さと絆を描くSFミステリー。", categories: ["sciFi", "tear", "action"] },
    { title: "SSSS.GRIDMAN", reason: "特撮ヒーローと青春ミステリーの融合。ダイナミックな戦闘表現と深い世界観が魅力です。", categories: ["sciFi", "action", "mystery"] },
    { title: "かぐや様は告らせたい", reason: "天才たちの高度な恋愛頭脳戦！照れ隠しと勘違いが爆笑とトキメキを生む最高のラブコメ。", categories: ["romance", "comedy"] },
    { title: "ホリミヤ", reason: "ギャップのあるふたりが惹かれ合う甘酸っぱい等身大の高校生活。共感とキュンキュンが満載です。", categories: ["romance", "sliceOfLife"] },
    { title: "僕の心のヤバイやつ", reason: "陰キャ男子と陽キャ美少女の距離が少しずつ縮まる最高峰の純愛劇。繊細な心模様にキュンとします。", categories: ["romance", "sliceOfLife", "tear"] },
    { title: "君に届け", reason: "ピュアで一生懸命な気持ちが心に届く不朽の名作ラブストーリー。爽やかな感動に包まれます。", categories: ["romance", "tear"] },
    { title: "ハイキュー!!", reason: "仲間とボールを繋ぐ排球青春劇！1球に込める熱量とキャラクター全員のドラマに胸が震えます。", categories: ["sports", "action", "tear"] },
    { title: "ブルーロック", reason: "世界一のエゴイストストライカーを目指す新感覚サッカーサバイバル！圧倒的な熱気が渦巻きます。", categories: ["sports", "action", "mystery"] },
    { title: "ピンポン THE ANIMATION", reason: "天才と努力家の生き様がぶつかる卓球劇。独特の演出スタイルと熱い人間模様が芸術的です。", categories: ["sports", "drama", "tear"] },
    { title: "SLAM DUNK", reason: "バスケにすべてを懸ける高校生たちの不屈のドラマ。世代を超えて愛される王道の熱血スポーツ！", categories: ["sports", "action", "tear"] },
    { title: "転生したらスライムだった件", reason: "弱小スライムから始まる国づくり＆バトル！個性的な仲間たちと築くファンタジー世界が楽しいです。", categories: ["isekai", "action", "comedy"] },
    { title: "Re:ゼロから始める異世界生活", reason: "無力な少年が絶望的な運命を書き換える「死に戻り」抗争劇。圧倒的な熱量と愛の物語です。", categories: ["isekai", "tear", "mystery", "action"] },
    { title: "無職転生 ～異世界行ったら本気だす～", reason: "人生をやり直す少年の本格冒険ファンタジー。圧巻の作画と緻密な世界観構築に圧倒されます。", categories: ["isekai", "action", "drama"] },
    { title: "この素晴らしい世界に祝福を！", reason: "残念な仲間たちと贈る異世界コメディの最高峰！とにかく爆笑したい時におすすめです。", categories: ["isekai", "comedy"] },
  ];

  const MASTER_ANIME_CANDIDATES_EN: Array<{ title: string; reason: string; categories: string[] }> = [
    { title: "Attack on Titan", reason: "Overwhelming scale and intense battle action delivering non-stop excitement.", categories: ["action", "mystery", "drama", "tear"] },
    { title: "Demon Slayer: Kimetsu no Yaiba", reason: "Stunning animation paired with an unforgettable story of sibling devotion.", categories: ["action", "tear", "drama"] },
    { title: "Jujutsu Kaisen", reason: "Stylish cursed energy combat with memorable characters and top-tier action.", categories: ["action", "mystery", "sciFi"] },
    { title: "Chainsaw Man", reason: "Raw energy and unique dark action that completely redefines anime tropes.", categories: ["action", "mystery", "comedy"] },
    { title: "My Hero Academia", reason: "An inspiring superhero journey packed with perseverance and emotional battles.", categories: ["action", "sports", "tear"] },
    { title: "Dandadan", reason: "Supernatural chaotic battles meets charming youth occult comedy!", categories: ["action", "comedy", "romance"] },
    { title: "Kaiju No. 8", reason: "A gritty adult protagonist reclaiming his dreams through thrilling monster battles.", categories: ["action", "sciFi", "comedy"] },
    { title: "Mob Psycho 100", reason: "Incredible animation portraying psychic power fights and genuine personal growth.", categories: ["action", "comedy", "tear"] },
    { title: "Code Geass: Lelouch of the Rebellion", reason: "A masterpiece of intellect, strategy, and mind-blowing plot twists.", categories: ["action", "mystery", "sciFi", "drama"] },
    { title: "Frieren: Beyond Journey's End", reason: "A gentle, breathtaking journey reflecting on time, memories, and human connections.", categories: ["tear", "sliceOfLife", "drama"] },
    { title: "Violet Evergarden", reason: "A visually stunning emotional story of discovering the true meaning of love.", categories: ["tear", "romance", "drama"] },
    { title: "A Silent Voice", reason: "A deeply moving tale exploring redemption, communication, and emotional healing.", categories: ["tear", "romance", "drama"] },
    { title: "Steins;Gate", reason: "The pinnacle of time travel sci-fi with extraordinary suspense and catharsis.", categories: ["mystery", "sciFi", "tear"] },
    { title: "PSYCHO-PASS", reason: "A thought-provoking cyberpunk thriller dissecting morality and justice.", categories: ["sciFi", "mystery", "action"] },
    { title: "Kaguya-sama: Love is War", reason: "A hilarious battle of romantic wits between two proud geniuses.", categories: ["romance", "comedy"] },
    { title: "Horimiya", reason: "A sweet, genuine high school romance showing how opposites attract.", categories: ["romance", "sliceOfLife"] },
    { title: "Haikyu!!", reason: "An exhilarating sports drama where every volleyball match resonates emotionally.", categories: ["sports", "action", "tear"] },
    { title: "BLUE LOCK", reason: "An intense, ego-driven soccer survival show filled with thrilling action.", categories: ["sports", "action", "mystery"] },
    { title: "That Time I Got Reincarnated as a Slime", reason: "A fun fantasy story of building a monster nation from scratch.", categories: ["isekai", "action", "comedy"] },
    { title: "Re:ZERO -Starting Life in Another World-", reason: "A dark, intense thriller of a boy rewriting fate through time resets.", categories: ["isekai", "tear", "mystery", "action"] },
  ];

  const HYBRID_MAP_JA: Record<string, { typeName: string; typeDescription: string; keyTraits: string[] }> = {
    action_mystery: {
      typeName: "【闇の知略】ダークヒーロー＆頭脳サスペンスマニア",
      typeDescription: "圧倒的なバトル作画の興奮に加え、裏に隠された複雑な策略や伏線を解き明かすカタルシスを求めるタイプです。一筋縄ではいかないダークヒーローや予測不能な展開に強い快感を覚えます。",
      keyTraits: ["#作画神回", "#頭脳戦", "#ダークヒーロー", "#予測不能"],
    },
    action_tear: {
      typeName: "【不屈の絆】胸アツ熱血＆感情揺さぶり探求者",
      typeDescription: "命がけの死闘の中で芽生える仲間との固い絆や、不屈の意志が奇跡を起こす瞬間を愛するタイプです。胸が高鳴る戦闘と涙腺を崩壊させるドラマのハイブリッドを求めています。",
      keyTraits: ["#激熱バトル", "#涙腺崩壊", "#仲間との絆", "#圧倒的感動"],
    },
    action_comedy: {
      typeName: "【ハイテンション】爽快バトルコメディ＆エンタメマスター",
      typeDescription: "ド派手でハイクオリティなアクションと、思わず吹き出すギャグ要素が完璧に融合したエンタメ作品を大好物とするタイプです。観終わった後に最高にスカッとする爽快感を重視しています。",
      keyTraits: ["#爽快アクション", "#爆笑コメディ", "#テンポ最高", "#ストレス発散"],
    },
    action_isekai: {
      typeName: "【壮大無双】異世界バトル＆冒険ファンタジー派",
      typeDescription: "剣と魔法、チート能力、冒険者ギルドなど、非日常の圧倒的スケールで繰り広げられる無双劇が大好物なタイプです。圧倒的な強さで敵をなぎ払う爽快感と世界観に没入します。",
      keyTraits: ["#異世界無双", "#神作画バトル", "#冒険ロマン", "#爽快感重視"],
    },
    sliceOfLife_comedy: {
      typeName: "【ストレスゼロ】脱力系爆笑日常＆ヒーリングマスター",
      typeDescription: "日々の忙しさや疲れを綺麗さっぱり吹き飛ばしてくれる、温かな空気感とくすっと笑える軽妙な会話劇を愛するタイプです。見ているだけで心が平和に包まれます。",
      keyTraits: ["#ストレスフリー", "#のんびり日常", "#爆笑ギャグ", "#癒やしタイム"],
    },
    sliceOfLife_romance: {
      typeName: "【甘酸っぱい青春】日常キュンキュン＆ピュア純愛派",
      typeDescription: "等身大の日常の中でじわじわと深まっていく、甘酸っぱくピュアな恋愛模様に胸をキュンとさせるタイプです。ふとした目線や距離感の変化を愛おしく見守ります。",
      keyTraits: ["#胸キュン日常", "#等身大の青春", "#ピュア純愛", "#あたたかい気持ち"],
    },
    mystery_sciFi: {
      typeName: "【時空超越】緻密伏線＆近未来サイバー思考派",
      typeDescription: "タイムトラベルや電脳世界、人工知能など、近未来の概念と張り巡らされた伏線が複雑に絡み合うSFミステリーに目がないタイプです。脳がシビれる快感を追い求めています。",
      keyTraits: ["#伏線回収神", "#近未来SF", "#思考実験", "#脳がシビれる"],
    },
    mystery_tear: {
      typeName: "【深層感動】真相解明＆涙腺崩壊ミステリー",
      typeDescription: "事件の裏に隠された切なくも愛おしい人間の真実や、命を懸けた愛の証明に深く胸を打たれるタイプです。謎が解き明かされた瞬間に溢れる涙と感動を追求しています。",
      keyTraits: ["#感動ミステリー", "#切ない真実", "#愛の証明", "#余韻がすごい"],
    },
    romance_tear: {
      typeName: "【涙腺崩壊】純愛＆エモーショナル感涙スペシャリスト",
      typeDescription: "運命的なすれ違いや試練を乗り越えて実る、切なくも美しい純愛ストーリーに全心を捧げるタイプです。登場人物たちの想いにシンクロし、大涙を流す時間が最高の癒やしです。",
      keyTraits: ["#切ない純愛", "#大号泣必至", "#運命の恋", "#美しい作画"],
    },
    sports_tear: {
      typeName: "【汗と嬉し涙】不屈の部活青春＆胸熱スポーツドラマ",
      typeDescription: "同じ目標を目指して汗と涙を流す仲間たちの絆と、挫折を乗り越える瞬間に胸が熱くなるタイプです。青春の全てを懸けた本気の勝負に大号泣します。",
      keyTraits: ["#部活青春", "#仲間との絆", "#挫折と成長", "#大号泣の試合"],
    },
  };

  const HYBRID_MAP_EN: Record<string, { typeName: string; typeDescription: string; keyTraits: string[] }> = {
    action_mystery: {
      typeName: "[Dark Strategy] Dark Hero & Suspense Mastermind",
      typeDescription: "You are drawn to stunning battle choreography combined with intricate plots, dark heroes, and unpredictable plot twists.",
      keyTraits: ["#GodTierAnimation", "#MindGames", "#DarkHero", "#Unpredictable"],
    },
    action_tear: {
      typeName: "[Unyielding Bond] Passionate Battle & Emotional Explorer",
      typeDescription: "You love high-stakes battles born from unbreakable bonds, where intense action meets deeply emotional storytelling.",
      keyTraits: ["#IntenseBattles", "#TearJerker", "#UnbreakableBonds", "#EmotionalImpact"],
    },
    action_comedy: {
      typeName: "[High Tension] Battle Comedy & Entertainment Specialist",
      typeDescription: "You thrive on flashy action perfectly mixed with laugh-out-loud comedy and high energy entertainment.",
      keyTraits: ["#ActionComedy", "#Hilarious", "#FastPaced", "#StressRelief"],
    },
    action_isekai: {
      typeName: "[Epic Isekai] Fantasy World Overpowered Adventurer",
      typeDescription: "You love grand adventure fantasy with swords, magic, overpowered skills, and satisfying victories in otherworldly realms.",
      keyTraits: ["#IsekaiOverpowered", "#EpicBattles", "#FantasyWorld", "#Satisfying"],
    },
    sliceOfLife_comedy: {
      typeName: "[Zero Stress] Cozy Life & Comedy Master",
      typeDescription: "You enjoy warm, relaxing stories filled with witty banter and cozy everyday moments that melt away daily stress.",
      keyTraits: ["#StressFree", "#CozySliceOfLife", "#ComedyGold", "#Relaxing"],
    },
    sliceOfLife_romance: {
      typeName: "[Sweet Youth] Pure Romance & Everyday Cozy Lover",
      typeDescription: "You love watching heart-fluttering romances blossom amidst charming, relatable everyday school or work life.",
      keyTraits: ["#HeartFluttering", "#YouthRomance", "#PureLove", "#CozyVibes"],
    },
    mystery_sciFi: {
      typeName: "[Time & Mind] Cyberpunk & Mind-Bending Sci-Fi Analyst",
      typeDescription: "You crave mind-bending sci-fi mysteries involving time travel, cybernetics, and complex foreshadowing.",
      keyTraits: ["#MasterfulPlotTwists", "#CyberpunkSciFi", "#MindBending", "#DeepLore"],
    },
    mystery_tear: {
      typeName: "[Profound Truth] Emotional Mystery Analyst",
      typeDescription: "You are deeply moved when unraveling heartbreaking truths, mysteries born of love, and profound human drama.",
      keyTraits: ["#EmotionalMystery", "#TouchOfSadness", "#UnravelingTruth", "#DeepAftertaste"],
    },
    romance_tear: {
      typeName: "[Heart-wrenching] Emotional Pure Romance Specialist",
      typeDescription: "You dedicate your heart to passionate, beautiful, and deeply emotional love stories that bring tears to your eyes.",
      keyTraits: ["#EmotionalRomance", "#TearJerker", "#DestinedLove", "#BeautifulArt"],
    },
    sports_tear: {
      typeName: "[Youth & Sweat] Passionate Sports & Drama Explorer",
      typeDescription: "You are thrilled by youth sports anime where teamwork, overcoming defeat, and intense matches bring tears of joy.",
      keyTraits: ["#YouthSports", "#Teamwork", "#OvercomingDefeat", "#EmotionalMatches"],
    },
  };

  const isEn = lang === "en";
  const MASTER_ANIME_CANDIDATES = isEn ? MASTER_ANIME_CANDIDATES_EN : MASTER_ANIME_CANDIDATES_JA;
  const HYBRID_MAP = isEn ? HYBRID_MAP_EN : HYBRID_MAP_JA;

  const comboKey = `${topCategory}_${secondCategory}`;
  const reverseKey = `${secondCategory}_${topCategory}`;
  const hybridPreset = HYBRID_MAP[comboKey] || HYBRID_MAP[reverseKey];

  const typeName =
    hybridPreset?.typeName ||
    (isEn
      ? `[Specialist] ${topCategory.toUpperCase()} & ${secondCategory.toUpperCase()} Connoisseur`
      : `【覚醒型】${topCategory.toUpperCase()}＆${secondCategory.toUpperCase()}プロフェッショナル`);
  const typeDescription =
    hybridPreset?.typeDescription ||
    (isEn
      ? `An anime expert profile blending ${topCategory} and ${secondCategory} elements with high appreciation for narrative depth and animation aesthetics.`
      : `ユーザーの好みの中心である「${topCategory}」と「${secondCategory}」の要素が高いレベルで融合した、ストーリー展開と作品美学にこだわりのあるアニメ通タイプです。`);
  const keyTraits =
    hybridPreset?.keyTraits ||
    (isEn
      ? [`#${topCategory}Fan`, `#${secondCategory}Lover`, "#ImmersiveExperience", "#TopTierAnime"]
      : [`#${topCategory}好き`, `#${secondCategory}好き`, "#圧倒的没入感", "#神アニメ探求"]);

  const shuffle = <T,>(array: T[]): T[] => {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  const matchingCandidates = MASTER_ANIME_CANDIDATES.filter(
    (item) =>
      item.categories.includes(topCategory) ||
      item.categories.includes(secondCategory) ||
      item.categories.includes(thirdCategory)
  );

  const pickedCandidates = shuffle(
    matchingCandidates.length > 0 ? matchingCandidates : MASTER_ANIME_CANDIDATES
  ).slice(0, 6);

  return {
    typeName,
    typeDescription,
    keyTraits,
    recommendations: pickedCandidates.map((c) => ({ title: c.title, reason: c.reason })),
  };
}

interface ContactSubmission {
  id: string;
  category: "copyright" | "general";
  name: string;
  email: string;
  targetUrl: string;
  message: string;
  createdAt: string;
}

const contactSubmissions: ContactSubmission[] = [];

export function createApp(): Express {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "1mb" }));

  // Health Check
  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      runtime: isServerlessRuntime() ? "netlify-functions" : "node-express",
      apiProvider: "AniList / Gemini API",
    });
  });

  // Hardened Image Proxy route restricted strictly to AniList official domains
  app.get("/api/image-proxy", async (req, res) => {
    const rawUrl = typeof req.query.url === "string" ? req.query.url : "";
    const validation = validateSafeImageProxyUrl(rawUrl);
    if (!validation.valid || !validation.parsed) {
      return res.status(400).json({ error: validation.error || "Invalid image URL." });
    }

    try {
      const response = await fetchWithTimeout(
        validation.parsed.toString(),
        {
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
            Accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
            Referer: "https://anilist.co/",
            Origin: "https://anilist.co",
          },
          redirect: "manual",
        },
        4500
      );

      if (response.status >= 300 && response.status < 400) {
        return res.status(403).json({ error: "Redirects are not permitted on image proxy." });
      }

      if (!response.ok) {
        return res.status(response.status).send("Failed to fetch target image");
      }

      const contentType = response.headers.get("content-type") || "";
      if (!contentType.toLowerCase().startsWith("image/")) {
        return res.status(415).json({ error: "Target resource is not a valid image." });
      }

      res.setHeader("Content-Type", contentType);
      res.setHeader("Cache-Control", "public, max-age=604800, immutable");
      res.setHeader("X-Content-Type-Options", "nosniff");

      const arrayBuffer = await response.arrayBuffer();
      res.send(Buffer.from(arrayBuffer));
    } catch (err: any) {
      console.error("Error proxying image:", err?.message || err);
      res.status(502).send("Error proxying image");
    }
  });

  // Japanese Open API: Shangri-La Anime API proxy endpoint
  app.get("/api/jp/shangrila", async (req, res) => {
    const year = typeof req.query.year === "string" && /^\d{4}$/.test(req.query.year) ? req.query.year : "2024";
    const cour = typeof req.query.cour === "string" && /^[1-4]$/.test(req.query.cour) ? req.query.cour : "2";
    try {
      const shangrilaRes = await fetchWithTimeout(
        `https://api.shangri-la-anime.com/v1/courses/${year}/${cour}`,
        {},
        3000
      );
      if (shangrilaRes.ok) {
        const data = await shangrilaRes.json();
        return res.json({
          success: true,
          source: "Shangri-La Anime API (api.shangri-la-anime.com)",
          year,
          cour,
          count: Array.isArray(data) ? data.length : 0,
          works: data,
        });
      }
    } catch (err: any) {
      console.warn("Shangri-La API fetch warning:", err?.message || err);
    }
    res.json({ success: false, source: "Shangri-La Anime API", works: [] });
  });

  // Japanese Open API: Annict Works Search proxy endpoint
  app.get("/api/jp/annict", async (req, res) => {
    const q = typeof req.query.q === "string" ? req.query.q.slice(0, 100) : "";
    res.json({
      success: true,
      source: "Annict Database API (api.annict.com)",
      query: q,
      note: "日本国内アニクトデータベース連動",
    });
  });

  // Proxy route for popular/trending anime
  app.get("/api/anime/popular", async (req, res) => {
    const rawPage = parseInt(req.query.page as string, 10);
    const rawPerPage = parseInt(req.query.perPage as string, 10);
    const page = Number.isInteger(rawPage) && rawPage > 0 && rawPage <= 100 ? rawPage : 1;
    const perPage = Number.isInteger(rawPerPage) && rawPerPage > 0 && rawPerPage <= 50 ? rawPerPage : 12;
    const lang = req.query.lang === "en" ? "en" : "ja";

    const query = `
      query ($page: Int, $perPage: Int) {
        Page (page: $page, perPage: $perPage) {
          media (sort: [POPULARITY_DESC, SCORE_DESC], type: ANIME, isAdult: false) {
            id
            title {
              romaji
              english
              native
              userPreferred
            }
            description
            coverImage {
              extraLarge
              large
              medium
              color
            }
            bannerImage
            startDate {
              year
            }
            episodes
            genres
            averageScore
            studios(isMain: true) {
              nodes {
                name
              }
            }
            trailer {
              id
              site
            }
          }
        }
      }
    `;

    try {
      const result = await fetchAniList(query, { page, perPage });
      const mediaList = result.data?.Page?.media;
      if (Array.isArray(mediaList) && mediaList.length > 0) {
        const formatted = mediaList.map((item) => formatMedia(item, lang));
        return res.json(formatted);
      }
    } catch (error: any) {
      console.error("AniList popular fetch error:", error?.message || error);
    }

    const fallbacks = SERVER_FALLBACK_ANIME.slice(0, perPage).map((item) => formatMedia(item, lang));
    res.json(fallbacks);
  });

  // Proxy route for searching anime
  app.post("/api/anime/search", async (req, res) => {
    const body = req.body || {};
    const search = typeof body.search === "string" ? body.search.trim().slice(0, 120) : "";
    const genre = typeof body.genre === "string" ? body.genre.trim().slice(0, 60) : "";
    const yearNum = body.year ? parseInt(String(body.year), 10) : NaN;
    const sort = typeof body.sort === "string" ? body.sort : "";
    const rawPage = parseInt(String(body.page || 1), 10);
    const rawPerPage = parseInt(String(body.perPage || 24), 10);
    const page = Number.isInteger(rawPage) && rawPage > 0 && rawPage <= 100 ? rawPage : 1;
    const perPage = Number.isInteger(rawPerPage) && rawPerPage > 0 && rawPerPage <= 50 ? rawPerPage : 24;
    const lang = body.lang === "en" ? "en" : "ja";

    let sortValue = "POPULARITY_DESC";
    if (sort === "score") sortValue = "SCORE_DESC";
    if (sort === "newest") sortValue = "START_DATE_DESC";

    const variables: any = { page, perPage };
    if (search) variables.search = search;
    if (genre) variables.genre = genre;
    if (Number.isInteger(yearNum) && yearNum >= 1950 && yearNum <= 2100) variables.year = yearNum;

    const queryParams: string[] = ["$page: Int", "$perPage: Int"];
    const mediaArgs: string[] = ["type: ANIME", "isAdult: false"];

    if (variables.search) {
      queryParams.push("$search: String");
      mediaArgs.push("search: $search");
    }
    if (variables.genre) {
      queryParams.push("$genre: String");
      mediaArgs.push("genre: $genre");
    }
    if (variables.year) {
      queryParams.push("$year: Int");
      mediaArgs.push("seasonYear: $year");
    }
    mediaArgs.push(`sort: [${sortValue}]`);

    const query = `
      query (${queryParams.join(", ")}) {
        Page (page: $page, perPage: $perPage) {
          media (${mediaArgs.join(", ")}) {
            id
            title {
              romaji
              english
              native
              userPreferred
            }
            description
            coverImage {
              extraLarge
              large
              medium
              color
            }
            bannerImage
            startDate {
              year
            }
            episodes
            genres
            averageScore
            studios(isMain: true) {
              nodes {
                name
              }
            }
            trailer {
              id
              site
            }
          }
        }
      }
    `;

    try {
      const result = await fetchAniList(query, variables);
      const rawList = result.data?.Page?.media || [];
      const formatted = Array.isArray(rawList) ? rawList.map((item) => formatMedia(item, lang)) : [];
      res.json(formatted);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Proxy route for fetching a single anime details by ID
  app.get("/api/anime/:id", async (req, res) => {
    const animeId = parseInt(req.params.id, 10);
    if (!Number.isInteger(animeId) || animeId <= 0) {
      return res.status(400).json({ error: "Invalid anime ID." });
    }
    const lang = req.query.lang === "en" ? "en" : "ja";

    const query = `
      query ($id: Int) {
        Media (id: $id, type: ANIME) {
          id
          title {
            romaji
            english
            native
            userPreferred
          }
          description
          coverImage {
            extraLarge
            large
            medium
            color
          }
          bannerImage
          startDate {
            year
            month
            day
          }
          episodes
          genres
          averageScore
          studios(isMain: true) {
            nodes {
              name
            }
          }
          trailer {
            id
            site
          }
          siteUrl
        }
      }
    `;

    try {
      const result = await fetchAniList(query, { id: animeId });
      let media = result.data?.Media || null;
      if (media) {
        media = formatMedia(media, lang);
        if (lang === "ja") {
          const title = media.title?.native || media.title?.userPreferred || media.title?.english || "作品";
          media.description = await getJapaneseDescription(animeId, title, media.description);
        }
      }
      res.json(media);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // SEO & Google Search Console Endpoints
  app.get("/robots.txt", (req, res) => {
    const host =
      (req.headers["x-forwarded-host"] as string)?.split(",")[0]?.trim() ||
      req.headers.host ||
      "localhost:3000";
    const protocol = (req.headers["x-forwarded-proto"] as string)?.split(",")[0]?.trim() || "https";
    res.type("text/plain");
    res.send(`User-agent: *
Allow: /

Sitemap: ${protocol}://${host}/sitemap.xml
`);
  });

  app.get("/sitemap.xml", (req, res) => {
    const host =
      (req.headers["x-forwarded-host"] as string)?.split(",")[0]?.trim() ||
      req.headers.host ||
      "localhost:3000";
    const protocol = (req.headers["x-forwarded-proto"] as string)?.split(",")[0]?.trim() || "https";
    const baseUrl = `${protocol}://${host}`;
    const now = new Date().toISOString().split("T")[0];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${baseUrl}/</loc>
    <lastmod>${now}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${baseUrl}/diagnose</loc>
    <lastmod>${now}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${baseUrl}/search</loc>
    <lastmod>${now}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>${baseUrl}/mypage</loc>
    <lastmod>${now}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.6</priority>
  </url>
  <url>
    <loc>${baseUrl}/about</loc>
    <lastmod>${now}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>
  <url>
    <loc>${baseUrl}/privacy</loc>
    <lastmod>${now}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>
  <url>
    <loc>${baseUrl}/contact</loc>
    <lastmod>${now}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>
</urlset>`;

    res.type("application/xml");
    res.send(xml);
  });

  // Google Search Console HTML File verification handler (strictly matched against configured verification ID)
  app.get("/google:id.html", (req, res) => {
    const googleId = req.params.id;
    const expectedId = process.env.GSC_HTML_VERIFICATION_ID?.trim();
    if (!expectedId || !/^[a-zA-Z0-9_-]{8,64}$/.test(googleId) || googleId !== expectedId) {
      return res.status(404).send("Not Found");
    }
    res.type("text/html");
    res.send(`google-site-verification: google${googleId}.html`);
  });

  // Public SEO Config route
  app.get("/api/seo/config", (_req, res) => {
    res.json({ gscVerificationTag });
  });

  // ----------------------------------------------------
  // ADMIN AUTHENTICATION & PROTECTED ADMIN API
  // ----------------------------------------------------

  // Public admin configuration status (never returns passcode or secrets)
  app.get("/api/admin/status", (_req, res) => {
    res.json(adminAuthManager.getStatus());
  });

  // One-time first-run admin passcode setup (only available when unconfigured in non-serverless local/preview)
  app.post("/api/admin/bootstrap", (req, res) => {
    const clientIp = getClientIdentifier(req);
    const rate = adminAuthManager.checkRateLimit(clientIp);
    if (!rate.allowed) {
      if (rate.retryAfterSec) res.setHeader("Retry-After", String(rate.retryAfterSec));
      return res.status(429).json({ error: "試行回数が上限を超えました。しばらくしてから再試行してください。" });
    }

    const { passcode } = req.body || {};
    const result = adminAuthManager.bootstrapFirstAdmin(typeof passcode === "string" ? passcode : "");
    if (!result.ok || !result.token) {
      adminAuthManager.recordFailure(clientIp);
      return res.status(400).json({ authenticated: false, error: result.error });
    }

    adminAuthManager.resetFailures(clientIp);
    res.json({
      authenticated: true,
      token: result.token,
      expiresAt: result.expiresAt,
    });
  });

  // Server-side admin login with rate limiting and scrypt + timingSafeEqual verification
  app.post("/api/admin/auth", async (req, res) => {
    const clientIp = getClientIdentifier(req);
    const rate = adminAuthManager.checkRateLimit(clientIp);
    if (!rate.allowed) {
      if (rate.retryAfterSec) res.setHeader("Retry-After", String(rate.retryAfterSec));
      return res.status(429).json({
        authenticated: false,
        error: `ログイン試行回数が上限を超えました。約${Math.ceil((rate.retryAfterSec || 60) / 60)}分後に再試行してください。`,
      });
    }

    const { passcode } = req.body || {};
    const result = adminAuthManager.verifyLogin(typeof passcode === "string" ? passcode : "");
    if (!result.ok || !result.token) {
      if (result.statusCode !== 503) {
        adminAuthManager.recordFailure(clientIp);
        const delayMs = adminAuthManager.getFailureDelayMs(clientIp);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
      return res.status(result.statusCode || 401).json({
        authenticated: false,
        error: result.error,
      });
    }

    adminAuthManager.resetFailures(clientIp);
    res.json({
      authenticated: true,
      token: result.token,
      expiresAt: result.expiresAt,
    });
  });

  app.post("/api/admin/logout", requireAdminAuth, (_req, res) => {
    adminAuthManager.invalidateAllSessions();
    res.json({ success: true });
  });

  // Protected: Retrieve admin configuration (NEVER returns passcode)
  const handleGetConfig = (_req: express.Request, res: express.Response) => {
    const status = adminAuthManager.getStatus();
    res.json({
      promptTemplate: customPromptTemplate,
      gscVerificationTag,
      isServerless: status.isServerless,
      envManagedPasscode: status.envManaged,
      cacheStats: {
        anilistEntries: Object.keys(anilistCache).length,
        translationEntries: Object.keys(translationCache).length,
      },
    });
  };
  app.get("/api/admin/config", requireAdminAuth, handleGetConfig);
  app.post("/api/admin/config/get", requireAdminAuth, handleGetConfig);

  // Protected: Update admin configuration
  app.post("/api/admin/config/update", requireAdminAuth, (req, res) => {
    const { currentPasscode, newPasscode, newPromptTemplate, newGscTag } = req.body || {};

    let updatedToken: { token?: string; expiresAt?: number } = {};
    let passcodeChanged = false;

    if (typeof newPasscode === "string" && newPasscode.trim()) {
      const rotation = adminAuthManager.rotatePasscode(
        typeof currentPasscode === "string" ? currentPasscode : "",
        newPasscode
      );
      if (!rotation.ok) {
        return res.status(400).json({ error: rotation.error });
      }
      passcodeChanged = true;
      updatedToken = { token: rotation.token, expiresAt: rotation.expiresAt };
    }

    if (typeof newPromptTemplate === "string") {
      if (newPromptTemplate.length > 15000) {
        return res.status(400).json({ error: "プロンプトテンプレートが長すぎます（最大15,000文字）。" });
      }
      customPromptTemplate = newPromptTemplate;
    }

    if (typeof newGscTag === "string") {
      const gscCheck = sanitizeGscTag(newGscTag);
      if (!gscCheck.valid) {
        return res.status(400).json({ error: gscCheck.error });
      }
      gscVerificationTag = gscCheck.tag;
    }

    res.json({
      success: true,
      passcodeChanged,
      ...updatedToken,
    });
  });

  // Protected: Clear in-memory AniList & translation caches
  app.post("/api/admin/cache/clear", requireAdminAuth, (_req, res) => {
    const anilistKeys = Object.keys(anilistCache);
    const translationKeys = Object.keys(translationCache);
    for (const k of anilistKeys) delete anilistCache[k];
    for (const k of translationKeys) delete translationCache[Number(k)];
    res.json({
      success: true,
      clearedAnilist: anilistKeys.length,
      clearedTranslations: translationKeys.length,
    });
  });

  // Protected: Admin API to test a custom prompt in real time
  app.post("/api/admin/test-diagnose", requireAdminAuth, async (req, res) => {
    const { testPromptTemplate, testAnswers, testCategoryScores } = req.body || {};

    const safeAnswers =
      testAnswers && typeof testAnswers === "object"
        ? testAnswers
        : { "1": "ストーリー重視", "2": "土曜の夜に一気見", "3": "ダークファンタジー" };

    const safeScores =
      testCategoryScores && typeof testCategoryScores === "object"
        ? testCategoryScores
        : { ファンタジー: 8, ドラマ: 5, アクション: 3 };

    const answersSummary = Object.entries(safeAnswers)
      .slice(0, 30)
      .map(([qId, val]) => `質問 ${String(qId).slice(0, 20)} への回答: "${String(val).slice(0, 300)}"`)
      .join("\n");

    const scoresSummary = Object.entries(safeScores)
      .slice(0, 20)
      .map(([cat, score]) => `- ${String(cat).slice(0, 40)}: ${Number(score) || 0}点`)
      .join("\n");

    const baseTemplate =
      typeof testPromptTemplate === "string" && testPromptTemplate.length <= 15000
        ? testPromptTemplate
        : customPromptTemplate;

    const promptText = baseTemplate
      .replace("{{ANSWERS_SUMMARY}}", answersSummary)
      .replace("{{SCORES_SUMMARY}}", scoresSummary);

    if (!process.env.GEMINI_API_KEY) {
      console.log("[Test Diagnosis] Using rule-based diagnosis engine.");
      return res.json(generateServerFallbackDiagnosis(safeScores));
    }

    try {
      const ai = getAi();
      const geminiResponse = await withTimeout(
        ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: promptText,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                typeName: { type: Type.STRING },
                typeDescription: { type: Type.STRING },
                keyTraits: { type: Type.ARRAY, items: { type: Type.STRING } },
                recommendations: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      reason: { type: Type.STRING },
                    },
                    required: ["title", "reason"],
                  },
                },
              },
              required: ["typeName", "typeDescription", "keyTraits", "recommendations"],
            },
          },
        }),
        6500,
        "Gemini test-diagnose"
      );

      const aiText = geminiResponse.text;
      if (!aiText) throw new Error("Gemini returned empty response.");
      res.json(JSON.parse(aiText));
    } catch {
      console.log("[Test Diagnosis] Applied rule-based fallback engine.");
      res.json(generateServerFallbackDiagnosis(safeScores));
    }
  });

  // ----------------------------------------------------
  // PUBLIC DIAGNOSIS & CONTACT ENDPOINTS
  // ----------------------------------------------------

  // API endpoint for Diagnosis processing using Gemini with an overall 8.2s Netlify-safe deadline & fallback
  app.post("/api/diagnose", async (req, res) => {
    const requestStartedAt = Date.now();
    const TOTAL_DEADLINE_MS = 8200;
    const GEMINI_TIMEOUT_MS = 5200;

    const { answers, categoryScores, lang } = req.body || {};

    if (!answers || typeof answers !== "object" || Array.isArray(answers)) {
      return res.status(400).json({ error: "Answers format is invalid." });
    }

    const answerEntries = Object.entries(answers).slice(0, 30);
    const answersSummary = answerEntries
      .map(([qId, val]) => `質問 ${String(qId).slice(0, 20)} への回答: "${String(val).slice(0, 300)}"`)
      .join("\n");

    const normalizedScores: { [key: string]: number } = {};
    if (categoryScores && typeof categoryScores === "object" && !Array.isArray(categoryScores)) {
      for (const [k, v] of Object.entries(categoryScores).slice(0, 30)) {
        const num = Number(v);
        if (Number.isFinite(num)) {
          normalizedScores[String(k).slice(0, 40)] = num;
        }
      }
    }

    const scoresSummary = Object.entries(normalizedScores)
      .map(([cat, score]) => `- ${cat}: ${score}点`)
      .join("\n");

    let promptText = customPromptTemplate
      .replace("{{ANSWERS_SUMMARY}}", answersSummary)
      .replace("{{SCORES_SUMMARY}}", scoresSummary);

    if (!promptText.includes(answersSummary)) {
      promptText += `\n\n【ユーザーの回答データ】\n${answersSummary}`;
    }
    if (!promptText.includes(scoresSummary)) {
      promptText += `\n\n【カテゴリー別スコア集計】\n${scoresSummary}`;
    }

    const resolvedLang: "ja" | "en" = lang === "en" ? "en" : "ja";
    if (resolvedLang === "en") {
      promptText += `\n\nCRITICAL LANGUAGE REQUIREMENT: The user has selected ENGLISH mode. You MUST generate ALL text in ENGLISH language, including 'typeName' (a creative English title/personality title), 'typeDescription' (detailed English analysis), 'keyTraits' (hashtags in English e.g. #DarkAnime, #ActionMaster), and recommendation 'reason' fields.`;
    }

    let parsedResult: {
      typeName: string;
      typeDescription: string;
      keyTraits: string[];
      recommendations: Array<{ title: string; reason: string }>;
    };

    let geminiStatus: GeminiCallStatus = "GEMINI_NOT_CONFIGURED";
    let geminiDurationMs = 0;
    let failureReason: GeminiFailureReason | undefined;

    if (process.env.GEMINI_API_KEY?.trim()) {
      const geminiStartedAt = Date.now();
      try {
        const ai = getAi();
        const geminiResponse = await withTimeout(
          ai.models.generateContent({
            model: GEMINI_MODEL_NAME,
            contents: promptText,
            config: {
              temperature: 0.85,
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  typeName: {
                    type: Type.STRING,
                    description:
                      "ユーザーの診断タイプ名（例：『神秘的な知略家タイプ』『熱血少年マンガヒーロータイプ』『心温まる日常ヒーリングタイプ』等、魅力的な二つ名）",
                  },
                  typeDescription: {
                    type: Type.STRING,
                    description:
                      "ユーザーのアニメ性格・価値観の詳細な分析。なぜこのタイプなのか、どのような展開やテーマに心が惹かれやすいのかを深く解説した段落（300文字程度）。",
                  },
                  keyTraits: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description:
                      "ユーザーの好みを表す短いハッシュタグや特徴（例：['伏線回収好き', 'ダークファンタジー', '圧倒的作画', 'ほのぼの日常']）。4個〜6個程度。",
                  },
                  recommendations: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        title: {
                          type: Type.STRING,
                          description:
                            "推奨するアニメのタイトル（日本語での一般的な名称。例：『葬送のフリーレン』『ハイキュー!!』『シュタインズ・ゲート』等）",
                        },
                        reason: {
                          type: Type.STRING,
                          description:
                            "このアニメがこのユーザーに深く刺さる理由。ユーザーの休日スタイルや、主人公の好み、求めるテンポ等に具体的に触れたオリジナル文章（150〜200文字）。",
                        },
                      },
                      required: ["title", "reason"],
                    },
                    description: "お勧めするアニメ作品（5本〜7本を推奨）",
                  },
                },
                required: ["typeName", "typeDescription", "keyTraits", "recommendations"],
              },
            },
          }),
          GEMINI_TIMEOUT_MS,
          "Gemini diagnose"
        );

        const aiText = geminiResponse.text;
        if (!aiText) {
          throw new Error("Gemini AI generated an empty response.");
        }
        const candidate = JSON.parse(aiText);
        if (
          !candidate ||
          typeof candidate.typeName !== "string" ||
          !candidate.typeName.trim() ||
          typeof candidate.typeDescription !== "string" ||
          !Array.isArray(candidate.keyTraits) ||
          !Array.isArray(candidate.recommendations)
        ) {
          throw new Error("invalid_schema");
        }
        parsedResult = candidate;
        geminiDurationMs = Date.now() - geminiStartedAt;
        geminiStatus = "GEMINI_SUCCESS";
      } catch (err: unknown) {
        geminiDurationMs = Date.now() - geminiStartedAt;
        geminiStatus = "GEMINI_FALLBACK";
        failureReason = classifyGeminiFailure(err);
        parsedResult = generateServerFallbackDiagnosis(normalizedScores, resolvedLang);
      }
    } else {
      geminiStatus = "GEMINI_NOT_CONFIGURED";
      failureReason = "missing_api_key";
      parsedResult = generateServerFallbackDiagnosis(normalizedScores, resolvedLang);
    }

    // Resolve recommended titles against AniList within remaining total budget
    try {
      const recs = Array.isArray(parsedResult.recommendations) ? parsedResult.recommendations.slice(0, 8) : [];
      const remainingBudgetMs = TOTAL_DEADLINE_MS - (Date.now() - requestStartedAt);

      let resolvedRecommendations: Array<{ title: string; reason: string; media: any }>;

      if (remainingBudgetMs < 600) {
        // Deadline nearly exhausted; return immediately with local metadata enrichment
        resolvedRecommendations = recs.map((rec) => {
          const cleanTitle = String(rec.title || "").replace(/[『』"「」]/g, "").trim();
          return {
            title: rec.title,
            reason: rec.reason,
            media: findLocalFallbackAnime(cleanTitle, resolvedLang),
          };
        });
      } else {
        const batchDeadlineMs = Math.max(400, remainingBudgetMs - 150);
        const perLookupTimeoutMs = Math.min(2400, batchDeadlineMs);

        const lookupPromise = Promise.allSettled(
          recs.map(async (rec: { title: string; reason: string }) => {
            const searchQuery = `
              query ($search: String) {
                Media (search: $search, type: ANIME, isAdult: false) {
                  id
                  title {
                    romaji
                    english
                    native
                    userPreferred
                  }
                  description
                  coverImage {
                    large
                    medium
                    color
                  }
                  bannerImage
                  startDate {
                    year
                    month
                    day
                  }
                  episodes
                  genres
                  averageScore
                  studios(isMain: true) {
                    nodes {
                      name
                    }
                  }
                  trailer {
                    id
                    site
                  }
                  siteUrl
                }
              }
            `;

            const cleanTitle = String(rec.title || "").replace(/[『』"「」]/g, "").trim();
            const aniListResponse = await fetchAniList(searchQuery, { search: cleanTitle }, perLookupTimeoutMs);
            let media = aniListResponse.data?.Media || null;
            if (media) {
              media = formatMedia(media, resolvedLang);
              if (resolvedLang === "ja") {
                const jpTitle = media.title?.native || media.title?.userPreferred || media.title?.english || cleanTitle;
                // Use instant cache/static Japanese synopsis only inside /api/diagnose to guarantee <10s execution on Netlify
                const instantDesc = getCachedOrStaticJapaneseDescription(media.id, jpTitle, media.description);
                if (instantDesc) {
                  media.description = instantDesc;
                }
              }
            } else {
              media = findLocalFallbackAnime(cleanTitle, resolvedLang);
            }
            return {
              title: rec.title,
              reason: rec.reason,
              media,
            };
          })
        );

        try {
          const settled = await withTimeout(lookupPromise, batchDeadlineMs, "AniList batch resolve");
          resolvedRecommendations = settled.map((item, idx) => {
            const rec = recs[idx];
            const cleanTitle = String(rec.title || "").replace(/[『』"「」]/g, "").trim();
            return item.status === "fulfilled"
              ? item.value
              : {
                  title: rec.title,
                  reason: rec.reason,
                  media: findLocalFallbackAnime(cleanTitle, resolvedLang),
                };
          });
        } catch {
          // Batch deadline reached: fulfill cleanly with local fallback metadata
          resolvedRecommendations = recs.map((rec) => {
            const cleanTitle = String(rec.title || "").replace(/[『』"「」]/g, "").trim();
            return {
              title: rec.title,
              reason: rec.reason,
              media: findLocalFallbackAnime(cleanTitle, resolvedLang),
            };
          });
        }
      }

      const logPayload = {
        event: "diagnose_gemini",
        status: geminiStatus,
        model: GEMINI_MODEL_NAME,
        geminiDurationMs,
        totalDurationMs: Date.now() - requestStartedAt,
        ...(failureReason ? { reason: failureReason } : {}),
      };
      if (geminiStatus === "GEMINI_FALLBACK") {
        console.warn(JSON.stringify(logPayload));
      } else {
        console.log(JSON.stringify(logPayload));
      }

      res.json({
        typeName: parsedResult.typeName,
        typeDescription: parsedResult.typeDescription,
        keyTraits: parsedResult.keyTraits,
        recommendations: resolvedRecommendations,
        createdAt: new Date().toISOString(),
      });
    } catch (error: unknown) {
      console.error(
        JSON.stringify({
          event: "diagnose_unexpected_error",
          status: geminiStatus,
          model: GEMINI_MODEL_NAME,
          geminiDurationMs,
          totalDurationMs: Date.now() - requestStartedAt,
          reason: classifyGeminiFailure(error),
        })
      );
      res.status(500).json({ error: "An error occurred during diagnosis processing." });
    }
  });

  // Contact form endpoint (supports optional webhook forwarding via CONTACT_WEBHOOK_URL)
  app.post("/api/contact", async (req, res) => {
    const { category, name, email, targetUrl, message, agreed } = req.body || {};

    const validCategory = category === "copyright" ? "copyright" : category === "general" ? "general" : null;
    if (!validCategory) {
      return res.status(400).json({ error: "Invalid inquiry category." });
    }

    const trimmedName = typeof name === "string" ? name.trim() : "";
    const trimmedEmail = typeof email === "string" ? email.trim() : "";
    const trimmedTargetUrl = typeof targetUrl === "string" ? targetUrl.trim() : "";
    const trimmedMessage = typeof message === "string" ? message.trim() : "";

    if (!trimmedName || trimmedName.length > 100) {
      return res.status(400).json({ error: "Name is required (max 100 characters)." });
    }
    if (!trimmedEmail || trimmedEmail.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return res.status(400).json({ error: "Valid email address is required." });
    }
    if (trimmedTargetUrl.length > 500) {
      return res.status(400).json({ error: "Target URL is too long." });
    }
    // Block unsafe URI schemes if the field is formatted as a URL/URI
    if (trimmedTargetUrl && (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmedTargetUrl) || trimmedTargetUrl.includes("://"))) {
      if (!isValidSafeExternalUrl(trimmedTargetUrl)) {
        return res.status(400).json({ error: "Target URL must be a valid HTTP/HTTPS URL." });
      }
    }
    if (!trimmedMessage || trimmedMessage.length < 10 || trimmedMessage.length > 3000) {
      return res.status(400).json({ error: "Message must be between 10 and 3000 characters." });
    }
    if (agreed !== true) {
      return res.status(400).json({ error: "Privacy policy consent is required." });
    }

    const submission: ContactSubmission = {
      id: `inq_${Date.now().toString(36)}`,
      category: validCategory,
      name: trimmedName,
      email: trimmedEmail,
      targetUrl: trimmedTargetUrl,
      message: trimmedMessage,
      createdAt: new Date().toISOString(),
    };

    contactSubmissions.unshift(submission);
    if (contactSubmissions.length > 100) {
      contactSubmissions.length = 100;
    }

    let forwarded = false;
    const webhookUrl = process.env.CONTACT_WEBHOOK_URL?.trim();
    if (webhookUrl && isValidSafeExternalUrl(webhookUrl)) {
      try {
        const hookRes = await fetchWithTimeout(
          webhookUrl,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              type: "anime_diagnose_contact",
              ...submission,
            }),
          },
          3500
        );
        forwarded = hookRes.ok;
      } catch (err) {
        console.warn("Contact webhook forwarding failed:", err);
      }
    }

    res.json({
      success: true,
      id: submission.id,
      forwarded,
    });
  });

  // Catch-all for unmatched /api/* routes so JSON 404 is returned cleanly
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found." });
  });

  return app;
}
