export function computeSnowGrooveMetrics(speedPxPerMs) {
  const clamped = Math.min(Number.isFinite(speedPxPerMs) && speedPxPerMs >= 0 ? speedPxPerMs : 0, 3.0);
  return { width: Number((15.5 - (clamped / 3.0) * 8.5).toFixed(2)), sprayCount: Math.min(6, 1 + Math.floor(clamped * 1.8)) };
}

export function shouldResizeSnowCanvas(prevW, prevH, nextW, nextH) {
  if (!nextW || !nextH || nextW < 60 || nextH < 60) return false;
  if (!prevW || !prevH) return true;
  return Math.abs(nextW - prevW) >= 4 || Math.abs(nextH - prevH) >= 8;
}

export function bakeSnowPixelsLUT(rgbaClamped, bw, bh) {
  const u32 = new Uint32Array(rgbaClamped.buffer, rgbaClamped.byteOffset, bw * bh);
  const sinX1 = new Float32Array(bw), cosX1 = new Float32Array(bw), sinX2 = new Float32Array(bw), cosX2 = new Float32Array(bw);
  for (let x = 0; x < bw; x++) {
    const nx = x / bw;
    sinX1[x] = Math.sin(nx * 5.2); cosX1[x] = Math.cos(nx * 5.2);
    sinX2[x] = Math.sin(nx * 11.0); cosX2[x] = Math.cos(nx * 11.0);
  }
  let seed = 12252026;
  for (let y = 0; y < bh; y++) {
    const ny = y / bh, cy1 = Math.cos(ny * 2.4), sy1 = Math.sin(ny * 2.4), cy2 = Math.cos(ny * 6.5), sy2 = Math.sin(ny * 6.5);
    const rowOff = y * bw;
    for (let x = 0; x < bw; x++) {
      const drift = (sinX1[x] * cy1 + cosX1[x] * sy1) * 6 + (cosX2[x] * cy2 + sinX2[x] * sy2) * 3.5;
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const r01 = seed * 2.3283064365386963e-10;
      const delta = (r01 - 0.5) * 9 + (r01 > 0.994 ? 18 : 0);
      const r = Math.min(255, Math.max(212, (235 + drift * 0.7 + delta) | 0));
      const g = Math.min(255, Math.max(222, (243 + drift * 0.6 + delta) | 0));
      const b = Math.min(255, Math.max(236, (252 + drift * 0.4 + delta * 0.7) | 0));
      u32[rowOff + x] = (255 << 24) | (b << 16) | (g << 8) | r;
    }
  }
}

const MAX_SPRAY = 96;

export class SnowWriterPad {
  constructor(canvas, audio = null) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.audio = audio;
    this.baseCanvas = document.createElement('canvas'); this.carveCanvas = document.createElement('canvas');
    this.w = 0; this.h = 0; this.dpr = 1;
    this.drawing = false; this.lastPt = null; this.midPt = null; this.lastTime = 0;
    this.totalDistance = 0; this.lastVibe = 0;
    this.spray = new Float32Array(MAX_SPRAY * 5); this.sprayCursor = 0; this.animId = 0;
    this._bindEvents(); this.resize(true);
  }
  resize(force = false) {
    const rect = this.canvas.getBoundingClientRect();
    const nextW = Math.round(rect.width || (force ? 520 : 0));
    const nextH = Math.round(rect.height || (force ? 195 : 0));
    if (!force && !shouldResizeSnowCanvas(this.w, this.h, nextW, nextH)) {
      if (this.w > 0) this._renderFrame();
      return;
    }
    let savedCarve = null;
    if (this.carveCanvas.width > 0 && this.carveCanvas.height > 0 && this.totalDistance > 0) {
      savedCarve = document.createElement('canvas');
      savedCarve.width = this.carveCanvas.width; savedCarve.height = this.carveCanvas.height;
      savedCarve.getContext('2d').drawImage(this.carveCanvas, 0, 0);
    }
    this.w = Math.max(280, nextW); this.h = Math.max(170, nextH);
    this.dpr = Math.min(globalThis.devicePixelRatio || 1, 2);
    for (const c of [this.canvas, this.baseCanvas, this.carveCanvas]) {
      c.width = Math.round(this.w * this.dpr); c.height = Math.round(this.h * this.dpr);
    }
    const bw = this.baseCanvas.width, bh = this.baseCanvas.height, bctx = this.baseCanvas.getContext('2d');
    const img = bctx.createImageData(bw, bh);
    bakeSnowPixelsLUT(img.data, bw, bh);
    bctx.putImageData(img, 0, 0);
    const grad = bctx.createRadialGradient(bw * 0.5, bh * 0.48, bw * 0.25, bw * 0.5, bh * 0.5, bw * 0.68);
    grad.addColorStop(0, 'rgba(255,255,255,0)'); grad.addColorStop(1, 'rgba(168,196,226,0.28)');
    bctx.fillStyle = grad; bctx.fillRect(0, 0, bw, bh);
    if (savedCarve) this.carveCanvas.getContext('2d').drawImage(savedCarve, 0, 0, bw, bh);
    this._renderFrame();
  }
  _pt(e) { const r = this.canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * this.dpr, y: (e.clientY - r.top) * this.dpr }; }
  _bindEvents() {
    this.canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault(); this.canvas.setPointerCapture?.(e.pointerId); this.drawing = true;
      const pt = this._pt(e); this.lastPt = pt; this.midPt = pt; this.lastTime = performance.now();
      this._carve(pt, pt, pt, 0.2); this.audio?.updateSnowCrunch(0.22); this._ensureLoop();
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.drawing || !this.lastPt) return;
      e.preventDefault(); const pt = this._pt(e), now = performance.now(), dt = Math.max(4, now - this.lastTime);
      const dx = pt.x - this.lastPt.x, dy = pt.y - this.lastPt.y, dist = Math.hypot(dx, dy);
      if (dist < 1.5) return;
      const speed = (dist / this.dpr) / dt, nextMid = { x: (this.lastPt.x + pt.x) * 0.5, y: (this.lastPt.y + pt.y) * 0.5 };
      this._carve(this.midPt, this.lastPt, nextMid, speed); this._spawnSpray(pt.x, pt.y, dx / dt, dy / dt, speed);
      this.totalDistance += dist / this.dpr; this.lastPt = pt; this.midPt = nextMid; this.lastTime = now;
      this.audio?.updateSnowCrunch(speed);
      if (now - this.lastVibe > 48 && globalThis.navigator?.vibrate) { globalThis.navigator.vibrate(3); this.lastVibe = now; }
      this._ensureLoop();
    });
    const stop = () => { if (this.drawing) { this.drawing = false; this.lastPt = null; this.audio?.stopSnowCrunch(); } };
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => this.canvas.addEventListener(ev, stop));
  }
  _carve(p0, ctrl, p1, speed) {
    const c = this.carveCanvas.getContext('2d'), w = computeSnowGrooveMetrics(speed).width * this.dpr, o = 1.8 * this.dpr;
    c.lineCap = 'round'; c.lineJoin = 'round';
    const strokePass = (ox, oy, color, lw) => {
      c.beginPath(); c.moveTo(p0.x + ox, p0.y + oy); c.quadraticCurveTo(ctrl.x + ox, ctrl.y + oy, p1.x + ox, p1.y + oy);
      c.strokeStyle = color; c.lineWidth = lw; c.stroke();
    };
    strokePass(o, o, 'rgba(255,255,255,0.96)', w * 1.28);
    strokePass(-o * 0.85, -o * 0.85, 'rgba(86,116,152,0.72)', w * 1.05);
    strokePass(0, 0, '#BFD3E8', w * 0.78);
  }
  _spawnSpray(x, y, vx, vy, speed) {
    const n = computeSnowGrooveMetrics(speed).sprayCount;
    for (let i = 0; i < n; i++) {
      const b = this.sprayCursor * 5;
      this.spray[b] = x + (Math.random() - 0.5) * 10 * this.dpr; this.spray[b + 1] = y + (Math.random() - 0.5) * 10 * this.dpr;
      this.spray[b + 2] = -vx * 0.8 + (Math.random() - 0.5) * 2.6 * this.dpr;
      this.spray[b + 3] = -Math.abs(vy) * 0.7 - (0.8 + Math.random() * 2.2) * this.dpr;
      this.spray[b + 4] = 1.0; this.sprayCursor = (this.sprayCursor + 1) % MAX_SPRAY;
    }
  }
  _ensureLoop() {
    if (this.animId) return;
    const tick = () => { this.animId = (this._renderFrame() > 0 || this.drawing) ? requestAnimationFrame(tick) : 0; };
    this.animId = requestAnimationFrame(tick);
  }
  _renderFrame() {
    const ctx = this.ctx, cw = this.canvas.width, ch = this.canvas.height;
    ctx.clearRect(0, 0, cw, ch); ctx.drawImage(this.baseCanvas, 0, 0); ctx.drawImage(this.carveCanvas, 0, 0);
    if (this.totalDistance < 4 && !this.drawing) {
      ctx.save(); ctx.fillStyle = 'rgba(92,122,158,0.48)';
      ctx.font = `${Math.round(13.5 * this.dpr)}px "Noto Serif SC", Georgia, serif`; ctx.textAlign = 'center';
      ctx.fillText('❄️ 用手指或鼠标在初雪上写字签名（打开声音听真实踩雪咯吱声）', cw * 0.5, ch * 0.52); ctx.restore();
    }
    let alive = 0; ctx.fillStyle = 'rgba(255,255,255,0.92)';
    for (let i = 0; i < MAX_SPRAY; i++) {
      const b = i * 5; let life = this.spray[b + 4]; if (life <= 0.02) continue;
      alive++; this.spray[b] += this.spray[b + 2]; this.spray[b + 1] += this.spray[b + 3];
      this.spray[b + 3] += 0.16 * this.dpr; this.spray[b + 4] = (life *= 0.9);
      const sz = (1.5 + life * 2.2) * this.dpr; ctx.fillRect(this.spray[b], this.spray[b + 1], sz, sz);
    }
    return alive;
  }
  clearSnow() {
    this.carveCanvas.getContext('2d').clearRect(0, 0, this.carveCanvas.width, this.carveCanvas.height);
    this.totalDistance = 0; this.audio?.playSnowChime(); this._renderFrame();
  }
  hasSignature() { return this.totalDistance > 18; }
  _stampToCanvas(w, h, stampText, fontPx) {
    const out = document.createElement('canvas'); out.width = w; out.height = h;
    const g = out.getContext('2d');
    g.drawImage(this.baseCanvas, 0, 0, w, h); g.drawImage(this.carveCanvas, 0, 0, w, h);
    g.fillStyle = 'rgba(72,100,134,0.74)'; g.font = `${fontPx}px "Noto Serif SC", Georgia, serif`; g.textAlign = 'right';
    g.fillText(stampText, w - 12, h - 10);
    return out.toDataURL('image/png');
  }
  exportPostcardDataUrl({ avatar = '🦌', name = '', dateLabel = '2026 圣诞初雪拓片' } = {}) {
    return this._stampToCanvas(this.canvas.width, this.canvas.height, `${avatar} ${name || '初雪旅人'} · ${dateLabel}`, Math.round(12 * this.dpr));
  }
  exportArchiveDataUrl(meta = {}) {
    if (!this.hasSignature()) return '';
    return this._stampToCanvas(480, Math.round((this.canvas.height / this.canvas.width) * 480), `${meta.avatar || '🦌'} ${meta.name || ''} · 圣诞初雪亲笔`, 12);
  }
}
