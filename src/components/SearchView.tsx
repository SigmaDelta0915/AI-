import React, { useState, useEffect } from "react";
import { Search, Filter, Star, Heart, Play, RefreshCw } from "lucide-react";
import { AnimeMedia } from "../types";
import { motion } from "motion/react";
import { AnimeCardImage } from "./AnimeCardImage";
import { searchAnime } from "../services/animeService";
import { translateGenreToJapanese } from "../data/fallbackAnime";
import { useLanguage } from "../context/LanguageContext";

interface SearchViewProps {
  initialSearch: string;
  initialGenre: string;
  setView: (view: string) => void;
  setSelectedAnimeId: (id: number) => void;
  favorites: number[];
  toggleFavorite: (id: number) => void;
}

export default function SearchView({
  initialSearch,
  initialGenre,
  setView,
  setSelectedAnimeId,
  favorites,
  toggleFavorite,
}: SearchViewProps) {
  const { lang, ui } = useLanguage();
  const [search, setSearch] = useState(initialSearch);
  const [genre, setGenre] = useState(initialGenre);
  const [year, setYear] = useState("");
  const [sort, setSort] = useState("popularity");
  const [results, setResults] = useState<AnimeMedia[]>([]);
  const [loading, setLoading] = useState(false);

  const GENRE_LIST = [
    { value: "", label: lang === "ja" ? "すべてのジャンル" : "All Genres" },
    { value: "Action", label: lang === "ja" ? "バトル・アクション" : "Action" },
    { value: "Romance", label: lang === "ja" ? "恋愛・ラブコメ" : "Romance" },
    { value: "Drama", label: lang === "ja" ? "感動・ドラマ" : "Drama" },
    { value: "Comedy", label: lang === "ja" ? "コメディ・ギャグ" : "Comedy" },
    { value: "Slice of Life", label: lang === "ja" ? "日常・ほのぼの" : "Slice of Life" },
    { value: "Fantasy", label: lang === "ja" ? "ファンタジー・異世界" : "Fantasy" },
    { value: "Sci-Fi", label: lang === "ja" ? "SF・サイバーパンク" : "Sci-Fi" },
    { value: "Mystery", label: lang === "ja" ? "推理・ミステリー" : "Mystery" },
    { value: "Sports", label: lang === "ja" ? "スポーツ・熱血" : "Sports" },
    { value: "Thriller", label: lang === "ja" ? "サスペンス・スリラー" : "Thriller" },
    { value: "Music", label: lang === "ja" ? "音楽・バンド" : "Music" },
    { value: "Adventure", label: lang === "ja" ? "冒険・アドベンチャー" : "Adventure" },
    { value: "Supernatural", label: lang === "ja" ? "オカルト・超能力" : "Supernatural" },
  ];

  useEffect(() => {
    setSearch(initialSearch);
    setGenre(initialGenre);
  }, [initialSearch, initialGenre]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchResults();
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [search, genre, year, sort, lang]);

  const fetchResults = async () => {
    setLoading(true);
    try {
      const data = await searchAnime({
        search: search || undefined,
        genre: genre || undefined,
        year: year || undefined,
        sort,
        lang,
      });
      setResults(data);
    } catch (error) {
      console.error("Failed to load search results:", error);
    } finally {
      setLoading(false);
    }
  };

  const selectAnime = (id: number) => {
    setSelectedAnimeId(id);
    setView("detail");
  };

  const handleClearFilters = () => {
    setSearch("");
    setGenre("");
    setYear("");
    setSort("popularity");
  };

  return (
    <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 sm:space-y-8 font-sans">
      
      {/* Title Header */}
      <div className="text-center md:text-left space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 dark:text-white tracking-tight flex items-center justify-center md:justify-start space-x-2">
          <Search className="h-6 w-6 sm:h-7 sm:w-7 text-rose-500 shrink-0" />
          <span>{ui.search.title}</span>
        </h1>
        <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-300">{ui.search.subtitle}</p>
      </div>

      {/* Advanced Filter Panel */}
      <div className="rounded-2xl sm:rounded-3xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-[#141b29] p-4 sm:p-6 shadow-md space-y-4">
        <div className="grid grid-cols-1 gap-3.5 sm:gap-4 sm:grid-cols-2 lg:grid-cols-4 items-end">
          
          {/* Keyword Search */}
          <div className="space-y-1.5">
            <label htmlFor="search-input-field" className="block text-xs font-bold text-gray-600 dark:text-slate-300 uppercase tracking-wider">{ui.search.keywordLabel}</label>
            <div className="relative">
              <input
                type="text"
                placeholder={ui.search.keywordPlaceholder}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-[#1c2536] py-2.5 pr-4 pl-9 text-base sm:text-xs text-gray-900 dark:text-slate-100 outline-none transition-all focus:border-rose-400 focus:bg-white dark:focus:bg-[#141b29] focus:ring-2 focus:ring-rose-500/15 placeholder:text-gray-400 dark:placeholder:text-slate-400"
                id="search-input-field"
              />
              <Search className="absolute left-3 top-3.5 sm:top-3 h-4 w-4 text-gray-400 dark:text-slate-400" />
            </div>
          </div>

          {/* Genre selection */}
          <div className="space-y-1.5">
            <label htmlFor="genre-select-field" className="block text-xs font-bold text-gray-600 dark:text-slate-300 uppercase tracking-wider">{ui.search.genreLabel}</label>
            <select
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-[#1c2536] py-2.5 px-3 text-base sm:text-xs text-gray-800 dark:text-slate-100 outline-none transition-all focus:border-rose-400 focus:bg-white dark:focus:bg-[#141b29] focus:ring-2 focus:ring-rose-500/15"
              id="genre-select-field"
            >
              {GENRE_LIST.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>

          {/* Year filtering */}
          <div className="space-y-1.5">
            <label htmlFor="year-input-field" className="block text-xs font-bold text-gray-600 dark:text-slate-300 uppercase tracking-wider">{ui.search.yearLabel}</label>
            <input
              type="number"
              placeholder={ui.search.yearPlaceholder}
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-[#1c2536] py-2.5 px-3 text-base sm:text-xs text-gray-900 dark:text-slate-100 outline-none transition-all focus:border-rose-400 focus:bg-white dark:focus:bg-[#141b29] focus:ring-2 focus:ring-rose-500/15 placeholder:text-gray-400 dark:placeholder:text-slate-400"
              id="year-input-field"
            />
          </div>

          {/* Sorting */}
          <div className="space-y-1.5">
            <label htmlFor="sort-select-field" className="block text-xs font-bold text-gray-600 dark:text-slate-300 uppercase tracking-wider">{ui.search.sortLabel}</label>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-[#1c2536] py-2.5 px-3 text-base sm:text-xs text-gray-800 dark:text-slate-100 outline-none transition-all focus:border-rose-400 focus:bg-white dark:focus:bg-[#141b29] focus:ring-2 focus:ring-rose-500/15"
              id="sort-select-field"
            >
              <option value="popularity">{ui.search.sortPopular}</option>
              <option value="score">{ui.search.sortScore}</option>
              <option value="newest">{ui.search.sortNewest}</option>
            </select>
          </div>

        </div>

        {/* Action Panel */}
        <div className="flex items-center justify-between pt-3 border-t border-gray-100 dark:border-slate-800 text-xs">
          <span className="text-gray-600 dark:text-slate-300 font-medium">
            {lang === "ja" ? "該当件数: " : "Found: "}<span className="font-bold text-gray-900 dark:text-white">{results.length}</span> {lang === "ja" ? "件" : "items"}
          </span>
          <button
            type="button"
            onClick={handleClearFilters}
            className="flex items-center space-x-1 min-h-[38px] px-2 font-bold text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 hover:underline transition-all"
            id="clear-filters-btn"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{ui.search.resetFilters}</span>
          </button>
        </div>
      </div>

      {/* Grid Results */}
      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
          {[...Array(12)].map((_, idx) => (
            <div key={idx} className="space-y-3 animate-pulse">
              <div className="aspect-[2/3] w-full rounded-2xl bg-gray-200 dark:bg-slate-800"></div>
              <div className="h-4 w-2/3 rounded bg-gray-200 dark:bg-slate-800"></div>
              <div className="h-3 w-1/2 rounded bg-gray-200 dark:bg-slate-800"></div>
            </div>
          ))}
        </div>
      ) : results.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-gray-300 dark:border-slate-700 p-8 sm:p-16 text-center space-y-4 bg-white/60 dark:bg-[#141b29]/60">
          <Filter className="h-10 w-10 text-gray-400 dark:text-slate-500 mx-auto" />
          <div>
            <h3 className="font-bold text-gray-800 dark:text-slate-100">{lang === "ja" ? "条件に合致するアニメが見つかりません" : "No matching anime found"}</h3>
            <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
              {lang === "ja" ? "キーワードを短くしたり、ジャンル・放送年代を「すべて」に戻してお試しください。" : "Try adjusting keywords or resetting filters to 'All'."}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClearFilters}
            className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 bg-rose-500 text-white rounded-xl text-xs font-semibold hover:bg-rose-600 transition-colors"
          >
            {ui.search.resetFilters}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
          {(results || []).filter((anime) => anime && anime.id).map((anime) => {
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
                {/* Thumbnail */}
                <div
                  onClick={() => selectAnime(anime.id)}
                  className="relative aspect-[2/3] w-full overflow-hidden rounded-xl bg-gray-100 dark:bg-slate-800 cursor-pointer"
                >
                  <AnimeCardImage anime={anime} />

                  <div className="absolute inset-0 bg-gradient-to-t from-gray-950/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
                    <span className="inline-flex items-center space-x-1 text-xs font-semibold text-white bg-rose-500 rounded-lg px-2 py-1">
                      <Play className="h-3 w-3 fill-current" />
                      <span>{ui.result.viewDetailsBtn}</span>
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
                    id={`search-anime-fav-${anime.id}`}
                    aria-label={lang === "ja" ? "お気に入り登録" : "Toggle favorite"}
                  >
                    <Heart className={`h-4 w-4 ${isFav ? "fill-rose-500 text-rose-500" : ""}`} />
                  </button>

                  {score && (
                    <div className="absolute bottom-2 left-2 flex items-center space-x-1 rounded-lg bg-black/75 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                      <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                      <span>{score}</span>
                    </div>
                  )}
                </div>

                {/* Metadata */}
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
                      {anime.studios?.nodes?.[0]?.name || (lang === "ja" ? "情報未登録" : "Unknown Studio")} {anime.startDate?.year ? `・ ${anime.startDate.year}` : ""}
                    </p>
                  </div>

                  {/* Genres */}
                  <div className="flex flex-wrap gap-1 mt-2">
                    {anime.genres?.slice(0, 2).map((g, idx) => (
                      <span
                        key={idx}
                        className="inline-block rounded bg-rose-50 dark:bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700 dark:text-rose-300"
                      >
                        {lang === "ja" ? translateGenreToJapanese(g) : g}
                      </span>
                    ))}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
