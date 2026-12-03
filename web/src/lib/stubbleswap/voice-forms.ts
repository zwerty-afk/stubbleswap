export type VoiceForm = "list" | "fields" | "requirements";

export interface PhotoGrade {
  grade: "good" | "fair" | "poor";
  score: number;
  crop: string | null;
  dryness: "dry" | "moderate" | "wet" | "unclear";
  contamination: string[];
  observations: string[];
  advice: string;
}
