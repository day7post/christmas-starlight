import { daysUntilNextBirthday, getNextBirthdayDate } from './zodiac.js';

const PASSPORT_KEY = 'xmas_starlight_passport_v1';
const CHUXI_LIST = [['2027-02-05', '丁未羊年除夕夜'], ['2028-01-25', '戊申猴年除夕夜']];
const fmtYMD = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function getNextLunar(now) {
  const utcNow = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  for (const [dateStr, label] of CHUXI_LIST) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const utcT = Date.UTC(y, m - 1, d);
    if (utcT >= utcNow) return { dateStr, label, daysLeft: (utcT - utcNow) / 86400000 };
  }
  const ny = now.getFullYear() + 1;
  return { dateStr: `${ny}-02-01`, label: '新春除夕夜', daysLeft: (Date.UTC(ny, 1, 1) - utcNow) / 86400000 };
}

export function getFestivalChapters({ name = '你', avatar = '🦌', month = 1, day = 1, now = new Date() }) {
  const clean = (name || '你').trim();
  const lunar = getNextLunar(now);
  const bDays = daysUntilNextBirthday(month, day, now);
  const bStr = fmtYMD(getNextBirthdayDate(month, day, now));
  return [
    {
      id: 'christmas', chapterNo: '第一章', badge: '当前开放 ✦', icon: '🎄',
      title: '平安夜星尘与初雪签名', unlocked: true, daysLeft: 0, targetDateStr: fmtYMD(now),
      hookTeaser: '隔空手势唤雪挂礼盒、开启预定星辰盲盒，并在初雪上留下你的亲笔拓片。'
    },
    {
      id: 'lunar-new-year', chapterNo: '第二章', badge: lunar.daysLeft === 0 ? '今日开启 ✦' : `倒计时 ${lunar.daysLeft} 天`,
      icon: '🧧', title: `${lunar.label} · 哈气窗花与漫天烟火`, unlocked: lunar.daysLeft === 0,
      daysLeft: lunar.daysLeft, targetDateStr: lunar.dateStr,
      hookTeaser: `这片初雪将在 ${lunar.dateStr} 化作除夕漫天烟火与结霜玻璃窗——凭同一张通行证回来，开启你的新春预定盲盒。`
    },
    {
      id: 'personal-birthday', chapterNo: '专属终章', badge: bDays === 0 ? '生辰快乐 ✦' : `倒计时 ${bDays} 天`,
      icon: '🎂', title: `${avatar} ${clean} 的 ${month}月${day}日 生辰星辰礼`, unlocked: bDays === 0,
      daysLeft: bDays, targetDateStr: bStr,
      hookTeaser: `你今天留下的初雪签名与心愿已被悄悄珍藏。${bStr} 生辰当天回到这里，专属于你的生辰大奖将准时启封。`
    }
  ];
}

export function buildFestivalCalendarICS({ title, targetDateStr, url = '', description = '' }) {
  const clean = String(targetDateStr).replace(/-/g, '');
  const [y, m, d] = String(targetDateStr).split('-').map(Number);
  const dtEnd = fmtYMD(new Date(y, m - 1, d + 1)).replace(/-/g, '');
  const esc = (s) => String(s || '').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Starlight Festival Theater//CN', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT', `UID:starlight-${clean}-${Math.random().toString(36).slice(2, 8)}@starlight`,
    'DTSTAMP:20261224T120000Z', `DTSTART;VALUE=DATE:${clean}`, `DTEND;VALUE=DATE:${dtEnd}`,
    `SUMMARY:${esc(title)}`, `DESCRIPTION:${esc(description)}${url ? '\\n入口链接: ' + url : ''}`,
    url ? `URL:${url}` : 'STATUS:CONFIRMED',
    'BEGIN:VALARM', 'TRIGGER:-PT9H', 'ACTION:DISPLAY', `DESCRIPTION:${esc(title)}`, 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR'
  ].join('\r\n');
}

export function savePassportMemory(p, storage = globalThis.localStorage) {
  try { storage?.setItem(PASSPORT_KEY, JSON.stringify({ ...p, savedAt: new Date().toISOString() })); } catch {}
}

export function loadPassportMemory(storage = globalThis.localStorage) {
  try { const r = storage?.getItem(PASSPORT_KEY); return r ? JSON.parse(r) : null; } catch { return null; }
}
