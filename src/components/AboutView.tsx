import React from "react";
import { Sparkles, Compass, ShieldCheck, Building2, Tv, ArrowLeft, ArrowRight } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { SITE_CONFIG } from "../config/siteConfig";

interface AboutViewProps {
  setView: (view: string) => void;
}

export default function AboutView({ setView }: AboutViewProps) {
  const { lang } = useLanguage();
  const isJa = lang === "ja";

  const navigate = (view: string) => {
    setView(view);
    window.scrollTo({ top: 0, behavior: "smooth" });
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

      {/* Hero Header */}
      <div className="rounded-3xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-[#141b29] p-5 sm:p-10 shadow-sm space-y-4">
        <div className="inline-flex items-center space-x-2 rounded-full bg-violet-50 dark:bg-violet-500/15 border border-violet-200/70 dark:border-violet-500/30 px-3 py-1 text-xs font-bold text-violet-700 dark:text-violet-300">
          <Sparkles className="h-3.5 w-3.5" />
          <span>ABOUT THIS SITE</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 dark:text-white tracking-tight">
          {isJa ? "運営者情報・当サイトについて" : "About Us & Site Policy"}
        </h1>
        <p className="text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
          {isJa
            ? "「AIアニメ診断（Anime Diagnose）」は、膨大なアニメ作品の中から「今の自分の感性や気分に本当に合う一作」と出会うためのAI診断・作品発見プラットフォームです。"
            : "AI Anime Match (Anime Diagnose) is an AI-powered anime discovery and personality matching platform designed to help viewers find series that truly resonate with their current mood and storytelling preferences."}
        </p>
      </div>

      {/* Purpose */}
      <section className="rounded-3xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-[#141b29] p-5 sm:p-8 shadow-sm space-y-3">
        <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white flex items-center space-x-2">
          <Compass className="h-5 w-5 text-rose-500 shrink-0" />
          <span>{isJa ? "1. アニメ診断の目的" : "1. Purpose of AI Anime Match"}</span>
        </h2>
        <p className="text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
          {isJa
            ? "動画配信サービスの普及により数多くの名作や話題作をいつでも視聴できるようになった一方で、「作品数が多すぎて何から観ればよいか分からない」「ジャンル検索だけでは自分の好みに合う作品に出会いにくい」という悩みも増えています。当サイトは、ストーリーのテンポ・世界観・感情の揺れ動きといった感性軸の質問から嗜好を分析し、納得できる推薦理由とともに作品を提案することを目指しています。"
            : "With thousands of anime titles available across streaming platforms, choosing what to watch next can feel overwhelming. Simple genre filters rarely capture pacing, atmosphere, or emotional depth. Our goal is to analyze your storytelling preferences through 15 intuitive questions and provide thoughtful recommendations paired with clear explanations."}
        </p>
      </section>

      {/* What the Site Provides */}
      <section className="rounded-3xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-[#141b29] p-5 sm:p-8 shadow-sm space-y-4">
        <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white flex items-center space-x-2">
          <Tv className="h-5 w-5 text-violet-500 shrink-0" />
          <span>{isJa ? "2. 当サイトが提供する主な機能" : "2. What We Provide"}</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="rounded-2xl bg-gray-50 dark:bg-[#1c2536] border border-gray-200/70 dark:border-slate-700/70 p-4 space-y-1.5">
            <h3 className="font-bold text-gray-900 dark:text-white">{isJa ? "15問のAIアニメ性格診断" : "15-Question AI Taste Diagnosis"}</h3>
            <p className="text-xs text-gray-600 dark:text-slate-300 leading-relaxed">
              {isJa
                ? "Google Gemini AIと独自スコアリングエンジンにより、あなたのアニメ性格タイプとおすすめ作品・推薦理由を生成します。"
                : "Combines Google Gemini AI and structured scoring to reveal your anime personality type and curated recommendations."}
            </p>
          </div>
          <div className="rounded-2xl bg-gray-50 dark:bg-[#1c2536] border border-gray-200/70 dark:border-slate-700/70 p-4 space-y-1.5">
            <h3 className="font-bold text-gray-900 dark:text-white">{isJa ? "AniList連動データベース検索" : "Live AniList Catalog Search"}</h3>
            <p className="text-xs text-gray-600 dark:text-slate-300 leading-relaxed">
              {isJa
                ? "タイトル・ジャンル・放送年・評価順で作品を検索でき、作品概要・話数・スコア等の基本情報を一覧できます。"
                : "Search anime by keyword, genre, release year, and rating with real-time metadata from AniList."}
            </p>
          </div>
          <div className="rounded-2xl bg-gray-50 dark:bg-[#1c2536] border border-gray-200/70 dark:border-slate-700/70 p-4 space-y-1.5">
            <h3 className="font-bold text-gray-900 dark:text-white">{isJa ? "マイページ（ブラウザ保存）" : "Personal My Page (Local Storage)"}</h3>
            <p className="text-xs text-gray-600 dark:text-slate-300 leading-relaxed">
              {isJa
                ? "ログイン不要で、お気に入り作品や診断履歴、好みジャンルの可視化グラフをブラウザ内に安全に保存できます。"
                : "Save favorites, review past diagnosis results, and explore your genre breakdown locally without creating an account."}
            </p>
          </div>
          <div className="rounded-2xl bg-gray-50 dark:bg-[#1c2536] border border-gray-200/70 dark:border-slate-700/70 p-4 space-y-1.5">
            <h3 className="font-bold text-gray-900 dark:text-white">{isJa ? "配信サービス視聴ガイド" : "Official Streaming Guidance"}</h3>
            <p className="text-xs text-gray-600 dark:text-slate-300 leading-relaxed">
              {isJa
                ? "作品詳細ページからU-NEXTやDMM TVなどの主要な公式動画配信サービスへスムーズにアクセスできます。"
                : "Quick access from anime detail pages to major official streaming platforms such as U-NEXT and DMM TV."}
            </p>
          </div>
        </div>
      </section>

      {/* Operator Info */}
      <section className="rounded-3xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-[#141b29] p-5 sm:p-8 shadow-sm space-y-4">
        <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white flex items-center space-x-2">
          <Building2 className="h-5 w-5 text-sky-500 shrink-0" />
          <span>{isJa ? "3. 運営者情報" : "3. Operator Information"}</span>
        </h2>
        <div className="overflow-hidden rounded-2xl border border-gray-200/80 dark:border-slate-800">
          <dl className="divide-y divide-gray-200/70 dark:divide-slate-800 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-4 bg-gray-50/70 dark:bg-[#1c2536]/70">
              <dt className="font-bold text-gray-800 dark:text-slate-200">{isJa ? "サイト名" : "Site Name"}</dt>
              <dd className="sm:col-span-2 text-gray-600 dark:text-slate-300">
                {isJa ? "AIアニメ診断（Anime Diagnose）" : "AI Anime Match (Anime Diagnose)"}
              </dd>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-4">
              <dt className="font-bold text-gray-800 dark:text-slate-200">{isJa ? "運営者" : "Operator"}</dt>
              <dd className="sm:col-span-2 text-gray-600 dark:text-slate-300">
                {SITE_CONFIG.operatorName
                  ? SITE_CONFIG.operatorName
                  : (isJa
                      ? "Anime Diagnose 運営チーム（個人運営）"
                      : "Anime Diagnose Editorial & Development Team")}
              </dd>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-4 bg-gray-50/70 dark:bg-[#1c2536]/70">
              <dt className="font-bold text-gray-800 dark:text-slate-200">{isJa ? "お問い合わせ窓口" : "Contact"}</dt>
              <dd className="sm:col-span-2 text-gray-600 dark:text-slate-300 space-y-1.5">
                {SITE_CONFIG.contactEmail && (
                  <p>
                    <a href={`mailto:${SITE_CONFIG.contactEmail}`} className="text-rose-500 dark:text-rose-400 font-semibold hover:underline break-all">
                      {SITE_CONFIG.contactEmail}
                    </a>
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => navigate("contact")}
                  className="text-rose-600 dark:text-rose-400 font-semibold hover:underline inline-flex items-center space-x-1 min-h-[36px]"
                >
                  <span>{isJa ? "お問い合わせページよりご連絡ください" : "Please reach us via the Contact page"}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Operating & Monetization Policy */}
      <section className="rounded-3xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-[#141b29] p-5 sm:p-8 shadow-sm space-y-3">
        <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white flex items-center space-x-2">
          <ShieldCheck className="h-5 w-5 text-emerald-500 shrink-0" />
          <span>{isJa ? "4. 広告・アフィリエイトによる運営方針と権利表記" : "4. Editorial Independence, Advertising & Copyright Policy"}</span>
        </h2>
        <p className="text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
          {isJa
            ? "当サイトは基本無料でご利用いただけます。安定したサービス維持およびサーバー・API利用コストに充てるため、動画配信サービス等のアフィリエイト広告プログラムへの参加や、将来的なディスプレイ広告の導入を予定・実施しております。"
            : "This Site is free for all users. To support ongoing hosting and API infrastructure costs, this Site uses affiliate links for streaming platforms and may introduce display advertising in the future."}
        </p>
        <p className="text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
          {isJa
            ? "ただし、広告掲載や提携の有無によってAI診断結果やおすすめ作品の選定ロジックが歪められることはありません。また、当サイトは掲載作品の著作権・知的財産権を尊重しており、権利所有者様からの削除・修正のご要望には迅速に対応いたします。"
            : "Commercial partnerships never alter our AI recommendation logic or quiz scoring. We strictly respect intellectual property rights and act promptly on any takedown or correction requests from copyright holders."}
        </p>
        <div className="pt-2 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => navigate("privacy")}
            className="inline-flex items-center justify-center space-x-1.5 min-h-[44px] rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-bold text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors"
          >
            <span>{isJa ? "プライバシーポリシーを見る" : "View Privacy Policy"}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => navigate("contact")}
            className="inline-flex items-center justify-center space-x-1.5 min-h-[44px] rounded-xl bg-rose-500 px-4 py-2 text-xs font-bold text-white hover:bg-rose-600 transition-colors"
          >
            <span>{isJa ? "お問い合わせ・権利者窓口へ" : "Contact & Rights Desk"}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>
    </div>
  );
}
