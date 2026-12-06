import React, { useState } from "react";
import { Mail, ShieldAlert, MessageSquare, CheckCircle2, AlertCircle, Send, ExternalLink, ArrowLeft, Info } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { SITE_CONFIG } from "../config/siteConfig";

interface ContactViewProps {
  setView: (view: string) => void;
}

export default function ContactView({ setView }: ContactViewProps) {
  const { lang } = useLanguage();
  const isJa = lang === "ja";

  const [category, setCategory] = useState<"copyright" | "general">("general");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [targetUrl, setTargetUrl] = useState("");
  const [message, setMessage] = useState("");
  const [agreed, setAgreed] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<{
    type: "success" | "error";
    text: string;
    referenceId?: string;
    forwarded?: boolean;
  } | null>(null);

  const navigate = (view: string) => {
    setView(view);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitResult(null);

    if (!name.trim() || !email.trim() || message.trim().length < 10 || !agreed) {
      setSubmitResult({
        type: "error",
        text: isJa
          ? "必須項目をご入力のうえ、プライバシーポリシーへの同意にチェックを入れてください（本文は10文字以上）。"
          : "Please fill in all required fields (minimum 10 characters for your message) and agree to the Privacy Policy.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          name: name.trim(),
          email: email.trim(),
          targetUrl: targetUrl.trim(),
          message: message.trim(),
          agreed,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to send inquiry.");
      }

      setSubmitResult({
        type: "success",
        referenceId: data.id,
        forwarded: Boolean(data.forwarded),
        text: isJa
          ? `お問い合わせを受け付けました（受付番号: ${data.id}）。内容を確認のうえ対応いたします。`
          : `Your inquiry has been received (Reference ID: ${data.id}). Thank you for reaching out.`,
      });
      setName("");
      setEmail("");
      setTargetUrl("");
      setMessage("");
      setAgreed(false);
    } catch (err: any) {
      setSubmitResult({
        type: "error",
        text: err?.message || (isJa ? "送信に失敗しました。時間をおいて再度お試しください。" : "Submission failed. Please try again later."),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-3 sm:px-4 py-6 sm:py-10 space-y-6 sm:space-y-8 font-sans">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate("home")}
          className="inline-flex items-center space-x-1.5 min-h-[40px] px-1 text-xs font-semibold text-gray-600 dark:text-slate-300 hover:text-gray-950 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{isJa ? "トップページへ戻る" : "Back to Home"}</span>
        </button>
      </div>

      {/* Header */}
      <div className="rounded-3xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-[#141b29] p-5 sm:p-10 shadow-sm space-y-4">
        <div className="inline-flex items-center space-x-2 rounded-full bg-rose-50 dark:bg-rose-500/15 border border-rose-200/70 dark:border-rose-500/30 px-3 py-1 text-xs font-bold text-rose-600 dark:text-rose-300">
          <Mail className="h-3.5 w-3.5" />
          <span>CONTACT</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 dark:text-white tracking-tight">
          {isJa ? "お問い合わせ・権利者様窓口" : "Contact & Copyright Takedown Desk"}
        </h1>
        <p className="text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
          {isJa
            ? "当サイトに関するご質問・不具合のご報告、ならびに著作権・アニメ画像の掲載に関する権利所有者様からの削除・修正のご要請は、以下の窓口よりご連絡ください。"
            : "Use this page for general inquiries, bug reports, or official requests from copyright holders regarding anime artwork, descriptions, or content displayed on this Site."}
        </p>
      </div>

      {/* Two Desks Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
        <div className="rounded-3xl border border-amber-200 dark:border-amber-500/30 bg-white dark:bg-[#141b29] p-5 sm:p-6 shadow-sm space-y-3">
          <div className="flex items-center space-x-2 text-amber-700 dark:text-amber-300 font-bold text-sm">
            <ShieldAlert className="h-5 w-5 shrink-0 text-amber-500" />
            <span>{isJa ? "権利者様からの画像・著作権に関するご連絡" : "Rights-Holder Image & Copyright Requests"}</span>
          </div>
          <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
            {isJa
              ? "掲載されている作品画像（カバーアート等）や作品情報について、権利所有者様ご本人または正当な代理人様より削除・変更・表記修正のご要請があった場合は、確認後速やかに対応いたします。"
              : "If you are a copyright owner or authorized representative requesting removal or modification of cover artwork or metadata, we will verify your request and act promptly."}
          </p>
          <ul className="text-xs text-gray-600 dark:text-slate-300 list-disc pl-4 space-y-1">
            <li>{isJa ? "対象作品名またはページURLをご記入ください" : "Include the anime title or page URL"}</li>
            <li>{isJa ? "権利帰属・ご要請内容（削除・修正等）を明記してください" : "Specify your rights affiliation and requested action"}</li>
          </ul>
        </div>

        <div className="rounded-3xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-[#141b29] p-5 sm:p-6 shadow-sm space-y-3">
          <div className="flex items-center space-x-2 text-rose-600 dark:text-rose-400 font-bold text-sm">
            <MessageSquare className="h-5 w-5 shrink-0" />
            <span>{isJa ? "サイト全般に関するお問い合わせ" : "General Site Inquiries"}</span>
          </div>
          <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
            {isJa
              ? "機能改善のご要望、リンク切れや表示不具合のご報告、掲載内容に関するご質問等をお受けしています。"
              : "Send us feedback, bug reports, broken link notices, or general questions regarding AI Anime Match."}
          </p>
          <div className="rounded-xl bg-gray-50 dark:bg-[#1c2536] border border-gray-200/70 dark:border-slate-700/70 p-3 text-xs text-gray-600 dark:text-slate-300 flex items-start space-x-2">
            <Info className="h-4 w-4 text-gray-500 dark:text-slate-400 shrink-0 mt-0.5" />
            <span>
              {isJa
                ? "返信に関するご注意：すべてのお問い合わせに個別返信をお約束するものではありません。また、個別のアニメ視聴相談・勧誘等への返信は控えさせていただく場合があります。"
                : "Response Notice: Please allow several business days for a response. We cannot guarantee individual replies to every message or provide personalized watch consultations outside the AI assessment."}
            </span>
          </div>
        </div>
      </div>

      {/* Optional Direct Channels configured via ENV */}
      {(SITE_CONFIG.contactEmail || SITE_CONFIG.contactFormUrl) && (
        <div className="rounded-3xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-[#141b29] p-5 sm:p-6 shadow-sm space-y-3">
          <h2 className="text-sm font-bold text-gray-900 dark:text-white">
            {isJa ? "直接連絡・外部窓口" : "Direct Contact Channels"}
          </h2>
          <div className="flex flex-wrap gap-3">
            {SITE_CONFIG.contactEmail && (
              <a
                href={`mailto:${SITE_CONFIG.contactEmail}`}
                className="inline-flex items-center space-x-2 min-h-[44px] rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 px-4 py-2.5 text-xs font-bold text-gray-800 dark:text-slate-200 hover:border-rose-300 hover:text-rose-600 dark:hover:text-rose-400 transition-colors break-all"
              >
                <Mail className="h-4 w-4 text-rose-500 shrink-0" />
                <span>{SITE_CONFIG.contactEmail}</span>
              </a>
            )}
            {SITE_CONFIG.contactFormUrl && (
              <a
                href={SITE_CONFIG.contactFormUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-2 min-h-[44px] rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 px-4 py-2.5 text-xs font-bold text-gray-800 dark:text-slate-200 hover:border-rose-300 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
              >
                <span>{isJa ? "外部お問い合わせフォームを開く" : "Open External Contact Form"}</span>
                <ExternalLink className="h-3.5 w-3.5 text-gray-400" />
              </a>
            )}
          </div>
        </div>
      )}

      {/* Interactive Inquiry Form */}
      <div className="rounded-3xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-[#141b29] p-5 sm:p-10 shadow-sm space-y-6">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">
            {isJa ? "お問い合わせフォーム" : "Inquiry Form"}
          </h2>
          <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-300">
            {isJa
              ? "必要事項をご入力のうえ送信してください。"
              : "Please complete the required fields below to submit your message."}
          </p>
        </div>

        {submitResult && (
          <div
            className={`rounded-2xl p-4 text-xs sm:text-sm flex items-start space-x-2.5 border ${
              submitResult.type === "success"
                ? "bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-200"
                : "bg-rose-50 dark:bg-rose-500/15 border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-200"
            }`}
          >
            {submitResult.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="h-4 w-4 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
            )}
            <div className="space-y-1">
              <p className="font-semibold">{submitResult.text}</p>
              {submitResult.type === "success" && !submitResult.forwarded && !SITE_CONFIG.contactEmail && (
                <p className="text-xs opacity-90">
                  {isJa
                    ? "※現在、メール通知転送先（Webhook / 連絡先メール）は運営側の環境設定待ちのため、サーバー側受付キューへ記録されました。"
                    : "Note: Server intake recorded your submission. Configure CONTACT_WEBHOOK_URL or VITE_CONTACT_EMAIL in environment variables for external delivery."}
                </p>
              )}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Category */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-gray-800 dark:text-slate-200">
              {isJa ? "お問い合わせ種別" : "Inquiry Category"} <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setCategory("general")}
                className={`min-h-[48px] rounded-xl border px-4 py-3 text-left text-xs font-bold transition-all ${
                  category === "general"
                    ? "border-rose-500 bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300"
                    : "border-gray-200 dark:border-slate-700 bg-gray-50/70 dark:bg-[#1c2536] text-gray-700 dark:text-slate-300 hover:border-gray-300 dark:hover:border-slate-600"
                }`}
              >
                {isJa ? "サイト全般・不具合・ご要望" : "General Inquiry / Feedback / Bug Report"}
              </button>
              <button
                type="button"
                onClick={() => setCategory("copyright")}
                className={`min-h-[48px] rounded-xl border px-4 py-3 text-left text-xs font-bold transition-all ${
                  category === "copyright"
                    ? "border-amber-500 bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300"
                    : "border-gray-200 dark:border-slate-700 bg-gray-50/70 dark:bg-[#1c2536] text-gray-700 dark:text-slate-300 hover:border-gray-300 dark:hover:border-slate-600"
                }`}
              >
                {isJa ? "権利者様：著作権・画像の削除/修正" : "Copyright / Image Takedown Request"}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Name */}
            <div className="space-y-1.5">
              <label htmlFor="contact-name" className="block text-xs font-bold text-gray-800 dark:text-slate-200">
                {isJa ? "お名前 / 法人・団体名" : "Name / Organization"} <span className="text-rose-500">*</span>
              </label>
              <input
                id="contact-name"
                type="text"
                required
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={isJa ? "例: 山田 太郎 / 株式会社〇〇" : "e.g. Jane Doe / Studio Name"}
                className="w-full min-h-[44px] rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-[#1c2536] px-3.5 py-2.5 text-base sm:text-sm text-gray-900 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-400 outline-none focus:border-rose-400 focus:bg-white dark:focus:bg-[#141b29] focus:ring-2 focus:ring-rose-500/15"
              />
            </div>

            {/* Email */}
            <div className="space-y-1.5">
              <label htmlFor="contact-email" className="block text-xs font-bold text-gray-800 dark:text-slate-200">
                {isJa ? "返信先メールアドレス" : "Email Address"} <span className="text-rose-500">*</span>
              </label>
              <input
                id="contact-email"
                type="email"
                required
                maxLength={200}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full min-h-[44px] rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-[#1c2536] px-3.5 py-2.5 text-base sm:text-sm text-gray-900 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-400 outline-none focus:border-rose-400 focus:bg-white dark:focus:bg-[#141b29] focus:ring-2 focus:ring-rose-500/15"
              />
            </div>
          </div>

          {/* Target URL / Work Title */}
          <div className="space-y-1.5">
            <label htmlFor="contact-target" className="block text-xs font-bold text-gray-800 dark:text-slate-200">
              {isJa
                ? "対象ページURL または 作品名（任意・権利者連絡時はご記入ください）"
                : "Target Page URL or Anime Title (Optional, recommended for rights requests)"}
            </label>
            <input
              id="contact-target"
              type="text"
              maxLength={500}
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              placeholder={isJa ? "例: https://.../anime/154587 または作品タイトル" : "e.g. https://.../anime/154587 or Anime Title"}
              className="w-full min-h-[44px] rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-[#1c2536] px-3.5 py-2.5 text-base sm:text-sm text-gray-900 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-400 outline-none focus:border-rose-400 focus:bg-white dark:focus:bg-[#141b29] focus:ring-2 focus:ring-rose-500/15"
            />
          </div>

          {/* Message */}
          <div className="space-y-1.5">
            <label htmlFor="contact-message" className="block text-xs font-bold text-gray-800 dark:text-slate-200">
              {isJa ? "お問い合わせ内容（10文字以上）" : "Message (min 10 characters)"} <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="contact-message"
              required
              minLength={10}
              maxLength={3000}
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={
                category === "copyright"
                  ? (isJa
                      ? "権利関係の確認情報、該当箇所、ご希望の対応（画像削除・表記修正等）をご記入ください。"
                      : "Please provide verification details, affected content, and the action requested (e.g., removal or correction).")
                  : (isJa
                      ? "お問い合わせ内容をご記入ください。"
                      : "Please enter your inquiry or feedback.")
              }
              className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-[#1c2536] px-3.5 py-2.5 text-base sm:text-sm text-gray-900 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-400 outline-none focus:border-rose-400 focus:bg-white dark:focus:bg-[#141b29] focus:ring-2 focus:ring-rose-500/15"
            />
          </div>

          {/* Consent */}
          <div className="flex items-start space-x-2.5 pt-1">
            <input
              id="contact-consent"
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-0.5 h-5 w-5 rounded border-gray-300 dark:border-slate-600 text-rose-500 focus:ring-rose-500 shrink-0"
            />
            <label htmlFor="contact-consent" className="text-xs text-gray-600 dark:text-slate-300 leading-relaxed">
              <button
                type="button"
                onClick={() => navigate("privacy")}
                className="text-rose-600 dark:text-rose-400 font-semibold hover:underline"
              >
                {isJa ? "プライバシーポリシー" : "Privacy Policy"}
              </button>
              {isJa
                ? " に同意のうえ、入力内容を送信します。"
                : " — I agree to the handling of my submitted information in accordance with the Privacy Policy."}
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full sm:w-auto min-h-[48px] items-center justify-center space-x-2 rounded-xl bg-rose-500 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-rose-600 disabled:opacity-60 transition-colors"
            id="contact-submit-btn"
          >
            <Send className="h-4 w-4" />
            <span>{submitting ? (isJa ? "送信中..." : "Sending...") : (isJa ? "上記の内容で送信する" : "Send Message")}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
