import { CHRISTMAS_AVATARS, RANDOM_CHRISTMAS_NICKNAMES, maxDaysInMonth, validateBirthday, getZodiacProfile, daysUntilNextBirthday } from './zodiac.js?v=20261225-nochapter';
import { getFestivalHooks, buildFestivalCalendarICS, savePassportMemory, loadPassportMemory } from './festivals.js?v=20261225-nochapter';
import { encodeGiftToken, decodeGiftToken, resolveGiftContent } from './crypto-gifts.js?v=20261225-nochapter';
import { isValidAppsScriptWebhook, loadEndpointConfig, saveEndpointConfig, sendEntryUnlock, sendStarWish, sendStudioActivationProbe } from './telemetry.js?v=20261225-nochapter';
import { MusicBoxAudio } from './audio.js?v=20261225-nochapter';
import { SnowWriterPad } from './snow-writer.js?v=20261225-nochapter';
import { StarlightTreeEngine, STARDUST_COLORS } from './tree3d.js?v=20261225-nochapter';
import { HandMagicController } from './gestures.js?v=20261225-nochapter';

const $ = (id) => document.getElementById(id);
const on = (id, ev, fn) => $(id).addEventListener(ev, fn);

const state = {
  avatar: CHRISTMAS_AVATARS[0].icon, name: '', month: 12, day: 25, year: null, code: '',
  hashGiftToken: '', sessionWebhook: '', zodiac: null, daysLeft: 0, resolvedGift: null, drawnPrizeName: '',
  blindBoxOpened: false, starTimer: 0, cameraActive: false, sealTapCount: 0, stardust: -1, themePick: ''
};

const audio = new MusicBoxAudio();
const tree = new StarlightTreeEngine($('treeCanvas'));
tree.start();
let snowPad = null, handCtrl = null;

function openStudio() {
  $('stWebhookUrl').value = loadEndpointConfig().driveWebhookUrl || '';
  $('studioModal').classList.remove('hidden');
}

function initPassport() {
  const grid = $('avatarGrid');
  CHRISTMAS_AVATARS.forEach((item, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'avatar-chip' + (idx === 0 ? ' selected' : ''); btn.dataset.icon = item.icon;
    const sp = document.createElement('span'); sp.textContent = item.icon;
    const sm = document.createElement('small'); sm.textContent = item.label;
    btn.append(sp, sm);
    btn.addEventListener('click', () => {
      state.avatar = item.icon;
      grid.querySelectorAll('.avatar-chip').forEach((c) => c.classList.remove('selected'));
      btn.classList.add('selected');
    });
    grid.appendChild(btn);
  });

  const mSel = $('birthMonth');
  for (let m = 1; m <= 12; m++) {
    const o = document.createElement('option'); o.value = String(m); o.textContent = `${m}月`;
    if (m === 12) o.selected = true; mSel.appendChild(o);
  }
  const syncDays = () => {
    const yVal = $('birthYear').value.trim(), parsedY = /^\d{4}$/.test(yVal) ? Number(yVal) : null;
    const maxD = maxDaysInMonth(Number(mSel.value), parsedY);
    const dSel = $('birthDay'), prev = Number(dSel.value) || 25;
    dSel.textContent = '';
    for (let d = 1; d <= maxD; d++) {
      const o = document.createElement('option'); o.value = String(d); o.textContent = `${d}日`;
      if (d === Math.min(prev, maxD)) o.selected = true; dSel.appendChild(o);
    }
  };
  on('birthMonth', 'change', syncDays); on('birthYear', 'input', syncDays); syncDays();

  const saved = loadPassportMemory();
  if (saved?.name) {
    $('nicknameInput').value = saved.name; mSel.value = String(saved.month || 12); syncDays();
    $('birthDay').value = String(saved.day || 25); if (saved.year) $('birthYear').value = String(saved.year);
    if (saved.avatar) {
      state.avatar = saved.avatar;
      grid.querySelectorAll('.avatar-chip').forEach((c) => c.classList.toggle('selected', c.dataset.icon === saved.avatar));
    }
    $('returningBanner').textContent = `欢迎回来，${saved.avatar || '🦌'} ${saved.name} · 圣诞初雪`;
  }

  on('randomNickBtn', 'click', () => { $('nicknameInput').value = RANDOM_CHRISTMAS_NICKNAMES[(Math.random() * RANDOM_CHRISTMAS_NICKNAMES.length) | 0]; });
  on('toggleCodeBtn', 'click', () => $('codeInputWrap').classList.toggle('hidden'));
  on('waxSealSecretBtn', 'click', () => { if (++state.sealTapCount >= 5) { state.sealTapCount = 0; openStudio(); } });
  on('passportForm', 'submit', (e) => { e.preventDefault(); enterStage(true); });
  on('enterTouchBtn', 'click', () => enterStage(false));
  on('giftOpenBtn', 'click', () => { enterStage.quick = true; enterStage(false); });
  document.querySelectorAll('[data-theme-pick]').forEach((b) => b.addEventListener('click', () => {
    state.themePick = b.dataset.themePick; document.documentElement.dataset.theme = state.themePick;
    tree.setProfile({ themeId: state.themePick });
    document.querySelectorAll('[data-theme-pick]').forEach((x) => x.classList.toggle('selected', x === b));
  }));
  const pal = $('stardustPalette');
  STARDUST_COLORS.forEach((c, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'stardust-chip';
    b.dataset.stardust = String(i); b.title = `${c.name}星屑 · 拖过树身上色`; b.style.background = c.hex; b.textContent = '✦';
    pal.appendChild(b);
  });
  pal.addEventListener('click', (e) => {
    const b = e.target.closest('[data-stardust]'); if (!b) return;
    state.stardust = Number(b.dataset.stardust);
    pal.querySelectorAll('.stardust-chip').forEach((x) => x.classList.toggle('selected', x === b));
    $('hudStatus').textContent = state.stardust >= 0 ? `✦ 已捧起${STARDUST_COLORS[state.stardust].name}星屑，拖过树身层层上色` : '指尖滑动旋转圣诞树 · 点击树枝挂上八音盒礼物';
  });
}

async function enterStage(withCam) {
  const errEl = $('formError'); let name = $('nicknameInput').value.trim(); if (!name && enterStage.quick) { name = RANDOM_CHRISTMAS_NICKNAMES[(Math.random()*RANDOM_CHRISTMAS_NICKNAMES.length)|0]; $('nicknameInput').value = name; }
  const month = Number($('birthMonth').value), day = Number($('birthDay').value);
  const rawY = $('birthYear').value.trim(), year = rawY ? Number(rawY) : null, code = $('secretCodeInput').value.trim();
  if (!name) { errEl.textContent = '请先填一个你喜欢的自由昵称哦'; errEl.classList.remove('hidden'); return; }
  const chk = validateBirthday(month, day, year);
  if (!chk.valid) { errEl.textContent = chk.error; errEl.classList.remove('hidden'); return; }
  errEl.classList.add('hidden');

  audio.unlock(); audio.playSnowChime();
  Object.assign(state, { name, month, day, year, code, zodiac: getZodiacProfile(month, day), daysLeft: daysUntilNextBirthday(month, day) });
  state.resolvedGift = await resolveGiftContent({ name, avatar: state.avatar, month, day, code, hashGiftToken: state.hashGiftToken });
  savePassportMemory({ name, avatar: state.avatar, month, day, year });

  const themeId = state.themePick || state.resolvedGift.themeId || state.zodiac.themeId;
  document.documentElement.dataset.theme = themeId;
  tree.setProfile({ zodiac: state.zodiac, themeId });
  $('hudAvatar').textContent = state.avatar; $('hudTitle').textContent = `${name} 的${state.zodiac.nameZh}圣诞树`;
  $('entryOverlay').classList.add('hidden'); $('stageHud').classList.remove('hidden');

  sendEntryUnlock({ name, avatar: state.avatar, category: state.resolvedGift.category, month, day, year, zodiacName: state.zodiac.nameZh, daysLeft: state.daysLeft, codeTag: state.resolvedGift.codeTag, driveWebhookUrl: state.sessionWebhook });
  if (withCam) await enableCamera(); else $('hudStatus').textContent = '指尖滑动旋转圣诞树 · 点击树枝挂上八音盒礼物';
}

async function enableCamera() {
  if (!handCtrl) {
    handCtrl = new HandMagicController({
      videoEl: $('webcamVideo'), overlayCanvas: $('skeletonCanvas'),
      onWandMove: (x, y) => tree.setWandTarget(x, y, true), onOpenPalm: doSnow,
      onPinchStart: (x, y) => tree.setPinchPreview(true, x, y), onPinchRelease: doHang, onVictoryStar: doStar,
      onStatusChange: (mode, msg) => {
        $('hudStatus').textContent = msg; state.cameraActive = mode === 'active';
        $('magicMirrorWrap').classList.toggle('hidden', mode !== 'active');
      }
    });
  }
  await handCtrl.startCamera();
}

function doSnow() {
  const m = tree.triggerSnowToggle(); audio.playSnowChime();
  $('hudStatus').textContent = m === 'blizzard' ? '❄️ 漫天风雪已唤起 · 挥手可改变风向' : '✨ 轻柔初雪飘落中';
}
function doHang(nx = 0.5, ny = 0.5) {
  const r = tree.hangOrnament(nx, ny); audio.playNextOrnamentNote();
  $('energyFill').style.width = `${Math.min(100, r.count * 20)}%`;
  $('actGiftLabel').textContent = `捏合 · 挂礼物 (${r.count}/5)`;
  if (r.readyForStar) {
    $('energyLabel').textContent = `✦ 星光已集满 (${r.count}件)！比耶 ✌️ 或点右下按钮点亮顶星`;
    $('actStarBtn').classList.add('ready');
  } else $('energyLabel').textContent = `已挂上 ${r.icon} (${r.count}/5) · 每挂一件奏响一个圣诞音符`;
}
function doStar() {
  tree.igniteTopStar(); audio.playStarClimax();
  $('hudStatus').textContent = '🌟 伯利恒之星已点亮！正在开启你的星辰礼盒…';
  if (state.starTimer) return;
  state.starTimer = setTimeout(() => { state.starTimer = 0; state.blindBoxOpened ? openClimax() : openBlindBox(); }, 850);
}

function openBlindBox() {
  $('blindBoxModal').classList.remove('hidden'); $('blindBoxGrid').classList.remove('hidden'); $('prizeRevealBox').classList.add('hidden');
  const p = state.resolvedGift.giftPrize, dc = p.decoys?.length ? p.decoys : ['冬日热红酒之约', '2027好运签'];
  $('blindBoxHint').textContent = `奖池包含「${p.name}」、「${dc[0]}」等神秘圣诞礼，凭直觉点选一只拆开！`;
}

function openClimax() {
  $('blindBoxModal').classList.add('hidden'); $('climaxModal').classList.remove('hidden');
  const g = state.resolvedGift;
  $('letterTitle').textContent = g.title; $('letterBody').textContent = '';
  for (const txt of g.paragraphs) { const p = document.createElement('p'); p.textContent = txt; $('letterBody').appendChild(p); }
  $('letterSignature').textContent = `—— ${g.signature}`;
  if (!snowPad) snowPad = new SnowWriterPad($('snowPadCanvas'), audio); else snowPad.resize(false);

  const list = $('festivalHooksList'); list.textContent = '';
  for (const ch of getFestivalHooks({ name: state.name, avatar: state.avatar, month: state.month, day: state.day }).slice(1)) {
    const card = document.createElement('div'); card.className = 'hook-card';
    const top = document.createElement('div'); top.className = 'hook-card-top';
    const st = document.createElement('strong'); st.textContent = `${ch.icon} ${ch.title}`;
    const bg = document.createElement('span'); bg.className = 'hook-badge'; bg.textContent = ch.badge;
    const desc = document.createElement('p'); desc.textContent = ch.hookTeaser;
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'text-action';
    btn.textContent = `📅 将 ${ch.targetDateStr} 开启提醒存入手机/电脑日历`;
    btn.addEventListener('click', () => {
      const ics = buildFestivalCalendarICS({ title: `${ch.icon} ${ch.title}`, targetDateStr: ch.targetDateStr, url: location.origin + location.pathname, description: ch.hookTeaser });
      const u = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
      const a = document.createElement('a'); a.href = u; a.download = `starlight-${ch.id}.ics`; a.click();
      setTimeout(() => URL.revokeObjectURL(u), 2000);
    });
    top.append(st, bg); card.append(top, desc, btn); list.appendChild(card);
  }
}

function bindEvents() {
  const cv = $('treeCanvas'); let down = null;
  cv.addEventListener('pointerdown', (e) => {
    if (!$('entryOverlay').classList.contains('hidden')) return;
    down = { x: e.clientX, y: e.clientY, nx: e.clientX / innerWidth, ny: e.clientY / innerHeight };
    tree.setWandTarget(down.nx, down.ny, true);
  });
  cv.addEventListener('pointermove', (e) => {
    if (!$('entryOverlay').classList.contains('hidden')) return;
    const nx = e.clientX / innerWidth, ny = e.clientY / innerHeight;
    tree.setWandTarget(nx, ny, true);
    if (down && state.stardust >= 0) tree.paintStardust(nx, ny, state.stardust);
  });
  cv.addEventListener('pointerup', (e) => {
    if (!down) return;
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 18) {
      if (down.ny < 0.22 && Math.abs(down.nx - 0.5) < 0.16) doStar(); else doHang(down.nx, down.ny);
    }
    down = null;
  });

  cv.addEventListener('dblclick', () => { $('hudStatus').textContent = tree.toggleGalaxy() ? '🌌 圣诞树展开成银河 · 再双击收回' : '🎄 银河收回成树'; });
  on('galaxyBtn', 'click', () => { $('hudStatus').textContent = tree.toggleGalaxy() ? '🌌 圣诞树展开成银河 · 再点收回' : '🎄 银河收回成树'; });
  on('scatterBtn', 'click', () => { const on2 = tree.toggleScatter(); $('scatterBtn').textContent = on2 ? '✨ 聚合' : '✨ 散开'; });
  on('photoBtn', 'click', () => $('photoInput').click());
  on('photoInput', 'change', (e) => {
    [...e.target.files].slice(0, 24).forEach((f) => { const img = new Image(); img.onload = () => { tree.addPhoto(img); $('hudStatus').textContent = '🖼️ 照片已挂上树（只在本机，不上传）'; }; img.src = URL.createObjectURL(f); });
    e.target.value = '';
  });
  let codeTimer = 0;
  on('codeOverlayBtn', 'click', () => {
    const el = $('codeOverlay'), show = el.classList.toggle('hidden') === false;
    clearInterval(codeTimer); if (!show) return;
    const lines = ['// noel.js · 为你点亮', 'const tree = light(stardust);', 'tree.paint(\'烟粉\', \'琥珀\');', 'hang(ornaments, musicBox);', 'ignite(topStar); // 烟花', 'galaxy.expand(); snow.fall();', `to: ${state.name || '亲爱的你'}`, '// 圣诞快乐 ✦'];
    let li = 0, ci = 0; el.textContent = '';
    codeTimer = setInterval(() => { if (li >= lines.length) { clearInterval(codeTimer); return; }
      el.textContent += lines[li][ci++] || ''; if (ci > lines[li].length) { el.textContent += '\n'; li++; ci = 0; } }, 34);
  });
  on('customizeBtn', 'click', openStudio);
  on('replayBtn', 'click', () => { tree.resetShow(); state.blindBoxOpened = false;
    $('energyFill').style.width = '0%'; $('energyLabel').textContent = '挂上 5 件圣诞礼物即可唤醒树顶伯利恒之星 (0/5)';
    $('actGiftLabel').textContent = '捏合 · 挂礼物奏乐'; $('hudStatus').textContent = '↺ 重新开场 · 点击树枝挂礼物'; });
  const setPure = (onPure) => { document.body.classList.toggle('pure-mode', onPure); $('pureExitBtn').classList.toggle('hidden', !onPure); };
  on('pureModeBtn', 'click', () => setPure(true));
  on('pureExitBtn', 'click', () => setPure(false));
  on('cardDownloadBtn', 'click', () => {
    const who = state.name || '亲爱的你';
    const html = `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"><title>圣诞星光 · 致${who}</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:radial-gradient(circle at 50% 30%,#123,#040b14);color:#ffe9b3;font-family:Georgia,serif;text-align:center}h1{font-size:42px}.tree{font-size:110px;animation:b 2s ease-in-out infinite}@keyframes b{50%{transform:translateY(-10px) scale(1.04)}}</style></head><body><main><div class="tree">🎄</div><h1>Merry Christmas</h1><p>TO: ${who}</p><p>愿这个冬天，爱与好运同在，我们平安就好。</p><p><a style="color:#9fe8c0" href="${location.origin}${location.pathname}">打开完整星尘圣诞树 ✦</a></p></main></body></html>`;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
    a.download = `圣诞贺卡-致${who}.html`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    $('hudStatus').textContent = '💌 独立贺卡已下载，发给朋友点开就是祝福';
  });
  addEventListener('keydown', (e) => {
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) return;
    if (e.key === 'z' || e.key === 'Z') tree.toggleScatter();
    else if (e.key === ' ') { e.preventDefault(); tree.gather(); }
    else if (e.key === 'g' || e.key === 'G') tree.toggleGalaxy();
    else if (e.key === 'p' || e.key === 'P') setPure(true);
    else if (e.key === 'Escape') setPure(false);
  });
  on('actSnowBtn', 'click', doSnow);
  on('actGiftBtn', 'click', () => doHang(0.35 + Math.random() * 0.3, 0.35 + Math.random() * 0.4));
  on('actStarBtn', 'click', doStar);
  on('muteBtn', 'click', () => { $('muteBtn').textContent = audio.toggleMute() ? '🔕 已静音' : '🔔 声音'; });
  on('cameraToggleBtn', 'click', async () => {
    if (state.cameraActive) { handCtrl?.stopCamera(); state.cameraActive = false; $('magicMirrorWrap').classList.add('hidden'); $('hudStatus').textContent = '已切换为指尖触屏模式'; }
    else await enableCamera();
  });
  on('openClimaxQuickBtn', 'click', () => { if (state.resolvedGift) (state.blindBoxOpened ? openClimax() : openBlindBox()); });

  document.querySelectorAll('.mystery-box').forEach((btn) => btn.addEventListener('click', () => {
    if (state.blindBoxOpened) return;
    state.blindBoxOpened = true; btn.classList.add('shaking'); audio.playBlindBoxShake();
    const p = state.resolvedGift.giftPrize, dc = p.decoys?.length >= 2 ? p.decoys : ['冬日热红酒微醺券', '星辰守护好运签'];
    state.drawnPrizeName = `${p.icon} ${p.name}`;
    setTimeout(() => {
      btn.classList.remove('shaking'); $('blindBoxGrid').classList.add('hidden');
      $('prizeIcon').textContent = p.icon || '🎁'; $('prizeName').textContent = p.name; $('prizeSubtitle').textContent = p.subtitle || '';
      $('unpickedNote').textContent = `（另外两只未选星匣里藏着：${dc.slice(0, 2).join(' · ')}）`;
      $('prizeRevealBox').classList.remove('hidden'); audio.playSnowChime();
    }, 580);
  }));

  on('goSnowAndLetterBtn', 'click', openClimax);
  on('closeClimaxBtn', 'click', () => $('climaxModal').classList.add('hidden'));
  on('backToTreeBtn', 'click', () => $('climaxModal').classList.add('hidden'));
  on('clearSnowBtn', 'click', () => snowPad?.clearSnow());
  on('downloadSnowBtn', 'click', () => {
    if (!snowPad) return;
    const a = document.createElement('a'); a.href = snowPad.exportPostcardDataUrl({ avatar: state.avatar, name: state.name });
    a.download = `${state.name || '初雪'}-圣诞雪地亲笔签名.png`; a.click();
  });

  on('replyTextarea', 'input', () => {
    const n = $('replyTextarea').value.length;
    $('charCountBadge').textContent = n > 0 ? `已写 ${n} 字 · 篇幅无限，一字不漏送达` : '想写多少都可以，一字不漏送达';
  });
  on('sendReplyBtn', 'click', async () => {
    const msg = $('replyTextarea').value.trim(), wish = $('wishInput').value.trim(), toast = $('replyToast');
    const snowPng = snowPad ? snowPad.exportArchiveDataUrl({ avatar: state.avatar, name: state.name }) : '';
    if (!msg && !wish && !snowPng) { toast.textContent = '写几句想说的话、许个愿，或在初雪上签个名再寄出吧 ✦'; toast.classList.remove('hidden'); return; }
    $('sendReplyBtn').disabled = true; $('sendReplyBtn').textContent = '正在化作流星寄出…';
    tree.launchWishMeteor(); audio.playSnowChime();
    const res = await sendStarWish({ name: state.name, avatar: state.avatar, category: state.resolvedGift?.category || '星辰访客', month: state.month, day: state.day, year: state.year, zodiacName: state.zodiac?.nameZh || '', drawnPrize: state.drawnPrizeName, wish, messageToYou: msg, snowSignatureDataUrl: snowPng, driveWebhookUrl: state.sessionWebhook });
    $('sendReplyBtn').disabled = false;
    if (res.sent || res.deduped || res.driveDispatched) {
      $('sendReplyBtn').textContent = '再补充寄出一段悄悄话';
      toast.textContent = '✦ 已寄达星河！你的回信与初雪亲笔拓片已被妥善珍藏（想补充还可以继续写）。';
    } else {
      $('sendReplyBtn').textContent = '重新寄出回信与初雪签名';
      toast.textContent = '网络暂时波动尚未送达，你的文字与初雪签名均已完好保留，请再点一次寄出。';
    }
    toast.classList.remove('hidden');
  });

  on('closeStudioBtn', 'click', () => { $('studioModal').classList.add('hidden'); if (location.hash === '#studio') history.replaceState(null, '', location.pathname); });
  on('stGenLinkBtn', 'click', () => {
    const paras = $('stBody').value.split(/\n+/).map((s) => s.trim()).filter(Boolean);
    const decoys = $('stDecoys').value.split(/[,，]/).map((s) => s.trim()).filter(Boolean);
    const tok = encodeGiftToken({
      category: $('stCategory').value.trim() || '专属定制', themeId: $('stTheme').value,
      title: $('stTitle').value.trim() || '致特别的你', paragraphs: paras.length ? paras : ['圣诞快乐！'],
      signature: $('stSign').value.trim() || '圣诞守夜人',
      giftPrize: { icon: $('stPrizeIcon').value.trim() || '🎁', name: $('stPrizeName').value.trim() || '圣诞专属神秘礼物', subtitle: $('stPrizeSub').value.trim(), decoys: decoys.length ? decoys : ['冬日热红酒微醺券', '2027好运签'] }
    });
    const gw = loadEndpointConfig().driveWebhookUrl, url = `${location.origin}${location.pathname}${isValidAppsScriptWebhook(gw) ? `?gw=${encodeURIComponent(gw)}` : ''}#gift=${tok}`;
    $('stOutputLink').value = url; $('stOutputLink').classList.remove('hidden');
    navigator.clipboard?.writeText(url).catch(() => {});
    $('stStatusMsg').textContent = '✦ 专属定制直达链接已生成并复制！发给她点开即可100%抽中你预定的盲盒礼物。';
  });
  on('stSaveCfgBtn', 'click', () => {
    const raw = $('stWebhookUrl').value.trim();
    if (raw && !isValidAppsScriptWebhook(raw)) { $('stStatusMsg').textContent = '网关格式需为 https://script.google.com/macros/s/.../exec'; return; }
    saveEndpointConfig({ driveWebhookUrl: raw });
    $('stStatusMsg').textContent = '✦ Google Drive 自动归档网关已校验并保存。';
  });
  on('stProbeMailBtn', 'click', async () => { $('stStatusMsg').textContent = '正在发送激活测试信…'; $('stStatusMsg').textContent = (await sendStudioActivationProbe($('stWebhookUrl').value.trim())).message; });
  addEventListener('resize', () => { tree.resize(); snowPad?.resize(false); });
}

initPassport();
bindEvents();
(() => {
  const h = location.hash || '', q = new URLSearchParams(location.search);
  if (h === '#studio' || q.get('studio') === '1') openStudio();
  const gm = h.match(/gift=([A-Za-z0-9_-]+)/);
  if (gm && decodeGiftToken(gm[1])) { state.hashGiftToken = gm[1]; $('giftLinkBadge').classList.remove('hidden'); }
  if (q.has('grown')) { enterStage.quick = true; enterStage(false); }
  if (q.get('code')) { $('secretCodeInput').value = q.get('code'); $('codeInputWrap').classList.remove('hidden'); }
  if (isValidAppsScriptWebhook(q.get('gw'))) state.sessionWebhook = q.get('gw').trim();
})();
