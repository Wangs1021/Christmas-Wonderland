# Christmas Wonderland · 星愿圣诞树

一个在浏览器里实时渲染的 3D 圣诞场景。开始时，星光从四周聚成一棵松树。你可以旋转它、添加挂饰、点亮祝福，或把心愿留在树梢。

![皇家翡翠主题实机画面](preview.png)

## 直接体验

从 GitHub 下载的源码不含 `dist/`。请先在项目目录运行 `npm ci` 和 `npm run build`，构建完成后即可按下面的方式启动。准备 Node.js 22 和支持 WebGL 2 的现代浏览器，建议开启硬件加速。

- Windows 用户解压整个目录，双击 `start.cmd`。脚本会启动本机预览服务并打开默认浏览器。
- 在其他系统或终端里，进入项目目录运行 `node scripts/serve.mjs` 或 `npm start`。此方式不需要安装 npm 依赖。
- 默认网址为 [http://127.0.0.1:4173/](http://127.0.0.1:4173/)。端口占用时请以终端打印的网址为准。保持终端开启，按 Ctrl+C 停止。
- 请通过 HTTP 服务访问。双击 HTML 文件会受本地模块和模型加载限制。

## 修改源码

在项目根目录执行以下命令。

```powershell
npm.cmd ci
npm.cmd run dev
```

常规终端也可以使用 `npm ci` 和 `npm run dev`。首次安装需访问 npm。安装结束后，`scripts/assets.js` 会将 MediaPipe 的 WASM 与 JS 文件复制到 `public/mediapipe/wasm/`。如果环境禁止 npm 的安装脚本，请再执行一次 `node scripts/assets.js`。

开发地址通常为 [http://localhost:5173/](http://localhost:5173/)。修改后用下列命令重新生成 `dist/` 并预览。

```sh
npm run build
npm run preview
```

将完整的 `dist/` 放在静态站点根目录即可部署，服务器需支持 WASM 的 `application/wasm` 类型。手机可通过 HTTPS 站点使用摄像头。本地启动脚本只监听本机地址。

## 从一颗星星开始

| 目标 | 操作 |
| --- | --- |
| 探索 | 拖动旋转，上下拖动调节俯仰，滚轮或双指缩放。双击触发解构与重组，点击树顶触发烟花。 |
| 装扮 | 左侧切换七套主题，右侧打开分类。手机上点「主题」或「装扮」展开，点场景收起。较长的参数列表可以上下滚动。 |
| 编辑挂饰 | 在「挂饰与照片」点击或将图标拖到树上。点选树上的挂饰后再拖动，用底部工具栏缩放、旋转或删除。复选框控制同类挂饰的可见性。 |
| 照片 | 导入 JPG、PNG 或 WebP，完整照片等比缩入 768 像素方框。点击相框查看大图，再点画面或按 Esc 返回。 |
| 祝福 | 在「圣诞祝福」设置文字、字体、大小与辉光。点击礼盒打开小祝福，选择「特效 → 播放圣诞祝福」观看从暗到亮的完整演出。 |
| 星愿 | 在「星愿时刻」写下最多 36 个字符，许愿后点击树顶附近的小星星可重读。保留最近 20 个心愿。 |
| 音乐 | 在「音乐」点播放，试听内置八音盒和竖琴版《平安夜》，或上传浏览器支持的音频。可调音量、静音、暂停或关闭音乐律动。 |
| 摄像头 | 在「手势」明确点击「开启摄像头」并授权。小窗的 × 或「关闭摄像头」会释放视频流。识别由本机完成，不需要麦克风。 |
| 截图与运镜 | 「运镜」切换自由、自动环绕和电影漫游。截图导出无面板的 PNG，尺寸与渲染缓冲区一致。全屏和隐藏界面可分别切换。 |
| 键盘 | H 隐藏或恢复界面，Esc 关闭弹窗或恢复操作，Delete 删除所选挂饰。 |

### 手势

保持手掌在镜头内、光线均匀。握拳与张掌需要短暂停留，避免正常移动时反复误触。

| 动作 | 效果 |
| --- | --- |
| 张开一只手掌并停留 | 树体散成星光 |
| 握拳 | 星光聚合 |
| 左右移动手掌 | 旋转 |
| 双手分开或靠拢 | 放大或缩小 |
| 拇指与食指在挂饰位置捏合后移动 | 选取与拖动 |
| 双手食指在上、拇指在下拼成心形 | 爱心粒子与烟花 |
| 伸出食指指向画面 | 引导粒子 |

若浏览器没有摄像头、未授权或模型启动失败，可以继续使用鼠标或触屏。实际识别会受光线、遮挡和手部距离影响。

### 保存、导出与隐私

右侧底部磁盘按钮保存到当前浏览器的 LocalStorage。文件夹按钮可读回本机配置、导入 JSON，或将当前装扮另存为 JSON。不同域名、端口、浏览器和无痕会话的本机存储互相独立。手动保存会替换上一份本机配置。

- 配置包含颜色、镜头、旋转角度、挂饰、心愿、照片和祝福文字。音频文件、摄像头权限与摄像头画面不写入配置。
- 最多新增 100 件挂饰。较多照片可能超过浏览器存储配额，出现提示时使用 JSON 导出。请留意文件中的个人资料。
- 主题切换保留自定义照片与心愿。重置会清除当前编辑状态，可以再从之前手动保存的配置恢复。

## 目录与渲染实现

```text
christmas-wonderland/
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
├── start.cmd
├── README.md
├── preview.png
├── public/
│   ├── tree.svg
│   ├── themes/               七张原创主题缩略图
│   └── mediapipe/
│       ├── hand_landmarker.task
│       └── wasm/             安装时生成，含 SIMD 与兼容后端
├── src/
│   ├── main.js               应用入口
│   ├── config.js             主题、范围和配置校验
│   ├── scene.js              相机、光照、时间线、性能分级
│   ├── pine.js               实例化松枝、树干与针叶
│   ├── jewels.js             切面宝石、铃铛、丝绒蝴蝶结、礼物等几何体
│   ├── decor.js              挂饰实例、表面定位、相框和礼盒开合
│   ├── particles.js          GLSL 粒子、流光、飘雪和复用烟花缓冲区
│   ├── world.js              星空、极光、分层森林、雪地和环境反射
│   ├── post.js               反射相机、辉光、景深与屏幕空间遮蔽
│   ├── wish.js               字形采样与粒子飞行轨迹
│   ├── music.js              Web Audio 乐谱合成、播放和频谱
│   ├── hands.js              MediaPipe 推理、手势判定与摄像头释放
│   ├── interaction.js        鼠标、触控与手势输入
│   ├── ui.js                 控件与面板
│   ├── control.js            操作调度、保存、加载、截图与祝福
│   └── style.css             玻璃面板和响应式布局
├── scripts/
│   ├── assets.js             复制本地推理运行库
│   ├── serve.mjs             仅用 Node.js 的离线静态服务
│   ├── thumbnails.mjs        重新生成七张缩略图
│   ├── view.mjs              开发画面检查
│   └── smoke.mjs             生产版本浏览器回归测试
├── tests/
│   ├── config.test.js
│   └── gestures.test.js
├── licenses/                 依赖许可文件
└── dist/                     即用版网页及本地资源
```

Three.js 使用实例化针叶、批量挂饰和 GPU 顶点着色器。高画质默认有 32,000 个星河粒子，另有灯珠、双丝带、飞雪与烟花。模型表面用环境贴图、物理材质和切面表现玻璃与水晶。远景用程序生成的分层环形林带，雪面用低分辨率镜像相机。后期使用多级降采样辉光、深度近似景深、屏幕空间环境光遮蔽和电影色调映射。

运行时按设备和帧耗时调整分辨率、粒子预算、倒影刷新率及景深和遮蔽开关。目标是支持设备上接近或超过 60 FPS。实际帧率受 GPU、屏幕尺寸、浏览器与相机推理负载影响。

## 测试与资源

```sh
npm test
npm run test:browser
node scripts/view.mjs 1440 900
```

单元测试涵盖配置校验和模拟关键点。浏览器回归测试需已安装 Chrome，会使用 Playwright 的隔离浏览器与模拟摄像头，生成的检查画面写在 `.test/`。手机尺寸使用浏览器视口模拟。真人摄像头手势、实际手机和扬声器听感需在目标设备上确认。

本机开发验证环境使用 Node.js 22.24、npm 10.9 及 Chrome。依赖版本由锁文件固定。Three.js、Lucide、Great Vibes、Cinzel 和 Apache 许可文本见 `licenses/`。GSAP 使用 [GSAP 标准许可](https://gsap.com/standard-license/)。手部模型取自 [Google MediaPipe 官方模型文件](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task)，SHA-256 为 `fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1`。音乐由本地程序合成，主题缩略图可执行 `node scripts/thumbnails.mjs` 重新生成。
