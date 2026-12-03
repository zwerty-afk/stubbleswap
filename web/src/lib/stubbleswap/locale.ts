import { useSyncExternalStore } from "react";
import type { Locale } from "./i18n";

let locale: Locale = localStorage.getItem("stubbleswap-language") === "hi" ? "hi" : localStorage.getItem("stubbleswap-language") === "pa" ? "pa" : "en";
const callbacks = new Set<() => void>();
const subscribe = (cb: () => void) => { callbacks.add(cb); return () => callbacks.delete(cb); };
export function changeLanguage(value: Locale) {
  locale = value;
  localStorage.setItem("stubbleswap-language", value);
  document.documentElement.lang = value;
  callbacks.forEach((cb) => cb());
}
document.documentElement.lang = locale;
export const useLocale = () => useSyncExternalStore(subscribe, () => locale);
const labels: Record<string, [string, string]> = {
  "Home": ["होम", "ਹੋਮ"],
  "Sell residue": ["पराली बेचें", "ਪਰਾਲੀ ਵੇਚੋ"],
  "Offers": ["ऑफ़र", "ਪੇਸ਼ਕਸ਼ਾਂ"],
  "Priority procurement": ["प्राथमिक खरीद", "ਤਰਜੀਹੀ ਖ਼ਰੀਦ"],
  "Clean Field Certificates": ["स्वच्छ खेत प्रमाणपत्र", "ਸਾਫ਼ ਖੇਤ ਸਰਟੀਫਿਕੇਟ"],
  "Negotiate on your terms": ["अपनी शर्तों पर बात करें", "ਆਪਣੀਆਂ ਸ਼ਰਤਾਂ 'ਤੇ ਗੱਲ ਕਰੋ"],
  "Today": ["आज", "ਅੱਜ"],
  "Fields & residue": ["खेत और पराली", "ਖੇਤ ਅਤੇ ਪਰਾਲੀ"],
  "Offers & agreements": ["ऑफ़र और समझौते", "ਪੇਸ਼ਕਸ਼ਾਂ ਅਤੇ ਸਮਝੌਤੇ"],
  "Certificates": ["प्रमाणपत्र", "ਸਰਟੀਫਿਕੇਟ"],
  "Clean field certificates": ["स्वच्छ खेत प्रमाणपत्र", "ਸਾਫ਼ ਖੇਤ ਸਰਟੀਫਿਕੇਟ"],
  "My pickups": ["मेरे पिकअप", "ਮੇਰੇ ਪਿਕਅੱਪ"],
  "Ask Saathi": ["साथी से पूछें", "ਸਾਥੀ ਨੂੰ ਪੁੱਛੋ"],
  "Priority view": ["प्राथमिकता", "ਤਰਜੀਹ"],
  "My needs": ["मेरी ज़रूरतें", "ਮੇਰੀਆਂ ਲੋੜਾਂ"],
  "Matched supply": ["मेल खाती पराली", "ਮੇਲ ਖਾਂਦੀ ਪਰਾਲੀ"],
  "Pooled purchases": ["साझा खरीद", "ਸਾਂਝੀ ਖਰੀਦ"],
  "Transport & pickups": ["ढुलाई और पिकअप", "ਢੁਆਈ ਅਤੇ ਪਿਕਅੱਪ"],
  "Collection planner": ["संग्रह योजना", "ਇਕੱਠ ਯੋਜਨਾ"],
  "Here's what needs you today": ["आज के ज़रूरी काम", "ਅੱਜ ਦੇ ਜ਼ਰੂਰੀ ਕੰਮ"],
  "Open offers": ["खुले ऑफ़र", "ਖੁੱਲ੍ਹੀਆਂ ਪੇਸ਼ਕਸ਼ਾਂ"],
  "Best offer": ["सबसे अच्छा ऑफ़र", "ਸਭ ਤੋਂ ਵਧੀਆ ਪੇਸ਼ਕਸ਼"],
  "Residue listed": ["सूची में पराली", "ਸੂਚੀ ਵਿੱਚ ਪਰਾਲੀ"],
  "Offers waiting on you": ["आपके जवाब का इंतज़ार", "ਤੁਹਾਡੇ ਜਵਾਬ ਦੀ ਉਡੀਕ"],
  "Lots to check": ["जाँचने के लिए पराली", "ਜਾਂਚਣ ਲਈ ਪਰਾਲੀ"],
  "Pickups": ["पिकअप", "ਪਿਕਅੱਪ"],
  "Turn residue into a listing": ["पराली की सूची बनाएँ", "ਪਰਾਲੀ ਦੀ ਸੂਚੀ ਬਣਾਓ"],
  "Publish residue": ["पराली बेचने के लिए डालें", "ਪਰਾਲੀ ਵੇਚਣ ਲਈ ਪਾਓ"],
  "My fields": ["मेरे खेत", "ਮੇਰੇ ਖੇਤ"],
  "Add field": ["खेत जोड़ें", "ਖੇਤ ਜੋੜੋ"],
  "Publish listing": ["सूची प्रकाशित करें", "ਸੂਚੀ ਪ੍ਰਕਾਸ਼ਿਤ ਕਰੋ"],
  "Quantity": ["मात्रा", "ਮਾਤਰਾ"],
  "Moisture": ["नमी", "ਨਮੀ"],
  "Storage": ["भंडारण", "ਭੰਡਾਰਨ"],
  "Field": ["खेत", "ਖੇਤ"],
  "Crop": ["फ़सल", "ਫ਼ਸਲ"],
  "Field name": ["खेत का नाम", "ਖੇਤ ਦਾ ਨਾਮ"],
  "Save requirement": ["ज़रूरत सहेजें", "ਲੋੜ ਸੰਭਾਲੋ"],
  "Or fill by voice": ["बोलकर भरें", "ਬੋਲ ਕੇ ਭਰੋ"],
  "Listening — tap to stop": ["सुन रहा है · रोकने के लिए दबाएँ", "ਸੁਣ ਰਿਹਾ ਹੈ · ਰੋਕਣ ਲਈ ਦਬਾਓ"],
  "Filling details": ["जानकारी भर रहा है", "ਜਾਣਕਾਰੀ ਭਰ ਰਿਹਾ ਹੈ"],
  "Assigned": ["सौंपा गया", "ਸੌਂਪਿਆ ਗਿਆ"],
  "Confirmed": ["पुष्टि हुई", "ਪੁਸ਼ਟੀ ਹੋਈ"],
  "Picked up": ["उठा लिया", "ਚੁੱਕ ਲਿਆ"],
  "Delivered": ["पहुँचा दिया", "ਪਹੁੰਚਾ ਦਿੱਤਾ"],
  "Decide on buyer offers": ["खरीदारों के ऑफ़र पर फैसला करें", "ਖਰੀਦਦਾਰਾਂ ਦੀਆਂ ਪੇਸ਼ਕਸ਼ਾਂ ਦਾ ਫ਼ੈਸਲਾ ਕਰੋ"],
  "Lots to collect soon": ["जल्द उठाने वाली पराली", "ਛੇਤੀ ਚੁੱਕਣ ਵਾਲੀ ਪਰਾਲੀ"],
  "Supply that fits your requirement": ["आपकी ज़रूरत से मेल खाती पराली", "ਤੁਹਾਡੀ ਲੋੜ ਨਾਲ ਮੇਲ ਖਾਂਦੀ ਪਰਾਲੀ"],
  "Sign in": ["लॉग इन", "ਲੌਗ ਇਨ"],
  "Sign up": ["खाता बनाएँ", "ਖਾਤਾ ਬਣਾਓ"],
  "My workspace": ["मेरा कार्यक्षेत्र", "ਮੇਰਾ ਵਰਕਸਪੇਸ"],
  "Welcome back": ["वापसी पर स्वागत है", "ਵਾਪਸੀ 'ਤੇ ਸੁਆਗਤ ਹੈ"],
  "Create your account": ["अपना खाता बनाएँ", "ਆਪਣਾ ਖਾਤਾ ਬਣਾਓ"],
  "Email address": ["ईमेल पता", "ਈਮੇਲ ਪਤਾ"],
  "Password": ["पासवर्ड", "ਪਾਸਵਰਡ"],
  "Farmer": ["किसान", "ਕਿਸਾਨ"],
  "Buyer": ["खरीदार", "ਖਰੀਦਦਾਰ"],
  "Transporter": ["ढुलाई करने वाले", "ਢੁਆਈ ਕਰਨ ਵਾਲੇ"],
};

export function useTranslate() {
  const value = useLocale();
  return (text: string) => value === "en" ? text : labels[text]?.[value === "hi" ? 0 : 1] ?? text;
}
