# 「四季星辰 · 跨节日连续惊喜剧场（Phase 1 首发版）」实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建可扩展的跨节日连续惊喜引擎并今晚首发上线「第一章：平安夜星尘与初雪签名」（`https://day7post.github.io/christmas-starlight/`），集齐：圣诞标志头像自选与自由昵称、60fps 3D 星尘粒子圣诞树与单手手势/触屏八音盒、**带真实积雪凹槽触控光影与速度感应“咯吱”摩擦拟音的「雪地写字签名台」**、按代码 100% 锁定预定礼物的星辰盲盒抽奖、无限字数长文回信、**通往「农历过年篇」与「她专属生辰篇」的倒计时预告钩子与 `.ics` 日历锁客**，以及 Gmail + Google Drive 按人专属档案库（连同她的雪地亲笔签名图像一并归档）与桌面快捷方式。

**Architecture:** 前端采用零构建依赖的原生 ES Modules 单页架构：60fps Canvas 3D 透视螺旋粒子与星座渲染引擎同 `18~20fps` 节流运行的 MediaPipe `HandLandmarker` 彻底解耦，配合 Web Audio 合成八音盒与 Web Crypto AES-GCM 口令加密。数据归档采用只写不可读双通道（FormSubmit AJAX 邮件保底 + Google Apps Script Web App 自动在 Google Drive 按人分拣建档），并由本地 `gdrive`/`gsheets` CLI 初始化云端分类目录与 Windows 桌面 `.url` 快捷方式。

**Tech Stack:** HTML5 Canvas (3D Perspective Projection), Vanilla ES Modules, `@mediapipe/tasks-vision@0.10.14` (`HandLandmarker`), Web Audio API, Web Crypto API (PBKDF2 + AES-GCM), Node.js `node:test` (v24+), `gh` CLI (GitHub Pages), `gdrive` & `gsheets` CLIs, Google Apps Script.

**Spec:** [2026-12-24-christmas-gesture-surprise-design.md](file:///C:/Users/yangn/.gemini/antigravity/brain/92ac8842-0ff5-4655-80b6-2b6a8373a0de/2026-12-24-christmas-gesture-surprise-design.md)

---

## 全局约束与重点防坑测试（Review Focus）

1. **非法日历日期拦截**：月/日联动自动裁剪当月最大天数（兼容无年份 `2月29日`），严防 `2月30日`、`4月31日` 产生异常倒计时。
2. **跨年与闰年生日倒计时精度**：`12月24日` 测算次年 `1月` 生日自动跨年，当天生日返回 `0` 天，平年测算 `2月29日` 自动对齐 `2月28日`。
3. **手机输入法大写与空格容错**：短暗号加解密统一去空格并转大写（输 `"Love "` 与 `"LOVE"` 等效解锁）。
4. **转发链接截断防崩**：`#gift=` 参数若被社交软件截断损坏，优雅回退至生辰星座专属走心信，绝不白屏。
5. **零延迟非阻塞静默收件 & 超长回信零截断**：网络抖动或连点进入按钮时自动幂等去重并异步超时兜底；她写给你的回信采用无 `maxlength` 限制的自适应信纸，全程通过 `POST` JSON 请求体投递（测试覆盖 20,000+ 字超长文本完整传输不截断，且支持多次追加寄出）；源码零明文邮箱暴露。

---

## 任务拆解清单（共 7 个可独立验证任务）

- [ ] **Task 1：生辰星座图谱、跨节日钩子引擎与日历锁客生成器**（`js/zodiac.js`、`js/festivals.js` + `tests/zodiac.test.mjs`、`tests/festivals.test.mjs`）
  - 实现 12 星座真实夜空星点连线、跨年/闰年生日倒计时；构建插件化多节日注册表（`第一章：圣诞初雪 [已开放]`、`第二章：除夕新春过年篇 [2027-02-05 除夕倒计时钩子]`、`专属章：[昵称] 的生辰星辰礼 [动态生日倒计时钩子]`）、`localStorage` 回访身份记忆，以及一键生成手机/电脑日历提醒（`.ics`）生成器，通过单元测试。
- [ ] **Task 2：双轨加密定制信笺、预定盲盒奖品配置与 `#gift` 密令引擎**（`js/crypto-gifts.js` + `tests/crypto-gifts.test.mjs`）
  - 实现 Web Crypto `PBKDF2 + AES-GCM` 短暗号加密预置表与 `#gift=` 自包含链接编解码，每个代码绑定独立的预定盲盒礼物 `{ icon, name, subtitle, decoys[] }`、专属分类、定制信笺与下一节日专属预告文案；验证不同代码 100% 锁定各自预定礼物。
- [ ] **Task 3：只写双通道静默收件（含已拆盲盒礼物 + 雪地亲笔签名快照 + 无限字数回信）与 Google Drive 自动按人分类网关**（`js/telemetry.js` + `tools/google-drive-auto-archive.gs` + `tests/telemetry.test.mjs`）
  - 实现进入节点与高潮回信节点的双通道 `POST` 投递；云端 Google Apps Script 不仅按人在 Google Drive 建立 `<分类 · 昵称>` 专属文件夹与表格分页记录生日倒计时、已抽盲盒、无限字数回信，还将她在雪地上亲手写的签名图像直接解码保存为文件夹内的 `❄️ 圣诞雪地亲笔签名.png`！
- [ ] **Task 4：拟真物理「初雪地写字签名台」与速度感应踩雪“咯吱”拟音引擎**（`js/snow-writer.js`、`js/audio.js`）
  - **视觉触控**：多层离屏 Canvas 实时渲染微光雪粒底纹、跟随手指滑动速度变化的压雪深度、凹槽上方冷蓝内阴影 + 下方与两侧推挤隆起的亮白积雪脊 + 指尖划动溅起的飞雪颗粒（移动端支持细腻微震反馈），支持一键“拂雪重写”与导出高清雪地签名拓片 PNG。
  - **声学拟音**：在 `js/audio.js` 中用带通滤波噪声（`1.2kHz~4.5kHz`）+ 随机冰晶微脉冲颗粒合成真实手指划雪的“咯吱沙沙”摩擦声，音量与中心频率随手指瞬时移动速度实时动态调制（停手即静、慢压低沉、快划清脆），外加八音盒《We Wish You a Merry Christmas》交互旋律。
- [ ] **Task 5：60fps 3D 星尘粒子圣诞树与 MediaPipe 单手手势控制器**（`js/tree3d.js`、`js/gestures.js`）
  - 实现 1200 粒子立体螺旋圣诞树、夜空星座连线、弹簧平滑仙女棒、风雪旋转物理场，以及 `320x240` 节流推理的 MediaPipe 单手手势（`🖐️唤雪`、`🤏捏礼盒挂树`、`✌️比耶点亮顶星` + 右上魔镜骨骼预览 + 100% 触屏无感回退）。
- [ ] **Task 6：响应式全流程剧场界面、`#studio` 跨节日制卡台与多端浏览器验证**（`index.html`、`css/style.css`、`js/app.js`）
  - 串联火漆通行证（10 款圣诞头像 + 自由昵称 + 生日 + 密令）→ 3D 圣诞树舞台 → 三选一悬念盲盒（100% 必中预定奖品）→ **拟真雪地亲笔写字签名台** → 定制信笺与无限字数回信长卷 → **下一节日（除夕过年 & 她的生日）倒计时预告舱与日历提醒按钮** + `#studio` 制卡台，多视口实测验证。
- [ ] **Task 7：Google Drive 专属人物跨节日档案库、Windows 桌面快捷方式与 GitHub Pages 公开上线**
  - 用 `gdrive` 与 `gsheets` 在 Google Drive 建好 `🎄 圣诞星辰惊喜 · 生辰与心愿档案库`（含带自动倒计时公式的总控表与 `📁 人物专属分类档案`），在桌面创建 `🎄 圣诞生辰与心愿档案库.url` 快捷方式，并推送上线 `https://day7post.github.io/christmas-starlight/` 验证 `HTTP 200` 可访问。
