import React, { useState, useEffect } from "react";
import { ArrowLeft, Star, Heart, ExternalLink, ShieldCheck, Tv, Info, Sparkles, Share2, Search, CheckCircle2, Award, Zap, Building2, Flame } from "lucide-react";
import { AnimeMedia } from "../types";
import { AnimeCardImage } from "./AnimeCardImage";
import { getAnimeDetail } from "../services/animeService";
import { FALLBACK_POPULAR_ANIME, translateGenreToJapanese } from "../data/fallbackAnime";
import { useLanguage } from "../context/LanguageContext";

interface DetailViewProps {
  animeId: number | null;
  setView: (view: string) => void;
  favorites: number[];
  toggleFavorite: (id: number) => void;
}

export default function DetailView({ animeId, setView, favorites, toggleFavorite }: DetailViewProps) {
  const { lang } = useLanguage();
  const [anime, setAnime] = useState<AnimeMedia | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"overview" | "details" | "streaming">("overview");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!animeId) return;

    async function loadAnimeDetails() {
      setLoading(true);
      try {
        const data = await getAnimeDetail(animeId, lang);
        setAnime(data);
      } catch (error) {
        console.error("Failed to load anime details:", error);
      } finally {
        setLoading(false);
      }
    }

    loadAnimeDetails();
  }, [animeId, lang]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-24 text-center space-y-4">
        <div className="mx-auto h-12 w-12 rounded-full border-4 border-rose-500 border-t-transparent animate-spin"></div>
        <p className="text-sm text-gray-500 dark:text-slate-400 font-medium">{lang === "ja" ? "作品データを高画質で読み込み中..." : "Loading anime media data..."}</p>
      </div>
    );
  }

  if (!anime) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-24 text-center space-y-4">
        <p className="text-gray-600 dark:text-slate-300">{lang === "ja" ? "作品情報が見つかりませんでした。" : "Anime details not found."}</p>
        <button
          type="button"
          onClick={() => setView("home")}
          className="inline-flex items-center justify-center min-h-[44px] px-6 py-2 bg-gray-900 dark:bg-rose-500 text-white rounded-xl text-sm font-semibold hover:bg-gray-800 dark:hover:bg-rose-600 transition-colors"
        >
          {lang === "ja" ? "ホームに戻る" : "Back to Home"}
        </button>
      </div>
    );
  }

  const mainTitle = (lang === "en" ? anime.title?.english || anime.title?.userPreferred : anime.title?.native || anime.title?.userPreferred) || anime.title?.english || anime.title?.romaji || "Untitled";
  const subTitle = anime.title?.english && anime.title.english !== mainTitle ? anime.title.english : anime.title?.romaji;
  const isFav = favorites.includes(anime.id);
  const ratingNum = anime.averageScore ? anime.averageScore / 10 : 8.5;
  const rating = ratingNum.toFixed(1);

  const rawDesc = anime.description || "";
  const hasJapaneseInDesc = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]/.test(rawDesc);
  let cleanDescription = rawDesc.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]*>/g, "").trim();

  if (lang === "ja" && (!cleanDescription || !hasJapaneseInDesc)) {
    const knownFallback = FALLBACK_POPULAR_ANIME.find(
      f => f.id === anime.id || 
           (mainTitle && f.title.native && (mainTitle.includes(f.title.native) || f.title.native.includes(mainTitle))) ||
           (subTitle && f.title.english && subTitle.toLowerCase().includes(f.title.english.toLowerCase()))
    );
    if (knownFallback && knownFallback.description) {
      cleanDescription = knownFallback.description;
    } else {
      const genreText = anime.genres && anime.genres.length > 0 
        ? anime.genres.map(g => translateGenreToJapanese(g)).slice(0, 3).join("・") 
        : "ファンタジー・ドラマ";
      cleanDescription = `【ストーリー概要】\n『${mainTitle}』は、${genreText}を中心に奥深い世界観と緻密な人間ドラマが繰り広げられる話題の人気アニメ作品です。\n\n魅力あるキャラクターたちの葛藤や成長が丁寧に描かれており、物語が進むにつれて驚きの展開と胸を打つエピソードが満載です。\n\n【作品のみどころ・特徴】\n・高クオリティな映像美と印象的なサウンドトラック\n・個性的で深みのあるキャラクター同士の掛け合い\n・アニメ診断の利用者から絶大な支持を集める名作ストーリー`;
    }
  }

  let storyPart = cleanDescription;
  let highlightPart = "";

  if (cleanDescription.includes("【作品のみどころ・特徴】")) {
    const parts = cleanDescription.split("【作品のみどころ・特徴】");
    storyPart = parts[0].replace("【ストーリー概要】", "").trim();
    highlightPart = parts[1].trim();
  } else if (cleanDescription.includes("【ストーリー概要】")) {
    storyPart = cleanDescription.replace("【ストーリー概要】", "").trim();
  }

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const affiliates = [
    {
      name: "U-NEXT",
      description: lang === "ja" 
        ? "31日間無料トライアル実施中！27万本以上が見放題。アニメ配信数も業界トップクラス。無料登録時に600円分のポイントが貰えて、最新作のレンタルにも使えます！"
        : "31-day free trial! Over 270,000 videos available for streaming with top-class anime collection.",
      cta: lang === "ja" ? "U-NEXTで31日間無料体験" : "Start 31-Day Free Trial on U-NEXT",
      color: "bg-sky-600 hover:bg-sky-700 shadow-sky-600/20",
      officialLink: `https://www.video.unext.jp/search?query=${encodeURIComponent(mainTitle)}`,
      badge: lang === "ja" ? "おすすめNo.1" : "Top Pick"
    },
    {
      name: "DMM TV",
      description: lang === "ja"
        ? "月額550円で19万本以上が見放題！新規登録なら30日間無料＆最大3ヶ月間550pt付与。アニメ最速先行配信が非常に多くコスパ最高のサービス。"
        : "Unlimited streaming for ¥550/month with 30 days free for new subscribers.",
      cta: lang === "ja" ? "DMM TVで30日間無料体験" : "Start 30-Day Free Trial on DMM TV",
      color: "bg-rose-600 hover:bg-rose-700 shadow-rose-600/20",
      officialLink: `https://tv.dmm.com/vod/search/?keyword=${encodeURIComponent(mainTitle)}`,
      badge: lang === "ja" ? "コスパ最強" : "Best Value"
    },
    {
      name: "dアニメストア",
      description: lang === "ja"
        ? "アニメ専門配信サービスNo.1！月額550円で5,700作品以上のアニメが見放題。懐かしの名作から今期の地上波同時配信まで網羅。"
        : "Japan's #1 specialized anime streaming service with over 5,700 titles.",
      cta: lang === "ja" ? "dアニメストアで今すぐ見る" : "Watch on dAnime Store",
      color: "bg-amber-600 hover:bg-amber-700 shadow-amber-600/20",
      officialLink: `https://animestore.docomo.ne.jp/animestore/srch?searchKey=${encodeURIComponent(mainTitle)}`,
      badge: lang === "ja" ? "作品数No.1" : "Largest Selection"
    },
    {
      name: "ABEMA Premium",
      description: lang === "ja"
        ? "プレミアムプラン（月額960円）で新作アニメの地上波最速配信や限定コンテンツ、見逃し配信が広告なしですべて見放題に。"
        : "Ad-free streaming of latest TV anime broadcasts and exclusive titles.",
      cta: lang === "ja" ? "ABEMAで配信チェック" : "Check Streams on ABEMA",
      color: "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20",
      officialLink: `https://abema.tv/search?q=${encodeURIComponent(mainTitle)}`,
      badge: lang === "ja" ? "地上波同時" : "Simulcast"
    },
    {
      name: "Amazon Prime Video",
      description: lang === "ja"
        ? "月額600円のプライム会員特典で追加料金なしで見放題！プライム配送特典などもコミコミで非常にお得です。"
        : "Watch included with Amazon Prime membership along with fast shipping benefits.",
      cta: lang === "ja" ? "Amazonプライムで検索" : "Search on Prime Video",
      color: "bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 dark:hover:bg-slate-600 shadow-slate-800/20",
      officialLink: `https://www.amazon.co.jp/s?k=${encodeURIComponent(mainTitle + " アニメ")}&i=instant-video`,
      badge: lang === "ja" ? "プライム特典" : "Prime Perk"
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-3 sm:px-4 py-6 sm:py-8 space-y-6 sm:space-y-8 font-sans">
      
      {/* Back Button & Top Action */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setView("home")}
          className="flex items-center space-x-1.5 min-h-[42px] px-2 text-xs sm:text-sm font-semibold text-gray-600 dark:text-slate-300 hover:text-gray-950 dark:hover:text-white transition-colors"
          id="detail-back-btn"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{lang === "ja" ? "作品一覧へ戻る" : "Back to Anime List"}</span>
        </button>

        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center space-x-1.5 min-h-[40px] px-3.5 py-1.5 rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-200 text-xs font-bold transition-all border border-gray-200/70 dark:border-slate-700"
        >
          {copied ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> : <Share2 className="h-3.5 w-3.5" />}
          <span>{copied ? (lang === "ja" ? "リンクをコピーしました" : "Link Copied!") : (lang === "ja" ? "この作品を共有" : "Share This Anime")}</span>
        </button>
      </div>

      {/* Hero Header Card */}
      <div className="relative overflow-hidden rounded-3xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-[#141b29] shadow-xl">
        {/* Banner */}
        <div className="relative h-40 w-full bg-slate-900 overflow-hidden sm:h-64">
          {anime.bannerImage ? (
            <img
              src={anime.bannerImage}
              alt={mainTitle}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover opacity-65 scale-105 transition-transform duration-1000 hover:scale-100"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-r from-rose-600/35 via-purple-600/35 to-indigo-600/35"></div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-white via-white/30 to-transparent dark:from-[#141b29] dark:via-[#141b29]/40 dark:to-transparent"></div>
        </div>

        {/* Header Main Info */}
        <div className="relative z-10 px-4 pb-6 -mt-16 sm:-mt-20 sm:px-10 sm:pb-8 flex flex-col sm:flex-row gap-5 sm:gap-6 items-start">
          {/* Cover Art */}
          <div className="relative h-44 w-32 sm:h-60 sm:w-44 rounded-2xl overflow-hidden shadow-2xl border-4 border-white dark:border-[#141b29] bg-white dark:bg-[#141b29] shrink-0 self-center sm:self-auto group">
            <AnimeCardImage anime={anime} className="h-full w-full object-cover" />
          </div>

          {/* Titles & Badges */}
          <div className="flex-grow space-y-4 self-stretch flex flex-col justify-end pt-1 sm:pt-0 min-w-0">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-200/70 dark:border-rose-500/30">
                  <Flame className="h-3 w-3 mr-1" />
                  {lang === "ja" ? "注目アニメ" : "Featured Anime"}
                </span>
                {anime.startDate?.year && (
                  <span className="text-xs text-gray-500 dark:text-slate-400 font-semibold">{anime.startDate.year}{lang === "ja" ? "年作品" : ""}</span>
                )}
              </div>
              <h1 className="text-xl font-extrabold text-gray-950 dark:text-white sm:text-3xl tracking-tight leading-tight break-words">
                {mainTitle}
              </h1>
              {subTitle && (
                <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 font-medium mt-1 break-words">{subTitle}</p>
              )}
            </div>

            {/* Quick Metrics */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center space-x-1.5 rounded-xl bg-amber-50 dark:bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-800 dark:text-amber-300 border border-amber-200/60 dark:border-amber-500/30 shadow-sm">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400 shrink-0" />
                <span className="text-[11px] font-bold text-amber-900 dark:text-amber-200">{lang === "ja" ? "診断ユーザー満足度" : "User Rating"}</span>
                <span className="text-sm font-extrabold text-amber-800 dark:text-amber-300 ml-0.5">{rating}</span>
                <span className="text-[10px] text-amber-700/80 dark:text-amber-400/80 font-normal">/ 10</span>
              </div>

              {anime.studios?.nodes?.[0]?.name && (
                <div className="flex items-center space-x-1.5 rounded-xl bg-purple-50 dark:bg-purple-500/15 px-3 py-1.5 text-xs font-bold text-purple-700 dark:text-purple-300 border border-purple-200/70 dark:border-purple-500/30 shadow-sm">
                  <Building2 className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400 shrink-0" />
                  <span className="truncate max-w-[200px]">{anime.studios.nodes[0].name}</span>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
              <button
                type="button"
                onClick={() => toggleFavorite(anime.id)}
                className={`flex items-center justify-center space-x-2 min-h-[44px] px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md ${
                  isFav
                    ? "bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30"
                    : "bg-rose-600 text-white hover:bg-rose-700 shadow-rose-600/20 active:scale-95"
                }`}
                id={`detail-fav-toggle-${anime.id}`}
              >
                <Heart className={`h-4 w-4 ${isFav ? "fill-rose-500 text-rose-500" : ""}`} />
                <span>{isFav ? (lang === "ja" ? "お気に入り追加済み" : "In Favorites") : (lang === "ja" ? "お気に入りに追加" : "Add to Favorites")}</span>
              </button>

              <a
                href={`https://www.google.com/search?q=${encodeURIComponent(mainTitle + " anime")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center space-x-1.5 min-h-[44px] px-4 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-200 text-xs font-bold transition-colors"
              >
                <Search className="h-3.5 w-3.5 text-gray-500 dark:text-slate-400" />
                <span>{lang === "ja" ? "Googleで最新情報を検索" : "Search Info on Google"}</span>
                <ExternalLink className="h-3 w-3 text-gray-400 dark:text-slate-400" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex border-b border-gray-200 dark:border-slate-800 gap-1 sm:gap-2 overflow-x-auto scrollbar-none">
        <button
          type="button"
          onClick={() => setActiveTab("overview")}
          className={`flex items-center space-x-1.5 min-h-[44px] py-3 px-3.5 sm:px-6 text-xs sm:text-sm font-bold border-b-2 transition-all shrink-0 whitespace-nowrap ${
            activeTab === "overview"
              ? "border-rose-600 dark:border-rose-400 text-rose-600 dark:text-rose-300 bg-rose-50/70 dark:bg-rose-500/15 rounded-t-xl"
              : "border-transparent text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white"
          }`}
          id="tab-overview"
        >
          <Sparkles className="h-4 w-4 shrink-0" />
          <span>{lang === "ja" ? "概要・作品あらすじ" : "Synopsis & Overview"}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("details")}
          className={`flex items-center space-x-1.5 min-h-[44px] py-3 px-3.5 sm:px-6 text-xs sm:text-sm font-bold border-b-2 transition-all shrink-0 whitespace-nowrap ${
            activeTab === "details"
              ? "border-rose-600 dark:border-rose-400 text-rose-600 dark:text-rose-300 bg-rose-50/70 dark:bg-rose-500/15 rounded-t-xl"
              : "border-transparent text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white"
          }`}
          id="tab-details"
        >
          <Info className="h-4 w-4 shrink-0" />
          <span>{lang === "ja" ? "作品スペック・データ" : "Anime Details"}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("streaming")}
          className={`flex items-center space-x-1.5 min-h-[44px] py-3 px-3.5 sm:px-6 text-xs sm:text-sm font-bold border-b-2 transition-all shrink-0 whitespace-nowrap ${
            activeTab === "streaming"
              ? "border-rose-600 dark:border-rose-400 text-rose-600 dark:text-rose-300 bg-rose-50/70 dark:bg-rose-500/15 rounded-t-xl"
              : "border-transparent text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white"
          }`}
          id="tab-streaming"
        >
          <Tv className="h-4 w-4 shrink-0" />
          <span>{lang === "ja" ? "配信視聴サービス" : "Streaming Services"}</span>
        </button>
      </div>

      {/* Tab Panels */}
      <div className="min-h-[300px]">
        {/* OVERVIEW TAB */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-[#141b29] p-5 sm:p-8 shadow-md space-y-4">
              <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3 gap-2">
                <h3 className="text-base font-extrabold text-gray-900 dark:text-white flex items-center space-x-2">
                  <span className="h-2 w-2 rounded-full bg-rose-600 inline-block shrink-0"></span>
                  <span>{lang === "ja" ? "ストーリー概要・あらすじ" : "Synopsis"}</span>
                </h3>
                <span className="text-xs text-gray-500 dark:text-slate-400 font-medium">{lang === "ja" ? "公式メディアデータ" : "Official Media Data"}</span>
              </div>

              <div className="text-sm sm:text-base text-gray-700 dark:text-slate-200 leading-relaxed whitespace-pre-line font-normal tracking-wide">
                {storyPart}
              </div>
            </div>

            {highlightPart && (
              <div className="rounded-2xl border border-rose-200/70 dark:border-rose-500/30 bg-gradient-to-br from-rose-50/70 to-purple-50/50 dark:from-rose-950/35 dark:to-violet-950/35 p-5 sm:p-8 shadow-sm space-y-4">
                <h3 className="text-base font-extrabold text-rose-950 dark:text-rose-200 flex items-center space-x-2">
                  <Award className="h-5 w-5 text-rose-600 dark:text-rose-400 shrink-0" />
                  <span>{lang === "ja" ? "この作品の見どころ・魅力ポイント" : "Highlights & Features"}</span>
                </h3>

                <div className="text-xs sm:text-sm text-gray-800 dark:text-slate-200 leading-relaxed whitespace-pre-line font-medium">
                  {highlightPart}
                </div>
              </div>
            )}

            {anime.genres && anime.genres.length > 0 && (
              <div className="rounded-2xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-[#141b29] p-5 sm:p-6 shadow-sm space-y-3">
                <h4 className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">{lang === "ja" ? "作品のジャンル・属性" : "Genres & Tags"}</h4>
                <div className="flex flex-wrap gap-2">
                  {anime.genres.map((g, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center space-x-1 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 px-3.5 py-1.5 text-xs font-bold text-gray-700 dark:text-slate-200 transition-all cursor-default"
                    >
                      <Zap className="h-3 w-3 text-rose-500 dark:text-rose-400 shrink-0" />
                      <span>{lang === "ja" ? translateGenreToJapanese(g) : g}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* DETAILS TAB */}
        {activeTab === "details" && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-[#141b29] p-5 sm:p-8 shadow-md space-y-6">
              <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3">
                <h3 className="text-base font-extrabold text-gray-900 dark:text-white flex items-center space-x-2">
                  <Info className="h-5 w-5 text-rose-600 dark:text-rose-400 shrink-0" />
                  <span>{lang === "ja" ? "基本データ・スペック一覧" : "Media Specifications"}</span>
                </h3>
              </div>

              <dl className="grid grid-cols-1 gap-3 sm:gap-4 sm:grid-cols-2 text-sm">
                <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-[#1c2536] border border-gray-200/70 dark:border-slate-700/70 flex justify-between items-center gap-3">
                  <dt className="font-semibold text-gray-600 dark:text-slate-400 text-xs shrink-0">{lang === "ja" ? "邦題（正式名称）" : "Native Title"}</dt>
                  <dd className="text-gray-900 dark:text-slate-100 font-bold text-sm text-right min-w-0 break-words">{anime.title?.native || mainTitle}</dd>
                </div>

                <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-[#1c2536] border border-gray-200/70 dark:border-slate-700/70 flex justify-between items-center gap-3">
                  <dt className="font-semibold text-gray-600 dark:text-slate-400 text-xs shrink-0">{lang === "ja" ? "英題 / ローマ字" : "English Title"}</dt>
                  <dd className="text-gray-900 dark:text-slate-100 font-medium text-xs text-right min-w-0 break-words">
                    {anime.title?.english || anime.title?.romaji || "N/A"}
                  </dd>
                </div>

                <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-[#1c2536] border border-gray-200/70 dark:border-slate-700/70 flex justify-between items-center gap-3">
                  <dt className="font-semibold text-gray-600 dark:text-slate-400 text-xs shrink-0">{lang === "ja" ? "放送開始日" : "Release Date"}</dt>
                  <dd className="text-gray-900 dark:text-slate-100 font-bold text-sm text-right">
                    {anime.startDate?.year
                      ? (lang === "ja" ? `${anime.startDate.year}年 ${anime.startDate.month || 1}月 ${anime.startDate.day || 1}日` : `${anime.startDate.year}-${anime.startDate.month || 1}-${anime.startDate.day || 1}`)
                      : "TBA"}
                  </dd>
                </div>

                <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-[#1c2536] border border-gray-200/70 dark:border-slate-700/70 flex justify-between items-center gap-3">
                  <dt className="font-semibold text-gray-600 dark:text-slate-400 text-xs shrink-0">{lang === "ja" ? "制作会社" : "Animation Studio"}</dt>
                  <dd className="text-gray-900 dark:text-slate-100 font-bold text-sm text-right min-w-0 break-words">{anime.studios?.nodes?.[0]?.name || (lang === "ja" ? "情報更新中" : "TBA")}</dd>
                </div>

                <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-[#1c2536] border border-gray-200/70 dark:border-slate-700/70 flex justify-between items-center gap-3">
                  <dt className="font-semibold text-gray-600 dark:text-slate-400 text-xs shrink-0">{lang === "ja" ? "ユーザー満足度" : "User Rating"}</dt>
                  <dd className="text-amber-600 dark:text-amber-400 font-extrabold text-sm text-right flex items-center space-x-1">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    <span>{rating} / 10.0</span>
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        )}

        {/* STREAMING TAB */}
        {activeTab === "streaming" && (
          <div className="space-y-5 sm:space-y-6">
            <div className="rounded-2xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-[#141b29] p-5 sm:p-6 shadow-sm space-y-2">
              <h3 className="text-base font-extrabold text-gray-900 dark:text-white">{lang === "ja" ? "配信中の公式サービス一覧" : "Official Streaming Platforms"}</h3>
              <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
                {lang === "ja" 
                  ? `『${mainTitle}』を安全・高画質でお楽しみいただける公式動画配信サービスです。初回登録の無料トライアルを活用してご視聴いただけます。`
                  : `Official streaming platforms where you can safely watch "${mainTitle}" with free trial options.`}
              </p>
            </div>

            <div className="grid gap-4">
              {affiliates.map((plat, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-[#141b29] p-4 sm:p-5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 sm:gap-6 hover:shadow-md transition-shadow"
                >
                  <div className="space-y-2 max-w-xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-extrabold text-gray-950 dark:text-white">{plat.name}</span>
                      <span className="inline-flex items-center rounded-md bg-rose-50 dark:bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-600 dark:text-rose-300 border border-rose-200/70 dark:border-rose-500/30">
                        {plat.badge}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-300 leading-relaxed">{plat.description}</p>
                  </div>

                  <a
                    href={plat.officialLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`w-full md:w-auto min-h-[46px] flex items-center justify-center text-center px-6 py-3 rounded-xl text-xs font-extrabold text-white transition-all active:scale-95 ${plat.color} shrink-0 shadow-md`}
                  >
                    {plat.cta}
                  </a>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Footnote */}
      <div className="flex items-center space-x-2 text-xs text-gray-500 dark:text-slate-400 justify-center pt-4 text-center">
        <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
        <span>{lang === "ja" ? "当サイトは合法かつ安全に作品情報および配信情報を提供しています。" : "This platform provides legal, safe, and official anime media information."}</span>
      </div>
    </div>
  );
}
