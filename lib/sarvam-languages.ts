export const voiceLanguages = {
  en: { label: "English", name: "English" },
  hi: { label: "हिन्दी", name: "Hindi in Devanagari" },
  pa: { label: "ਪੰਜਾਬੀ", name: "Punjabi in Gurmukhi" },
  mr: { label: "मराठी", name: "Marathi in Devanagari" },
  bn: { label: "বাংলা", name: "Bengali" },
  gu: { label: "ગુજરાતી", name: "Gujarati" },
  kn: { label: "ಕನ್ನಡ", name: "Kannada" },
  ml: { label: "മലയാളം", name: "Malayalam" },
  od: { label: "ଓଡ଼ିଆ", name: "Odia" },
  ta: { label: "தமிழ்", name: "Tamil" },
  te: { label: "తెలుగు", name: "Telugu" },
} as const;
export type VoiceLanguage = keyof typeof voiceLanguages;
export function languageCode(language: VoiceLanguage) {
  return language + "-IN";
}
