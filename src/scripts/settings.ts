// The Settings menu (gear, top right): language and text size, remembered in this browser.
// Saved through store.ts; Base.astro's inline script reads the same object before the page paints.
import { load, save } from './store';

const root = document.documentElement;
const BASE = root.dataset.base ?? '';
const LANG = root.dataset.lang ?? '';  // "" on English pages, "ja", "pt", ... on translated ones

const dialog = document.querySelector<HTMLDialogElement>('#site-settings');
const langSelect = dialog?.querySelector<HTMLSelectElement>('[data-setting="lang"]');

/** The same page in another language, e.g. /ja/notes/ <-> /notes/. The whole address, so it can't lead to another site. */
function langHref(code: string): string {
  let path = location.pathname.slice(BASE.length);
  // An English page can answer at a translated address (offline with no translated copy, #46), so go by the address.
  const first = path.split('/')[1];
  if (first && langSelect?.querySelector(`option[value="${CSS.escape(first)}"]`)) path = path.slice(first.length + 1);
  return location.origin + BASE + (code === 'en' ? '' : `/${encodeURIComponent(code)}`) + path + location.hash;
}
function goLang(code: string): void {
  save({ lang: code });
  location.href = langHref(code);
}

document.querySelector('#gear')?.addEventListener('click', () => dialog?.showModal());

// The banner's "English" link (and anything with data-lang-switch) remembers the choice too.
document.addEventListener('click', (e) => {
  const a = (e.target as Element | null)?.closest<HTMLElement>('[data-lang-switch]');
  if (a?.dataset.langSwitch) { e.preventDefault(); goLang(a.dataset.langSwitch); }
});

if (langSelect) {
  langSelect.value = LANG || 'en';
  langSelect.addEventListener('change', () => goLang(langSelect.value));
}
const sizeInput = dialog?.querySelector<HTMLInputElement>('[data-setting="size"]');
if (sizeInput) {
  sizeInput.value = String(load().size ?? 17);
  sizeInput.addEventListener('input', () => {
    root.style.setProperty('--scale', String(Number(sizeInput.value) / 17));
    save({ size: Number(sizeInput.value) });
  });
}
