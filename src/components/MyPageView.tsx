import React, { useState, useEffect } from "react";
import { User, Heart, History, Trash2, ArrowRight, Star, Sparkles, Compass, ShieldCheck } from "lucide-react";
import { AnimeMedia, DiagnosticHistory } from "../types";
import { useLanguage } from "../context/LanguageContext";

interface MyPageViewProps {
  favorites: number[];
  toggleFavorite: (id: number) => void;
  historyList: DiagnosticHistory[];
  clearHistory: () => void;
  setView: (view: string) => void;
  setSelectedAnimeId: (id: number) => void;
  setDiagnosisResult: (result: any) => void;
}

export default function MyPageView({
  favorites,
  toggleFavorite,
  historyList,
  clearHistory,
  setView,
  setSelectedAnimeId,
  setDiagnosisResult,
}: MyPageViewProps) {
  const { lang, ui } = useLanguage();
  const [favoriteMedia, setFavoriteMedia] = useState<AnimeMedia[]>([]);
  const [loadingFavs, setLoadingFavs] = useState(false);
  const [activeTab, setActiveTab] = useState<"favorites" | "history" | "stats">("favorites");

  useEffect(() => {
    if (favorites.length === 0) {
      setFavoriteMedia([]);
      return;
    }

    async function loadFavoriteDetails() {
      setLoadingFavs(true);
      try {
        const promises = favorites.map(async (id) => {
          const res = await fetch(`/api/anime/${id}?lang=${lang}`);
          if (res.ok) {
            return await res.json();
          }
          return null;
        });
        const results = await Promise.all(promises);
        setFavoriteMedia(results.filter((item) => item && item.id) as AnimeMedia[]);
      } catch (error) {
        console.error("Failed to load favorite media details:", error);
      } finally {
        setLoadingFavs(false);
      }
    }

    loadFavoriteDetails();
  }, [favorites, lang]);

  const selectAnime = (id: number) => {
    setSelectedAnimeId(id);
    setView("detail");
  };

  const handleReplayDiagnosisResult = (historyItem: DiagnosticHistory) => {
    setDiagnosisResult(historyItem.result);
    setView("result");
  };

  const computeGenreStats = () => {
    const counts: { [key: string]: number } = {};
    let total = 0;

    favoriteMedia.forEach((media) => {
      media.genres?.forEach((genre) => {
        counts[genre] = (counts[genre] || 0) + 1;
        total++;
      });
    });

    const sortedStats = Object.entries(counts)
      .map(([genre, count]) => ({
        genre,
        count,
        percent: total > 0 ? Math.round((count / total) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);

    return { sortedStats, total };
  };

  const { sortedStats } = computeGenreStats();

  return (
    <div className="mx-auto max-w-4xl px-3 sm:px-4 py-6 sm:py-8 space-y-8 sm:space-y-10 font-sans">
      
      {/* Profile Overview Card */}
      <div className="relative overflow-hidden rounded-3xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-[#141b29] p-5 sm:p-8 shadow-md flex flex-col sm:flex-row items-center gap-5 sm:gap-6">
        <div className="absolute -top-12 -right-12 h-36 w-36 rounded-full bg-rose-500/10 blur-3xl pointer-events-none"></div>
        
        <div className="h-14 w-14 sm:h-16 sm:w-16 rounded-2xl bg-gradient-to-tr from-rose-500 to-violet-500 flex items-center justify-center text-white text-2xl font-bold shrink-0 shadow-lg shadow-rose-500/15">
          <User className="h-7 w-7 sm:h-8 sm:w-8" />
        </div>

        <div className="space-y-1 text-center sm:text-left flex-grow min-w-0">
          <h1 className="text-lg sm:text-xl font-extrabold text-gray-950 dark:text-white">{ui.mypage.title}</h1>
          <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-300">{ui.mypage.subtitle}</p>
          
          <div className="flex items-center justify-center sm:justify-start space-x-6 pt-3 text-xs text-gray-600 dark:text-slate-300">
            <div>
              {ui.mypage.tabFavorites}: <span className="font-bold text-rose-600 dark:text-rose-400">{favorites.length}</span>
            </div>
            <div className="h-3 w-px bg-gray-200 dark:bg-slate-700"></div>
            <div>
              {ui.mypage.tabHistory}: <span className="font-bold text-violet-600 dark:text-violet-400">{historyList.length}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex border-b border-gray-200 dark:border-slate-800 overflow-x-auto scrollbar-none">
        <button
          type="button"
          onClick={() => setActiveTab("favorites")}
          className={`flex items-center space-x-1.5 min-h-[44px] py-3 px-3.5 sm:px-6 text-xs sm:text-sm font-semibold border-b-2 transition-colors shrink-0 whitespace-nowrap ${
            activeTab === "favorites"
              ? "border-rose-500 text-rose-600 dark:text-rose-400"
              : "border-transparent text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white"
          }`}
          id="mytab-favs"
        >
          <Heart className="h-4 w-4 shrink-0" />
          <span>{ui.mypage.tabFavorites} ({favorites.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("history")}
          className={`flex items-center space-x-1.5 min-h-[44px] py-3 px-3.5 sm:px-6 text-xs sm:text-sm font-semibold border-b-2 transition-colors shrink-0 whitespace-nowrap ${
            activeTab === "history"
              ? "border-rose-500 text-rose-600 dark:text-rose-400"
              : "border-transparent text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white"
          }`}
          id="mytab-history"
        >
          <History className="h-4 w-4 shrink-0" />
          <span>{ui.mypage.tabHistory} ({historyList.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("stats")}
          className={`flex items-center space-x-1.5 min-h-[44px] py-3 px-3.5 sm:px-6 text-xs sm:text-sm font-semibold border-b-2 transition-colors shrink-0 whitespace-nowrap ${
            activeTab === "stats"
              ? "border-rose-500 text-rose-600 dark:text-rose-400"
              : "border-transparent text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white"
          }`}
          id="mytab-stats"
        >
          <Compass className="h-4 w-4 shrink-0" />
          <span>{ui.mypage.tabStats}</span>
        </button>
      </div>

      {/* Tab Panel Contents */}
      <div className="min-h-[280px]">
        {activeTab === "favorites" && (
          <div className="space-y-6">
            {favorites.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-300 dark:border-slate-700 bg-white/60 dark:bg-[#141b29]/60 p-8 sm:p-16 text-center space-y-4">
                <Heart className="h-10 w-10 text-gray-400 dark:text-slate-500 mx-auto" />
                <div>
                  <h3 className="font-bold text-gray-800 dark:text-slate-100">{ui.mypage.noFavoritesTitle}</h3>
                  <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                    {ui.mypage.noFavoritesSub}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setView("search")}
                  className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 bg-rose-500 text-white rounded-xl text-xs font-semibold hover:bg-rose-600 transition-colors"
                >
                  {ui.mypage.exploreBtn}
                </button>
              </div>
            ) : loadingFavs ? (
              <div className="grid grid-cols-2 gap-3 sm:gap-6 sm:grid-cols-4">
                {[...Array(favorites.length)].map((_, idx) => (
                  <div key={idx} className="space-y-3 animate-pulse">
                    <div className="aspect-[2/3] w-full rounded-2xl bg-gray-200 dark:bg-slate-800"></div>
                    <div className="h-4 w-2/3 rounded bg-gray-200 dark:bg-slate-800"></div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:gap-6 sm:grid-cols-4">
                {(favoriteMedia || []).filter((anime) => anime && anime.id).map((anime) => {
                  const mainTitle = lang === "en"
                    ? (anime.title?.english || anime.title?.userPreferred || anime.title?.romaji || anime.title?.native || "Untitled")
                    : (anime.title?.native || anime.title?.userPreferred || anime.title?.english || anime.title?.romaji || "作品名未設定");
                  const score = anime.averageScore ? (anime.averageScore / 10).toFixed(1) : null;

                  return (
                    <div
                      key={anime.id}
                      className="group relative flex flex-col overflow-hidden rounded-2xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-[#141b29] p-2 shadow-sm transition-all hover:shadow-md min-w-0"
                    >
                      <div
                        onClick={() => selectAnime(anime.id)}
                        className="relative aspect-[2/3] w-full overflow-hidden rounded-xl bg-gray-100 dark:bg-slate-800 cursor-pointer"
                      >
                        {anime.coverImage?.large ? (
                          <img
                            src={anime.coverImage.large}
                            alt={mainTitle}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400 text-xs">
                            No Image
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFavorite(anime.id);
                          }}
                          className="absolute top-2 right-2 z-10 flex items-center justify-center min-h-[38px] min-w-[38px] rounded-full bg-white/90 dark:bg-slate-900/85 p-2 text-rose-500 hover:bg-white dark:hover:bg-slate-800 backdrop-blur-md transition-colors shadow-sm"
                          id={`mypage-anime-fav-${anime.id}`}
                          aria-label={lang === "ja" ? "お気に入り解除" : "Remove from favorites"}
                        >
                          <Heart className="h-4 w-4 fill-rose-500" />
                        </button>

                        {score && (
                          <div className="absolute bottom-2 left-2 flex items-center space-x-1 rounded-lg bg-black/70 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                            <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                            <span>{score}</span>
                          </div>
                        )}
                      </div>

                      <div className="p-2 flex-grow flex flex-col justify-between min-w-0">
                        <h3
                          onClick={() => selectAnime(anime.id)}
                          className="font-bold text-gray-900 dark:text-slate-100 text-xs line-clamp-1 hover:text-rose-500 dark:hover:text-rose-400 cursor-pointer transition-colors"
                        >
                          {mainTitle}
                        </h3>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === "history" && (
          <div className="space-y-6">
            {historyList.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-300 dark:border-slate-700 bg-white/60 dark:bg-[#141b29]/60 p-8 sm:p-16 text-center space-y-4">
                <History className="h-10 w-10 text-gray-400 dark:text-slate-500 mx-auto" />
                <div>
                  <h3 className="font-bold text-gray-800 dark:text-slate-100">{ui.mypage.noHistoryTitle}</h3>
                  <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                    {ui.mypage.noHistorySub}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setView("diagnose")}
                  className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 bg-rose-500 text-white rounded-xl text-xs font-semibold hover:bg-rose-600 transition-colors"
                >
                  {ui.home.startDiagnosisBtn}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-600 dark:text-slate-300">{lang === "ja" ? "履歴保存件数:" : "History count:"} {historyList.length}</span>
                  <button
                    type="button"
                    onClick={clearHistory}
                    className="min-h-[38px] px-2 text-gray-500 dark:text-slate-400 hover:text-red-500 dark:hover:text-red-400 font-bold transition-colors flex items-center space-x-1"
                    id="clear-history-btn"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{ui.mypage.clearHistoryBtn}</span>
                  </button>
                </div>

                <div className="grid gap-4">
                  {(historyList || []).filter((item) => item && item.result).map((item, idx) => {
                    const formattedDate = item.result.createdAt ? new Date(item.result.createdAt).toLocaleString(lang === "ja" ? "ja-JP" : "en-US", {
                      year: "numeric",
                      month: "2-digit",
                      day: "2-digit",
                      hour: "2-digit",
                      minute: "2-digit",
                    }) : "";

                    return (
                      <div
                        key={item.id || idx}
                        className="rounded-2xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-[#141b29] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm hover:border-violet-300 dark:hover:border-violet-500/40 transition-colors"
                      >
                        <div className="space-y-1.5 min-w-0">
                          <span className="inline-flex items-center rounded-md bg-violet-50 dark:bg-violet-500/15 px-2 py-0.5 text-[10px] font-bold text-violet-700 dark:text-violet-300">
                            {lang === "ja" ? "診断結果" : "Diagnosis Result"}
                          </span>
                          <h3 className="text-base font-bold text-gray-950 dark:text-white break-words">
                            {lang === "en" ? item.result.typeName : `『${item.result.typeName}』`}
                          </h3>
                          <p className="text-[11px] text-gray-500 dark:text-slate-400">{lang === "ja" ? "診断日時:" : "Date:"} {formattedDate}</p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleReplayDiagnosisResult(item)}
                          className="inline-flex items-center justify-center space-x-1 min-h-[44px] px-4 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 text-xs font-bold hover:bg-gray-50 dark:hover:bg-slate-700 hover:text-rose-500 dark:hover:text-rose-400 transition-colors shrink-0"
                          id={`replay-history-btn-${item.id}`}
                        >
                          <span>{ui.result.viewDetailsBtn}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "stats" && (
          <div className="rounded-2xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-[#141b29] p-5 sm:p-8 shadow-sm space-y-6">
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center space-x-2">
                <Sparkles className="h-5 w-5 text-rose-500 shrink-0" />
                <span>{lang === "ja" ? "お気に入りジャンルの自動可視化" : "Favorite Genre Breakdown"}</span>
              </h3>
              <p className="text-xs text-gray-600 dark:text-slate-300">{lang === "ja" ? "お気に入りした作品のジャンル配分をリアルタイムに集計したグラフです。" : "Real-time chart analyzing genre distribution from your favorited anime."}</p>
            </div>

            {favoriteMedia.length === 0 ? (
              <div className="rounded-xl bg-gray-50 dark:bg-[#1c2536] border border-gray-200/70 dark:border-slate-700/70 p-8 text-center text-xs text-gray-500 dark:text-slate-400">
                {lang === "ja" ? "お気に入り作品を登録すると、あなたの好きなジャンルの配分が自動でグラフ化されます。" : "Add anime to favorites to see your personal genre preference chart."}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center pt-4">
                
                {/* Custom SVG donut chart */}
                <div className="flex justify-center relative">
                  <svg className="w-44 h-44 sm:w-48 sm:h-48 transform -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="40" fill="transparent" className="stroke-gray-200 dark:stroke-slate-800" strokeWidth="12" />
                    
                    {(() => {
                      let accumulatedPercent = 0;
                      const colors = ["#f43f5e", "#8b5cf6", "#10b981", "#f59e0b", "#06b6d4", "#ec4899", "#3b82f6", "#64748b"];
                      
                      return sortedStats.slice(0, 5).map((stat, sIdx) => {
                        const dashArray = (stat.percent / 100) * 251.2;
                        const dashOffset = 251.2 - dashArray + (accumulatedPercent / 100) * 251.2;
                        accumulatedPercent += stat.percent;

                        return (
                          <circle
                            key={sIdx}
                            cx="50"
                            cy="50"
                            r="40"
                            fill="transparent"
                            stroke={colors[sIdx % colors.length]}
                            strokeWidth="12"
                            strokeDasharray="251.2"
                            strokeDashoffset={-dashOffset}
                            className="transition-all duration-1000 ease-out"
                          />
                        );
                      });
                    })()}
                  </svg>

                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-2xl font-black text-gray-900 dark:text-white">{favorites.length}</span>
                    <span className="text-[10px] text-gray-500 dark:text-slate-400 uppercase font-bold tracking-wider">ANIMES</span>
                  </div>
                </div>

                {/* Genre breakdown legend list */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">{lang === "ja" ? "Top 5 ジャンル配分" : "Top 5 Genres"}</h4>
                  <div className="space-y-2.5">
                    {sortedStats.slice(0, 5).map((stat, sIdx) => {
                      const colors = ["bg-rose-500", "bg-violet-500", "bg-emerald-500", "bg-amber-500", "bg-cyan-500"];
                      return (
                        <div key={sIdx} className="space-y-1">
                          <div className="flex items-center justify-between text-xs font-semibold gap-2">
                            <div className="flex items-center space-x-2 min-w-0">
                              <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${colors[sIdx % colors.length]}`}></span>
                              <span className="text-gray-800 dark:text-slate-200 truncate">{stat.genre}</span>
                            </div>
                            <span className="text-gray-600 dark:text-slate-400 shrink-0 tabular-nums">{stat.count} {lang === "ja" ? "件" : "item(s)"} ({stat.percent}%)</span>
                          </div>
                          <div className="h-1.5 w-full bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div className={`h-full ${colors[sIdx % colors.length]} rounded-full`} style={{ width: `${stat.percent}%` }}></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

              </div>
            )}
          </div>
        )}
      </div>

      {/* Trust Compliance footer line */}
      <div className="flex items-center justify-center space-x-1.5 text-xs text-gray-500 dark:text-slate-400 text-center">
        <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
        <span>{lang === "ja" ? "お客様の診断履歴やお気に入りデータはブラウザのLocalStorageに保存されます。" : "Your diagnosis history and favorites are stored safely in your browser's LocalStorage."}</span>
      </div>
    </div>
  );
}
