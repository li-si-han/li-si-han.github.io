# 李思涵的个人网站

[主页](https://li-si-han.github.io/) · [博客](https://li-si-han.github.io/blog.html) · [项目](https://li-si-han.github.io/projects.html) · [电影](https://li-si-han.github.io/movies.html) · [游戏](https://li-si-han.github.io/games.html)

GitHub Pages 直接发布 main 分支的根目录。用 Python 3.10 或更高版本在仓库根目录运行以下命令，无需安装第三方包。

```sh
python3 build.py
python3 build.py --check
python3 -m http.server 8000
```

打开 http://localhost:8000/ 预览。修改模板或目录后重新构建，把生成的 HTML 与源文件一起提交。浏览器会用 fetch 载入目录，请通过本地服务器预览搜索和筛选功能。

## 更新内容

- 博客用 `content/articles.json` 保存 CSDN 条目，`content/topics.json` 编排阅读顺序。为新文章分配唯一的 cover 编号，在 `covers/` 添加同编号的 SVG，加入相应主题的 steps。
- 项目用 `content/projects.json` 存放简介、演示入口和延伸阅读编号。案例正文在 `templates/weibo.html` 和 `templates/nemotron.html`，互动脚本在 `assets/labs.js`。
- 电影和剧集分别放在 `content/cinema.json` 的两个数组中。每行依次是豆瓣条目号、片名、年份、海报位置。每张 `posters/N.webp` 从左到右、从上到下放置 4 × 3 张海报，位置从 12 × N 开始。排序时保留每条记录的原始位置。访客本地片单只存在浏览器里。
- 游戏用 `content/games.json` 保存。为新游戏选一个未占用的 image 编号，加入对应的 `public/编号.jpg`。regular 标识常玩，featured 指向横幅大图。
- 共享导航和页脚在 `templates/base.html`。修改样式或脚本后，可更新 `build.py` 的 VERSION 以刷新资源缓存。

## 可复现的实验

[实验说明与复核命令](lab/README.md) 包含手写数字模型的训练、浏览器推理、完整测试集验证和 LoRA 对照实验。实验进入项目目录，站内文章与 CSDN 文章共用博客目录。站内文章使用 local 标记，art 字段可引用由实验数据生成的图表。更新实验后执行 `node lab/publish.mjs --check` 再构建网站。
