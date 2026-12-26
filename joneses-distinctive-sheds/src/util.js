export const $ = (s, r = document) => r.querySelector(s);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const money = (n) => (n < 0 ? '-' : '') + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: Math.abs(n % 1) > 0.001 ? 2 : 0, maximumFractionDigits: 2 });
export const day = (s, o = { month: 'short', day: 'numeric', year: 'numeric' }) => (s ? new Date(s.length === 10 ? s + 'T12:00' : s).toLocaleDateString('en-US', o) : '');
let tm; export function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tm); tm = setTimeout(() => t.classList.remove('on'), 3600); }
export async function copy(text, ok) { try { await navigator.clipboard.writeText(text); toast(ok); } catch { const a = document.createElement('textarea'); a.value = text; document.body.append(a); a.select(); const y = document.execCommand('copy'); a.remove(); toast(y ? ok : 'Copying is blocked in this browser.'); } }
export function month(y, m, cell) { const f = new Date(y, m, 1), n = new Date(y, m + 1, 0).getDate(); let h = ''; for (let i = 0; i < f.getDay(); i++) h += '<span></span>'; for (let d = 1; d <= n; d++) h += cell(y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0'), d, new Date(y, m, d).getDay()); return h; }
export const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const encode = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const decode = (s) => JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))));
