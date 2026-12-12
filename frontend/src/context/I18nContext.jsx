import React, { createContext, useContext, useState, useEffect } from 'react';
import enDict from '../i18n/en.json';
import hiDict from '../i18n/hi.json';

const dictionaries = {
  en: enDict,
  hi: hiDict
};

const I18nContext = createContext();

// Helper to look up dotted paths e.g. "hero.headlinePrefix" or flat keys
// MUST strictly return a string (never an object) to prevent React child rendering errors
function lookup(dict, key) {
  if (!dict || !key) return null;

  if (key.includes('.')) {
    const parts = key.split('.');
    let current = dict;
    for (const part of parts) {
      if (current && typeof current === 'object' && current[part] !== undefined) {
        current = current[part];
      } else {
        return null;
      }
    }
    return typeof current === 'string' ? current : null;
  }

  // Check if direct key is a string
  if (typeof dict[key] === 'string') {
    return dict[key];
  }

  // Check in nav section for convenience (e.g. 'howItWorks', 'home', etc.)
  if (dict.nav && typeof dict.nav[key] === 'string') {
    return dict.nav[key];
  }

  return null;
}

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(() => {
    return localStorage.getItem('neuroguard_lang') || 'en';
  });

  useEffect(() => {
    localStorage.setItem('neuroguard_lang', lang);
  }, [lang]);

  const toggleLang = () => {
    setLang((prev) => (prev === 'en' ? 'hi' : 'en'));
  };

  const t = (key, fallback) => {
    const val = lookup(dictionaries[lang], key) || lookup(dictionaries['en'], key);
    if (typeof val === 'string' || typeof val === 'number') return val;

    // Backward compatibility for common legacy keys
    const legacyFlat = {
      home: lang === 'hi' ? 'होम' : 'Home',
      howItWorks: lang === 'hi' ? 'यह कैसे काम करता है' : 'How It Works',
      modelTransparency: lang === 'hi' ? 'मॉडल पारदर्शिता' : 'Model Transparency',
      assessment: lang === 'hi' ? 'जोखिम जांच' : 'Assessment',
      dashboard: lang === 'hi' ? 'डैशबोर्ड' : 'Dashboard',
      history: lang === 'hi' ? 'इतिहास' : 'History',
      profile: lang === 'hi' ? 'प्रोफ़ाइल' : 'Profile',
      signIn: lang === 'hi' ? 'लॉग इन' : 'Sign In',
      logout: lang === 'hi' ? 'लॉग आउट' : 'Log Out',
      heroSub: lookup(dictionaries[lang], 'hero.sub'),
      clinicallyInspired: lookup(dictionaries[lang], 'hero.tag'),
      explainableAI: lookup(dictionaries[lang], 'hero.explainableAi'),
      privateSafe: lookup(dictionaries[lang], 'hero.privateEncrypted'),
      statRecords: lookup(dictionaries[lang], 'stats.records'),
      statAuc: lookup(dictionaries[lang], 'stats.rocAuc'),
      statFactors: lookup(dictionaries[lang], 'stats.factors'),
      statExplainable: lookup(dictionaries[lang], 'stats.explainable'),
      fastTitle: lookup(dictionaries[lang], 'fast.title'),
      fastSubtitle: lookup(dictionaries[lang], 'fast.subtitle'),
      faceTitle: lookup(dictionaries[lang], 'fast.fTitle'),
      faceDesc: lookup(dictionaries[lang], 'fast.fDesc'),
      armTitle: lookup(dictionaries[lang], 'fast.aTitle'),
      armDesc: lookup(dictionaries[lang], 'fast.aDesc'),
      speechTitle: lookup(dictionaries[lang], 'fast.sTitle'),
      speechDesc: lookup(dictionaries[lang], 'fast.sDesc'),
      timeTitle: lookup(dictionaries[lang], 'fast.tTitle'),
      timeDesc: lookup(dictionaries[lang], 'fast.tDesc'),
      emergencyIndia: lookup(dictionaries[lang], 'fast.emergencyIndia'),
      emergencyUS: lookup(dictionaries[lang], 'fast.emergencyUS'),
      disclaimerTitle: lookup(dictionaries[lang], 'disclaimer.title'),
      disclaimerText: lookup(dictionaries[lang], 'disclaimer.text')
    };

    if (legacyFlat[key] && typeof legacyFlat[key] === 'string') return legacyFlat[key];
    if (typeof fallback === 'string') return fallback;
    if (typeof key === 'string') return key;
    return '';
  };

  return (
    <I18nContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return context;
}

export function useT() {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error('useT must be used within an I18nProvider');
  }
  return context.t;
}
