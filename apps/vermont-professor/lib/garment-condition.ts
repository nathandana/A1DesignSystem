import { AppError } from "./wardrobe.ts";
export const garmentConditions = [
  "New with tags",
  "New without tags",
  "Like new",
  "Excellent",
  "Good",
  "Fair",
  "Poor",
] as const;
export function garmentCondition(value: unknown, previous?: string) {
  if (
    value === "" ||
    (typeof value === "string" &&
      (value === previous ||
        garmentConditions.some((option) => option === value)))
  )
    return value;
  throw new AppError(400, "Choose a condition from the list.");
}
