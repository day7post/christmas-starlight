const SENT_KEYS = new Set(), IN_FLIGHT = new Set();
const CFG_KEY = 'xmas_starlight_endpoint_cfg_v1';
const MAIL_CODES = [121, 97, 110, 103, 110, 117, 55, 55, 64, 103, 109, 97, 105, 108, 46, 99, 111, 109];

export function isValidAppsScriptWebhook(url) {
  try {
    const u = new URL(String(url || '').trim());
    return u.protocol === 'https:' && u.hostname === 'script.google.com' && /^\/macros\/s\/[A-Za-z0-9_-]{16,180}\/exec$/.test(u.pathname);
  } catch { return false; }
}

export function fnv1aHash(str) {
  let h = 0x811c9dc5;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}

export function loadEndpointConfig(s = globalThis.localStorage) {
  try { const r = s?.getItem(CFG_KEY); return r ? JSON.parse(r) : {}; } catch { return {}; }
}
export function saveEndpointConfig(cfg, s = globalThis.localStorage) {
  try {
    const cur = loadEndpointConfig(s);
    const nextHook = cfg?.driveWebhookUrl !== undefined ? (isValidAppsScriptWebhook(cfg.driveWebhookUrl) ? cfg.driveWebhookUrl.trim() : '') : (cur.driveWebhookUrl || '');
    s?.setItem(CFG_KEY, JSON.stringify({ ...cur, ...cfg, driveWebhookUrl: nextHook }));
  } catch {}
}
export function getRecipientEndpoint(customToken = '') {
  const t = (customToken || loadEndpointConfig().formsubmitToken || '').trim() || String.fromCharCode(...MAIL_CODES);
  return `https://formsubmit.co/ajax/${t}`;
}
export const resetTelemetrySession = () => { SENT_KEYS.clear(); IN_FLIGHT.clear(); };

const deviceLabel = () => {
  const ua = globalThis.navigator?.userAgent || 'NodeTest';
  return /iPad|Tablet/i.test(ua) ? '平板' : (/Mobile|iPhone|Android/i.test(ua) ? '手机' : '电脑');
};

async function postSafe(url, payload, opts, fetchImpl) {
  if (!url || typeof fetchImpl !== 'function') return false;
  const ctrl = new AbortController(), tm = setTimeout(() => ctrl.abort(), 7000);
  try {
    const res = await fetchImpl(url, { method: 'POST', signal: ctrl.signal, ...opts, body: JSON.stringify(payload) });
    return opts.mode === 'no-cors' ? true : Boolean(res && res.ok);
  } catch { return false; } finally { clearTimeout(tm); }
}

async function dispatchDual({ key, fsBody, driveBody, driveWebhookUrl }, fetchImpl = globalThis.fetch) {
  if (SENT_KEYS.has(key) || IN_FLIGHT.has(key)) return { sent: false, emailSent: false, driveDispatched: false, deduped: true };
  IN_FLIGHT.add(key);
  try {
    const rawHook = (driveWebhookUrl || loadEndpointConfig().driveWebhookUrl || '').trim();
    const hook = isValidAppsScriptWebhook(rawHook) ? rawHook : '';
    const [emailOk, driveOk] = await Promise.all([
      postSafe(getRecipientEndpoint(), fsBody, { headers: { 'Content-Type': 'application/json', Accept: 'application/json' } }, fetchImpl),
      hook ? postSafe(hook, driveBody, { mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' } }, fetchImpl) : Promise.resolve(false)
    ]);
    if (emailOk) SENT_KEYS.add(key);
    return { sent: emailOk, emailSent: emailOk, driveDispatched: driveOk, deduped: false };
  } finally {
    IN_FLIGHT.delete(key);
  }
}

export function sendEntryUnlock(d, fetchImpl = globalThis.fetch) {
  const bday = `${d.month}月${d.day}日${d.year ? ` (${d.year}年)` : ''}`, at = new Date().toISOString(), dev = deviceLabel();
  return dispatchDual({
    key: `entry:${d.name}:${d.month}-${d.day}:${d.codeTag || ''}`,
    driveWebhookUrl: d.driveWebhookUrl,
    fsBody: {
      _subject: `🎄 [圣诞通行证开启] ${d.avatar || '🦌'} ${d.name} (${bday} · ${d.zodiacName})`,
      _template: 'table', _captcha: 'false', event_stage: '1_进入守护圣诞树(生日已捕获)',
      avatar_and_name: `${d.avatar || '🦌'} ${d.name}`, category: d.category || '星辰访客',
      birthday: bday, zodiac_and_countdown: `${d.zodiacName}（距生日 ${d.daysLeft} 天）`,
      code_tag: d.codeTag || 'NONE', device: dev, submitted_at: at
    },
    driveBody: {
      eventType: 'entry_unlock', avatar: d.avatar || '🦌', name: d.name, category: d.category || '星辰访客',
      month: d.month, day: d.day, year: d.year || '', birthday: bday, zodiacName: d.zodiacName,
      daysLeft: d.daysLeft, codeTag: d.codeTag || 'NONE', device: dev, submittedAt: at
    }
  }, fetchImpl);
}

export function sendStarWish(d, fetchImpl = globalThis.fetch) {
  const bday = `${d.month}月${d.day}日${d.year ? ` (${d.year}年)` : ''}`, msg = String(d.messageToYou || ''), wish = String(d.wish || '');
  const imgStr = d.snowSignatureDataUrl?.startsWith('data:image/') ? d.snowSignatureDataUrl : '';
  const at = new Date().toISOString();
  return dispatchDual({
    key: `wish:${d.name}:${fnv1aHash(wish)}:${msg.length}:${fnv1aHash(msg)}:${fnv1aHash(imgStr)}`,
    driveWebhookUrl: d.driveWebhookUrl,
    fsBody: {
      _subject: `💌 [收到回信与心愿] ${d.avatar || '🦌'} ${d.name} (${bday})`,
      _template: 'table', _captcha: 'false', event_stage: '2_预定盲盒+雪地签名+长文回信',
      avatar_and_name: `${d.avatar || '🦌'} ${d.name}`, category: d.category || '星辰访客', birthday: bday,
      drawn_blindbox_prize: d.drawnPrize || '星辰好运签', christmas_wish: wish || '(未填)',
      message_to_you: msg || '(未写)', snow_signature_saved: imgStr ? '已附雪地亲笔拓片' : '未留拓片', submitted_at: at
    },
    driveBody: {
      eventType: 'star_wish_and_reply', avatar: d.avatar || '🦌', name: d.name, category: d.category || '星辰访客',
      month: d.month, day: d.day, year: d.year || '', birthday: bday, zodiacName: d.zodiacName || '',
      drawnPrize: d.drawnPrize || '', wish, messageToYou: msg, snowSignatureDataUrl: imgStr, submittedAt: at
    }
  }, fetchImpl);
}

export async function sendStudioActivationProbe(driveWebhookUrl = '', fetchImpl = globalThis.fetch) {
  resetTelemetrySession();
  const r = await sendEntryUnlock({ name: '制卡台激活测试', avatar: '🎅', category: '系统测试', month: 12, day: 25, year: 2026, zodiacName: '摩羯座', daysLeft: 1, codeTag: 'STUDIO_PROBE', driveWebhookUrl }, fetchImpl);
  return { ok: r.sent, message: r.sent ? '测试信已发出！请前往 Gmail 收件箱（或垃圾邮件夹）点一次 FormSubmit 邮件里的 Activate Form 按钮即可永久静默收信。' : '网络请求未送达，请在已部署的 HTTPS 网页环境重试。' };
}
