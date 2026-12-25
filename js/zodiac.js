export const CHRISTMAS_AVATARS = [
  ['reindeer', '🦌', '星铃麋鹿'], ['snowman', '⛄', '初雪团子'], ['tree', '🎄', '松针星树'],
  ['santa-hat', '🎅', '绒球红帽'], ['snowflake', '❄️', '六角冰晶'], ['gingerbread', '🍪', '甜心姜饼'],
  ['bell', '🔔', '流金风铃'], ['gift', '🎁', '丝绒礼盒'], ['star', '🌟', '伯利恒星'], ['fox', '🦊', '雪原白狐']
].map(([id, icon, label]) => ({ id, icon, label }));

export const RANDOM_CHRISTMAS_NICKNAMES = [
  '踏雪小麋鹿', '偷吃姜饼的猫', '平安夜追星人', '冬日热红酒', '松果收藏家', '初雪许愿星', '围巾毛绒绒', '极光漫游者'
];

const RAW_ZODIAC = [
  ['capricorn', '摩羯座', '♑', 'aurora-gold', '沉静而笃定，总能把漫长冬夜走成温柔的星河', [0.14,0.28,2.4, 0.34,0.34,2, 0.58,0.26,2.5, 0.78,0.42,2.2, 0.55,0.68,2.6, 0.28,0.58,2.1], [[0,1],[1,2],[2,3],[3,4],[4,5],[5,0]]],
  ['aquarius', '水瓶座', '♒', 'starlight-blue', '自由又灵动，眼里藏着别人未曾见过的极光与奇思', [0.15,0.34,2.3, 0.32,0.22,2.6, 0.5,0.38,2.1, 0.68,0.26,2.4, 0.84,0.46,2.2, 0.6,0.66,2.5], [[0,1],[1,2],[2,3],[3,4],[2,5]]],
  ['pisces', '双鱼座', '♓', 'rose-snow', '浪漫而细腻，连落雪落在睫毛上都能听见童话的回声', [0.18,0.22,2.4, 0.3,0.44,2.1, 0.44,0.68,2.7, 0.64,0.5,2.2, 0.82,0.3,2.5, 0.76,0.18,2], [[0,1],[1,2],[2,3],[3,4],[4,5]]],
  ['aries', '白羊座', '♈', 'amber-flame', '赤诚又热烈，像寒夜里第一束噼啪作响的壁炉暖火', [0.16,0.48,2.1, 0.38,0.32,2.7, 0.64,0.3,2.5, 0.82,0.46,2.3, 0.86,0.62,1.9], [[0,1],[1,2],[2,3],[3,4]]],
  ['taurus', '金牛座', '♉', 'aurora-gold', '温润而长情，懂得把平凡日子酿成热可可般的醇厚与安心', [0.16,0.24,2.2, 0.36,0.4,2.1, 0.52,0.5,2.9, 0.38,0.62,2, 0.2,0.68,2.2, 0.74,0.38,2.4], [[0,1],[1,2],[2,3],[3,4],[2,5]]],
  ['gemini', '双子座', '♊', 'starlight-blue', '轻盈而鲜活，像平安夜清脆跳动的八音盒与风铃', [0.26,0.2,2.7, 0.62,0.22,2.8, 0.3,0.46,2.1, 0.6,0.48,2.2, 0.24,0.72,2.3, 0.66,0.72,2.4], [[0,1],[0,2],[2,4],[1,3],[3,5],[2,3]]],
  ['cancer', '巨蟹座', '♋', 'rose-snow', '柔软而念旧，总把最暖的灯光留给心里在乎的人', [0.22,0.24,2.2, 0.46,0.42,2.6, 0.52,0.56,2.5, 0.3,0.74,2.3, 0.76,0.7,2.4], [[0,1],[1,2],[2,3],[2,4]]],
  ['leo', '狮子座', '♌', 'amber-flame', '明朗又耀眼，无论走到哪里都自带破开风雪的金色光芒', [0.34,0.22,2.3, 0.22,0.34,2.2, 0.32,0.5,2.5, 0.26,0.7,2.9, 0.62,0.58,2.4, 0.82,0.48,2.6], [[0,1],[1,2],[2,3],[3,4],[4,5],[2,4]]],
  ['virgo', '处女座', '♍', 'aurora-gold', '清澈而认真，像初雪第一片完整的六角冰晶一样动人', [0.18,0.3,2.2, 0.38,0.42,2.4, 0.58,0.34,2.1, 0.52,0.62,2.9, 0.76,0.52,2.3, 0.3,0.68,2.1], [[0,1],[1,2],[1,3],[3,4],[1,5]]],
  ['libra', '天秤座', '♎', 'rose-snow', '优雅而温柔，总能让身边的空气变得松弛又美好', [0.5,0.22,2.7, 0.24,0.46,2.5, 0.76,0.46,2.4, 0.34,0.72,2.2, 0.68,0.7,2.1], [[0,1],[0,2],[1,2],[1,3],[2,4]]],
  ['scorpio', '天蝎座', '♏', 'rose-snow', '深邃而真挚，一旦点亮心意便胜过整片夜空的星火', [0.2,0.24,2.2, 0.28,0.38,2.4, 0.42,0.46,2.9, 0.56,0.62,2.2, 0.72,0.74,2.3, 0.84,0.58,2.5], [[0,1],[1,2],[2,3],[3,4],[4,5]]],
  ['sagittarius', '射手座', '♐', 'amber-flame', '坦率又向往远方，永远对下一场未知的风景怀抱滚烫好奇', [0.22,0.64,2.3, 0.42,0.48,2.6, 0.64,0.3,2.7, 0.46,0.26,2.1, 0.68,0.52,2.2, 0.82,0.22,2.4], [[0,1],[1,2],[3,2],[1,4],[2,5]]]
];

const ZODIAC_MAP = new Map(RAW_ZODIAC.map(([id, nameZh, symbol, themeId, traitZh, flat, edges]) => {
  const stars = [];
  for (let i = 0; i < flat.length; i += 3) stars.push({ x: flat[i], y: flat[i + 1], r: flat[i + 2] });
  return [id, { id, nameZh, symbol, themeId, traitZh, stars, edges }];
}));

function toStrictInt(v) {
  if (typeof v === 'number') return Number.isInteger(v) ? v : NaN;
  if (typeof v === 'string' && /^[+-]?\d+$/.test(v.trim())) return Number(v.trim());
  return NaN;
}

export const isLeapYear = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

export function maxDaysInMonth(month, year = null) {
  const m = toStrictInt(month);
  if (!Number.isInteger(m) || m < 1 || m > 12) return 0;
  if (m === 2) {
    if (year === null || year === undefined || (typeof year === 'string' && year.trim() === '')) return 29;
    const y = toStrictInt(year);
    return Number.isInteger(y) && isLeapYear(y) ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(m) ? 30 : 31;
}

export function validateBirthday(month, day, year = null) {
  const m = toStrictInt(month);
  const d = toStrictInt(day);
  if (!Number.isInteger(m) || m < 1 || m > 12) return { valid: false, error: '请选择 1 到 12 之间的生辰月份' };
  const hasYear = !(year === null || year === undefined || (typeof year === 'string' && year.trim() === ''));
  const y = hasYear ? toStrictInt(year) : null;
  if (hasYear && (!Number.isInteger(y) || y < 1920 || y > 2026)) {
    return { valid: false, error: '出生年份若填写需在 1920-2026 之间' };
  }
  const maxD = maxDaysInMonth(m, y);
  if (!Number.isInteger(d) || d < 1 || d > maxD) return { valid: false, error: `${m}月最多只有 ${maxD} 天哦` };
  return { valid: true };
}

const CUTOFFS = [
  [120, 'capricorn'], [218, 'aquarius'], [320, 'pisces'], [419, 'aries'],
  [520, 'taurus'], [621, 'gemini'], [722, 'cancer'], [822, 'leo'],
  [922, 'virgo'], [1023, 'libra'], [1122, 'scorpio'], [1221, 'sagittarius']
];

export function getZodiacProfile(month, day) {
  const md = Number(month) * 100 + Number(day);
  const hit = CUTOFFS.find(([lim]) => md < lim + (lim === 120 ? 0 : 1));
  return ZODIAC_MAP.get(hit ? hit[1] : 'capricorn');
}

export function getNextBirthdayDate(month, day, now = new Date()) {
  const m = Number(month), d = Number(day);
  const baseY = now.getFullYear(), nm = now.getMonth() + 1, nd = now.getDate();
  const resolveY = (yr) => new Date(yr, m - 1, (m === 2 && d === 29 && !isLeapYear(yr)) ? 28 : d);
  const candidate = resolveY(baseY);
  return (candidate.getMonth() + 1 < nm || (candidate.getMonth() + 1 === nm && candidate.getDate() < nd))
    ? resolveY(baseY + 1) : candidate;
}

export function daysUntilNextBirthday(month, day, now = new Date()) {
  const t = getNextBirthdayDate(month, day, now);
  const utcToday = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const utcTarget = Date.UTC(t.getFullYear(), t.getMonth(), t.getDate());
  return (utcTarget - utcToday) / 86400000;
}

export function buildZodiacLetter({ name, avatar = '🦌', month, day, now = new Date() }) {
  const cleanName = (name || '旅人').trim();
  const zodiac = getZodiacProfile(month, day);
  const daysLeft = daysUntilNextBirthday(month, day, now);
  const bdayNote = daysLeft === 0
    ? `更奇妙的是，今天（${month}月${day}日）恰好也是你的生辰！愿圣诞的钟声与生辰的烛光同时为你加冕。`
    : `顺着夜空的星轨望去，距离你 ${month}月${day}日 的生辰还有 ${daysLeft} 天——今天点亮的这束圣诞星光不会熄灭，它会一路替我守护你，直到生辰那天的下一份惊喜开启。`;
  return {
    title: `${avatar} 致 ${cleanName} · 平安夜的星辰来信`,
    paragraphs: [
      `当你用指尖唤起这场初雪、点亮树顶那颗伯利恒之星时，夜空左上角为你亮起的，正是属于你 ${zodiac.nameZh}（${zodiac.symbol}）的守护星图。`,
      `在我的印象里，${zodiac.nameZh}的你${zodiac.traitZh}。愿这个冬夜里所有的奔波都被温柔接住，愿你抬头有星光，低头有滚烫的热茶与偏爱。`,
      bdayNote
    ],
    signature: '为你守候星光的人 · 圣诞夜亲启',
    themeId: zodiac.themeId,
    zodiacName: zodiac.nameZh,
    daysLeft
  };
}
