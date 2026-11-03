const DAY = 24 * 60 * 60 * 1000;
const utc = date => Date.parse(`${date}T00:00:00Z`);

// The axis end is exclusive; phase end dates include the named final day.
export function ganttRange(axisStart, axisEnd, start, end) {
  const base = utc(axisStart), span = utc(axisEnd) - base;
  return { start: (utc(start) - base) / span * 100, width: (utc(end) + DAY - utc(start)) / span * 100 };
}

export function ganttWeeks(axisStart, axisEnd) {
  const first = utc(axisStart), end = utc(axisEnd);
  const formatter = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  return Array.from({ length: Math.ceil((end - first) / (7 * DAY)) }, (_, i) => {
    const date = new Date(first + i * 7 * DAY);
    return { date: date.toISOString().slice(0, 10), label: formatter.format(date) };
  });
}
