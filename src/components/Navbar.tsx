import React, { useState } from "react";
import { Sparkles, Search, User, Settings, Sun, Moon, Globe, Home, Menu, X, FileText, Shield, Mail } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";

interface NavbarProps {
  currentView: string;
  setView: (view: string) => void;
  favoritesCount: number;
  isDarkMode?: boolean;
  toggleDarkMode?: () => void;
  isAdminAuthenticated?: boolean;
}

export default function Navbar({
  currentView,
  setView,
  favoritesCount,
  isDarkMode,
  toggleDarkMode,
  isAdminAuthenticated,
}: NavbarProps) {
  const { lang, toggleLang, ui } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavigate = (view: string) => {
    setView(view);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b border-gray-200/80 dark:border-slate-800 bg-[var(--surface-nav)] backdrop-blur-xl transition-colors duration-200">
        <div className="mx-auto flex h-14 md:h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => handleNavigate("home")}
            className="flex min-w-0 items-center gap-2 text-left group focus:outline-none"
            id="nav-logo"
          >
            <div className="flex h-8 w-8 md:h-9 md:w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-rose-500 via-pink-500 to-violet-500 shadow-md shadow-rose-500/15 transition-transform group-hover:scale-105">
              <Sparkles className="h-4 w-4 md:h-5 md:w-5 text-white" />
            </div>
            <div className="flex min-w-0 items-baseline gap-1.5">
              <span className="truncate text-base sm:text-lg md:text-xl font-extrabold tracking-tight text-gray-950 dark:text-white font-sans">
                {ui.appName}
              </span>
              <span className="hidden sm:inline text-rose-500 dark:text-rose-400 text-xs sm:text-sm font-semibold shrink-0">
                Diagnose
              </span>
              <span className="hidden lg:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 shrink-0">
                {lang === "ja" ? "公式API連動" : "AniList Linked"}
              </span>
            </div>
          </button>

          {/* Desktop Menu */}
          <nav className="hidden md:flex items-center space-x-5 lg:space-x-7 shrink-0" aria-label="Primary Navigation">
            <button
              type="button"
              onClick={() => handleNavigate("home")}
              className={`text-sm font-medium whitespace-nowrap transition-colors ${
                currentView === "home"
                  ? "text-rose-600 dark:text-rose-400 font-semibold"
                  : "text-gray-600 dark:text-slate-300 hover:text-gray-950 dark:hover:text-white"
              }`}
              id="nav-btn-home"
            >
              {ui.nav.home}
            </button>
            <button
              type="button"
              onClick={() => handleNavigate("diagnose")}
              className={`flex items-center space-x-1.5 px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-colors border ${
                currentView === "diagnose"
                  ? "bg-rose-500 text-white border-rose-500 shadow-sm shadow-rose-500/20"
                  : "bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-200/70 dark:border-rose-500/30 hover:bg-rose-100 dark:hover:bg-rose-500/25"
              }`}
              id="nav-btn-diagnose"
            >
              <Sparkles className="h-4 w-4 shrink-0" />
              <span>{ui.nav.diagnose}</span>
            </button>
            <button
              type="button"
              onClick={() => handleNavigate("search")}
              className={`flex items-center space-x-1 text-sm font-medium whitespace-nowrap transition-colors ${
                currentView === "search"
                  ? "text-rose-600 dark:text-rose-400 font-semibold"
                  : "text-gray-600 dark:text-slate-300 hover:text-gray-950 dark:hover:text-white"
              }`}
              id="nav-btn-search"
            >
              <Search className="h-4 w-4 mr-0.5 shrink-0" />
              <span>{ui.nav.search}</span>
            </button>
            <button
              type="button"
              onClick={() => handleNavigate("mypage")}
              className={`flex items-center space-x-1 text-sm font-medium whitespace-nowrap transition-colors relative ${
                currentView === "mypage"
                  ? "text-rose-600 dark:text-rose-400 font-semibold"
                  : "text-gray-600 dark:text-slate-300 hover:text-gray-950 dark:hover:text-white"
              }`}
              id="nav-btn-mypage"
            >
              <User className="h-4 w-4 mr-0.5 shrink-0" />
              <span>{ui.nav.mypage}</span>
              {favoritesCount > 0 && (
                <span className="ml-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                  {favoritesCount}
                </span>
              )}
            </button>

            {/* Language Toggle Button */}
            <button
              type="button"
              onClick={toggleLang}
              className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors"
              id="lang-toggle-btn"
              title={lang === "ja" ? "Switch to English" : "日本語に切り替え"}
            >
              <Globe className="h-3.5 w-3.5 text-rose-500 dark:text-rose-400" />
              <span>{lang === "ja" ? "EN" : "日本語"}</span>
            </button>

            {toggleDarkMode && (
              <button
                type="button"
                onClick={toggleDarkMode}
                className="p-2 rounded-xl text-gray-600 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-center"
                id="theme-toggle-desktop"
                title={isDarkMode ? "Light Mode" : "Dark Mode"}
                aria-label={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
              >
                {isDarkMode ? (
                  <Sun className="h-4.5 w-4.5 text-amber-400" />
                ) : (
                  <Moon className="h-4.5 w-4.5 text-slate-600" />
                )}
              </button>
            )}
            {isAdminAuthenticated && (
              <button
                type="button"
                onClick={() => handleNavigate("admin")}
                className={`p-2 rounded-xl transition-colors ${
                  currentView === "admin"
                    ? "text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/15"
                    : "text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white"
                }`}
                id="nav-btn-admin"
                title="Admin View"
              >
                <Settings className="h-4 w-4" />
              </button>
            )}
          </nav>

          {/* Mobile Compact Header Controls (fits cleanly from 320px+) */}
          <div className="flex md:hidden items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={toggleLang}
              className="flex items-center justify-center min-h-[40px] px-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors"
              id="mobile-lang-toggle"
              title="Switch Language"
            >
              <Globe className="h-3.5 w-3.5 text-rose-500 dark:text-rose-400 mr-1" />
              <span>{lang === "ja" ? "EN" : "JP"}</span>
            </button>

            {toggleDarkMode && (
              <button
                type="button"
                onClick={toggleDarkMode}
                className="flex items-center justify-center min-h-[40px] min-w-[40px] rounded-xl text-gray-600 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
                id="theme-toggle-mobile"
                title={isDarkMode ? "Light Mode" : "Dark Mode"}
                aria-label={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
              >
                {isDarkMode ? (
                  <Sun className="h-5 w-5 text-amber-400" />
                ) : (
                  <Moon className="h-5 w-5 text-slate-700" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
              id="mobile-menu-toggle"
              aria-expanded={mobileMenuOpen}
              aria-label={lang === "ja" ? "メニューを開く" : "Toggle menu"}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Expandable Drawer Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-gray-200 dark:border-slate-800 bg-white dark:bg-[#141b29] px-4 py-3 space-y-1.5 shadow-xl">
            <button
              type="button"
              onClick={() => handleNavigate("diagnose")}
              className="flex w-full items-center justify-between rounded-xl bg-gradient-to-r from-rose-500 to-violet-600 px-4 py-3 text-sm font-bold text-white shadow-sm min-h-[48px]"
            >
              <span className="flex items-center gap-2.5">
                <Sparkles className="h-4 w-4" />
                <span>{ui.nav.diagnose}</span>
              </span>
              <span className="text-xs opacity-90">{lang === "ja" ? "15問・無料" : "Free Quiz"}</span>
            </button>

            <button
              type="button"
              onClick={() => handleNavigate("home")}
              className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold min-h-[44px] transition-colors ${
                currentView === "home"
                  ? "bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300"
                  : "text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-800"
              }`}
            >
              <Home className="h-4 w-4 shrink-0" />
              <span>{ui.nav.home}</span>
            </button>

            <button
              type="button"
              onClick={() => handleNavigate("search")}
              className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold min-h-[44px] transition-colors ${
                currentView === "search"
                  ? "bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300"
                  : "text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-800"
              }`}
            >
              <Search className="h-4 w-4 shrink-0" />
              <span>{ui.nav.search}</span>
            </button>

            <button
              type="button"
              onClick={() => handleNavigate("mypage")}
              className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold min-h-[44px] transition-colors ${
                currentView === "mypage"
                  ? "bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300"
                  : "text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-800"
              }`}
            >
              <span className="flex items-center gap-3">
                <User className="h-4 w-4 shrink-0" />
                <span>{ui.nav.mypage}</span>
              </span>
              {favoritesCount > 0 && (
                <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-bold text-white">
                  {favoritesCount}
                </span>
              )}
            </button>

            <div className="pt-2 mt-2 border-t border-gray-100 dark:border-slate-800 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleNavigate("about")}
                className="flex flex-col items-center justify-center gap-1 rounded-xl py-2.5 px-2 text-[11px] font-medium text-gray-600 dark:text-slate-300 bg-gray-50 dark:bg-slate-800/70 hover:text-gray-900 dark:hover:text-white min-h-[44px]"
              >
                <FileText className="h-3.5 w-3.5" />
                <span className="truncate max-w-full">{ui.footer.aboutUs}</span>
              </button>
              <button
                type="button"
                onClick={() => handleNavigate("privacy")}
                className="flex flex-col items-center justify-center gap-1 rounded-xl py-2.5 px-2 text-[11px] font-medium text-gray-600 dark:text-slate-300 bg-gray-50 dark:bg-slate-800/70 hover:text-gray-900 dark:hover:text-white min-h-[44px]"
              >
                <Shield className="h-3.5 w-3.5" />
                <span className="truncate max-w-full">{lang === "ja" ? "プライバシー" : "Privacy"}</span>
              </button>
              <button
                type="button"
                onClick={() => handleNavigate("contact")}
                className="flex flex-col items-center justify-center gap-1 rounded-xl py-2.5 px-2 text-[11px] font-medium text-gray-600 dark:text-slate-300 bg-gray-50 dark:bg-slate-800/70 hover:text-gray-900 dark:hover:text-white min-h-[44px]"
              >
                <Mail className="h-3.5 w-3.5" />
                <span className="truncate max-w-full">{ui.footer.contactUs}</span>
              </button>
            </div>

            {isAdminAuthenticated && (
              <button
                type="button"
                onClick={() => handleNavigate("admin")}
                className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-xs font-semibold text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 min-h-[44px]"
              >
                <Settings className="h-4 w-4 shrink-0" />
                <span>{ui.nav.admin}</span>
              </button>
            )}
          </div>
        )}
      </header>

      {/* Fixed Mobile Bottom Tab Bar (Easy thumb access & clear "AI診断" label) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-gray-200 dark:border-slate-800 bg-white/95 dark:bg-[#0b0f19]/95 backdrop-blur-lg"
        aria-label="Mobile Bottom Navigation"
      >
        <div className="grid grid-cols-4 h-14 max-w-md mx-auto">
          <button
            type="button"
            onClick={() => handleNavigate("home")}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              currentView === "home"
                ? "text-rose-600 dark:text-rose-400"
                : "text-gray-600 dark:text-slate-400"
            }`}
            id="mobile-tab-home"
          >
            <Home className="h-5 w-5" />
            <span className="leading-none">{lang === "ja" ? "ホーム" : "Home"}</span>
          </button>

          <button
            type="button"
            onClick={() => handleNavigate("diagnose")}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-colors ${
              currentView === "diagnose" || currentView === "result"
                ? "text-rose-600 dark:text-rose-400"
                : "text-rose-500 dark:text-rose-400"
            }`}
            id="mobile-nav-diagnose"
          >
            <Sparkles className="h-5 w-5" />
            <span className="leading-none">{lang === "ja" ? "AI診断" : "Diagnose"}</span>
          </button>

          <button
            type="button"
            onClick={() => handleNavigate("search")}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              currentView === "search"
                ? "text-rose-600 dark:text-rose-400"
                : "text-gray-600 dark:text-slate-400"
            }`}
            id="mobile-nav-search"
          >
            <Search className="h-5 w-5" />
            <span className="leading-none">{lang === "ja" ? "探す" : "Search"}</span>
          </button>

          <button
            type="button"
            onClick={() => handleNavigate("mypage")}
            className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              currentView === "mypage"
                ? "text-rose-600 dark:text-rose-400"
                : "text-gray-600 dark:text-slate-400"
            }`}
            id="mobile-nav-mypage"
          >
            <div className="relative">
              <User className="h-5 w-5" />
              {favoritesCount > 0 && (
                <span className="absolute -top-1 -right-2 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                  {favoritesCount}
                </span>
              )}
            </div>
            <span className="leading-none">{lang === "ja" ? "マイページ" : "My Page"}</span>
          </button>
        </div>
      </nav>
    </>
  );
}
