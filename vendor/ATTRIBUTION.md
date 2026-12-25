# 融入的开源圣诞树源码（全部塞进本仓库，主页顶部一键切换引擎）

| 引擎 | 来源 | 许可 | 本仓库位置 |
|---|---|---|---|
| 星屑上色树 | https://trippreview2026.xyz/tree/ （官方源码包 Christmas-Tree.zip 的 dist/） | 源码包内含 MediaPipe/字体 OFL 等第三方许可文本，已一并保留；作者未附整体 LICENSE | `vendor/stardust/` |
| 寄一场雪 | https://github.com/shrimp19/snowletter | 仓库未附 LICENSE | `vendor/snowletter/` |
| 粉色圣诞 Celestial Noël | https://github.com/shrimp19/snowletter/tree/main/pink-christmas | MIT（LICENSE 已保留），Three.js 许可见 `vendor/pink-christmas/vendor/THREE-LICENSE` | `vendor/pink-christmas/` |
| 星光贺卡树 | https://github.com/DYillion/christmas-tree | MIT © 2026 DYillion（LICENSE 已保留） | `vendor/starlight-card/` |
| 粉色粒子树 | https://github.com/Olivia-Bennett/Christmas-Starlight-3D-Particle-Christmas-Tree | 仓库未附 LICENSE | `vendor/particle/` |

说明：二进制大文件（MediaPipe wasm/模型、字体 woff2/ttf、照片）无法走文本快照推送，星屑树的字体与手势模型改为引用原站 `https://trippreview2026.xyz/tree/play/assets/`，粉色圣诞字体改 Google Fonts Great Vibes；其余 HTML/CSS/JS 源码完整在本仓库内。
