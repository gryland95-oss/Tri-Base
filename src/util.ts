export const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T | null;

export const esc = (s: unknown) =>
  String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export const clone = <T>(o: T): T => JSON.parse(JSON.stringify(o));

export const ymd = (d: Date) =>
  d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

export const parseYmd = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (d: Date, n: number) => {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() + n);
  return x;
};

export const mondayOf = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));

export function isoWeek(d: Date): number {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t.getTime() - y0.getTime()) / 864e5 + 1) / 7);
}

export const fmtMin = (m: number) => {
  m = Math.round(m || 0);
  if (m < 60) return m + ' min';
  const h = Math.floor(m / 60), r = m % 60;
  return h + ' h' + (r ? ' ' + r + ' min' : '');
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const fmtDM = (d: Date) => d.getDate() + ' ' + MONTHS[d.getMonth()];

export const pace = (s: number) => {
  s = Math.round(s);
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
};

/** "5:15", "5.15" or "5,15" → seconds; anything else → null */
export const parsePace = (str: string | undefined | null) => {
  if (!str) return null;
  const m = String(str).trim().match(/^(\d{1,2})\s*[:.,]\s*([0-5]\d)$/);
  if (!m) return null;
  return +m[1] * 60 + +m[2];
};

export const dots = (i: number) =>
  `<span class="dots" aria-hidden="true">${[1, 2, 3].map((n) => `<i class="${n <= i ? 'on' : ''}"></i>`).join('')}</span>`;
