/* Snowfield 雪原：在雪地上写字、留猫爪狗爪、保存分享。
   灵感来自 ooak records「Snowfield」(https://ooak-records.com)，本文件为原创实现。 */
(function () {
  "use strict";
  var mode = "write"; // write | cat | dog
  var drawing = false, last = null, pawSide = 1, pawDist = 0, refillTimer = null;

  var canvas = document.createElement("canvas");
  canvas.id = "snowfield-canvas";
  canvas.setAttribute("aria-label", "雪原：在雪地上拖动写字或留脚印");
  document.body.appendChild(canvas);
  var ctx = canvas.getContext("2d");

  var toggle = document.createElement("button");
  toggle.id = "snowfield-toggle";
  toggle.type = "button";
  toggle.textContent = "❄ 雪原";
  toggle.setAttribute("aria-pressed", "false");
  toggle.title = "在雪地上写字、留脚印";
  var tools = document.querySelector(".tools");
  if (tools) tools.insertBefore(toggle, tools.firstChild);
  else document.body.appendChild(toggle);

  var panel = document.createElement("div");
  panel.id = "snowfield-panel";
  panel.innerHTML =
    '<span class="snowfield-title">Snowfield · 在雪上写字</span>' +
    '<button type="button" data-mode="write" aria-pressed="true">✎ 写字</button>' +
    '<button type="button" data-mode="cat" aria-pressed="false">🐾 猫爪</button>' +
    '<button type="button" data-mode="dog" aria-pressed="false">🐾 狗爪</button>' +
    '<button type="button" data-act="save">保存图片</button>' +
    '<button type="button" data-act="clear">新雪覆盖</button>' +
    '<button type="button" data-act="close">回到圣诞树</button>';
  document.body.appendChild(panel);

  function resize(keep) {
    var prev = null;
    if (keep && canvas.width) {
      prev = document.createElement("canvas");
      prev.width = canvas.width; prev.height = canvas.height;
      prev.getContext("2d").drawImage(canvas, 0, 0);
    }
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(innerWidth * dpr);
    canvas.height = Math.round(innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (prev) ctx.drawImage(prev, 0, 0, innerWidth, innerHeight);
    else paintSnow();
  }

  function paintSnow() {
    var g = ctx.createLinearGradient(0, innerHeight * 0.35, 0, innerHeight);
    g.addColorStop(0, "rgba(226,236,250,0)");
    g.addColorStop(0.35, "rgba(232,240,252,0.88)");
    g.addColorStop(1, "rgba(244,248,255,0.97)");
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, innerWidth, innerHeight);
    // 雪面颗粒
    for (var i = 0; i < 900; i++) {
      var y = innerHeight * 0.45 + Math.random() * innerHeight * 0.55;
      ctx.fillStyle = "rgba(255,255,255," + (0.25 + Math.random() * 0.6) + ")";
      ctx.beginPath();
      ctx.arc(Math.random() * innerWidth, y, Math.random() * 1.8 + 0.4, 0, 7);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(90,115,150,0.55)";
    ctx.font = "600 15px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Piling up snow… 在雪地上拖动，写下你的话", innerWidth / 2, innerHeight * 0.58);
  }

  function groove(x, y, px, py) {
    ctx.globalCompositeOperation = "destination-out";
    ctx.strokeStyle = "rgba(0,0,0,0.92)";
    ctx.lineWidth = Math.max(14, innerWidth * 0.022);
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke();
    // 沟边雪沫
    ctx.globalCompositeOperation = "source-over";
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px, py + 9); ctx.lineTo(x, y + 9); ctx.stroke();
  }

  function paw(x, y, angle, big) {
    var s = big ? 15 : 10;
    ctx.save();
    ctx.translate(x, y); ctx.rotate(angle);
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "rgba(0,0,0,0.85)";
    ctx.beginPath(); ctx.ellipse(0, s * 0.35, s * 0.62, s * 0.5, 0, 0, 7); ctx.fill();
    var toes = [[-0.75, -0.35], [-0.28, -0.62], [0.28, -0.62], [0.75, -0.35]];
    for (var i = 0; i < toes.length; i++) {
      ctx.beginPath();
      ctx.ellipse(toes[i][0] * s, toes[i][1] * s, s * 0.24, s * 0.32, toes[i][0] * 0.5, 0, 7);
      ctx.fill();
    }
    ctx.restore();
  }

  function pos(e) { return { x: e.clientX, y: e.clientY }; }

  canvas.addEventListener("pointerdown", function (e) {
    drawing = true; last = pos(e); pawDist = 0;
    canvas.setPointerCapture(e.pointerId);
    if (mode !== "write") { paw(last.x, last.y, 0, mode === "dog"); pawSide = -pawSide; }
    else groove(last.x, last.y, last.x, last.y);
  });
  canvas.addEventListener("pointermove", function (e) {
    if (!drawing) return;
    var p = pos(e);
    if (mode === "write") groove(p.x, p.y, last.x, last.y);
    else {
      pawDist += Math.hypot(p.x - last.x, p.y - last.y);
      if (pawDist > (mode === "dog" ? 52 : 40)) {
        var ang = Math.atan2(p.y - last.y, p.x - last.x) + Math.PI / 2;
        var off = (mode === "dog" ? 13 : 9) * pawSide;
        paw(p.x + Math.cos(ang) * off, p.y + Math.sin(ang) * off, ang, mode === "dog");
        pawSide = -pawSide; pawDist = 0; last = p;
      }
      return;
    }
    last = p;
  });
  ["pointerup", "pointercancel"].forEach(function (t) {
    canvas.addEventListener(t, function () { drawing = false; });
  });

  function setOn(on) {
    document.body.classList.toggle("snowfield-on", on);
    toggle.setAttribute("aria-pressed", String(on));
    if (on) {
      if (!canvas.width) resize(false);
      // 新雪慢慢落下，字迹会一点点被盖住
      clearInterval(refillTimer);
      refillTimer = setInterval(function () {
        ctx.globalCompositeOperation = "source-over";
        ctx.fillStyle = "rgba(240,246,255,0.012)";
        ctx.fillRect(0, innerHeight * 0.4, innerWidth, innerHeight * 0.6);
      }, 4000);
    } else clearInterval(refillTimer);
  }
  toggle.addEventListener("click", function () {
    setOn(!document.body.classList.contains("snowfield-on"));
  });

  panel.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.mode) {
      mode = b.dataset.mode;
      panel.querySelectorAll("[data-mode]").forEach(function (x) {
        x.setAttribute("aria-pressed", String(x === b));
      });
    } else if (b.dataset.act === "clear") { ctx.clearRect(0, 0, innerWidth, innerHeight); paintSnow(); }
    else if (b.dataset.act === "close") setOn(false);
    else if (b.dataset.act === "save") save();
  });

  function save() {
    var out = document.createElement("canvas");
    out.width = canvas.width; out.height = canvas.height;
    var o = out.getContext("2d");
    var g = o.createLinearGradient(0, 0, 0, out.height);
    g.addColorStop(0, "#091321"); g.addColorStop(1, "#1b2c47");
    o.fillStyle = g; o.fillRect(0, 0, out.width, out.height);
    ["land", "photons", "air"].forEach(function (id) {
      var c = document.getElementById(id);
      if (c) { try { o.drawImage(c, 0, 0, out.width, out.height); } catch (err) {} }
    });
    o.drawImage(canvas, 0, 0);
    o.fillStyle = "rgba(238,244,255,0.85)";
    o.font = "600 " + Math.round(out.width * 0.016) + "px system-ui, sans-serif";
    o.textAlign = "right";
    o.fillText("Snowfield · 原创 星宝", out.width - 24, out.height - 22);
    var a = document.createElement("a");
    a.download = "snowfield-starlight.png";
    a.href = out.toDataURL("image/png");
    a.click();
  }

  var resizeTimer = null;
  addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { if (canvas.width) resize(true); }, 250);
  });
  resize(false);
})();
