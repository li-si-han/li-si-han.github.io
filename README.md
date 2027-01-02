# 李思涵的个人网站

[主页](https://li-si-han.github.io/) · [博客](https://li-si-han.github.io/blog.html) · [项目](https://li-si-han.github.io/projects.html) · [电影](https://li-si-han.github.io/movies.html) · [游戏](https://li-si-han.github.io/games.html)

GitHub Pages 直接发布 main 分支的根目录。用 Python 3.10 或更高版本在仓库根目录运行以下命令，无需安装第三方包。

```sh
python3 build.py
python3 build.py --check
python3 -m http.server 8000
```

打开 http://localhost:8000/ 预览。修改模板或目录后重新构建，把生成的 HTML 与源文件一起提交。博客、电影、游戏的首屏和筛选目录随 HTML 一同提供。跨页面搜索和模型实验需要通过本地服务器预览。

## 更新内容

- 博客用 `content/articles.json` 保存 CSDN 条目，`content/topics.json` 编排阅读顺序。新文章使用唯一的 cover 编号并加入相应主题的 steps。默认封面是 `covers/编号.svg`，使用照片时填入 photo 键，准备 780 像素宽的照片及 360 像素宽的 thumb- 缩略图。
- 项目档案与论文用 `content/portfolio.json`，授权专利用 `content/patents.json`。新增档案时在 `covers/photo/` 下添加与项目 id 同名的 WebP，首页展示的前两个项目还需要 thumb- 缩略图。保留已有 id，方便分享链接。
- 照片的说明、作者及原始链接登记在 `content/photos.json`。博客和项目页底部会列出对应来源。摄影作品用于表示研究主题，光通信的条纹为 CSS 模拟。博客错例来自 `lab/samples.json`，与实验页共用同一批样本。两页标题使用 Noto Serif CJK SC 的九字子集，许可见 `assets/mast-OFL.txt`。
- 详解项目用 `content/projects.json` 存放简介、演示入口和延伸阅读编号。案例正文在 `templates/weibo.html` 和 `templates/nemotron.html`，互动脚本在 `assets/labs.js`。
- 电影和剧集分别放在 `content/cinema.json` 的两个数组中。每行依次是豆瓣条目号、片名、年份、海报位置。每张 `posters/N.webp` 从左到右、从上到下放置 4 × 3 张海报，位置从 12 × N 开始。排序时保留每条记录的原始位置。访客本地片单只存在浏览器里。
- 游戏用 `content/games.json` 保存。为新游戏选一个未占用的 image 编号，加入对应的 `public/编号.jpg`。image 也是详情链接的固定编号，请勿复用。填写 alias（英文名和常用简称）、tags（玩法标签）、note（简短的玩法说明）。regular 标识常玩，featured 指向横幅大图，en 是精选页的英文标题，best 用于标识个人最佳。精选图只在切换或明确指向时才下载。
- 游戏的 `year` 记录作品正式发行或首次公开运营的年份。系列按首作计算，`edition` 可注明版本。合并展示两个版本时，用 `otherRelease` 保存另一版的 `edition` 和 `year`。精选横幅如采用另一版封面，可指定 `featuredYear`。未指定软件版本的传统棋类填 `null`。在游戏墙搜索年份或点击详情中的年份即可查看同年作品。
- 博客与项目页的页头分别使用宵宫与流萤，图片来源见各页底部与 `portfolio.py`。保持 `covers/banners/` 中同名的 AVIF 和 WebP 文件对应。构建时直接嵌入清晰的 AVIF，WebP 用于分享和兼容。
- 换游戏或影视封面后，用 ImageMagick 7 和已安装 sharp 的 Node.js 运行 `bash optimize.sh`，再执行 `python3 build.py`。仅需生成 AVIF 时运行 `node optimize.cjs`。普通内容更新无需重编码图片。
- 相册按可见区域调度，每张拼图只请求一次。电影海报按原图每张 216 × 324 像素编码，游戏拼图按本组可用分辨率编码。若 AVIF 不可用则回退到 JPEG，再尝试原图。首页按屏幕宽度选择 AVIF 或 WebP。
- 共享导航和页脚在 `templates/base.html`。修改公共样式或脚本后，可更新 `build.py` 的 VERSION，专用于图文封面的资源版本为 FOLIO。

## 可复现的实验

[实验说明与复核命令](lab/README.md) 包含手写数字模型的训练、浏览器推理、完整测试集验证和 LoRA 对照实验。实验进入项目目录，站内文章与 CSDN 文章共用博客目录。站内文章使用 local 标记，art 字段可引用由实验数据生成的图表。更新实验后执行 `node lab/publish.mjs --check` 再构建网站。
