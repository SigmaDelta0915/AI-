import React, { useState } from "react";
import { Sparkles, RefreshCw, Star, Heart, Play, ExternalLink, Award, Copy, Check, Camera, QrCode } from "lucide-react";
import { DiagnosisResult, RecommendedAnime } from "../types";
import { motion } from "motion/react";
import { translateGenreToJapanese } from "../data/fallbackAnime";
import { useLanguage } from "../context/LanguageContext";

interface ResultViewProps {
  result: DiagnosisResult | null;
  setView: (view: string) => void;
  setSelectedAnimeId: (id: number) => void;
  favorites: number[];
  toggleFavorite: (id: number) => void;
}

export default function ResultView({
  result,
  setView,
  setSelectedAnimeId,
  favorites,
  toggleFavorite,
}: ResultViewProps) {
  const { lang, ui } = useLanguage();
  const [nickname, setNickname] = useState<string>("");
  const [copied, setCopied] = useState<boolean>(false);
  const [showShareCardMode, setShowShareCardMode] = useState<boolean>(false);

  if (!result) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <p className="text-sm text-gray-600 dark:text-slate-300">
          {lang === "ja" ? "診断結果が見つかりません。診断を最初から開始してください。" : "No diagnosis result found. Please start from the beginning."}
        </p>
        <button
          type="button"
          onClick={() => setView("diagnose")}
          className="inline-flex items-center justify-center min-h-[46px] px-6 py-2.5 bg-rose-500 text-white rounded-xl text-sm font-semibold hover:bg-rose-600 transition-colors"
        >
          {ui.home.startDiagnosisBtn}
        </button>
      </div>
    );
  }

  const selectAnime = (id: number) => {
    setSelectedAnimeId(id);
    setView("detail");
  };

  const handleShareTwitter = () => {
    const text = lang === "ja" 
      ? `【アニメ診断 結果】私の診断タイプは『${result.typeName}』でした！\nあなたに本当に合うおすすめアニメをAIが無料診断してくれます！ #アニメ診断 #AI診断 #おすすめアニメ`
      : `[Anime Diagnosis Result] My personality type is "${result.typeName}"!\nDiscover your anime match with AI! #AnimeDiagnose #AIAnimeMatch`;
    const url = window.location.href;
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, "_blank");
  };

  const handleShareLine = () => {
    const text = lang === "ja" 
      ? `私の診断タイプは『${result.typeName}』でした！【アニメ診断】`
      : `My Anime Diagnosis Result is "${result.typeName}"! [Anime Diagnose]`;
    const url = window.location.href;
    window.open(`https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`, "_blank");
  };

  return (
    <div className="mx-auto max-w-4xl px-3 sm:px-4 py-6 sm:py-8 space-y-10 sm:space-y-12 font-sans">
      
      {/* Upper Congrats Banner */}
      <motion.div 
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center space-y-2.5 sm:space-y-3"
      >
        <span className="inline-flex items-center space-x-1.5 rounded-full bg-violet-100/80 dark:bg-violet-500/15 border border-violet-200/70 dark:border-violet-500/30 px-4 py-1.5 text-xs font-bold text-violet-700 dark:text-violet-300">
          <Award className="h-4 w-4" />
          <span>{ui.result.aiAnalysisComplete}</span>
        </span>
        <h1 className="text-2xl font-black text-gray-900 dark:text-white sm:text-4xl tracking-tight">{ui.result.yourResultTitle}</h1>
        <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-300 max-w-2xl mx-auto">{ui.result.yourResultSub}</p>
      </motion.div>

      {/* Profile Card */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1 }}
        className="relative overflow-hidden rounded-3xl border border-rose-200/70 dark:border-slate-800 bg-white dark:bg-[#141b29] p-5 sm:p-10 shadow-xl"
      >
        <div className="absolute -top-12 -right-12 h-44 w-44 rounded-full bg-rose-400/10 blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-12 -left-12 h-44 w-44 rounded-full bg-violet-400/10 blur-3xl pointer-events-none"></div>

        <div className="relative z-10 text-center space-y-5 sm:space-y-6">
          <p className="text-xs font-bold text-rose-600 dark:text-rose-400 uppercase tracking-widest font-mono">{ui.result.personalityTypeHeader}</p>
          
          <div className="inline-block relative max-w-full">
            <h2 className="text-2xl font-black tracking-tight sm:text-4xl bg-gradient-to-r from-rose-600 via-pink-500 to-violet-600 dark:from-rose-400 dark:via-pink-400 dark:to-violet-400 bg-clip-text text-transparent px-1 sm:px-4 break-words">
              {lang === "en" ? result.typeName : `『 ${result.typeName} 』`}
            </h2>
          </div>

          <p className="text-sm sm:text-base text-gray-700 dark:text-slate-200 leading-relaxed max-w-2xl mx-auto text-left sm:text-center">
            {result.typeDescription}
          </p>

          {/* Tag cloud */}
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            {result.keyTraits.map((trait, idx) => (
              <span 
                key={idx}
                className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 border border-gray-200/80 dark:border-slate-700"
              >
                {trait.startsWith("#") ? trait : `#${trait}`}
              </span>
            ))}
          </div>

          {/* Virality sharing buttons & Custom Share Mode */}
          <div className="pt-5 sm:pt-6 border-t border-gray-100 dark:border-slate-800 flex flex-col items-center space-y-4">
            <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 w-full">
              <button
                type="button"
                onClick={() => setShowShareCardMode(!showShareCardMode)}
                className={`min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 border ${
                  showShareCardMode
                    ? "bg-rose-500 text-white border-rose-500 shadow-md shadow-rose-500/20"
                    : "bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-200/70 dark:border-rose-500/30 hover:bg-rose-100 dark:hover:bg-rose-500/25"
                }`}
                id="toggle-share-mode-btn"
              >
                <Camera className="h-4 w-4" />
                <span>{showShareCardMode ? (lang === "ja" ? "シェアモードを閉じる" : "Close Share Mode") : ui.result.customShareCardBtn}</span>
              </button>

              <button
                type="button"
                onClick={handleShareTwitter}
                className="min-h-[44px] px-4 py-2.5 bg-gray-950 dark:bg-slate-800 hover:bg-gray-800 dark:hover:bg-slate-700 text-white border border-transparent dark:border-slate-700 rounded-xl text-xs font-semibold transition-colors flex items-center space-x-1.5 shadow"
                id="share-twitter-btn"
              >
                <span>X (Twitter)</span>
              </button>

              <button
                type="button"
                onClick={handleShareLine}
                className="min-h-[44px] px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition-colors flex items-center space-x-1.5 shadow"
                id="share-line-btn"
              >
                <span>LINE</span>
              </button>
            </div>

            {/* Custom Share Mode Generator */}
            {showShareCardMode && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="w-full max-w-lg mx-auto bg-gray-50 dark:bg-[#1c2536] rounded-2xl p-4 sm:p-6 border border-gray-200/80 dark:border-slate-700/80 space-y-4 text-left overflow-hidden"
              >
                <div className="space-y-1">
                  <h3 className="text-sm font-extrabold text-gray-900 dark:text-white flex items-center space-x-1.5">
                    <Sparkles className="h-4 w-4 text-rose-500 shrink-0" />
                    <span>{lang === "en" ? "Share Mode: Customize Result Card" : "シェアモード：診断結果カードをカスタマイズ"}</span>
                  </h3>
                  <p className="text-xs text-gray-600 dark:text-slate-300">
                    {lang === "en"
                      ? "Enter your nickname to generate a custom result card for social media and screenshots."
                      : "ニックネームを入力して、SNSへの投稿やスクショに最適なオリジナルカードを作成できます。"}
                  </p>
                </div>

                {/* Nickname input */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1.5">
                    {lang === "en" ? "Your Nickname (Max 12 chars)" : "あなたのニックネーム (最大12文字)"}
                  </label>
                  <input
                    type="text"
                    maxLength={12}
                    value={nickname}
                    onChange={(e) => {
                      setNickname(e.target.value);
                      setCopied(false);
                    }}
                    placeholder={lang === "en" ? "Enter nickname..." : "ニックネームを入力..."}
                    className="w-full min-h-[44px] text-base sm:text-xs px-3 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-[#141b29] text-gray-900 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-400 outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-500/15 transition-all font-medium"
                  />
                </div>

                {/* Live Card Preview */}
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-tr from-rose-500 via-pink-500 to-violet-600 p-1 shadow-lg max-w-sm mx-auto">
                  <div className="bg-white dark:bg-[#141b29] p-4 sm:p-5 rounded-xl space-y-4">
                    <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-2.5 text-[10px] font-bold text-rose-500 dark:text-rose-400 font-mono tracking-wider">
                      <span>ANIME DIAGNOSIS</span>
                      <span>#{Date.now().toString().slice(-4)}</span>
                    </div>

                    <div className="text-center space-y-2.5 py-2">
                      <p className="text-xs font-bold text-gray-500 dark:text-slate-400">
                        {lang === "en"
                          ? `${nickname || "GUEST"}'s Type`
                          : `${nickname ? `${nickname} さん` : "GUEST"} の性格タイプ`}
                      </p>
                      <h4 className="text-xl sm:text-2xl font-black tracking-tight text-transparent bg-gradient-to-r from-rose-500 to-violet-600 dark:from-rose-400 dark:to-violet-400 bg-clip-text break-words">
                        {lang === "en" ? result.typeName : `『 ${result.typeName} 』`}
                      </h4>
                      <p className="text-[11px] text-gray-600 dark:text-slate-300 leading-relaxed px-1 font-medium">
                        {result.typeDescription.slice(0, 80)}...
                      </p>
                    </div>

                    <div className="flex items-end justify-between gap-2 border-t border-gray-100 dark:border-slate-800 pt-3">
                      <div className="flex flex-col space-y-1 min-w-0 flex-1">
                        <span className="text-[9px] text-gray-500 dark:text-slate-400 font-bold uppercase tracking-wider font-mono">Key Traits</span>
                        <div className="flex flex-wrap gap-1">
                          {result.keyTraits.map((t, i) => (
                            <span key={i} className="text-[9px] font-semibold bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300 px-1.5 py-0.5 rounded">
                              {t.startsWith("#") ? t : `#${t}`}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-col items-center justify-center shrink-0">
                        <div className="p-1 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700">
                          <QrCode className="h-6 w-6 text-gray-700 dark:text-slate-200" />
                        </div>
                        <span className="text-[8px] text-gray-500 dark:text-slate-400 font-bold mt-1 tracking-tight">ANIME DIAG</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Text summary block copy CTA */}
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      const topRec = result.recommendations[0];
                      const topTitleEn = topRec?.media?.title?.english || topRec?.media?.title?.userPreferred || topRec?.media?.title?.romaji || topRec?.title || "Anime";
                      const topTitleJa = topRec?.media?.title?.native || topRec?.media?.title?.userPreferred || topRec?.media?.title?.english || topRec?.title || "作品";
                      const shareText = lang === "ja"
                        ? `【アニメ性格診断結果】\n✨ ${nickname ? `${nickname}さん` : "私"}の診断タイプは『${result.typeName}』でした！\n\n💎 性格の特徴：\n${result.keyTraits.map(t => `・${t.startsWith("#") ? t : `#${t}`}`).join("\n")}\n\n🎬 おすすめアニメ第一候補：\n『${topTitleJa}』\nAI推奨理由: ${(topRec?.reason || "").slice(0, 45)}...\n\n#アニメ診断 #AI性格診断 #おすすめアニメ\n${window.location.origin}`
                        : `[Anime Personality Diagnosis]\n✨ ${nickname ? nickname : "My"} result type: "${result.typeName}"!\n\n💎 Key Traits:\n${result.keyTraits.map(t => `• ${t.startsWith("#") ? t : `#${t}`}`).join("\n")}\n\n🎬 Top Anime Match:\n"${topTitleEn}"\nAI Match Reason: ${(topRec?.reason || "").slice(0, 45)}...\n\n#AnimeDiagnose #AIAnimeMatch\n${window.location.origin}`;
                      navigator.clipboard.writeText(shareText);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                    className="w-full min-h-[44px] py-2.5 bg-gray-900 dark:bg-rose-500 hover:bg-gray-800 dark:hover:bg-rose-600 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center space-x-1.5 shadow"
                    id="copy-share-text-btn"
                  >
                    {copied ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-300" />
                        <span className="text-emerald-300 font-extrabold">{lang === "en" ? "Copied to clipboard!" : "クリップボードにコピーしました！"}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        <span>{lang === "en" ? "Copy Results to Clipboard" : "結果をクリップボードにコピー"}</span>
                      </>
                    )}
                  </button>
                  <p className="text-[11px] text-gray-500 dark:text-slate-400 text-center">
                    {lang === "en"
                      ? "You can paste the copied text directly into social media, messaging apps, or blogs."
                      : "コピーしたテキストはそのままSNS、ブログ、LINE等にペーストして共有できます。"}
                  </p>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </motion.div>

      {/* Dynamic Recommended Anime List */}
      <section className="space-y-6 sm:space-y-8">
        <div className="text-center sm:text-left space-y-1">
          <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white flex items-center justify-center sm:justify-start space-x-2">
            <Sparkles className="h-5 w-5 sm:h-6 sm:w-6 text-rose-500 shrink-0" />
            <span>{ui.result.recommendedTitle}</span>
          </h2>
          <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-300">{ui.result.recommendedSub}</p>
        </div>

        <div className="space-y-5 sm:space-y-6">
          {(result?.recommendations || []).filter(Boolean).map((rec: RecommendedAnime, idx: number) => {
            const animeId = rec.media?.id;
            const mainTitle = lang === "en"
              ? (rec.media?.title?.english || rec.media?.title?.userPreferred || rec.media?.title?.romaji || rec.title)
              : (rec.media?.title?.native || rec.media?.title?.userPreferred || rec.media?.title?.english || rec.title);
            const isFav = animeId ? favorites.includes(animeId) : false;
            const score = rec.media?.averageScore ? (rec.media.averageScore / 10).toFixed(1) : null;

            return (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08 * idx }}
                className="group relative flex flex-col md:flex-row overflow-hidden rounded-2xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-[#141b29] shadow-sm hover:shadow-md hover:border-rose-200 dark:hover:border-rose-500/40 transition-all p-4 sm:p-5 gap-4 sm:gap-6"
              >
                {/* Visual Thumbnail or Placeholder */}
                <div className="w-44 mx-auto md:mx-0 md:w-44 shrink-0">
                  <div 
                    onClick={() => animeId && selectAnime(animeId)}
                    className={`relative aspect-[2/3] w-full rounded-xl overflow-hidden bg-gray-100 dark:bg-slate-800 ${animeId ? "cursor-pointer" : ""}`}
                  >
                    {rec.media?.coverImage?.large ? (
                      <img
                        src={rec.media.coverImage.large}
                        alt={mainTitle}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-103"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400 p-4 text-center">
                        <Play className="h-8 w-8 text-gray-400 dark:text-slate-500 mb-2" />
                        <span className="text-[10px] font-semibold">{lang === "ja" ? "イメージ取得中" : "Loading Cover"}</span>
                      </div>
                    )}

                    {score && (
                      <div className="absolute bottom-2.5 left-2.5 flex items-center space-x-1 rounded-lg bg-black/75 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                        <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                        <span>{score}</span>
                      </div>
                    )}

                    <div className="absolute top-2.5 left-2.5 flex h-6 w-6 items-center justify-center rounded-lg bg-rose-500 text-xs font-bold text-white shadow">
                      {idx + 1}
                    </div>
                  </div>
                </div>

                {/* Info and AI Recommendation Reason */}
                <div className="flex-grow flex flex-col justify-between space-y-4 min-w-0">
                  <div className="space-y-2.5 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <h3 
                          onClick={() => animeId && selectAnime(animeId)}
                          className={`text-base sm:text-lg font-bold text-gray-950 dark:text-white break-words ${animeId ? "hover:text-rose-500 dark:hover:text-rose-400 cursor-pointer" : ""} transition-colors`}
                        >
                          {mainTitle}
                        </h3>
                        <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                          {rec.media?.studios?.nodes?.[0]?.name || (lang === "ja" ? "情報未登録" : "Unknown Studio")} {rec.media?.startDate?.year ? `・ ${rec.media.startDate.year}` : ""}
                        </p>
                      </div>

                      {animeId && (
                        <button
                          type="button"
                          onClick={() => toggleFavorite(animeId)}
                          className="shrink-0 flex items-center justify-center min-h-[42px] min-w-[42px] rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 p-2 text-gray-500 dark:text-slate-300 hover:bg-rose-50 dark:hover:bg-rose-500/15 hover:text-rose-500 transition-colors"
                          id={`result-fav-${animeId}`}
                          aria-label={lang === "ja" ? "お気に入り登録" : "Toggle favorite"}
                        >
                          <Heart className={`h-4.5 w-4.5 ${isFav ? "fill-rose-500 text-rose-500" : ""}`} />
                        </button>
                      )}
                    </div>

                    {rec.media?.genres && (
                      <div className="flex flex-wrap gap-1.5">
                        {rec.media.genres.map((g, gIdx) => (
                          <span key={gIdx} className="inline-block rounded bg-rose-50 dark:bg-rose-500/15 px-2 py-0.5 text-[11px] font-medium text-rose-700 dark:text-rose-300">
                            {lang === "ja" ? translateGenreToJapanese(g) : g}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Recommendation reason */}
                    <div className="bg-gray-50 dark:bg-[#1c2536] rounded-xl p-3.5 border border-gray-200/70 dark:border-slate-700/70 mt-2">
                      <p className="text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center space-x-1 mb-1">
                        <Sparkles className="h-3.5 w-3.5 text-rose-500 dark:text-rose-400 shrink-0" />
                        <span>{ui.result.aiReasonBadge}</span>
                      </p>
                      <p className="text-xs sm:text-sm text-gray-700 dark:text-slate-200 leading-relaxed">
                        {rec.reason}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                    {animeId && (
                      <button
                        type="button"
                        onClick={() => selectAnime(animeId)}
                        className="inline-flex items-center justify-center space-x-1.5 min-h-[42px] px-3.5 py-2 rounded-xl bg-gray-900 dark:bg-rose-500 text-white text-xs font-bold hover:bg-gray-800 dark:hover:bg-rose-600 transition-colors"
                        id={`result-detail-btn-${animeId}`}
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>{ui.result.viewDetailsBtn}</span>
                      </button>
                    )}
                    
                    <a
                      href="https://www.video.unext.jp/"
                      target="_blank"
                      rel="noopener noreferrer"
                      referrerPolicy="no-referrer"
                      className="inline-flex items-center justify-center space-x-1.5 min-h-[42px] px-3.5 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 text-xs font-bold hover:bg-gray-50 dark:hover:bg-slate-700 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                    >
                      <span>{lang === "ja" ? "U-NEXT で探す" : "Search on U-NEXT"}</span>
                      <ExternalLink className="h-3.5 w-3.5 text-gray-400 dark:text-slate-400" />
                    </a>
                    <a
                      href="https://tv.dmm.com/vod/"
                      target="_blank"
                      rel="noopener noreferrer"
                      referrerPolicy="no-referrer"
                      className="inline-flex items-center justify-center space-x-1.5 min-h-[42px] px-3.5 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 text-xs font-bold hover:bg-gray-50 dark:hover:bg-slate-700 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                    >
                      <span>{lang === "ja" ? "DMM TV で探す" : "Search on DMM TV"}</span>
                      <ExternalLink className="h-3.5 w-3.5 text-gray-400 dark:text-slate-400" />
                    </a>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Retake section */}
      <section className="flex flex-col sm:flex-row items-center justify-between p-5 sm:p-6 rounded-3xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-[#141b29] gap-4 shadow-sm">
        <div className="text-center sm:text-left">
          <h3 className="text-sm sm:text-base font-bold text-gray-900 dark:text-white">{lang === "ja" ? "回答をやり直しますか？" : "Want to retake the diagnosis?"}</h3>
          <p className="text-xs text-gray-600 dark:text-slate-300 mt-1">{lang === "ja" ? "別の価値観や気分で回答すると、異なる診断タイプや新しいアニメとの出会いがあります。" : "Answering with a different mood or perspective will yield new personality insights and anime matches."}</p>
        </div>
        <button
          type="button"
          onClick={() => setView("diagnose")}
          className="flex w-full sm:w-auto min-h-[48px] items-center justify-center space-x-1.5 px-5 py-3 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs sm:text-sm font-bold transition-transform hover:scale-[1.02] shrink-0"
          id="retake-diagnosis-btn"
        >
          <RefreshCw className="h-4 w-4" />
          <span>{ui.result.retakeBtn}</span>
        </button>
      </section>
    </div>
  );
}
