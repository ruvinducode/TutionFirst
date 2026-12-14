import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { translateToSinhala } from './sinhalaDictionary';

export type AppLanguage = 'en' | 'si';

const STORAGE_KEY = 'tutionfirst_lang';
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'CODE', 'PRE', 'SVG']);
const TRANSLATABLE_ATTRS = ['placeholder', 'title'] as const;

interface LanguageContextValue {
  lang: AppLanguage;
  setLang: (next: AppLanguage) => void;
  toggleLang: () => void;
  t: (en: string, si?: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'en',
  setLang: () => {},
  toggleLang: () => {},
  t: (en) => en,
});

// WeakMaps store the pristine English strings so toggling සිංහල -> EN restores 100% cleanly
const originalTextMap = new WeakMap<Text, string>();
const translatedTextMap = new WeakMap<Text, string>();
const originalAttrMap = new WeakMap<Element, Map<string, string>>();
const translatedAttrMap = new WeakMap<Element, Map<string, string>>();

function isInsideNoTranslate(node: Node | null, isTextNode = false): boolean {
  let curr: Node | null = node;
  while (curr && curr !== document.body) {
    if (curr.nodeType === Node.ELEMENT_NODE) {
      const el = curr as Element;
      if (SKIP_TAGS.has(el.tagName)) return true;
      if (isTextNode && (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT')) return true;
      if (el.getAttribute('data-no-translate') === 'true') return true;
    }
    curr = curr.parentNode;
  }
  return false;
}

function applySinhalaToTextNode(textNode: Text): void {
  if (isInsideNoTranslate(textNode.parentNode, true)) return;
  const current = textNode.nodeValue ?? '';
  if (!current.trim()) return;

  // If this text node currently holds the exact value we already translated, skip
  if (translatedTextMap.get(textNode) === current) return;

  // Otherwise React (or initial render) wrote a new source value — store it as original English
  originalTextMap.set(textNode, current);
  const translated = translateToSinhala(current);
  if (translated !== current) {
    translatedTextMap.set(textNode, translated);
    textNode.nodeValue = translated;
  }
}

function restoreEnglishToTextNode(textNode: Text): void {
  const original = originalTextMap.get(textNode);
  if (original !== undefined && textNode.nodeValue !== original) {
    textNode.nodeValue = original;
  }
  translatedTextMap.delete(textNode);
}

function applySinhalaToElementAttrs(el: Element): void {
  if (SKIP_TAGS.has(el.tagName) || isInsideNoTranslate(el)) return;
  for (const attr of TRANSLATABLE_ATTRS) {
    const val = el.getAttribute(attr);
    if (!val || !val.trim()) continue;

    let transMap = translatedAttrMap.get(el);
    if (transMap?.get(attr) === val) continue;

    let origMap = originalAttrMap.get(el);
    if (!origMap) {
      origMap = new Map<string, string>();
      originalAttrMap.set(el, origMap);
    }
    origMap.set(attr, val);

    const translated = translateToSinhala(val);
    if (translated !== val) {
      if (!transMap) {
        transMap = new Map<string, string>();
        translatedAttrMap.set(el, transMap);
      }
      transMap.set(attr, translated);
      el.setAttribute(attr, translated);
    }
  }
}

function restoreEnglishToElementAttrs(el: Element): void {
  const origMap = originalAttrMap.get(el);
  if (!origMap) return;
  for (const [attr, origVal] of origMap.entries()) {
    if (el.getAttribute(attr) !== origVal) {
      el.setAttribute(attr, origVal);
    }
  }
  translatedAttrMap.delete(el);
}

function walkAndApply(root: Node, lang: AppLanguage): void {
  if (root.nodeType === Node.TEXT_NODE) {
    if (lang === 'si') applySinhalaToTextNode(root as Text);
    else restoreEnglishToTextNode(root as Text);
    return;
  }

  if (root.nodeType === Node.ELEMENT_NODE) {
    const el = root as Element;
    if (SKIP_TAGS.has(el.tagName) || el.getAttribute('data-no-translate') === 'true') return;
    if (lang === 'si') applySinhalaToElementAttrs(el);
    else restoreEnglishToElementAttrs(el);
  }

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  let current = walker.nextNode();
  while (current) {
    if (current.nodeType === Node.TEXT_NODE) {
      if (lang === 'si') applySinhalaToTextNode(current as Text);
      else restoreEnglishToTextNode(current as Text);
    } else if (current.nodeType === Node.ELEMENT_NODE) {
      if (lang === 'si') applySinhalaToElementAttrs(current as Element);
      else restoreEnglishToElementAttrs(current as Element);
    }
    current = walker.nextNode();
  }
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<AppLanguage>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return saved === 'si' ? 'si' : 'en';
    } catch {
      return 'en';
    }
  });

  const setLang = useCallback((next: AppLanguage) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'en' ? 'si' : 'en');
  }, [lang, setLang]);

  const t = useCallback(
    (en: string, si?: string) => {
      if (lang === 'en') return en;
      return si ?? translateToSinhala(en);
    },
    [lang],
  );

  // Sync <html lang>, <title>, and run the React-safe DOM translator
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title =
      lang === 'si'
        ? 'TutionFirst — ශ්‍රී ලංකා අ.පො.ස. උසස් පෙළ සහ සාමාන්‍ය පෙළ උපකාරක පන්ති ආයතනය'
        : 'TutionFirst — Sri Lanka G.C.E. A/L & O/L Tuition Institute';

    const rootEl = document.getElementById('root') || document.body;

    if (lang === 'en') {
      walkAndApply(rootEl, 'en');
      return;
    }

    // Initial pass for current screen
    walkAndApply(rootEl, 'si');

    // Observe dynamic React renders (tab switches, modals, Firestore loads, toasts)
    let isApplying = false;
    const observer = new MutationObserver((mutations) => {
      if (isApplying) return;
      isApplying = true;
      try {
        for (const m of mutations) {
          if (m.type === 'characterData' && m.target.nodeType === Node.TEXT_NODE) {
            applySinhalaToTextNode(m.target as Text);
          } else if (m.type === 'attributes' && m.target.nodeType === Node.ELEMENT_NODE) {
            applySinhalaToElementAttrs(m.target as Element);
          } else if (m.type === 'childList') {
            m.addedNodes.forEach((node) => {
              walkAndApply(node, 'si');
            });
          }
        }
      } finally {
        isApplying = false;
      }
    });

    observer.observe(rootEl, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['placeholder', 'title'],
    });

    return () => {
      observer.disconnect();
    };
  }, [lang]);

  const value = useMemo(
    () => ({ lang, setLang, toggleLang, t }),
    [lang, setLang, toggleLang, t],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}

interface LanguageSwitcherProps {
  variant?: 'light' | 'dark' | 'compact';
  className?: string;
}

export function LanguageSwitcher({ variant = 'light', className = '' }: LanguageSwitcherProps) {
  const { lang, setLang } = useLanguage();

  if (variant === 'compact') {
    return (
      <button
        type="button"
        data-no-translate="true"
        onClick={() => setLang(lang === 'en' ? 'si' : 'en')}
        title={lang === 'en' ? 'Switch to Sinhala (සිංහල)' : 'Switch to English'}
        aria-label={lang === 'en' ? 'Switch to Sinhala' : 'Switch to English'}
        className={`w-full flex items-center justify-center py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 ${className}`}
      >
        {lang === 'en' ? 'සිං' : 'EN'}
      </button>
    );
  }

  const isDark = variant === 'dark';

  return (
    <div
      data-no-translate="true"
      role="group"
      aria-label="Language selector"
      className={`inline-flex items-center p-0.5 rounded-lg border ${
        isDark
          ? 'bg-slate-900/90 border-slate-700'
          : 'bg-slate-100 border-slate-200'
      } ${className}`}
    >
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
          lang === 'en'
            ? isDark
              ? 'bg-blue-600 text-white'
              : 'bg-white text-slate-900 shadow-xs'
            : isDark
              ? 'text-slate-400 hover:text-white'
              : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        <span>EN</span>
      </button>
      <button
        type="button"
        onClick={() => setLang('si')}
        aria-pressed={lang === 'si'}
        className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
          lang === 'si'
            ? isDark
              ? 'bg-blue-600 text-white'
              : 'bg-white text-slate-900 shadow-xs'
            : isDark
              ? 'text-slate-400 hover:text-white'
              : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        <span>සිංහල</span>
      </button>
    </div>
  );
}
