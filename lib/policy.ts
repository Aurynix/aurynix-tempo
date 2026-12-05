// The model answers, our code decides. Thresholds live here, not in the model.
const HIGH = Number(process.env.NEXT_PUBLIC_THRESHOLD_HIGH ?? 0.9);
const LOW = Number(process.env.NEXT_PUBLIC_THRESHOLD_LOW ?? 0.1);
const MIN_CHOICE = Number(process.env.NEXT_PUBLIC_MIN_CHOICE_CONFIDENCE ?? 0.7);

export type Band = "auto_yes" | "auto_no" | "human";

export function band(p: number): Band {
  if (p >= HIGH) return "auto_yes";
  if (p <= LOW) return "auto_no";
  return "human"; // grey zone → a person decides
}

export function choiceIsConfident(confidence: number): boolean {
  return confidence >= MIN_CHOICE;
}

export const THRESHOLDS = { HIGH, LOW, MIN_CHOICE };
