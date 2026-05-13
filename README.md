# Matchday Copilot

面向小红书的 AI 足球比赛夜助手 —— 帮用户决定「今晚这场球去哪看、跟谁看、适不适合我、结束后怎么续、赛后怎么发」。

## 本地预览

这是一个纯静态站点，不需要构建。任意一个静态服务器都能跑：

```bash
# 方式 1：Python
python3 -m http.server 8000

# 方式 2：Node
npx serve .

# 方式 3：直接双击 index.html 也能打开
```

然后访问 http://localhost:8000

## 部署到 GitHub Pages

1. 把这个文件夹推到 GitHub 仓库
2. Settings → Pages → Source 选择 `main` 分支根目录
3. 等 1 分钟，访问 `https://<你的用户名>.github.io/<仓库名>/`

## 部署到 Vercel / Netlify

直接把文件夹拖到 https://app.netlify.com/drop 即可，秒级上线。

## 文件说明

- `index.html` — 入口页（含 Tailwind CDN + 自定义主题）
- `app.js` — React + htm 单文件 SPA，hash 路由
- `data.js` — 三套用例数据
