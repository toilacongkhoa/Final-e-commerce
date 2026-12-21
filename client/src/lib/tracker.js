// Event tracking tự xây (chủ sở hữu: SV2). Danh sách sự kiện: docs/final/THIET_KE_HE_THONG.md mục 4.
// - session_id lưu sessionStorage (một phiên = một tab, hết hạn khi đóng tab)
// - UTM lưu localStorage 30 ngày theo last-touch khi URL có utm_*
// - Gửi theo lô mỗi 5 giây hoặc khi rời trang (sendBeacon)
const UTM_KEY = 'gl_utm';
const UTM_TTL = 30 * 86_400_000;
const queue = [];

const sessionId = (() => {
  let id = sessionStorage.getItem('gl_sid');
  if (!id) { id = crypto.randomUUID(); sessionStorage.setItem('gl_sid', id); }
  return id;
})();
export const getSessionId = () => sessionId;

export function captureUtm(search = window.location.search) {
  const q = new URLSearchParams(search);
  if (!q.get('utm_source')) return;
  const utm = {
    utmSource: q.get('utm_source')?.slice(0, 60),
    utmMedium: q.get('utm_medium')?.slice(0, 60) ?? null,
    utmCampaign: q.get('utm_campaign')?.slice(0, 80) ?? null,
    at: Date.now(),
  };
  localStorage.setItem(UTM_KEY, JSON.stringify(utm));
}

export function getUtm() {
  try {
    const utm = JSON.parse(localStorage.getItem(UTM_KEY));
    if (utm && Date.now() - utm.at < UTM_TTL) return { utmSource: utm.utmSource, utmMedium: utm.utmMedium, utmCampaign: utm.utmCampaign };
  } catch { /* bỏ qua */ }
  return {};
}

function flush() {
  if (!queue.length) return;
  const body = JSON.stringify({ events: queue.splice(0, 50) });
  const blob = new Blob([body], { type: 'application/json' });
  if (!navigator.sendBeacon?.('/api/events', blob)) {
    fetch('/api/events', { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true }).catch(() => {});
  }
}

export function track(name, { productId, ...props } = {}) {
  queue.push({
    name,
    sessionId,
    productId: productId ?? null,
    path: window.location.pathname,
    referrer: document.referrer || null,
    ...getUtm(),
    props,
    ts: Date.now(),
  });
  if (queue.length >= 20) flush();
}

setInterval(flush, 5000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
