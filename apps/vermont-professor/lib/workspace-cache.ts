import { nextCalendarDay, outfitCalendar, type Workspace } from "./wardrobe.ts";

export const workspaceFreshFor = 60_000;
const maxAge = 25 * 60_000;

export function workspaceKey(path: string, zone: string, now = new Date()) {
  const { today, day } = outfitCalendar(zone, now);
  const selected = path.endsWith("=today")
    ? today
    : path.endsWith("=tomorrow")
      ? nextCalendarDay(today)
      : day;
  return [zone, today, selected].join("/");
}

export class WorkspaceCache {
  private entries = new Map<string, { data: Workspace; at: number }>();
  private pending = new Map<string, Promise<Workspace>>();
  read(key: string) {
    const entry = this.entries.get(key);
    return entry && Date.now() - entry.at < maxAge ? entry : undefined;
  }
  clear() {
    this.entries.clear();
    this.pending.clear();
  }
  load(key: string, fetchWorkspace: () => Promise<Workspace>) {
    const waiting = this.pending.get(key);
    if (waiting) return waiting;
    const request = fetchWorkspace()
      .then((data) => {
        if (
          this.pending.get(key) === request &&
          key.endsWith("/" + data.today + "/" + data.day)
        ) {
          for (const [k, entry] of this.entries)
            if (Date.now() - entry.at >= maxAge) this.entries.delete(k);
          this.entries.set(key, { at: Date.now(), data });
        }
        return data;
      })
      .finally(() => {
        if (this.pending.get(key) === request) this.pending.delete(key);
      });
    this.pending.set(key, request);
    return request;
  }
}
