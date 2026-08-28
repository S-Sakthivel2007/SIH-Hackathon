import { en } from "./en";
import { ta } from "./ta";
import { hi } from "./hi";
import { LanguageCode } from "../types";

export const translations = {
  en,
  ta,
  hi,
};

export type TranslationKeys = typeof en;

export const getTranslation = (lang: LanguageCode = "en"): TranslationKeys => {
  return translations[lang] || translations.en;
};