'use strict';

class WinterMusic {
  constructor() {
    this.ctx = null;
    this.speaker = null;
    this.on = false;
    this.timer = 0;
    this.index = 0;
    this.songBox = null;
    this.songFrame = null;
    this.loopTimer = 0;
    this.autoWanted = true;
    this.userOff = false;
    // Default background song on entry: try immediately; browsers that block
    // audible autoplay get it on the first tap/keypress anywhere on the page.
    const kick = (e) => {
      if (!this.autoWanted || this.userOff || this.on) return;
      if (e && e.target && e.target.closest && e.target.closest('#sound,#bg-song')) return;
      this.enable(true).then(() => this.syncButton()).catch(() => {});
    };
    document.addEventListener('pointerdown', kick, true);
    document.addEventListener('touchstart', kick, true);
    document.addEventListener('keydown', kick, true);
    setTimeout(() => kick(null), 300);
  }
  syncButton() {
    const btn = document.getElementById('sound');
    if (!btn) return;
    btn.setAttribute('aria-pressed', String(this.on));
    btn.setAttribute('aria-label', this.on ? '关闭音乐' : '开启音乐');
    btn.title = this.on ? '关闭音乐' : '开启音乐';
  }
  // Background song: Mr. "Broken Heart" — YOUYA (松下優也), streamed via
  // NetEase Cloud Music's official outchain player (song id 22746816),
  // which plays on mainland networks where YouTube embeds show a blank page.
  // Audio is not hosted in this repo.
  ensureSong() {
    if (this.songFrame) return;
    const box = document.createElement('div');
    box.id = 'bg-song';
    box.setAttribute('aria-label', '背景音乐 Mr. Broken Heart');
    box.style.cssText =
      'position:fixed;left:12px;bottom:12px;z-index:5;width:300px;max-width:78vw;' +
      'background:rgba(6,14,24,.72);border:1px solid rgba(255,215,160,.35);border-radius:12px;' +
      'padding:6px;color:#ffe9c4;font:12px/1.4 system-ui,sans-serif;backdrop-filter:blur(8px)';
    const label = document.createElement('div');
    label.textContent = '♪ Mr. "Broken Heart" — YOUYA';
    label.style.cssText = 'padding:2px 4px 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
    const frame = document.createElement('iframe');
    frame.title = 'Mr. "Broken Heart" — YOUYA';
    frame.src =
      'https://music.163.com/outchain/player?type=2&id=22746816&auto=1&height=66';
    frame.allow = 'autoplay; encrypted-media';
    frame.style.cssText = 'display:block;width:100%;height:86px;border:0;border-radius:8px;background:transparent';
    box.append(label, frame);
    document.body.append(box);
    this.songBox = box;
    this.songFrame = frame;
  }
  playSong() {
    this.ensureSong();
    this.songBox.style.display = '';
    // Single-song outchain player does not loop; reload it after the track
    // (3:38) so the background song repeats.
    clearTimeout(this.loopTimer);
    this.loopTimer = setTimeout(() => {
      if (!this.on || !this.songFrame) return;
      this.songFrame.src =
        'https://music.163.com/outchain/player?type=2&id=22746816&auto=1&height=66&_=' + Date.now();
      this.playSong();
    }, 222000);
  }
  pauseSong() {
    clearTimeout(this.loopTimer);
    // Removing the player is the reliable way to stop its audio.
    this.songBox?.remove();
    this.songBox = null;
    this.songFrame = null;
  }
  async context() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) throw Error('audio-unavailable');
    this.ctx ??= new Audio();
    if (this.ctx.state === 'suspended') await this.ctx.resume();
    return this.ctx;
  }
  note(bus, key, when, duration, level = 0.12, bell = false) {
    const c = this.ctx,
      hz = 440 * 2 ** ((key - 69) / 12);
    const partials = bell
      ? [
          [1, 1],
          [2.01, 0.21],
          [3.94, 0.095],
        ]
      : [
          [1, 1],
          [2, 0.24],
          [3, 0.1],
        ];
    for (const [ratio, amp] of partials) {
      const osc = c.createOscillator(),
        env = c.createGain();
      osc.type = 'sine';
      osc.frequency.value = hz * ratio;
      const length = duration / (ratio === 1 ? 1 : 1.42);
      env.gain.setValueAtTime(0.0001, when);
      env.gain.exponentialRampToValueAtTime(Math.max(0.001, level * amp), when + (bell ? 0.008 : 0.026));
      env.gain.exponentialRampToValueAtTime(0.0001, when + length);
      osc.connect(env);
      env.connect(bus);
      osc.start(when);
      osc.stop(when + length + 0.03);
      osc.onended = () => {
        osc.disconnect();
        env.disconnect();
      };
    }
  }
  beat(bus, index, when) {
    const basses = [50, 47, 43, 45],
      melody = [74, null, 69, 73, 71, null, 66, 69, 67, 71, null, 74, 73, null, 69, null];
    const note = melody[index % 16];
    if (index % 4 === 0) {
      const b = basses[Math.floor(index / 4) % 4];
      this.note(bus, b, when, 2.7, 0.073);
      this.note(bus, b + 7, when + 0.065, 2.35, 0.045);
    }
    if (note) this.note(bus, note, when + 0.06, 1.65, 0.077);
    if (index % 8 === 6) this.note(bus, 81, when + 0.32, 2, 0.022, true);
  }
  async enable(on) {
    if (!on) {
      if (this.on) this.userOff = true;
      this.on = false;
      clearInterval(this.timer);
      this.pauseSong();
      if (this.speaker) {
        const bus = this.speaker;
        bus.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.075);
        setTimeout(() => bus.disconnect(), 450);
        this.speaker = null;
      }
      return;
    }
    if (this.on) return;
    this.userOff = false;
    this.on = true;
    this.syncButton();
    // Song first: it is an embedded player and must not wait on the
    // WebAudio context, whose resume() can hang until a user gesture.
    this.playSong();
    try {
      const c = await Promise.race([
        this.context(),
        new Promise((r) => setTimeout(() => r(null), 400)),
      ]);
      if (c && this.on && !this.speaker) {
        this.speaker = c.createGain();
        this.speaker.gain.value = 0.5;
        this.speaker.connect(c.destination);
      }
    } catch {}
  }
  chime(type, step = 0) {
    if (!this.on || !this.speaker) return;
    if (type === 'crown') {
      const start = this.ctx.currentTime;
      for (const [midi, delay, gain] of [
        [62, 0, 0.048],
        [69, 0.32, 0.05],
        [74, 0.79, 0.052],
        [78, 2.0, 0.046],
        [81, 3.35, 0.048],
        [86, 4.58, 0.041],
        [81, 5.22, 0.032],
        [86, 5.54, 0.035],
        [90, 5.81, 0.042],
        [62, 6.07, 0.058],
        [74, 6.09, 0.043],
        [81, 6.12, 0.040],
        [86, 6.18, 0.044],
        [90, 6.25, 0.036],
        [93, 6.34, 0.026],
        [86, 7.20, 0.024],
        [81, 7.86, 0.021],
      ])
        this.note(this.speaker, midi, start + delay, 2.0, gain, true);
      return;
    }
    const notes = type === 'fire' ? [78, 86] : [[74], [78], [81], [83]][step % 4];
    notes.forEach((n, i) =>
      this.note(this.speaker, n, this.ctx.currentTime + i * 0.16 + 0.01, 1.4, 0.072, true)
    );
  }
  async filmAudio() {
    const c = await this.context(),
      dest = c.createMediaStreamDestination(),
      bus = c.createGain();
    bus.gain.value = 0.58;
    bus.connect(dest);
    return {
      stream: dest.stream,
      start: () => {
        const now = c.currentTime;
        for (let i = 0; i < 13; i++) this.beat(bus, i, now + 0.05 + i * 0.77);
        [74, 78, 81].forEach((n, i) => this.note(bus, n, now + 4.25 + i * 0.18, 2.1, 0.056, true));
        bus.gain.setValueAtTime(0.58, now + 8.8);
        bus.gain.exponentialRampToValueAtTime(0.0001, now + 10.1);
      },
      close: () => {
        bus.disconnect();
        dest.stream.getTracks().forEach((t) => t.stop());
      },
    };
  }
}
