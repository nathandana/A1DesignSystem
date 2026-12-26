// Keep the browser and the server on a known local hour during live checks.
export function timeZoneAtHour(hour, now = new Date()) {
  let west = now.getUTCHours() - hour;
  if (west > 12) west -= 24;
  if (west < -12) west += 24;
  return west === 0 ? "UTC" : "Etc/GMT" + (west > 0 ? "+" : "") + west;
}
