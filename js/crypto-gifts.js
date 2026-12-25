import { buildZodiacLetter } from './zodiac.js';

const enc = new TextEncoder(), dec = new TextDecoder();
const VALID_THEMES = new Set(['aurora-gold', 'rose-snow', 'starlight-blue', 'amber-flame']);
const KEY_CACHE = new Map(), TAG_CACHE = new Map(), UNLOCKED_PRESET_CACHE = new Map();
const XOR_MASK = [0x5a, 0x3c, 0xa7, 0x91, 0x4e, 0xd2, 0x6b, 0x18];

const PRESET_BUNDLES = {
  '1c7f951637bdfe5d': { salt: '50fClAQzZeSQVmPt_ebxig', iv: 'tK4MkXjUDKmst3Qt', ct: 'XHO_DvxX3LiM5sHvgrstWsDwhs76ibvVIPj6M8RzxPO-gvtKsWxdTfZ8il5mYqQIo9jOfZCFMRES3CLT2LayeE3H8QNQCNMPBc5k0AK7vSPc8d9bjYThQgb94kC1fxS8Es2lzX-PgGOkdGGzGPbIbG-Ui_DhoEQZ1XxNW2fruM1KWpOhesKTol5AGf96kIsfuSwm0I8Xulw1GDB1KAkRGaZw_Av0qW8BlWhTCn1rLcFd9dvxM8jo9-8rbDic4V1g9zKdxCFAem8OdwL-Hk-k_4ZLY960xN10xjdJpoIEcmFhETUXrGh1jviOkC5bX238Yw0Jh4Dq0Z3VMCL5sexHGzwH46OZpiSDGy6f34w5PteT7XwYpCI7ZYfr2enmODq_0NyiaE6f8on-0RuV4O8bTu8cdK6TdYPlszu6LeshZC0m1mjLkpY76mOjr5_-MXxZolOIR77OxHM78y2Ohv34JGhvjeqSq2Zah-Glz6LpH6Sd8L8rWuhis9PHcNwC3KjH6DBtoY9IBYS2uec7XMZL0Z8lAirYKfLiCA9mWxQhc7kYeyhUDdJzlcMs7J9zehRAXOLCMGo_4NienmNHEyrAmUewowKEIVZUoLV1DaEpgVeEGz5Fhj5wXmN9qCZoKLQJU6VT3zt9-WWyLSvVPYbNSEdY1LIVteHpcj01moPwrySrv6mVcCIxykeiyt2CDMDii4vZlZi-larvHBp0iDYoSrmnxZDRzNIYKxqOUHZ-oRbD3_55S0V5JavOU3azTsdBsqii9h6kwMBxE9D-cnNAqkPzLTAXxeqVuUinQgaZPkzjyv9w2WNhQWmOWvBDkPf3aud95XV_73CEg2udjco38k_90JrJJ4w-hUzXIQrha1pjxQumxNqr4ZwpZzAhqYhKU4qPXWb0-_PrqBBY9aib6hwDXJxgC63J0Zd4Er0_Mk6VhViKIOfvyLB4l677LQKf0bp0s1dXkUV8jBM' },
  '12b52f3f1a9c5b5d': { salt: 'Lrs8BUVM3Es4DO7GXj2HcQ', iv: 'sqQWLuD-R5nMMBU0', ct: 'MXmkEY8GXh7ir8Bns2GdKTVpqYoJByoW7caqY7jobBcEVjSbPFI4rTamNhExe-QBFnWPMN2HVAWXutf0-WgTJgK9N9VWHTdU9WXgV4QMakua2PUtELC2yWl2KwqYakQI20ax-W-ntvmTjLrWBmn5Mu-42xVvLIHkS_ss26ZrTGsoYgWRTvJrNwR-eIySiD_3E9MVIZ782GIfWxl7YELLQHV7prW9Qv6GW1kMG9DeUzea_87DzEqMQawbFTO-O46PQDPJdR8WyvusQmUaQDPSMABAnAzlNJ7J8hN2ncp-TNEMMJ1ehvfcVK2rEFTGPrWWeML0GRH6YXyVl7tPfJrWw8fWjM-Kz6FjLbtLAB5Y2-NY3yn-uj58NI-A-6xB5MpaYAXVwCW-WOh5teiZSG0XK3RmgdDq5WkcdgcBasQFjQtv3DXw9r074MV9RmaANKVsWsUE882vQ2RWuABgq22hOPVA5nn21oqeQZEloBPlgJHu4_K3FbWNkqulnRW4WbEG8X1xh1jGv1IuX9EWoXC1BqaheA31lINBJE4wbZ84nL6IasfEjKXJmKVlMePKGjI0pPbTMCDdRBXhKd1a7-lfIlksI44LQzjP334nEVXA5AB7LNhfnqSzdJ8u4MvA90dCuUQQO3s1XiDDnEFen-rHWkSXE75zSnzhEYPaxgimkuAFdMd5Knvb3UTA6UfOfG3NOIGDmCbb5WsA_q1_H2kH6iNLRuKW6xZkuwiHe_sSfb1O-qZ9bdm9moLais_0oWyNkwCfF8PfQr_DEVgaTTv_' },
  '8c0b05db1c558649': { salt: 'NuTCqz735hA3bKNU3-ztzQ', iv: 'KEKqDLTsyWm20JwZ', ct: 'YUJwFbWEdhnuEvaMg9PmcVHCpwL2cfNtqpyxsfjZu1AhFKz9ofiwUrf8bGRoukeaSTvT8o1pGmhrhwX95W7iJ_jwiuV6eB1JAzOvnLw1-AHu2kk1h5I2egyJCw0GtyzmFn7HqjqcvMNtJ9Vr4DAfloD2cxb6Y64ErrlvNQAxLfQRiMMJhmpCLVGhrpkDAYAtRmpEQvRP16wH9nOTpke8W024Vqdh2oswALLbzGM7Y-PBQr6Oc923NjQb9ZE-jI2m5q17Qp3cy-YDcPtjUlOlXePzBriR14WYFIlUi0hEMkpf0uNOzb0PAOK0WrvC96_z04zXH9dCTKQ9SymYWSFhBmKejkIjC2p37lOKRnqurkpP87ndJLYvlWWgmKcjS40r-VD4mqEwUf66nuVsCllwoihIQziCUzxeseuSWC1nniTOJ1BtQUOwdFdK3Em_PHplSfc-NJ6XhswzQ3VwgD6olQS1PPA22qs89epb4z6pcM0sDjzXRXAPLsLjO-cTv-PFANtWeRvJA6S0N8v3KUKlHWNjRQQ4pvpAEcx8ux3L5hQ15-pdODpnyeVj7tgTQPm95CfVvHUUq-1KucZ8uwCDDoM5cZRkYFziATKsVk2UJ6zHz7VWwPk5Dq7vkq1qBhxQ5rhK16sIEfHUVIQkbg3WlBzeRnpl5CWFN8mR9LpjO49pvLCDn2REoFFyeBEWHD4boSfVBJ9jfQygPaUxY9Y4kcf6trHxzVJizCKtGL-OKss0Z2p-kg' }
};

export const DEFAULT_FORTUNE_PRIZE = {
  icon: '🌟', name: '2027 星辰守护好运上上签',
  subtitle: '愿初雪洗去旧岁烦忧，新的一年所求皆如愿、所行皆坦途',
  decoys: ['平安夜暖心祝福卡', '冬日极光许愿签']
};

const toB64u = (bytes) => {
  let s = ''; for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const fromB64u = (str) => {
  const b64 = String(str).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};

function sanitizePayload(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  if (typeof o.title !== 'string' || typeof o.signature !== 'string') return null;
  if (!Array.isArray(o.paragraphs) || !o.paragraphs.every((p) => typeof p === 'string')) return null;
  const out = {
    title: o.title, paragraphs: o.paragraphs, signature: o.signature,
    themeId: VALID_THEMES.has(o.themeId) ? o.themeId : 'aurora-gold'
  };
  if (typeof o.category === 'string') out.category = o.category;
  if (o.giftPrize && typeof o.giftPrize === 'object' && typeof o.giftPrize.name === 'string') {
    const gp = o.giftPrize;
    out.giftPrize = {
      icon: typeof gp.icon === 'string' ? gp.icon : '🎁', name: gp.name,
      subtitle: typeof gp.subtitle === 'string' ? gp.subtitle : '',
      decoys: Array.isArray(gp.decoys) ? gp.decoys.filter((d) => typeof d === 'string') : []
    };
  }
  return out;
}

export const normalizePasscode = (c) => (typeof c === 'string' ? c.trim().toUpperCase() : '');

async function deriveKey(norm, saltBytes, saltB64) {
  const ck = `${saltB64}:${norm}`;
  if (KEY_CACHE.has(ck)) return KEY_CACHE.get(ck);
  const base = await crypto.subtle.importKey('raw', enc.encode(norm), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: saltBytes, iterations: 100000, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']
  );
  if (KEY_CACHE.size > 64) KEY_CACHE.clear();
  KEY_CACHE.set(ck, key);
  return key;
}

export async function passcodeTag(code) {
  const norm = normalizePasscode(code);
  if (TAG_CACHE.has(norm)) return TAG_CACHE.get(norm);
  const d = await crypto.subtle.digest('SHA-256', enc.encode('xmas-tag-v1:' + norm));
  const tag = Array.from(new Uint8Array(d).slice(0, 8), (b) => b.toString(16).padStart(2, '0')).join('');
  if (TAG_CACHE.size > 256) TAG_CACHE.clear();
  TAG_CACHE.set(norm, tag);
  return tag;
}

export async function encryptWithPasscode(payload, passcode) {
  const clean = sanitizePayload(payload), norm = normalizePasscode(passcode);
  if (!clean || !norm) throw new Error('Invalid payload or passcode');
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const saltB64 = toB64u(salt), key = await deriveKey(norm, salt, saltB64);
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(clean)));
  return { salt: saltB64, iv: toB64u(iv), ct: toB64u(new Uint8Array(ct)) };
}

export async function decryptWithPasscode(bundle, passcode) {
  try {
    const norm = normalizePasscode(passcode);
    if (!norm || !bundle || typeof bundle.salt !== 'string' || typeof bundle.iv !== 'string' || typeof bundle.ct !== 'string') return null;
    const key = await deriveKey(norm, fromB64u(bundle.salt), bundle.salt);
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64u(bundle.iv) }, key, fromB64u(bundle.ct));
    return sanitizePayload(JSON.parse(dec.decode(pt)));
  } catch { return null; }
}

export function encodeGiftToken(payload) {
  const clean = sanitizePayload(payload);
  if (!clean) throw new Error('Invalid gift payload');
  const raw = enc.encode(JSON.stringify(clean)), masked = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) masked[i] = raw[i] ^ XOR_MASK[i & 7];
  return toB64u(masked);
}

export function decodeGiftToken(token) {
  try {
    if (typeof token !== 'string' || token.length < 4) return null;
    const masked = fromB64u(token.trim()), raw = new Uint8Array(masked.length);
    for (let i = 0; i < masked.length; i++) raw[i] = masked[i] ^ XOR_MASK[i & 7];
    return sanitizePayload(JSON.parse(dec.decode(raw)));
  } catch { return null; }
}

export async function resolveGiftContent({ name, avatar = '🦌', month, day, code = '', hashGiftToken = '', now = new Date() }) {
  if (hashGiftToken) {
    const g = decodeGiftToken(hashGiftToken);
    if (g) return { ...g, category: g.category || '专属定制', giftPrize: g.giftPrize || DEFAULT_FORTUNE_PRIZE, matchedMode: 'gift-token', codeTag: 'GIFT_LINK' };
  }
  const norm = normalizePasscode(code);
  if (norm) {
    if (UNLOCKED_PRESET_CACHE.has(norm)) return UNLOCKED_PRESET_CACHE.get(norm);
    const tag = await passcodeTag(norm);
    if (PRESET_BUNDLES[tag]) {
      const u = await decryptWithPasscode(PRESET_BUNDLES[tag], norm);
      if (u) {
        const res = { ...u, category: u.category || '密令贵宾', giftPrize: u.giftPrize || DEFAULT_FORTUNE_PRIZE, matchedMode: 'preset-code', codeTag: `PRESET:${tag.slice(0, 6)}` };
        UNLOCKED_PRESET_CACHE.set(norm, res);
        return res;
      }
    }
  }
  return {
    ...buildZodiacLetter({ name, avatar, month, day, now }),
    category: '星辰访客', giftPrize: DEFAULT_FORTUNE_PRIZE,
    matchedMode: 'zodiac-fallback', codeTag: norm ? 'UNMATCHED_CODE' : 'NONE'
  };
}
