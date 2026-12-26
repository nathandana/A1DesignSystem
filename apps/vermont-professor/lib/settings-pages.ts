export const settingsPages = {
  style: "Your style",
  sizing: "Measurements and sizes",
  "reference-photos": "Reference photos",
  "image-instructions": "Image instructions",
  "style-corrections": "Style corrections",
  "shopping-preferences": "Shopping preferences",
  "weather-location": "Weather location",
} as const;
export type SettingsPage = keyof typeof settingsPages;
export function isSettingsPage(value: string): value is SettingsPage {
  return Object.hasOwn(settingsPages, value);
}
