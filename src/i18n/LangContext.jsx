import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import si from './si.js';

// Language switch for the whole app: English ('en') or Sinhala ('si').
// t('English text') returns the Sinhala text when Sinhala is on. Sinhala comes from si.js,
// plus anything added while the app runs with addWords() (for example a new course's Sinhala title).
// Text with {name} slots: t('Welcome, {name}!', { name }).
// A text with no Sinhala version simply shows as it was written.

const KEY = 'ep-lang';
const fill = (text, vars) => (vars ? text.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '') : text);

const translate = (words, text, vars) => {
  if (!words || typeof text !== 'string') return fill(text, vars);
  if (words[text]) return fill(words[text], vars);
  // "Enrolled in: React Course" -> translate the label and the name separately
  const cut = text.indexOf(': ');
  if (cut > 0) {
    const head = text.slice(0, cut + 1);
    const tail = text.slice(cut + 2);
    if (words[head]) return `${words[head]} ${words[tail] ?? tail}`;
  }
  return fill(text, vars);
};

const LangContext = createContext(null);
export const useLang = () => useContext(LangContext);

export function LangProvider({ children }) {
  const [lang, setLangState] = useState(() => (localStorage.getItem(KEY) === 'si' ? 'si' : 'en'));
  const [extra, setExtra] = useState({});

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next) => {
    localStorage.setItem(KEY, next);
    setLangState(next);
  }, []);

  // addWords({ 'English text': 'සිංහල පාඨය' }). Empty Sinhala values are ignored.
  const addWords = useCallback((pairs) => {
    const clean = Object.fromEntries(Object.entries(pairs).filter(([en, text]) => en && text && text.trim()));
    if (Object.keys(clean).length) setExtra((old) => ({ ...old, ...clean }));
  }, []);

  const value = useMemo(() => {
    const words = lang === 'si' ? { ...si, ...extra } : null;
    return { lang, setLang, addWords, t: (text, vars) => translate(words, text, vars) };
  }, [lang, extra, setLang, addWords]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}
