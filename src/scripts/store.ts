// What the site remembers in this browser: one object in localStorage, under STORAGE_KEY (src/lib/site.ts), which
// Base.astro puts on <html data-store>. Add new settings here, and list them in PRIVACY.md and on the Privacy page.
export interface Saved {
  lang?: string;
  size?: number;
  /** The prompt engineering course: lessons ticked off, quizzes passed (by lesson address), and the day the last quiz was passed. */
  course?: { read?: string[]; passed?: string[]; done?: string };
}

const KEY = document.documentElement.dataset.store ?? '';

export function load(): Saved {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}') as Saved; } catch { return {}; }
}
/** False when the browser refuses to save (private mode): the change lasts for this page only. */
export function save(patch: Saved): boolean {
  try { localStorage.setItem(KEY, JSON.stringify({ ...load(), ...patch })); return true; } catch { return false; }
}
