<div align="center">

<img src="public/tree.svg" width="52" alt="">

# Christmas Wonderland · 星愿圣诞树

**写下一个愿望，看它化成树梢的星星。**<br>
Write a wish and watch it become a star.

[![Open the tree](https://img.shields.io/badge/✦_在线体验-Open_the_tree-E5BF78?style=for-the-badge&labelColor=102D29)](https://wangs1021.github.io/Christmas-Wonderland/)
[![Mirror](https://img.shields.io/badge/备用直连-Mirror-205D53?style=for-the-badge&labelColor=102D29)](https://christmas-starwish.deed.page/)

[![GitHub Pages](https://github.com/Wangs1021/Christmas-Wonderland/actions/workflows/pages.yml/badge.svg)](https://github.com/Wangs1021/Christmas-Wonderland/actions/workflows/pages.yml)
![Three.js](https://img.shields.io/badge/Three.js-WebGL_2-14394A)
![MediaPipe](https://img.shields.io/badge/MediaPipe-Hand_tracking-204E47)
[![License](https://img.shields.io/badge/License-MIT-D7B075)](LICENSE)

[中文指南](GUIDE.zh-CN.md) · [English](#english) · [快速开始 / Quick start](#quick-start)

<img src="preview.png" width="100%" alt="Royal Emerald theme with a three-dimensional evergreen, golden garlands and a snow-covered forest">

</div>

## 在雪夜里装扮一棵树

拖动旋转视角，点树顶看烟花，双击让整棵树散成星光。打开 **挂饰与照片**，把照片放进金色相框，拖到喜欢的松枝上。再写一句祝福，点开树下的礼盒，就能读到它。

| 皇家翡翠 · Emerald | 冰雪奇缘 · Ice | 浪漫星河 · Rose | 赛博圣诞 · Neon |
|:---:|:---:|:---:|:---:|
| ![Emerald](public/themes/0.webp) | ![Ice](public/themes/1.webp) | ![Rose](public/themes/2.webp) | ![Neon](public/themes/3.webp) |

| 暗夜鎏金 · Midnight Gold | 经典圣诞 · Classic | 宇宙星辰 · Cosmos |
|:---:|:---:|:---:|
| ![Gold](public/themes/4.webp) | ![Classic](public/themes/5.webp) | ![Cosmos](public/themes/6.webp) |

- **装扮**　调节枝叶、星河、雪花、灯光和镜头。选中挂饰后可拖动、旋转、缩放或删除。
- **星愿时刻**　文字粒子飞向树顶。点亮新生成的小星星，可以重读心愿。
- **音乐**　播放八音盒版《平安夜》或选择本机音乐，让灯光响应节拍。
- **留念**　按 H 隐藏界面，导出纯景 PNG。换设备或网址时，可通过 JSON 迁移装扮。

## English

Christmas Wonderland is a real-time Three.js scene with instanced pine needles, faceted ornaments, a reflective snowfield and thousands of shader-driven lights. The tree topper turns gently from side to side.

Drag to orbit, scroll or pinch to zoom, and double-click to scatter and reassemble the tree. Click the topper for fireworks. Add a photo frame, move it to a branch and click it to see the picture up close. Open a present to reveal your greeting.

The interface is in Chinese. Choose **星愿时刻** to make a wish, **音乐** to play the built-in arrangement of *Silent Night* or your own track, and **截图** to export a PNG.

### 手势 · Hand controls

打开「手势」并授权摄像头。相机默认关闭，所有主要操作也支持鼠标或触屏。<br>
Select **手势** to opt in. Hand tracking runs in the browser. You can also use a mouse or touch.

| 动作 · Gesture | 效果 · Effect |
| --- | --- |
| 张掌停留 / Hold an open palm | 散成星光 / Scatter |
| 握拳 / Close your fist | 重新聚合 / Reassemble |
| 左右移手 / Move sideways | 旋转 / Rotate |
| 双手靠近或分开 / Change the distance between hands | 缩放 / Zoom |
| 捏合 / Pinch and move | 拖动挂饰 / Move an ornament |
| 双手比心 / Form a heart with both hands | 爱心烟花 / Heart fireworks |
| 食指指向 / Point with one finger | 引导粒子 / Guide particles |

> **隐私 · Privacy**<br>
> 应用在浏览器里处理照片、音乐和视频。保存的装扮仅存于当前站点的浏览器本地存储。导出的 JSON 包含照片与心愿，请谨慎分享。<br>
> Photos, music and camera frames are processed locally. Saved designs are specific to the browser and site origin. Exported JSON includes your photos and wishes.

## Quick start

使用 Node.js 22、npm 和支持 WebGL 2 的浏览器。<br>
Use Node.js 22, npm and a WebGL 2 browser with hardware acceleration.

```sh
git clone https://github.com/Wangs1021/Christmas-Wonderland.git
cd Christmas-Wonderland
npm ci
npm run dev
```

打开终端显示的本地地址。摄像头需要 HTTPS 或 localhost。<br>
Open the local URL printed by Vite. Camera access requires HTTPS or localhost.

| 命令 · Command | 用途 · Purpose |
| --- | --- |
| `npm test` | 配置和手势测试 / Configuration and gesture tests |
| `npm run test:browser` | Chrome 回归测试，使用模拟摄像头 / Browser tests with a simulated camera, requires Chrome |
| `npm run build` | 构建静态网页 / Generate the production site in `dist/` |
| `npm start` | 在构建后启动本地服务器 / Serve the compiled site after building |

### 自动部署 · Deployment

推送到 `main` 后，[GitHub Actions](.github/workflows/pages.yml) 会安装依赖、运行测试并部署至 GitHub Pages。自行 Fork 后，在 **Settings → Pages → Source** 选择 **GitHub Actions**。备用直连站单独维护。

Every push to `main` runs the tests and deploys a build using the Pages base path. On forks, select **GitHub Actions** as the Pages source. The mirror is deployed separately. The Pages build serves the hand model and runtime locally. The mirror fetches the matching WASM runtime from UNPKG only when hand tracking is enabled.

### 作者与许可 · Credits

Created by [**Wangs1021**](https://github.com/Wangs1021). Original project code is released under the [MIT License](LICENSE). Third-party code, fonts and models retain their respective terms. See [licenses](licenses/), [GSAP](https://gsap.com/standard-license/) and [MediaPipe Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker).

如果喜欢这棵树，欢迎点亮一颗 Star。⭐<br>
If you enjoyed decorating the tree, leave a star on GitHub.
