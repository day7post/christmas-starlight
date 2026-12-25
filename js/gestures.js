const BONES = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
const d2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function classifyHandLandmarks(lm, wasPinching = false) {
  if (!Array.isArray(lm) || lm.length < 21) return { gesture: 'NONE', cursorX: 0.5, cursorY: 0.5, pinchRatio: 9 };
  const w = lm[0], rawPalm = d2(w, lm[9]);
  if (rawPalm < 1e-4) return { gesture: 'NONE', cursorX: 0.5, cursorY: 0.5, pinchRatio: 9 };
  const pinchRatio = d2(lm[4], lm[8]) / rawPalm, cursorX = 1 - lm[8].x, cursorY = lm[8].y;
  if (pinchRatio < (wasPinching ? 0.48 : 0.34)) {
    return { gesture: 'PINCH', cursorX: 1 - (lm[4].x + lm[8].x) * 0.5, cursorY: (lm[4].y + lm[8].y) * 0.5, pinchRatio };
  }
  const eI = d2(w, lm[8]) > d2(w, lm[6]) * 1.15, eM = d2(w, lm[12]) > d2(w, lm[10]) * 1.15;
  const eR = d2(w, lm[16]) > d2(w, lm[14]) * 1.13, eP = d2(w, lm[20]) > d2(w, lm[18]) * 1.12;
  if (eI && eM && eR && eP && d2(lm[4], lm[5]) > rawPalm * 0.42) return { gesture: 'OPEN_PALM', cursorX, cursorY, pinchRatio };
  if (eI && eM && !eR && !eP) return { gesture: 'VICTORY', cursorX, cursorY, pinchRatio };
  return { gesture: 'WAND', cursorX, cursorY, pinchRatio };
}

export class HandMagicController {
  constructor(cfg) {
    Object.assign(this, cfg);
    this.octx = cfg.overlayCanvas?.getContext('2d') || null;
    this.landmarker = null; this.stream = null; this.timer = null; this.starting = false;
    this.pinching = false; this.lastPinch = { x: 0.5, y: 0.5 };
    this.holdLabel = 'NONE'; this.holdSince = 0; this.lastFired = { OPEN_PALM: 0, VICTORY: 0 };
  }
  async startCamera() {
    if (this.starting) return { active: Boolean(this.stream) };
    if (!globalThis.navigator?.mediaDevices?.getUserMedia) {
      this.onStatusChange?.('touch-fallback', '当前浏览器不支持摄像头，已开启指尖触屏魔法');
      return { active: false };
    }
    this.starting = true;
    try {
      this.stopCamera();
      this.onStatusChange?.('loading', '正在唤醒本地指尖魔镜…');
      this.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 240 } }, audio: false });
      this.videoEl.srcObject = this.stream;
      await this.videoEl.play();
      if (!this.landmarker) {
        const v = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14');
        const fs = await v.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
        const model = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
        const mk = (del) => v.HandLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: model, delegate: del }, runningMode: 'VIDEO', numHands: 1 });
        this.landmarker = await mk('GPU').catch(() => mk('CPU'));
      }
      this._loop();
      this.onStatusChange?.('active', '魔镜已就绪 · 伸出单手施展魔法');
      return { active: true };
    } catch (e) {
      this.stopCamera();
      this.onStatusChange?.('touch-fallback', '未开启镜头，已无缝切换为指尖触屏仙女棒模式');
      return { active: false, reason: String(e) };
    } finally { this.starting = false; }
  }
  _loop() {
    clearInterval(this.timer);
    this.timer = setInterval(() => {
      try {
        if (!this.landmarker || !this.videoEl || this.videoEl.readyState < 2) return;
        const now = performance.now(), lm = this.landmarker.detectForVideo(this.videoEl, now)?.landmarks?.[0];
        this._drawBones(lm);
        if (!lm) { if (this.pinching) { this.pinching = false; this.onPinchRelease?.(this.lastPinch.x, this.lastPinch.y); } return; }
        const info = classifyHandLandmarks(lm, this.pinching);
        this.onWandMove?.(info.cursorX, info.cursorY);
        if (info.gesture === 'PINCH') {
          this.lastPinch = { x: info.cursorX, y: info.cursorY };
          if (!this.pinching) { this.pinching = true; this.onPinchStart?.(info.cursorX, info.cursorY); }
          return;
        }
        if (this.pinching) { this.pinching = false; this.onPinchRelease?.(info.cursorX, info.cursorY); }
        if (info.gesture !== this.holdLabel) { this.holdLabel = info.gesture; this.holdSince = now; return; }
        const held = now - this.holdSince;
        if (info.gesture === 'OPEN_PALM' && held > 240 && now - this.lastFired.OPEN_PALM > 1400) {
          this.lastFired.OPEN_PALM = now; this.onOpenPalm?.();
        } else if (info.gesture === 'VICTORY' && held > 320 && now - this.lastFired.VICTORY > 1800) {
          this.lastFired.VICTORY = now; this.onVictoryStar?.();
        }
      } catch {}
    }, 55);
  }
  _drawBones(lm) {
    if (!this.octx || !this.overlayCanvas) return;
    const w = this.overlayCanvas.width, h = this.overlayCanvas.height;
    this.octx.clearRect(0, 0, w, h);
    if (!lm) return;
    this.octx.strokeStyle = 'rgba(246,220,155,0.82)'; this.octx.lineWidth = 1.6; this.octx.beginPath();
    for (const [a, b] of BONES) { this.octx.moveTo((1 - lm[a].x) * w, lm[a].y * h); this.octx.lineTo((1 - lm[b].x) * w, lm[b].y * h); }
    this.octx.stroke(); this.octx.fillStyle = '#FFF5CC';
    for (const p of lm) { this.octx.beginPath(); this.octx.arc((1 - p.x) * w, p.y * h, 2.2, 0, Math.PI * 2); this.octx.fill(); }
  }
  stopCamera() {
    clearInterval(this.timer); this.timer = null;
    if (this.stream) { this.stream.getTracks().forEach((t) => t.stop()); this.stream = null; }
  }
}
