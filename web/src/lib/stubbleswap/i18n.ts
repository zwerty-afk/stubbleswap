export const locales = ["en", "hi", "pa"] as const; // add more Indian languages here
export type Locale = (typeof locales)[number];

const dict = {
  en: { sell: "Sell crop residue", offers: "Offers", pickups: "Pickups", help: "Help", home: "Home",
        advance: "Advance", balance: "Balance", pending: "Pending", paid: "Paid", failed: "Failed",
        estimate: "Estimate", dontKnow: "I don't know", myWorkspace: "My workspace" },
  hi: { sell: "पराली बेचें", offers: "ऑफ़र", pickups: "पिकअप", help: "मदद", home: "होम",
        advance: "अग्रिम", balance: "बाकी राशि", pending: "लंबित", paid: "भुगतान हुआ", failed: "विफल",
        estimate: "अनुमान", dontKnow: "पता नहीं", myWorkspace: "मेरा कार्यक्षेत्र" },
  pa: { sell: "ਪਰਾਲੀ ਵੇਚੋ", offers: "ਪੇਸ਼ਕਸ਼ਾਂ", pickups: "ਪਿਕਅੱਪ", help: "ਮਦਦ", home: "ਹੋਮ",
        advance: "ਅਗਾਊਂ", balance: "ਬਾਕੀ", pending: "ਬਕਾਇਆ", paid: "ਭੁਗਤਾਨ ਹੋਇਆ", failed: "ਅਸਫਲ",
        estimate: "ਅੰਦਾਜ਼ਾ", dontKnow: "ਪਤਾ ਨਹੀਂ", myWorkspace: "ਮੇਰਾ ਵਰਕਸਪੇਸ" },
} as const;

export type Key = keyof (typeof dict)["en"];
export const t = (locale: Locale, key: Key) => dict[locale][key] ?? dict.en[key];
