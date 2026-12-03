import type { Locale } from "./i18n";

export type AppRole = "farmer" | "buyer" | "transporter";

export const suggestions: Record<AppRole, Record<Locale, string[]>> = {
  farmer: {
    en: ["Which lots should I cover before rain?", "What offers need my reply?", "Summarise my next pickup."],
    hi: ["बारिश से पहले मुझे कौन सी पराली ढकनी चाहिए?", "मुझे किन ऑफ़र का जवाब देना है?", "मेरा अगला पिकअप कब है?"],
    pa: ["ਮੀਂਹ ਤੋਂ ਪਹਿਲਾਂ ਮੈਂ ਕਿਹੜੀ ਪਰਾਲੀ ਢੱਕਾਂ?", "ਮੈਨੂੰ ਕਿਹੜੀਆਂ ਪੇਸ਼ਕਸ਼ਾਂ ਦਾ ਜਵਾਬ ਦੇਣਾ ਹੈ?", "ਮੇਰਾ ਅਗਲਾ ਪਿਕਅੱਪ ਕਦੋਂ ਹੈ?"],
  },
  buyer: {
    en: ["Which lots should I collect first and why?", "Summarise my requirements and matching supply.", "What's the status of my pickups?"],
    hi: ["मुझे कौन सी खेप पहले उठानी चाहिए और क्यों?", "मेरी ज़रूरतें और उपलब्ध पराली बताओ।", "मेरे पिकअप की स्थिति क्या है?"],
    pa: ["ਮੈਂ ਕਿਹੜੀ ਖੇਪ ਪਹਿਲਾਂ ਚੁੱਕਾਂ ਅਤੇ ਕਿਉਂ?", "ਮੇਰੀਆਂ ਲੋੜਾਂ ਅਤੇ ਉਪਲਬਧ ਪਰਾਲੀ ਦੱਸੋ।", "ਮੇਰੇ ਪਿਕਅੱਪ ਦੀ ਕੀ ਸਥਿਤੀ ਹੈ?"],
  },
  transporter: {
    en: ["Which pickups should I confirm?", "What do I need to record at delivery?"],
    hi: ["मुझे कौन से पिकअप की पुष्टि करनी है?", "डिलीवरी पर कौन सा सबूत दर्ज करना है?"],
    pa: ["ਮੈਨੂੰ ਕਿਹੜੇ ਪਿਕਅੱਪ ਦੀ ਪੁਸ਼ਟੀ ਕਰਨੀ ਹੈ?", "ਡਿਲੀਵਰੀ ਵੇਲੇ ਕੀ ਸਬੂਤ ਦਰਜ ਕਰਨਾ ਹੈ?"],
  },
};
