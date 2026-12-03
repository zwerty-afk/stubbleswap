export type VoiceForm = "list" | "fields" | "requirements" | "signup";

export interface PhotoGrade {
  grade: "good" | "fair" | "poor";
  score: number;
  crop: string | null;
  dryness: "dry" | "moderate" | "wet" | "unclear";
  contamination: string[];
  observations: string[];
  advice: string;
}
