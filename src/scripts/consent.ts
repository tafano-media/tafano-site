// Cookie consent manager (UK GDPR / PECR).
//
// How to gate future third-party code (analytics, ads, embeds):
//   1. Add the host to the CSP in public/_headers (reviewed by CODEOWNERS).
//   2. Render it inert, with the category it needs, for example:
//        <script type="text/plain" data-consent="analytics" data-src="/analytics.js"></script>
//        <div data-consent="embeds" data-embed-src="https://www.youtube-nocookie.com/embed/ID" data-embed-title="Video title"></div>
//      It is only activated after the visitor opts in to that category.
//   3. Or listen for the event in your own module:
//        document.addEventListener('tafano:consent', (e) => { if (e.detail.analytics) start(); });
//
// The choice is kept in localStorage (strictly necessary, no consent needed)
// and is asked for again after CONSENT_MAX_AGE_DAYS or when CONSENT_VERSION changes.

import { toast } from './toast';

export type Category = 'analytics' | 'advertising' | 'embeds';
export type Consent = Record<Category, boolean> & { version: number; timestamp: string };

const STORAGE_KEY = 'tafano-consent';
export const CONSENT_VERSION = 1;
const CONSENT_MAX_AGE_DAYS = 180;
const CATEGORIES: Category[] = ['analytics', 'advertising', 'embeds'];

export function readConsent(): Consent | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const c = JSON.parse(raw) as Consent;
    if (c.version !== CONSENT_VERSION) return null;
    const ageDays = (Date.now() - Date.parse(c.timestamp)) / 86_400_000;
    if (!(ageDays >= 0 && ageDays <= CONSENT_MAX_AGE_DAYS)) return null;
    return c;
  } catch {
    return null;
  }
}

export function hasConsent(category: Category): boolean {
  return readConsent()?.[category] === true;
}

function saveConsent(choices: Record<Category, boolean>): Consent {
  const c: Consent = { ...choices, version: CONSENT_VERSION, timestamp: new Date().toISOString() };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(c));
  } catch {
    // Storage blocked: honour the choice for this page view only.
  }
  return c;
}

function applyConsent(c: Consent): void {
  // Inert scripts: <script type="text/plain" data-consent="..." data-src="...">
  document.querySelectorAll<HTMLScriptElement>('script[type="text/plain"][data-consent][data-src]').forEach((el) => {
    const cat = el.dataset.consent as Category;
    if (!c[cat] || el.dataset.activated) return;
    const s = document.createElement('script');
    s.src = el.dataset.src!;
    s.async = true;
    el.dataset.activated = 'true';
    el.after(s);
  });
  // Inert embeds: <div data-consent="embeds" data-embed-src="..." data-embed-title="...">
  document.querySelectorAll<HTMLElement>('[data-consent][data-embed-src]').forEach((el) => {
    const cat = el.dataset.consent as Category;
    if (!c[cat] || el.dataset.activated) return;
    const f = document.createElement('iframe');
    f.src = el.dataset.embedSrc!;
    f.title = el.dataset.embedTitle ?? 'Embedded content';
    f.loading = 'lazy';
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.allowFullscreen = true;
    el.dataset.activated = 'true';
    el.replaceChildren(f);
  });
  document.dispatchEvent(new CustomEvent('tafano:consent', { detail: c }));
}

export function initConsentBanner(): void {
  const banner = document.getElementById('cookie-consent');
  const prefs = document.getElementById('consent-prefs') as HTMLFormElement | null;
  if (!banner || !prefs) return;
  const btn = (a: string) => banner.querySelector<HTMLButtonElement>(`[data-consent-action="${a}"]`)!;
  const manage = btn('manage');
  const save = btn('save');

  const showPrefs = (open: boolean) => {
    prefs.hidden = !open;
    save.hidden = !open;
    manage.setAttribute('aria-expanded', String(open));
  };

  const open = (withPrefs = false) => {
    const current = readConsent();
    for (const cat of CATEGORIES) {
      const box = prefs.elements.namedItem(cat) as HTMLInputElement | null;
      if (box) box.checked = current?.[cat] ?? false;
    }
    showPrefs(withPrefs);
    banner.hidden = false;
    // Move focus only when the visitor asked to open settings, not on page load.
    if (withPrefs) {
      const title = banner.querySelector<HTMLElement>('#consent-title');
      title?.setAttribute('tabindex', '-1');
      title?.focus({ preventScroll: true });
    }
  };

  const close = (choices: Record<Category, boolean>) => {
    const c = saveConsent(choices);
    banner.hidden = true;
    showPrefs(false);
    applyConsent(c);
    toast('Cookie choices saved');
  };

  const all = (v: boolean) => Object.fromEntries(CATEGORIES.map((k) => [k, v])) as Record<Category, boolean>;

  btn('accept').addEventListener('click', () => close(all(true)));
  btn('reject').addEventListener('click', () => close(all(false)));
  manage.addEventListener('click', () => showPrefs(prefs.hidden));
  save.addEventListener('click', () => {
    const choices = all(false);
    for (const cat of CATEGORIES) {
      choices[cat] = (prefs.elements.namedItem(cat) as HTMLInputElement | null)?.checked ?? false;
    }
    close(choices);
  });

  document.querySelectorAll<HTMLElement>('[data-open-cookie-settings]').forEach((el) => {
    el.hidden = false;
    el.addEventListener('click', (e) => {
      e.preventDefault();
      open(true);
    });
  });

  const existing = readConsent();
  if (existing) applyConsent(existing);
  else open(false);
}
