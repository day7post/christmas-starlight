<h1 align="center">Starlight Tree · 星光圣诞树</h1>

<p align="center">
  拆开写着你名字的礼盒，点亮一棵能散成星空相册的圣诞树。<br>
  Unwrap a personalized Christmas card and watch the tree turn into a gallery of stars.
</p>

<p align="center">
  <a href="#制作贺卡">制作贺卡</a> ·
  <a href="#github-pages">在线体验与部署</a> ·
  <a href="#english">English</a> ·
  <a href="LICENSE">MIT</a> ·
  <a href="https://github.com/DYillion">DYillion</a>
</p>

![玫瑰粉圣诞树，树下摆着礼物和雪人，远处的烟花照亮雪松林](docs/tree.jpg)

<p align="center">
  <img src="docs/greeting.jpg" width="49%" alt="打开礼盒，浮现手写的圣诞祝福和收礼人名字">
  <img src="docs/gallery.jpg" width="49%" alt="切换至冰蓝光效，六张卡片围绕星星展开">
</p>

## 制作贺卡

1. 在 GitHub 选择 **Code → Download ZIP**，解压后用浏览器打开 `index.html`。动画、相册和八音盒都在这一个文件里。
2. 点击右上角的 **定制祝福**，输入收礼人的名字，选择 **预览礼盒**。轻触礼盒，就能看到名字从盒中升起。
3. 再次打开 **定制祝福**，点击 **下载贺卡**。把生成的 HTML 文件发给朋友，请对方保存后用浏览器打开。

**贺卡会带上名字、六张插画卡片和默认八音盒。** 你在本机选择的照片和歌曲不会随卡片发送。贺卡文件名里也有收礼人的名字，请私下分享。

## 体验圣诞树

| 想做什么 | 操作 |
| --- | --- |
| 转动和缩放 | 鼠标拖动或手指滑动旋转，滚动滚轮调整远近 |
| 打开星空相册 | 点 **散开** 或按 `Z`。点 **聚合** 或按空格键回到树形 |
| 浏览照片 | 在星空中点相框或按 `X` 放大，用 `←` / `→` 切换，按 `Esc` 返回 |
| 换一组照片 | 点 **相册 → 添加单张/多张**，也可选 **文件夹** 或将图片拖入页面 |
| 改变夜景 | 右下角切换玫瑰粉、雪白、冰蓝光效，右上角可单独开关飘雪和烟花 |
| 换音乐 | 点击播放键听八音盒版《Jingle Bells》，或选 **上传音乐** 在本机播放歌曲。点 **恢复默认** 可切回八音盒 |
| 隔空操作 | 开启 **手势** 后，张开手掌散开相框，移动手掌转动相册，捏合放大，握拳聚合 |

## 照片与隐私

- **手动导入**每次最多读取 120 张，少于 6 张时会用插画补齐。单次导入不超过 36 张时，浏览器会尝试把缩略副本保存在本机 IndexedDB 中。在共用设备上，用完请选择 **相册 → 清空全部**。
- **音乐**只在当前页面播放。照片与音频由浏览器处理，页面不会将它们上传到服务器。
- **手势**需要摄像头权限和网络。开启后，浏览器从 jsDelivr 加载 MediaPipe，从 Google 下载手部识别模型，在设备上处理视频帧。不开启手势也能完整浏览相册。

### 从本机目录自动加载

想让照片随圣诞树一起打开，可以把图片放入 [photos/](photos/) 顶层。安装 Python 3.7 或更高版本后，在项目根目录运行以下命令。Windows 用户也可以双击 [start.bat](start.bat)。

```sh
python server.py
```

访问 [本机圣诞树](http://127.0.0.1:8765/)。[本地服务](server.py) 只用 Python 标准库，按文件名顺序读取前 120 张图片。用 `Ctrl+C` 停止。清空浏览器相册不会删除磁盘上的文件。

## GitHub Pages

项目无需构建。将 `index.html` 放在仓库根目录，在 **Settings → Pages → Deploy from a branch** 选择 `main` 和 `/ (root)`，保存后在 **Visit site** 查看部署结果。[GitHub Pages 配置说明](https://docs.github.com/zh/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

在 `DYillion/christmas-tree` 启用 Pages 后，可以选择 [从礼盒开始](https://dyillion.github.io/christmas-tree/) 或 [直接看圣诞树](https://dyillion.github.io/christmas-tree/?grown)。自己的站点也可以在网址末尾加上 `?grown` 跳过开场。

**发布前请检查文件列表。** Git 会按 [.gitignore](.gitignore) 排除私人相册、常见音频和导出的贺卡。用网页拖放上传时，请手动排除这些文件。Pages 上的访客可以从自己的设备选照片，无需公开 `photos/` 里的图片。

## 修改自己的版本

在 [index.html](index.html) 中搜索下表的代码即可定位。修改后保存并刷新浏览器。

| 想改的内容 | 搜索 | 修改方法 |
| --- | --- | --- |
| 默认收礼人 | `data-recipient="DYillion"` | 只替换这个属性里的名字，保留作者和许可声明 |
| 默认光效 | `setLighting('rose')` | 将 `rose` 换成 `white` 或 `blue`。颜色值在 `const lighting` 中 |
| 六张插画 | `DEFAULT_CARDS_META` | `title` 和 `sub` 控制标题与副标题，`buildDefaultCard()` 绘制插画 |
| 八音盒 | `const MELODY` | 每一对数字分别表示 MIDI 音高和拍数，音高为 0 时休止 |

动画使用 Canvas 2D。可以从 `boot()` 看场景如何初始化，从 `frame()` 看每帧如何绘制，或从 `setMode()` 看树形、星空与照片特写之间的切换。

## English

Open `index.html` in a browser after extracting the ZIP. The tree, illustrated cards and music box run offline. The interface is in Chinese.

1. Choose **定制祝福** (Personalize) in the top right, enter a name, then select **预览礼盒** (Preview) or **下载贺卡** (Download). Share the downloaded HTML file privately. It includes the name and default artwork and music. Your photos and local songs stay on your device.
2. Drag to rotate. Press `Z` to scatter the tree, `X` to open the highlighted frame, the arrow keys to browse, `Esc` to go back and `Space` to rebuild the tree. Choose **相册** for photos or **上传音乐** for a local track.
3. Import up to 120 images at a time. Batches of up to 36 may be saved in browser storage. Use **相册 → 清空全部** on shared devices. For automatic loading, put photos in `photos/` and run `python server.py`, then open [the local site](http://127.0.0.1:8765/).

Optional **手势** (Gestures) downloads the hand tracker and requires camera access. Video is processed on your device. Open your palm to scatter the tree, pinch to zoom in and make a fist to bring the tree back.

To [publish on GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site), serve the root of the `main` branch. Keep personal media out of the repository. Add `?grown` to the site URL to skip the opening animation.

To personalize a fork, edit `data-recipient` in `index.html`. Search for `setLighting('rose')` to switch the initial color to `white` or `blue`, and `DEFAULT_CARDS_META` to edit the six captions.

## License

© 2026 [DYillion](https://github.com/DYillion) · [MIT License](LICENSE)

The optional [MediaPipe Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker/web_js) uses [MediaPipe Tasks Vision 0.10.3](https://github.com/google-ai-edge/mediapipe/blob/v0.10.3/LICENSE) and a separately hosted model. These resources are downloaded at runtime and retain their own license terms.
