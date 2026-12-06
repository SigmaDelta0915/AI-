import React from "react";
import { Shield, Database, Cookie, BarChart3, Megaphone, Lock, Mail, ArrowLeft, ArrowRight } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { SITE_CONFIG } from "../config/siteConfig";

interface PrivacyPolicyViewProps {
  setView: (view: string) => void;
}

export default function PrivacyPolicyView({ setView }: PrivacyPolicyViewProps) {
  const { lang } = useLanguage();
  const isJa = lang === "ja";

  const navigate = (view: string) => {
    setView(view);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="mx-auto max-w-4xl px-3 sm:px-4 py-6 sm:py-10 space-y-6 sm:space-y-8 font-sans">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate("home")}
          className="inline-flex items-center space-x-1.5 min-h-[40px] px-1 text-xs font-semibold text-gray-600 dark:text-slate-300 hover:text-gray-950 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{isJa ? "トップページへ戻る" : "Back to Home"}</span>
        </button>
        <span className="text-xs text-gray-500 dark:text-slate-400">
          {isJa ? "最終改定日: 2026年12月" : "Last Updated: December 2026"}
        </span>
      </div>

      {/* Header */}
      <div className="rounded-3xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-[#141b29] p-5 sm:p-10 shadow-sm space-y-4">
        <div className="inline-flex items-center space-x-2 rounded-full bg-rose-50 dark:bg-rose-500/15 border border-rose-200/70 dark:border-rose-500/30 px-3 py-1 text-xs font-bold text-rose-600 dark:text-rose-300">
          <Shield className="h-3.5 w-3.5" />
          <span>PRIVACY POLICY</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 dark:text-white tracking-tight">
          {isJa ? "プライバシーポリシー" : "Privacy Policy"}
        </h1>
        <p className="text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
          {isJa
            ? "当サイト（AIアニメ診断 / Anime Diagnose、以下「当サイト」）は、ユーザーのプライバシーを尊重し、個人情報の保護および透明性の高いデータ取り扱いに努めます。本ポリシーでは、当サイトで取り扱う情報、ブラウザ保存領域（LocalStorage）およびCookie、広告・解析ツールの利用状況について説明します。"
            : "AI Anime Match (Anime Diagnose, hereinafter 'this Site') respects your privacy and is committed to transparent data handling. This Privacy Policy explains what information is processed, how browser LocalStorage and Cookies are used, and the current status of analytics and advertising tools."}
        </p>
      </div>

      {/* Policy Sections */}
      <div className="space-y-5 sm:space-y-6">
        {/* 1. Information Collected */}
        <section className="rounded-3xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-[#141b29] p-5 sm:p-8 shadow-sm space-y-3">
          <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white flex items-center space-x-2">
            <Database className="h-5 w-5 text-rose-500 shrink-0" />
            <span>{isJa ? "1. 取得・処理する情報と利用目的" : "1. Information Processed & Purpose of Use"}</span>
          </h2>
          <ul className="space-y-2.5 text-sm text-gray-600 dark:text-slate-300 leading-relaxed list-disc pl-5">
            <li>
              <strong className="text-gray-900 dark:text-white">{isJa ? "診断回答および検索入力データ：" : "Diagnosis Answers & Search Queries: "}</strong>
              {isJa
                ? "AI診断における15問の回答内容や作品検索キーワードは、診断結果の生成（Google Gemini APIまたはルールベースエンジン）およびアニメ作品データの取得（AniList GraphQL API等）のためにのみ利用されます。当サイトのサーバーデータベースに個人のアカウント情報として恒久保存することはありません。"
                : "Your answers to the 15-question assessment and search keywords are processed solely to generate personalized anime recommendations (via Google Gemini API or our rule-based fallback engine) and retrieve catalog metadata (via AniList GraphQL API). They are not stored as personal user profiles on a server database."}
            </li>
            <li>
              <strong className="text-gray-900 dark:text-white">{isJa ? "お問い合わせフォームからの送信情報：" : "Contact Form Submissions: "}</strong>
              {isJa
                ? "お問い合わせページから送信されたお名前、メールアドレス、対象URL、お問い合わせ内容は、権利者様からのご連絡対応やご質問への回答・確認のためにのみ利用します。"
                : "Information submitted through the Contact page (name, email address, target URL, and message) is used exclusively to respond to inquiries, investigate issues, or handle rights-holder requests."}
            </li>
            <li>
              <strong className="text-gray-900 dark:text-white">{isJa ? "アクセスログ情報：" : "Technical Server Logs: "}</strong>
              {isJa
                ? "システム運用およびセキュリティ維持の観点から、標準的なHTTPリクエスト情報（アクセス日時、リクエスト経路等）が一時的に処理される場合がありますが、個人の特定を目的とした利用は行いません。"
                : "Standard HTTP request metadata may be transiently processed for system stability and security, without attempting to personally identify visitors."}
            </li>
          </ul>
        </section>

        {/* 2. LocalStorage */}
        <section className="rounded-3xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-[#141b29] p-5 sm:p-8 shadow-sm space-y-3">
          <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white flex items-center space-x-2">
            <Database className="h-5 w-5 text-violet-500 shrink-0" />
            <span>{isJa ? "2. LocalStorage（ブラウザ保存領域）の利用について" : "2. Use of Browser LocalStorage"}</span>
          </h2>
          <p className="text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
            {isJa
              ? "当サイトでは、会員登録なしで利便性を提供するため、お使いのブラウザのLocalStorageに以下の設定および履歴データを保存します。これらのデータはユーザーの端末内にのみ保存され、外部サーバーへ自動送信されません。"
              : "To provide a seamless experience without requiring user registration, this Site stores preferences and personal history locally in your browser's LocalStorage. This data stays on your device."}
          </p>
          <div className="rounded-2xl bg-gray-50 dark:bg-[#1c2536] border border-gray-200/70 dark:border-slate-700/70 p-4 text-xs text-gray-700 dark:text-slate-200 space-y-1.5">
            <p><code className="font-mono font-bold text-gray-900 dark:text-rose-300 break-all">anime_diagnose_favs</code> — {isJa ? "お気に入り登録したアニメID一覧" : "Saved favorite anime IDs"}</p>
            <p><code className="font-mono font-bold text-gray-900 dark:text-rose-300 break-all">anime_diagnose_history</code> — {isJa ? "過去のAI診断結果履歴" : "Past AI diagnosis results history"}</p>
            <p><code className="font-mono font-bold text-gray-900 dark:text-rose-300 break-all">app_lang</code> — {isJa ? "表示言語設定（日本語 / 英語）" : "Display language preference (ja / en)"}</p>
            <p><code className="font-mono font-bold text-gray-900 dark:text-rose-300 break-all">anime_diagnose_theme</code> — {isJa ? "ライト / ダークモードの表示設定" : "Light / Dark mode theme preference"}</p>
            <p><code className="font-mono font-bold text-gray-900 dark:text-rose-300 break-all">anime_diagnose_notices</code> / <code className="font-mono font-bold text-gray-900 dark:text-rose-300 break-all">anime_diagnose_ads</code> — {isJa ? "サイト内お知らせおよび配信ガイド表示用設定" : "Site notice and streaming guide configuration"}</p>
          </div>
          <p className="text-xs text-gray-500 dark:text-slate-400">
            {isJa
              ? "※マイページの履歴削除ボタン、またはブラウザの設定からいつでもLocalStorageのデータを削除できます。"
              : "Note: You can clear diagnosis history anytime from My Page or remove all stored items via your browser settings."}
          </p>
        </section>

        {/* 3. Cookies */}
        <section className="rounded-3xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-[#141b29] p-5 sm:p-8 shadow-sm space-y-3">
          <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white flex items-center space-x-2">
            <Cookie className="h-5 w-5 text-amber-500 shrink-0" />
            <span>{isJa ? "3. Cookie（クッキー）の利用について" : "3. Use of Cookies"}</span>
          </h2>
          <p className="text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
            {isJa
              ? "現在、当サイト独自のトラッキング用Cookieや広告配信用Cookieは発行しておりません。ただし、当サイトから外部の動画配信サービスやリンク先サイトへ遷移した場合、遷移先サービス側の規定に基づきCookieが利用されることがあります。また、将来的に広告配信やアクセス解析を導入する際にはCookieを使用する場合があります。ユーザーはブラウザの設定によりCookieの受け取りを拒否・削除することができます。"
              : "Currently, this Site does not issue first-party tracking or advertising cookies. However, when you navigate to external streaming platforms or third-party links, those third-party sites may set cookies under their own policies. Cookies may also be used if analytics or advertising services are introduced in the future. You may disable cookies anytime in your browser settings."}
          </p>
        </section>

        {/* 4. Access Analytics */}
        <section className="rounded-3xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-[#141b29] p-5 sm:p-8 shadow-sm space-y-3">
          <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white flex items-center space-x-2">
            <BarChart3 className="h-5 w-5 text-sky-500 shrink-0" />
            <span>{isJa ? "4. アクセス解析ツールの利用状況" : "4. Web Analytics Status"}</span>
          </h2>
          <p className="text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
            {isJa
              ? "現時点において、当サイトはGoogle Analytics等の第三者アクセス解析ツールを導入しておりません。今後、サイト改善や利用傾向把握のためにアクセス解析ツールを導入する場合は、導入前に本プライバシーポリシーを改定し、ツール名・収集される情報・オプトアウト方法を明記します。"
              : "At this time, this Site has NOT installed Google Analytics or any other third-party web analytics service. If we introduce an analytics tool in the future to improve service quality, we will update this Privacy Policy beforehand with details on collected data and opt-out instructions."}
          </p>
        </section>

        {/* 5. Affiliate Ads & Future AdSense */}
        <section className="rounded-3xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-[#141b29] p-5 sm:p-8 shadow-sm space-y-4">
          <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white flex items-center space-x-2">
            <Megaphone className="h-5 w-5 text-rose-500 shrink-0" />
            <span>{isJa ? "5. アフィリエイト広告およびGoogle AdSenseについて" : "5. Affiliate Programs & Future Google AdSense"}</span>
          </h2>
          <div className="space-y-3 text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
            <div>
              <h3 className="font-bold text-gray-900 dark:text-white mb-1">
                {isJa ? "（1）動画配信サービス等のアフィリエイトプログラムについて" : "(1) Streaming Platform Affiliate Links"}
              </h3>
              <p>
                {isJa
                  ? "当サイトでは、DMM TV、U-NEXT、dアニメストア等の各種動画配信サービスへの案内リンクを掲載しており、アフィリエイト広告プログラム（成果報酬型広告）を利用する場合があります。ユーザーが紹介リンクを経由してサービスに登録・利用された際、当サイトが紹介料を受け取ることがありますが、追加費用はユーザーに一切発生しません。なお、AI診断の推薦アルゴリズムは広告の有無に左右されず、ユーザーの回答嗜好に基づき中立的に選定されます。"
                  : "This Site displays referral links to official streaming platforms (such as DMM TV, U-NEXT, and dAnime Store) and may participate in affiliate advertising programs. If you sign up through a link, this Site may earn a referral commission at no extra cost to you. Our AI recommendation engine operates independently and selects titles strictly based on your quiz responses."}
              </p>
            </div>
            <div>
              <h3 className="font-bold text-gray-900 dark:text-white mb-1">
                {isJa ? "（2）Google AdSenseの導入予定について" : "(2) Future Google AdSense Integration"}
              </h3>
              <p>
                {isJa
                  ? "現時点では、当サイトにGoogle AdSense広告は導入されていません。将来的にGoogle AdSense等の第三者配信広告サービスを導入する場合、広告配信事業者はユーザーの興味に応じた広告を表示するためCookieを使用することがあります。導入時には、Cookieを無効にする設定方法およびGoogleポリシーと規約に関する案内を本ポリシーへ明記いたします。"
                  : "Google AdSense is NOT currently active on this Site. If we introduce Google AdSense or similar third-party ad networks in the future, ad providers may use cookies to serve relevant advertisements based on prior visits. Upon activation, we will update this section with direct opt-out instructions and Google's advertising policy links."}
              </p>
            </div>
          </div>
        </section>

        {/* 6. Personal Data Handling */}
        <section className="rounded-3xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-[#141b29] p-5 sm:p-8 shadow-sm space-y-3">
          <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white flex items-center space-x-2">
            <Lock className="h-5 w-5 text-emerald-500 shrink-0" />
            <span>{isJa ? "6. 個人情報の管理・第三者提供・外部API連携" : "6. Personal Data Protection & External APIs"}</span>
          </h2>
          <p className="text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
            {isJa
              ? "お問い合わせ等によりお預かりした個人情報は、法令に基づく場合またはご本人の同意がある場合を除き、第三者へ開示・提供いたしません。また、不正アクセスや漏洩を防止するため適切な管理に努めます。なお、診断機能の実現にあたり、匿名化された回答テキストはGoogle社のGemini APIへ、作品検索のクエリはAniList APIへ送信されます。"
              : "Personal information submitted through inquiries will not be disclosed or sold to third parties except as required by law or with your explicit consent. Please note that anonymized quiz answers may be sent to Google Gemini API for personality analysis, and anime search queries are sent to the public AniList API."}
          </p>
        </section>

        {/* 7. Contact */}
        <section className="rounded-3xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-[#141b29] p-5 sm:p-8 shadow-sm space-y-4">
          <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white flex items-center space-x-2">
            <Mail className="h-5 w-5 text-rose-500 shrink-0" />
            <span>{isJa ? "7. お問い合わせ窓口" : "7. Contact Information"}</span>
          </h2>
          <p className="text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
            {isJa
              ? "本プライバシーポリシー、個人情報の取り扱い、または著作権・掲載画像に関するお問い合わせは、お問い合わせページよりご連絡ください。"
              : "For questions regarding this Privacy Policy, data handling, or copyright/image takedown requests, please reach out through our Contact page."}
          </p>
          {SITE_CONFIG.contactEmail && (
            <p className="text-sm text-gray-700 dark:text-slate-200">
              {isJa ? "連絡先メールアドレス: " : "Contact Email: "}
              <a href={`mailto:${SITE_CONFIG.contactEmail}`} className="text-rose-500 dark:text-rose-400 font-semibold hover:underline break-all">
                {SITE_CONFIG.contactEmail}
              </a>
            </p>
          )}
          <div>
            <button
              type="button"
              onClick={() => navigate("contact")}
              className="inline-flex items-center justify-center space-x-2 min-h-[44px] rounded-xl bg-rose-500 px-5 py-2.5 text-xs font-bold text-white hover:bg-rose-600 transition-colors shadow-sm"
            >
              <span>{isJa ? "お問い合わせページへ" : "Go to Contact Page"}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
