const THEMES = {
  'aurora-gold': { bgTop: '#040B14', bgMid: '#0A1C24', bgBot: '#0F292E', leafA: '#2CE6A8', leafB: '#168767', ribbon: '#F6DC9B', star: '#FFF0B8' },
  'rose-snow': { bgTop: '#100716', bgMid: '#211028', bgBot: '#2D1732', leafA: '#FF9EC7', leafB: '#C75B8A', ribbon: '#FFE2B8', star: '#FFF2DC' },
  'starlight-blue': { bgTop: '#040917', bgMid: '#0A1A36', bgBot: '#10284A', leafA: '#7CCBFF', leafB: '#2E78C7', ribbon: '#E8F3FF', star: '#FFFFFF' },
  'amber-flame': { bgTop: '#120806', bgMid: '#24110B', bgBot: '#33190F', leafA: '#FFB85C', leafB: '#D96B27', ribbon: '#FFF0AD', star: '#FFF7D6' }
};
const ORNAMENTS = ['🎁', '🔔', '❄️', '🍪', '🍬', '🎀', '🌟', '🦌', '🧦', '🕯️', '🍎', '💎'];
// 融合 trippreview 星屑上色：月银/烟粉/杏桃/琥珀/翡翠/鸢尾
export const STARDUST_COLORS = [
  { id:'moon-silver', name:'月银', hex:'#E8EEF7' }, { id:'smoke-pink', name:'烟粉', hex:'#F2A7C3' },
  { id:'apricot', name:'杏桃', hex:'#FFC48F' }, { id:'amber', name:'琥珀', hex:'#F5B84C' },
  { id:'jade', name:'翡翠', hex:'#3ED6A5' }, { id:'iris', name:'鸢尾', hex:'#9B8CF2' }
];

export function projectParticlesSoA({ count, px, py, pz, angleY, cx, cy, treeScale, fov, outX, outY, outScale, bucketHeads, bucketNext }) {
  bucketHeads.fill(-1);
  const cosA = Math.cos(angleY), sinA = Math.sin(angleY), nb = bucketHeads.length;
  for (let i = 0; i < count; i++) {
    const rx = px[i] * cosA - pz[i] * sinA, rz = px[i] * sinA + pz[i] * cosA;
    const sc = fov / Math.max(0.3, fov + rz);
    outX[i] = cx + rx * treeScale * sc; outY[i] = cy + py[i] * treeScale * sc; outScale[i] = sc;
    const b = Math.max(0, Math.min(nb - 1, (((1.1 - rz) / 2.2) * nb) | 0));
    bucketNext[i] = bucketHeads[b]; bucketHeads[b] = i;
  }
}

function makeSprite(hex, coreWhite) {
  const c = document.createElement('canvas'); c.width = 48; c.height = 48;
  const g = c.getContext('2d'), gr = g.createRadialGradient(24, 24, 1, 24, 24, 23);
  gr.addColorStop(0, coreWhite ? '#FFFFFF' : hex); gr.addColorStop(0.28, hex); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 48, 48); return c;
}

export class StarlightTreeEngine {
  constructor(canvas) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.themeId = 'aurora-gold'; this.zodiac = null; this.running = false; this.time = 0;
    const N = (this.N = 1240);
    this.px = new Float32Array(N); this.py = new Float32Array(N); this.pz = new Float32Array(N);
    this.pSize = new Float32Array(N); this.pPhase = new Float32Array(N); this.pKind = new Uint8Array(N);
    this.outX = new Float32Array(N); this.outY = new Float32Array(N); this.outScale = new Float32Array(N);
    this.bucketHeads = new Int32Array(16); this.bucketNext = new Int32Array(N);
    this.SN = 240; this.snow = new Float32Array(this.SN * 5); this.snowActiveCount = 110; this.blizzard = false;
    this.FXN = 220; this.fx = new Float32Array(this.FXN * 6); this.fxCursor = 0;
    this.angleY = 0; this.rotVel = 0.0045; this.windX = 0;
    this.wand = { x: 0.5, y: 0.55, tx: 0.5, ty: 0.55, vx: 0, vy: 0, active: false };
    this.pinchHolding = false; this.nextOrnIdx = 0; this.ornaments = [];
    this.starLit = false; this.starPulse = 0; this.meteor = null;
    this.pTint = new Int8Array(N).fill(-1); this.galaxy = 0; this.galaxyTarget = 0;
    this.scatter = 0; this.scatterTarget = 0; this.zoomPulse = 0; this.fireworks = []; this.photos = [];
    this.gx = new Float32Array(N); this.gy = new Float32Array(N); this.gz = new Float32Array(N);
    this._initGeometry(); this._initGalaxy(); this.resize(); this._bakeSprites();
  }
  _initGeometry() {
    for (let i = 0; i < this.N; i++) {
      if (i < 940) {
        const t = i / 940, r = (0.04 + Math.pow(t, 0.88) * 0.78) * (0.72 + Math.random() * 0.34), th = i * 2.39996 + Math.random() * 0.5;
        this.px[i] = Math.cos(th) * r; this.pz[i] = Math.sin(th) * r; this.py[i] = -0.84 + t * 1.56 + (Math.random() - 0.5) * 0.04;
        this.pSize[i] = 5.5 + Math.random() * 7.5; this.pKind[i] = i % 3 === 0 ? 0 : 1;
      } else if (i < 1140) {
        const u = (i - 940) / 200, th = u * Math.PI * 7.5 + (i % 2 ? Math.PI : 0), r = 0.05 + Math.pow(u, 0.86) * 0.82;
        this.px[i] = Math.cos(th) * r; this.pz[i] = Math.sin(th) * r; this.py[i] = -0.83 + u * 1.55;
        this.pSize[i] = 8.5 + Math.random() * 5; this.pKind[i] = 2;
      } else {
        const th = ((i - 1140) / 100) * Math.PI * 2, r = 0.35 + Math.random() * 0.65;
        this.px[i] = Math.cos(th) * r; this.pz[i] = Math.sin(th) * r; this.py[i] = 0.76 + (Math.random() - 0.5) * 0.03;
        this.pSize[i] = 6 + Math.random() * 6; this.pKind[i] = 2;
      }
      this.pPhase[i] = Math.random() * Math.PI * 2;
    }
    for (let i = 0; i < this.SN; i++) {
      const b = i * 5;
      this.snow[b] = Math.random(); this.snow[b + 1] = Math.random();
      this.snow[b + 2] = 0.0012 + Math.random() * 0.0028; this.snow[b + 3] = 4 + Math.random() * 8; this.snow[b + 4] = Math.random() * Math.PI * 2;
    }
  }
  _initGalaxy() { // 点树展开银河：粒子预计算银河盘位置，galaxy 0→1 平滑变形
    for (let i = 0; i < this.N; i++) {
      const arm = i % 3, u = Math.pow(Math.random(), 0.62), th = arm * 2.094 + u * 4.6 + (Math.random() - 0.5) * 0.55;
      const r = 0.08 + u * 1.05;
      this.gx[i] = Math.cos(th) * r; this.gz[i] = Math.sin(th) * r * 0.42; this.gy[i] = (Math.random() - 0.5) * 0.16 * (1 - u) - 0.05;
    }
  }
  _bakeSprites() {
    const t = THEMES[this.themeId] || THEMES['aurora-gold'];
    this.sprites = [makeSprite(t.leafA, true), makeSprite(t.leafB, false), makeSprite(t.ribbon, true), makeSprite('#FFFFFF', true)];
    this.tintSprites = STARDUST_COLORS.map((c) => makeSprite(c.hex, true));
  }
  setProfile({ zodiac, themeId }) {
    if (zodiac) this.zodiac = zodiac;
    if (themeId && THEMES[themeId]) { this.themeId = themeId; this._bakeSprites(); }
  }
  resize() {
    this.dpr = Math.min(globalThis.devicePixelRatio || 1, 2);
    this.w = globalThis.innerWidth || 800; this.h = globalThis.innerHeight || 600;
    this.canvas.width = Math.round(this.w * this.dpr); this.canvas.height = Math.round(this.h * this.dpr);
  }
  start() {
    if (this.running) return;
    this.running = true;
    const loop = () => { if (this.running) { this._step(); this._draw(); requestAnimationFrame(loop); } };
    requestAnimationFrame(loop);
  }
  setWandTarget(nx, ny, active = true) {
    const cx = Math.max(0.02, Math.min(0.98, nx)), cy = Math.max(0.02, Math.min(0.98, ny));
    this.rotVel = Math.max(-0.045, Math.min(0.045, this.rotVel + (cx - this.wand.tx) * 0.055));
    this.wand.tx = cx; this.wand.ty = cy; this.wand.active = active; this.windX = (cx - 0.5) * 0.0065;
  }
  triggerSnowToggle() {
    this.blizzard = !this.blizzard; this.snowActiveCount = this.blizzard ? this.SN : 110;
    this._burst(this.w * 0.5, this.h * 0.25, 28, 3); return this.blizzard ? 'blizzard' : 'gentle';
  }
  setPinchPreview(holding, nx, ny) {
    this.pinchHolding = holding;
    if (typeof nx === 'number' && typeof ny === 'number') this.setWandTarget(nx, ny, true);
  }
  hangOrnament(nx = 0.5, ny = 0.5) {
    this.pinchHolding = false;
    const idx = this.ornaments.length, icon = ORNAMENTS[this.nextOrnIdx++ % ORNAMENTS.length];
    const u = Math.max(0.14, Math.min(0.92, (ny - 0.2) / 0.58 || (0.2 + (idx % 9) * 0.08)));
    const r = 0.07 + Math.pow(u, 0.86) * 0.78, ang = ((nx - 0.5) * 2.2) - this.angleY + idx * 1.15;
    this.ornaments.push({ icon, x: Math.cos(ang) * r, y: -0.8 + u * 1.48, z: Math.sin(ang) * r, born: this.time });
    this._burst(nx * this.w, ny * this.h, 24, 2);
    return { count: this.ornaments.length, readyForStar: this.ornaments.length >= 5, icon };
  }
  igniteTopStar() {
    const first = !this.starLit; this.starLit = true; this.starPulse = 1.0; this.zoomPulse = 1.0; this._firework(this.w*0.5, this.h*0.3); this._firework(this.w*0.3, this.h*0.42); this._firework(this.w*0.7, this.h*0.42);
    this._burst(this.w * 0.5, this.h * 0.51 - 0.88 * Math.min(this.w * 0.43, this.h * 0.36), 90, 2);
    return first;
  }
  paintStardust(nx, ny, colorIdx, radiusPx = 90) { // 星屑拖过树身层层上色（按投影距离染色）
    if (colorIdx < 0) return 0; let painted = 0;
    const sx = nx * this.w, sy = ny * this.h;
    for (let i = 0; i < this.N; i++) {
      const dx = this.outX[i] - sx, dy = this.outY[i] - sy;
      if (dx * dx + dy * dy < radiusPx * radiusPx && this.pTint[i] !== colorIdx) { this.pTint[i] = colorIdx; painted++; }
    }
    if (painted) this._burst(sx, sy, 6, 2);
    return painted;
  }
  toggleGalaxy() { this.galaxyTarget = this.galaxyTarget > 0.5 ? 0 : 1; return this.galaxyTarget > 0.5; }
  toggleScatter() { this.scatterTarget = this.scatterTarget > 0.5 ? 0 : 1; return this.scatterTarget > 0.5; }
  gather() { this.scatterTarget = 0; this.galaxyTarget = 0; }
  addPhoto(img) { if (this.photos.length >= 24) this.photos.shift(); const idx = this.photos.length;
    this.photos.push({ img, u: 0.25 + (idx % 6) * 0.11, ang: idx * 1.7 }); return this.photos.length; }
  resetShow() { this.ornaments = []; this.nextOrnIdx = 0; this.starLit = false; this.pTint.fill(-1); this.gather(); this.photos = []; }
  launchWishMeteor() { this.meteor = { x: this.w * 0.16, y: this.h * 0.34, vx: this.w * 0.016, vy: -this.h * 0.007, life: 1.0 }; }
  _firework(sx, sy) { for (let i = 0; i < 70; i++) { const a = Math.random() * Math.PI * 2, sp = 1 + Math.random() * 4.6;
    this.fireworks.push({ x: sx, y: sy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, tint: (Math.random() * STARDUST_COLORS.length) | 0 }); } }
  _burst(sx, sy, n, kind = 2) {
    for (let i = 0; i < n; i++) {
      const b = this.fxCursor * 6, a = (Math.PI * 2 * i) / n + Math.random() * 0.35, sp = 1.4 + Math.random() * 5.2;
      this.fx[b] = sx; this.fx[b + 1] = sy; this.fx[b + 2] = Math.cos(a) * sp; this.fx[b + 3] = Math.sin(a) * sp - 1.1;
      this.fx[b + 4] = 1.0; this.fx[b + 5] = kind; this.fxCursor = (this.fxCursor + 1) % this.FXN;
    }
  }
  _step() {
    this.time += 0.016; this.angleY += this.rotVel; this.rotVel += (0.0042 - this.rotVel) * 0.03; this.windX *= 0.97;
    if (this.starPulse > 0) this.starPulse = Math.max(0, this.starPulse - 0.015);
    this.galaxy += (this.galaxyTarget - this.galaxy) * 0.045;
    this.scatter += (this.scatterTarget - this.scatter) * 0.06;
    if (this.zoomPulse > 0) this.zoomPulse = Math.max(0, this.zoomPulse - 0.008);
    this.wand.vx = (this.wand.vx + (this.wand.tx - this.wand.x) * 0.22) * 0.72;
    this.wand.vy = (this.wand.vy + (this.wand.ty - this.wand.y) * 0.22) * 0.72;
    this.wand.x += this.wand.vx; this.wand.y += this.wand.vy;
    if (this.wand.active && Math.hypot(this.wand.vx, this.wand.vy) > 0.0018) {
      const b = this.fxCursor * 6;
      this.fx[b] = this.wand.x * this.w; this.fx[b + 1] = this.wand.y * this.h;
      this.fx[b + 2] = (Math.random() - 0.5) * 1.4; this.fx[b + 3] = 0.4 + Math.random() * 1.1;
      this.fx[b + 4] = 0.85; this.fx[b + 5] = 2; this.fxCursor = (this.fxCursor + 1) % this.FXN;
    }
    const boost = this.blizzard ? 2.1 : 1.0;
    for (const ph of this.photos) { // 本地照片挂上树（不上传）
      const r = 0.07 + Math.pow(ph.u, 0.86) * 0.78, a = ph.ang - this.angleY;
      const rx = Math.cos(a) * r, rz = Math.sin(a) * r, psc = 2.8 / (2.8 + rz);
      const ox = cx + rx * ts * psc, oy = cy + (-0.8 + ph.u * 1.48) * ts * psc, rad = 26 * psc;
      ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.96;
      ctx.beginPath(); ctx.arc(ox, oy, rad, 0, Math.PI * 2); ctx.clip();
      ctx.drawImage(ph.img, ox - rad, oy - rad, rad * 2, rad * 2); ctx.restore();
      ctx.save(); ctx.strokeStyle = th.ribbon; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ox, oy, rad, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    this.fireworks = this.fireworks.filter((f) => f.life > 0.03);
    for (const f of this.fireworks) { f.x += f.vx; f.y += f.vy; f.vy += 0.045; f.vx *= 0.985; f.life *= 0.965;
      ctx.globalAlpha = f.life; const fsz = 5 + f.life * 11; ctx.drawImage(this.tintSprites[f.tint], f.x - fsz/2, f.y - fsz/2, fsz, fsz); }
    for (let i = 0; i < this.snowActiveCount; i++) {
      const b = i * 5;
      this.snow[b + 1] += this.snow[b + 2] * boost;
      this.snow[b] += this.windX * boost + Math.sin(this.time * 1.4 + this.snow[b + 4]) * 0.0007;
      if (this.snow[b + 1] > 1.04) { this.snow[b + 1] = -0.03; this.snow[b] = Math.random(); }
      if (this.snow[b] > 1.03) this.snow[b] = -0.02; else if (this.snow[b] < -0.03) this.snow[b] = 1.02;
    }
    if (this.meteor) {
      this.meteor.x += this.meteor.vx; this.meteor.y += this.meteor.vy; this.meteor.life -= 0.018;
      this._burst(this.meteor.x, this.meteor.y, 2, 3); if (this.meteor.life <= 0) this.meteor = null;
    }
  }
  _draw() {
    const ctx = this.ctx, th = THEMES[this.themeId] || THEMES['aurora-gold'];
    ctx.save(); ctx.scale(this.dpr, this.dpr);
    const bg = ctx.createLinearGradient(0, 0, 0, this.h);
    bg.addColorStop(0, th.bgTop); bg.addColorStop(0.55, th.bgMid); bg.addColorStop(1, th.bgBot);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, this.w, this.h);

    this._drawScenery(ctx, th);
    if (this.zodiac) this._drawZodiac(ctx);
    const cx = this.w * 0.5, cy = this.h * 0.52, ts = Math.min(this.w * 0.43, this.h * 0.36) * (1 + Math.sin(this.zoomPulse * Math.PI) * 0.55);
    if (!this._mx) { this._mx = new Float32Array(this.N); this._my = new Float32Array(this.N); this._mz = new Float32Array(this.N); }
    const g = this.galaxy, sc2 = 1 + this.scatter * 0.85;
    for (let i = 0; i < this.N; i++) {
      this._mx[i] = (this.px[i] * (1 - g) + this.gx[i] * g) * sc2;
      this._my[i] = (this.py[i] * (1 - g) + this.gy[i] * g) * (1 + this.scatter * 0.4);
      this._mz[i] = (this.pz[i] * (1 - g) + this.gz[i] * g) * sc2;
    }
    projectParticlesSoA({
      count: this.N, px: this._mx, py: this._my, pz: this._mz, angleY: this.angleY + g * this.time * 0.12,
      cx, cy, treeScale: ts, fov: 2.8, outX: this.outX, outY: this.outY, outScale: this.outScale,
      bucketHeads: this.bucketHeads, bucketNext: this.bucketNext
    });

    ctx.globalCompositeOperation = 'lighter';
    for (let b = 0; b < 16; b++) {
      for (let i = this.bucketHeads[b]; i !== -1; i = this.bucketNext[i]) {
        const sz = this.pSize[i] * this.outScale[i] * (this.starLit ? 1.18 : 1);
        ctx.globalAlpha = (0.65 + 0.35 * Math.sin(this.time * 2.8 + this.pPhase[i])) * (this.starLit ? 0.95 : 0.82);
        const spr = this.pTint[i] >= 0 ? this.tintSprites[this.pTint[i]] : this.sprites[this.pKind[i]];
        ctx.drawImage(spr, this.outX[i] - sz * 0.5, this.outY[i] - sz * 0.5, sz, sz);
        if (i % 3 === 0 && g < 0.5) { ctx.globalAlpha *= 0.16; const ry = this.h * 0.9 + (this.h * 0.9 - this.outY[i]) * 0.22; ctx.drawImage(spr, this.outX[i] - sz * 0.5, ry - sz * 0.5, sz, sz * 0.6); }
      }
    }

    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const cosA = Math.cos(this.angleY), sinA = Math.sin(this.angleY);
    for (const o of this.ornaments) {
      const rx = o.x * cosA - o.z * sinA, rz = o.x * sinA + o.z * cosA, sc = 2.8 / (2.8 + rz);
      const ox = cx + rx * ts * sc, oy = cy + o.y * ts * sc, age = Math.min(1, (this.time - o.born) * 3.2);
      const bnc = age < 1 ? Math.sin(age * Math.PI) * 0.35 + age : 1, halo = 36 * sc * bnc;
      ctx.drawImage(this.sprites[2], ox - halo * 0.5, oy - halo * 0.5, halo, halo);
      ctx.font = `${Math.round(21 * sc * bnc)}px sans-serif`; ctx.fillText(o.icon, ox, oy);
    }

    const starY = cy - 0.88 * ts, starR = (this.starLit ? 54 : 28) + Math.sin(this.time * 3.6) * 4 + this.starPulse * 38;
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(this.sprites[2], cx - starR, starY - starR, starR * 2, starR * 2);
    ctx.fillStyle = th.star; ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? (this.starLit ? 18 : 10) : (this.starLit ? 5 : 3), a = (i * Math.PI) / 4 - Math.PI / 2;
      if (i === 0) ctx.moveTo(cx + Math.cos(a) * r, starY + Math.sin(a) * r); else ctx.lineTo(cx + Math.cos(a) * r, starY + Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill();

    for (const ph of this.photos) { // 本地照片挂上树（不上传）
      const r = 0.07 + Math.pow(ph.u, 0.86) * 0.78, a = ph.ang - this.angleY;
      const rx = Math.cos(a) * r, rz = Math.sin(a) * r, psc = 2.8 / (2.8 + rz);
      const ox = cx + rx * ts * psc, oy = cy + (-0.8 + ph.u * 1.48) * ts * psc, rad = 26 * psc;
      ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.96;
      ctx.beginPath(); ctx.arc(ox, oy, rad, 0, Math.PI * 2); ctx.clip();
      ctx.drawImage(ph.img, ox - rad, oy - rad, rad * 2, rad * 2); ctx.restore();
      ctx.save(); ctx.strokeStyle = th.ribbon; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ox, oy, rad, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    this.fireworks = this.fireworks.filter((f) => f.life > 0.03);
    for (const f of this.fireworks) { f.x += f.vx; f.y += f.vy; f.vy += 0.045; f.vx *= 0.985; f.life *= 0.965;
      ctx.globalAlpha = f.life; const fsz = 5 + f.life * 11; ctx.drawImage(this.tintSprites[f.tint], f.x - fsz/2, f.y - fsz/2, fsz, fsz); }
    for (let i = 0; i < this.snowActiveCount; i++) {
      const b = i * 5, sz = this.snow[b + 3];
      ctx.globalAlpha = this.blizzard ? 0.85 : 0.62;
      ctx.drawImage(this.sprites[3], this.snow[b] * this.w - sz * 0.5, this.snow[b + 1] * this.h - sz * 0.5, sz, sz);
    }
    for (let i = 0; i < this.FXN; i++) {
      const b = i * 6; let life = this.fx[b + 4]; if (life <= 0.02) continue;
      this.fx[b] += this.fx[b + 2]; this.fx[b + 1] += this.fx[b + 3]; this.fx[b + 3] += 0.07;
      this.fx[b + 4] = (life *= 0.94); const sz = 6 + life * 12;
      ctx.globalAlpha = life; ctx.drawImage(this.sprites[this.fx[b + 5] | 0], this.fx[b] - sz * 0.5, this.fx[b + 1] - sz * 0.5, sz, sz);
    }
    if (this.meteor) {
      ctx.globalAlpha = Math.max(0, this.meteor.life); ctx.strokeStyle = '#FFF4C8'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(this.meteor.x, this.meteor.y); ctx.lineTo(this.meteor.x - this.meteor.vx * 5, this.meteor.y - this.meteor.vy * 5); ctx.stroke();
    }
    if (this.wand.active) {
      const wx = this.wand.x * this.w, wy = this.wand.y * this.h;
      ctx.globalAlpha = 0.95; ctx.drawImage(this.sprites[2], wx - 22, wy - 22, 44, 44);
      if (this.pinchHolding) { ctx.globalCompositeOperation = 'source-over'; ctx.font = '26px sans-serif'; ctx.fillText(ORNAMENTS[this.nextOrnIdx % ORNAMENTS.length], wx, wy - 8); }
    }
    ctx.restore();
  }
  _drawScenery(ctx, th) { // 极光+月亮+山林雪地（trippreview / Snowletter 雪夜）
    ctx.save();
    const mx = this.w * 0.82, my = this.h * 0.15;
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(this.sprites[3], mx - 70, my - 70, 140, 140);
    ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#F4EFE0';
    ctx.beginPath(); ctx.arc(mx, my, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = th.bgTop; ctx.beginPath(); ctx.arc(mx - 11, my - 6, 21, 0, Math.PI * 2); ctx.fill();
    for (let band = 0; band < 3; band++) {
      ctx.beginPath();
      for (let x = 0; x <= this.w; x += 24) {
        const y = this.h * (0.1 + band * 0.055) + Math.sin(x * 0.004 + this.time * 0.35 + band * 1.7) * 26 + Math.sin(x * 0.011 - this.time * 0.2) * 10;
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.strokeStyle = band === 1 ? 'rgba(150,130,240,0.16)' : 'rgba(70,230,180,0.15)';
      ctx.lineWidth = 30 - band * 7; ctx.lineCap = 'round'; ctx.stroke();
    }
    ctx.fillStyle = 'rgba(6,16,26,0.88)'; ctx.beginPath(); ctx.moveTo(0, this.h * 0.88);
    for (let x = 0; x <= this.w; x += 40) ctx.lineTo(x, this.h * 0.88 - Math.abs(Math.sin(x * 0.006 + 2)) * this.h * 0.07);
    ctx.lineTo(this.w, this.h); ctx.lineTo(0, this.h); ctx.closePath(); ctx.fill();
    const snowGrad = ctx.createLinearGradient(0, this.h * 0.88, 0, this.h);
    snowGrad.addColorStop(0, 'rgba(190,215,240,0.20)'); snowGrad.addColorStop(1, 'rgba(220,238,255,0.34)');
    ctx.fillStyle = snowGrad; ctx.fillRect(0, this.h * 0.9, this.w, this.h * 0.1);
    ctx.fillStyle = 'rgba(4,12,20,0.92)'; ctx.font = `${Math.max(22, this.h * 0.045)}px sans-serif`; ctx.textAlign = 'left';
    ctx.fillText('🦌', this.w * 0.1, this.h * 0.9); ctx.fillText('🦌', this.w * 0.86, this.h * 0.915);
    ctx.restore();
  }
  _drawZodiac(ctx) {
    const bw = Math.min(180, this.w * 0.34), bh = bw * 0.72, ox = Math.max(18, this.w * 0.05), oy = Math.max(76, this.h * 0.11);
    const st = this.zodiac.stars;
    ctx.save(); ctx.strokeStyle = 'rgba(246,220,155,0.28)'; ctx.lineWidth = 1.1; ctx.beginPath();
    for (const [a, b] of this.zodiac.edges) { ctx.moveTo(ox + st[a].x * bw, oy + st[a].y * bh); ctx.lineTo(ox + st[b].x * bw, oy + st[b].y * bh); }
    ctx.stroke();
    for (let i = 0; i < st.length; i++) {
      const r = st[i].r * 4.8 * (0.75 + 0.25 * Math.sin(this.time * 2.2 + i));
      ctx.drawImage(this.sprites[2], ox + st[i].x * bw - r, oy + st[i].y * bh - r, r * 2, r * 2);
    }
    ctx.fillStyle = 'rgba(246,228,188,0.68)'; ctx.font = '12px "Noto Serif SC", Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillText(`${this.zodiac.symbol} ${this.zodiac.nameZh}守护星轨`, ox + 4, oy + bh + 16); ctx.restore();
  }
}
