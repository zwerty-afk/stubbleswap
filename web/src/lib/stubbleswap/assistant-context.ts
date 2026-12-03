export type AppRole = "farmer" | "buyer" | "transporter";

export const suggestions: Record<AppRole, string[]> = {
  farmer: ["मेरे खुले प्रस्ताव का भाव और अंतिम तारीख बताओ।", "Which of my stored lots needs attention, and what information is missing?", "Should I accept the pooled offer?"],
  buyer: ["Summarise my requirements and available supply.", "Which lots should I prioritise this week and why?", "What's the status of my pickups?"],
  transporter: ["Explain my assigned pickups and their current status.", "What do I need to record at delivery?", "ਮੇਰੇ ਅੱਜ ਦੇ ਪਿਕਅੱਪ ਕਿਹੜੇ ਹਨ?"],
};
