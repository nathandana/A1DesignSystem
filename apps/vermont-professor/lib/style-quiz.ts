export const audiences = ["Open", "Child", "Teen", "Adult"] as const;
export const clothingRanges = [
  "Open",
  "Menswear",
  "Womenswear",
  "Gender-neutral",
  "A mix",
] as const;
export const dimensions = [
  {
    key: "formality",
    name: "Formality",
    question: "How dressed up do you like to feel?",
    labels: ["Easygoing", "Casual", "Smart casual", "Polished", "Formal"],
  },
  {
    key: "silhouette",
    name: "Silhouette",
    question: "Which fit feels most like you?",
    labels: [
      "Close-fitting",
      "Gently fitted",
      "Straight",
      "Relaxed",
      "Oversized",
    ],
  },
  {
    key: "contrast",
    name: "Color contrast",
    question: "How much contrast do you like?",
    labels: ["Tonal", "Soft", "Balanced", "High contrast", "Bold contrast"],
  },
  {
    key: "pattern",
    name: "Pattern",
    question: "Which patterns feel right?",
    labels: ["Solid", "Subtle texture", "Fine stripes", "Checks", "Bold print"],
  },
] as const;
type Axis = (typeof dimensions)[number]["key"];
export type StyleQuiz = {
  version: 1;
  age: (typeof audiences)[number];
  range: (typeof clothingRanges)[number];
  scores: Record<Axis, number>;
  brief: string;
};
export const emptyQuiz: StyleQuiz = {
  version: 1,
  age: "Open",
  range: "Open",
  scores: { formality: 3, silhouette: 3, contrast: 3, pattern: 3 },
  brief: "",
};
export function readQuiz(raw: unknown): StyleQuiz | null {
  if (!raw || typeof raw !== "object") return null;
  const q = raw as StyleQuiz;
  if (
    q.version !== 1 ||
    !audiences.includes(q.age) ||
    !clothingRanges.includes(q.range) ||
    typeof q.brief !== "string" ||
    q.brief.length > 1500 ||
    !q.scores ||
    !dimensions.every(
      ({ key }) =>
        Number.isInteger(q.scores[key]) &&
        q.scores[key] >= 1 &&
        q.scores[key] <= 5,
    )
  )
    return null;
  return {
    version: 1,
    age: q.age,
    range: q.range,
    scores: {
      formality: q.scores.formality,
      silhouette: q.scores.silhouette,
      contrast: q.scores.contrast,
      pattern: q.scores.pattern,
    },
    brief: q.brief.trim(),
  };
}
export function styleBrief(q: StyleQuiz) {
  const labels = dimensions.map(({ key, labels }) =>
    labels[q.scores[key] - 1].toLowerCase(),
  );
  return (
    "I prefer " +
    labels[0] +
    " outfits with a " +
    labels[1] +
    " silhouette. I like " +
    labels[2] +
    " color combinations and " +
    labels[3] +
    " fabrics."
  );
}
export function wearerContext(q: StyleQuiz | null) {
  return q
    ? {
        ageRange: q.age,
        clothingPreference: q.range,
        scores: q.scores,
        styleBrief: q.brief || styleBrief(q),
      }
    : null;
}
export const audienceGuidance =
  "Use only the wearer’s stated age range and clothing preferences. An open answer permits all suitable wardrobe pieces. Avoid guessing age or gender from a name or photograph. For children and teens focus on age-appropriate clothing, comfort, play or school when relevant and freedom of movement. Clothing preferences do not determine gender.";
export const legacyProfile =
  "Approachable heritage menswear, textured natural fabrics, muted seasonal colors and traditional tailoring. Prefer trousers, comfortable footwear and removable layers.";
export const openProfile =
  "Comfortable clothing suited to the wearer’s activity, preferences and weather.";
