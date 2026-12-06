import React, { useState, useEffect } from "react";
import { Sparkles, Search, Play, ArrowRight, Star, Heart, TrendingUp, Compass } from "lucide-react";
import { AnimeMedia } from "../types";
import { motion } from "motion/react";
import { AnimeCardImage } from "./AnimeCardImage";
import { getPopularAnime } from "../services/animeService";
import { FALLBACK_POPULAR_ANIME } from "../data/fallbackAnime";
import { useLanguage } from "../context/LanguageContext";

interface HomeViewProps {
  setView: (view: string) => void;
  setSelectedAnimeId: (id: number) => void;
  setSearchState: (state: { search: string; genre: string }) => void;
  favorites: number[];
  toggleFavorite: (id: number) => void;
}

export default function HomeView({
  setView,
  setSelectedAnimeId,
  setSearchState,
  favorites,
  toggleFavorite
}: HomeViewProps) {
  const { lang, ui } = useLanguage();
  const [popularAnime, setPopularAnime] = useState<AnimeMedia[]>(FALLBACK_POPULAR_ANIME);
  const [loading] = useState(false);
  const [searchInput, setSearchInput] = useState("");

  useEffect(() => {
    let isMounted = true;
    async function loadPopular() {
      try {
        const data = await getPopularAnime(12, lang);
        if (isMounted && data && data.length > 0) {
          setPopularAnime(data);
        }
      } catch (error) {
        console.error("Failed to load popular anime list:", error);
      }
    }
    loadPopular();
    return () => {
      isMounted = false;
    };
  }, [lang]);

  const genres = [
    { name: lang === "ja" ? "バトル・アクション" : "Action & Battle", queryName: "Action", icon: "⚔️" },
    { name: lang === "ja" ? "恋愛・ラブコメ" : "Romance & Love", queryName: "Romance", icon: "❤️" },
    { name: lang === "ja" ? "感動・ドラマ" : "Drama & Tearjerker", queryName: "Drama", icon: "😭" },
    { name: lang === "ja" ? "コメディ・ギャグ" : "Comedy & Gag", queryName: "Comedy", icon: "🤣" },
    { name: lang === "ja" ? "日常・ほのぼの" : "Slice of Life", queryName: "Slice of Life", icon: "🍀" },
    { name: lang === "ja" ? "ファンタジー・異世界" : "Fantasy & Isekai", queryName: "Fantasy", icon: "🪄" },
    { name: lang === "ja" ? "SF・サイバーパンク" : "Sci-Fi & Cyberpunk", queryName: "Sci-Fi", icon: "🚀" },
    { name: lang === "ja" ? "推理・ミステリー" : "Mystery & Thriller", queryName: "Mystery", icon: "🔍" },
    { name: lang === "ja" ? "スポーツ・熱血" : "Sports & Passion", queryName: "Sports", icon: "⚽" },
    { name: lang === "ja" ? "サスペンス・スリラー" : "Suspense & Thriller", queryName: "Thriller", icon: "⚡" },
    { name: lang === "ja" ? "音楽・バンド" : "Music & Band", queryName: "Music", icon: "🎵" },
    { name: lang === "ja" ? "冒険・アドベンチャー" : "Adventure", queryName: "Adventure", icon: "🧭" },
  ];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchState({ search: searchInput, genre: "" });
    setView("search");
  };

  const handleGenreClick = (genreQuery: string) => {
    setSearchState({ search: "", genre: genreQuery });
    setView("search");
  };

  const selectAnime = (id: number) => {
    setSelectedAnimeId(id);
    setView("detail");
  };

  return (
    <div className="space-y-12 sm:space-y-16 pb-12 sm:pb-16 font-sans">
      
      {/* Hero Banner - Visible above the fold from 320px up */}
      <section className="relative overflow-hidden bg-gradient-to-b from-gray-50 via-white to-gray-50/50 dark:from-[#0b0f19] dark:via-[#111827] dark:to-[#0b0f19] pt-7 pb-10 sm:pt-14 sm:pb-14 md:pt-20 md:pb-16 px-3 sm:px-6 lg:px-8 text-center transition-colors duration-200">
        <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-rose-500/8 via-transparent to-transparent pointer-events-none"></div>
        <div className="absolute -top-40 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-rose-300/15 dark:bg-rose-500/10 blur-3xl pointer-events-none"></div>

        <div className="relative z-10 mx-auto max-w-4xl space-y-4 sm:space-y-6">
          
          <motion.div 
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="inline-flex items-center space-x-2 rounded-full border border-rose-200/80 dark:border-rose-500/30 bg-rose-50/90 dark:bg-rose-500/15 px-3.5 py-1 text-xs font-semibold text-rose-700 dark:text-rose-300 backdrop-blur-sm"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span>{ui.home.badge}</span>
          </motion.div>

          <motion.h1 
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-2xl font-extrabold tracking-tight text-gray-950 dark:text-white sm:text-5xl lg:text-6xl leading-tight"
          >
            <span className="block text-sm sm:text-lg font-extrabold text-rose-600 dark:text-rose-400 mb-1.5 tracking-normal">
              {ui.appName}
            </span>
            <span className="bg-gradient-to-r from-rose-600 via-pink-500 to-violet-600 dark:from-rose-400 dark:via-pink-400 dark:to-violet-400 bg-clip-text text-transparent">
              {ui.home.heroTitle}
            </span>
          </motion.h1>

          <motion.p 
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mx-auto max-w-2xl text-sm sm:text-lg lg:text-xl text-gray-600 dark:text-slate-300 leading-relaxed"
          >
            {ui.home.heroDesc}
          </motion.p>

          {/* Quick CTA & Search Button Container */}
          <motion.div 
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="mx-auto max-w-md space-y-3 sm:space-y-4 pt-2 sm:pt-4"
          >
            <button
              type="button"
              onClick={() => setView("diagnose")}
              className="group relative flex w-full min-h-[52px] items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-rose-500 via-pink-500 to-violet-600 py-3.5 sm:py-4 px-5 sm:px-6 text-sm sm:text-base font-bold text-white shadow-lg shadow-rose-500/25 transition-all hover:scale-[1.02] hover:shadow-xl hover:shadow-rose-500/35 active:scale-[0.99]"
              id="hero-start-diagnosis"
            >
              <Sparkles className="h-5 w-5 shrink-0" />
              <span>{ui.home.startDiagnosisBtn}</span>
              <ArrowRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" />
            </button>

            {/* Quick Search Bar */}
            <form onSubmit={handleSearchSubmit} className="relative flex items-center mt-2">
              <input
                type="text"
                placeholder={ui.home.searchPlaceholder}
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full min-h-[46px] rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-[#141b29] py-2.5 pr-12 pl-4 text-base sm:text-sm text-gray-900 dark:text-slate-100 shadow-sm outline-none transition-all focus:border-rose-400 dark:focus:border-rose-500 focus:ring-2 focus:ring-rose-500/15 placeholder:text-gray-400 dark:placeholder:text-slate-400"
                id="hero-search-input"
              />
              <button
                type="submit"
                className="absolute right-1.5 flex items-center justify-center min-h-[38px] min-w-[38px] rounded-lg bg-gray-100 dark:bg-slate-800 p-2 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700 hover:text-gray-950 dark:hover:text-white transition-colors"
                id="hero-search-btn"
                aria-label={lang === "ja" ? "検索" : "Search"}
              >
                <Search className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        </div>
      </section>

      {/* Popular Genres Bento-style section */}
      <section className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center space-y-1.5 text-center md:items-start md:text-left mb-6 sm:mb-8">
          <h2 className="text-xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl flex items-center space-x-2">
            <Compass className="h-5 w-5 sm:h-6 sm:w-6 text-rose-500 shrink-0" />
            <span>{ui.home.browseGenresTitle}</span>
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400">{ui.home.browseGenresSub}</p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {genres.map((genre, idx) => (
            <motion.button
              type="button"
              key={idx}
              whileHover={{ y: -3 }}
              onClick={() => handleGenreClick(genre.queryName)}
              className="group relative cursor-pointer overflow-hidden rounded-2xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-[#141b29] p-3.5 sm:p-5 text-left shadow-sm transition-all hover:shadow-md hover:border-rose-200 dark:hover:border-rose-500/40 min-h-[64px]"
              id={`genre-card-${genre.queryName}`}
            >
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <span className="text-xl sm:text-2xl shrink-0">{genre.icon}</span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-gray-800 dark:text-slate-100 text-xs sm:text-sm md:text-base group-hover:text-rose-500 dark:group-hover:text-rose-400 transition-colors leading-snug line-clamp-2">
                    {genre.name}
                  </h3>
                  <span className="text-[10px] text-gray-500 dark:text-slate-400 uppercase font-mono tracking-wider block truncate">
                    {genre.queryName}
                  </span>
                </div>
              </div>
              <div className="hidden sm:block absolute right-3 bottom-3 opacity-0 group-hover:opacity-100 transition-opacity">
                <ArrowRight className="h-4 w-4 text-rose-500" />
              </div>
            </motion.button>
          ))}
        </div>
      </section>

      {/* Trending Anime section */}
      <section className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-center justify-between mb-6 sm:mb-8 gap-3 sm:gap-4">
          <div className="text-center sm:text-left space-y-1">
            <h2 className="text-xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl flex items-center justify-center sm:justify-start space-x-2">
              <TrendingUp className="h-5 w-5 sm:h-6 sm:w-6 text-rose-500 shrink-0" />
              <span>{ui.home.trendingTitle}</span>
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400">{ui.home.trendingSub}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSearchState({ search: "", genre: "" });
              setView("search");
            }}
            className="inline-flex items-center space-x-1 min-h-[40px] px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
            id="home-view-all-anime"
          >
            <span>{ui.home.viewAllBtn}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-6 sm:grid-cols-3 lg:grid-cols-4">
            {[...Array(8)].map((_, idx) => (
              <div key={idx} className="space-y-3 animate-pulse">
                <div className="aspect-[2/3] w-full rounded-2xl bg-gray-200 dark:bg-slate-800"></div>
                <div className="h-4 w-2/3 rounded bg-gray-200 dark:bg-slate-800"></div>
                <div className="h-3 w-1/2 rounded bg-gray-200 dark:bg-slate-800"></div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-6 sm:grid-cols-3 lg:grid-cols-4">
            {(popularAnime.length > 0 ? popularAnime : FALLBACK_POPULAR_ANIME).filter((anime) => anime && anime.id).map((anime) => {
              const mainTitle = lang === "en"
                ? (anime.title?.english || anime.title?.userPreferred || anime.title?.romaji || anime.title?.native || "Untitled")
                : (anime.title?.native || anime.title?.userPreferred || anime.title?.english || anime.title?.romaji || "作品名未設定");
              const score = anime.averageScore ? (anime.averageScore / 10).toFixed(1) : null;
              const isFav = favorites.includes(anime.id);

              return (
                <motion.div
                  key={anime.id}
                  whileHover={{ y: -4 }}
                  className="group relative flex flex-col overflow-hidden rounded-2xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-[#141b29] p-2 shadow-sm transition-all hover:shadow-lg min-w-0"
                >
                  {/* Card Thumbnail Container */}
                  <div 
                    onClick={() => selectAnime(anime.id)}
                    className="relative aspect-[2/3] w-full overflow-hidden rounded-xl bg-gray-100 dark:bg-slate-800 cursor-pointer"
                  >
                    <AnimeCardImage anime={anime} />

                    {/* Dark gradient overlap */}
                    <div className="absolute inset-0 bg-gradient-to-t from-gray-950/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
                      <span className="inline-flex items-center space-x-1 text-xs font-semibold text-white bg-rose-500 rounded-lg px-2 py-1">
                        <Play className="h-3 w-3 fill-current" />
                        <span>{lang === "en" ? "View Details" : "詳細を見る"}</span>
                      </span>
                    </div>

                    {/* Favorite Button */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavorite(anime.id);
                      }}
                      className="absolute top-2 right-2 z-10 flex items-center justify-center min-h-[38px] min-w-[38px] rounded-full bg-white/90 dark:bg-slate-900/85 p-2 text-gray-600 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 hover:text-rose-500 backdrop-blur-md transition-colors shadow-sm"
                      id={`home-anime-fav-${anime.id}`}
                      aria-label={lang === "ja" ? "お気に入り登録" : "Toggle favorite"}
                    >
                      <Heart className={`h-4 w-4 ${isFav ? "fill-rose-500 text-rose-500" : ""}`} />
                    </button>

                    {/* Quality Badge */}
                    {score && (
                      <div className="absolute bottom-2 left-2 flex items-center space-x-1 rounded-lg bg-black/75 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm" title={lang === "en" ? "User Rating" : "診断ユーザー満足度"}>
                        <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                        <span>{lang === "en" ? `${score}` : `満足度 ${score}`}</span>
                      </div>
                    )}
                  </div>

                  {/* Metadata Description */}
                  <div className="p-2 flex-grow flex flex-col justify-between min-w-0">
                    <div className="min-w-0">
                      <h3 
                        onClick={() => selectAnime(anime.id)}
                        className="font-bold text-gray-900 dark:text-slate-100 text-xs sm:text-sm line-clamp-1 hover:text-rose-500 dark:hover:text-rose-400 cursor-pointer transition-colors"
                        title={mainTitle}
                      >
                        {mainTitle}
                      </h3>
                      <p className="text-[11px] text-gray-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                        {anime.studios?.nodes?.[0]?.name || (lang === "en" ? "Unknown Studio" : "情報未登録")} {anime.startDate?.year ? (lang === "en" ? `・ ${anime.startDate.year}` : `・ ${anime.startDate.year}年`) : ""}
                      </p>
                    </div>

                    {/* Genres tags */}
                    <div className="flex flex-wrap gap-1 mt-2">
                      {anime.genres?.slice(0, 2).map((genre, idx) => (
                        <span
                          key={idx}
                          className="inline-block rounded bg-gray-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-gray-700 dark:text-slate-300"
                        >
                          {genre}
                        </span>
                      ))}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>

      {/* Call To Action Feature Box */}
      <section className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-gray-900 via-gray-800 to-slate-900 dark:from-[#141b29] dark:via-[#1b2436] dark:to-[#141b29] border border-gray-800 dark:border-slate-700/80 p-6 text-white shadow-xl sm:p-10 md:p-12">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,_var(--tw-gradient-stops))] from-rose-500/15 via-transparent to-transparent pointer-events-none"></div>
          
          <div className="relative z-10 flex flex-col items-center justify-between gap-6 md:gap-8 md:flex-row">
            <div className="space-y-3 sm:space-y-4 max-w-xl text-center md:text-left">
              <span className="inline-flex items-center space-x-1.5 rounded-full bg-rose-500/20 border border-rose-500/30 px-3 py-1 text-xs font-semibold text-rose-300">
                <Sparkles className="h-3.5 w-3.5" />
                <span>AI Personality Assessment</span>
              </span>
              <h2 className="text-xl font-bold tracking-tight text-white sm:text-3xl md:text-4xl">
                {lang === "en"
                  ? "Visualize your hidden anime preferences in 15 questions & 2 mins."
                  : "15問、約2分であなたの「隠れたアニメ嗜好」を可視化。"}
              </h2>
              <p className="text-xs sm:text-sm text-gray-300 dark:text-slate-300 leading-relaxed">
                {lang === "en"
                  ? "Analyzing your weekend habits, decision choices, and narrative taste — Gemini understands you deeply to find hidden masterpieces you'll love."
                  : "休日の過ごし方、もしもの選択、好きな結末の傾向を分析し、Geminiがあなたを深く理解。ネットのクチコミだけでは出会えなかった、あなたのための生涯の名作をマッチングします。"}
              </p>
            </div>
            
            <button
              type="button"
              onClick={() => setView("diagnose")}
              className="flex w-full md:w-auto min-h-[48px] items-center justify-center space-x-2 rounded-2xl bg-white dark:bg-rose-500 px-6 py-3.5 text-sm font-bold text-gray-950 dark:text-white shadow-md hover:bg-gray-100 dark:hover:bg-rose-600 transition-transform hover:scale-[1.02] shrink-0"
              id="cta-bottom-start"
            >
              <span>{lang === "en" ? "Start Diagnosis Now" : "診断をスタートする"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
