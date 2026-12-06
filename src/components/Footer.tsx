import React from "react";
import { Sparkles, Heart, ShieldAlert } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";

interface FooterProps {
  setView: (view: string) => void;
}

export default function Footer({ setView }: FooterProps) {
  const { lang, ui } = useLanguage();
  const currentYear = new Date().getFullYear();

  const navigate = (view: string) => {
    setView(view);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="mt-auto border-t border-gray-200 dark:border-slate-800 bg-gray-50/80 dark:bg-[#0e1422] py-10 sm:py-12 text-gray-600 dark:text-slate-300 font-sans transition-colors duration-200">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          
          {/* Brand and Policy */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center space-x-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-500">
                <Sparkles className="h-4 w-4 text-white" />
              </div>
              <span className="text-gray-950 dark:text-white font-bold tracking-tight text-base">
                {ui.appName} <span className="text-rose-500 dark:text-rose-400 text-xs">Diagnose</span>
              </span>
            </div>
            <p className="text-sm text-gray-600 dark:text-slate-300 max-w-md leading-relaxed">
              {ui.footer.brandDesc}
            </p>
            <div className="flex items-start space-x-2.5 text-xs bg-white dark:bg-[#141b29] border border-gray-200/80 dark:border-slate-800 rounded-xl p-3.5 shadow-sm max-w-md">
              <ShieldAlert className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold text-gray-800 dark:text-slate-100">{ui.footer.copyrightTitle}</p>
                <p className="leading-relaxed text-gray-600 dark:text-slate-300">
                  {ui.footer.copyrightText}
                </p>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div className="md:col-span-2 space-y-3 text-sm">
            <h4 className="font-semibold text-gray-950 dark:text-white tracking-wide">{ui.footer.sitemapTitle}</h4>
            <ul className="space-y-1.5">
              <li>
                <button type="button" onClick={() => navigate("home")} className="min-h-[36px] inline-flex items-center hover:text-gray-950 dark:hover:text-white transition-colors text-left">
                  {ui.nav.home}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate("diagnose")} className="min-h-[36px] inline-flex items-center hover:text-gray-950 dark:hover:text-white transition-colors text-left">
                  {ui.nav.diagnose}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate("search")} className="min-h-[36px] inline-flex items-center hover:text-gray-950 dark:hover:text-white transition-colors text-left">
                  {ui.nav.search}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate("mypage")} className="min-h-[36px] inline-flex items-center hover:text-gray-950 dark:hover:text-white transition-colors text-left">
                  {ui.nav.mypage}
                </button>
              </li>
            </ul>
          </div>

          {/* Site Info & Policies */}
          <div className="md:col-span-2 space-y-3 text-sm">
            <h4 className="font-semibold text-gray-950 dark:text-white tracking-wide">{ui.footer.siteInfoTitle}</h4>
            <ul className="space-y-1.5">
              <li>
                <button
                  type="button"
                  onClick={() => navigate("about")}
                  className="min-h-[36px] inline-flex items-center hover:text-gray-950 dark:hover:text-white transition-colors text-left"
                  id="footer-link-about"
                >
                  {ui.footer.aboutUs}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate("privacy")}
                  className="min-h-[36px] inline-flex items-center hover:text-gray-950 dark:hover:text-white transition-colors text-left"
                  id="footer-link-privacy"
                >
                  {ui.footer.privacyPolicy}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate("contact")}
                  className="min-h-[36px] inline-flex items-center hover:text-gray-950 dark:hover:text-white transition-colors text-left"
                  id="footer-link-contact"
                >
                  {ui.footer.contactUs}
                </button>
              </li>
            </ul>
          </div>

          {/* Affiliate Disclosure */}
          <div className="md:col-span-3 space-y-3 text-xs">
            <h4 className="font-semibold text-gray-950 dark:text-white text-sm tracking-wide">{ui.footer.affiliateTitle}</h4>
            <p className="leading-relaxed text-gray-600 dark:text-slate-300">
              {ui.footer.affiliateText}
            </p>
            <div className="flex items-center space-x-1.5 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
              <div className="h-1.5 w-1.5 rounded-full bg-emerald-500"></div>
              <span>{ui.footer.verifiedBadge}</span>
            </div>
          </div>
        </div>

        {/* Disclaimer Box */}
        <div className="mt-8 rounded-2xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-[#141b29] p-4 text-xs text-gray-600 dark:text-slate-300 shadow-xs">
          <div className="flex items-center space-x-2 font-bold text-gray-800 dark:text-slate-100 mb-1.5">
            <ShieldAlert className="h-4 w-4 text-rose-500 shrink-0" />
            <span>{lang === "ja" ? "免責事項・利用上の注意" : "Disclaimer & Terms"}</span>
          </div>
          <p className="leading-relaxed text-gray-600 dark:text-slate-300">{ui.footer.disclaimer}</p>
        </div>

        <div className="mt-8 border-t border-gray-200 dark:border-slate-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-500 dark:text-slate-400">
          <p className="flex items-center text-center">
            <span>© {currentYear} Anime Diagnose. All rights reserved.</span>
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
            <button type="button" onClick={() => navigate("about")} className="min-h-[36px] hover:text-gray-800 dark:hover:text-white transition-colors">
              {ui.footer.aboutUs}
            </button>
            <button type="button" onClick={() => navigate("privacy")} className="min-h-[36px] hover:text-gray-800 dark:hover:text-white transition-colors">
              {ui.footer.privacyPolicy}
            </button>
            <button type="button" onClick={() => navigate("contact")} className="min-h-[36px] hover:text-gray-800 dark:hover:text-white transition-colors">
              {ui.footer.contactUs}
            </button>
          </div>
          <p className="flex items-center">
            Made with <Heart className="h-3 w-3 text-rose-500 mx-1" /> using Gemini AI & AniList
          </p>
        </div>
      </div>
    </footer>
  );
}
