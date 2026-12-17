# Development and Deployment Guide
> 开发与部署手册

## Docker Deployment
> Docker 部署

See [Docker Deployment and Maintenance](../docker/README.en.md). From this directory, run `.\start-docker.ps1 -LocalAssets` to build and start the stack. If images are already available, use `.\start-docker.ps1 -NoBuild`. The entry point is http://localhost:9100/; the isolated database requires first-time registration. The existing local development setup continues to use port `9000`.
> 参见 [Docker 部署与维护](../docker/README.en.md)。在本目录运行 `.\start-docker.ps1 -LocalAssets` 进行构建并启动；已有镜像时可使用 `.\start-docker.ps1 -NoBuild`。入口为 http://localhost:9100/，独立数据库需要首次注册。原有本地开发方式继续使用 `9000` 端口。

## Local Development
> 本地开发

Before starting the sibling `fastapi_server`, configure MySQL and `.env`. Run `python -m app.migrate` for the first startup and after upgrades, then run `python -m app`. If `REDIS_URL` is configured, ensure the Redis instance is reachable. See the [backend README](https://github.com/wjt162286793/fastapi_server/blob/master/README.en.md) for details.
> 启动同级的 `fastapi_server` 前，确保已配置 MySQL 和 `.env`。首次运行和升级后先执行 `python -m app.migrate`，再运行 `python -m app`。如果配置了 `REDIS_URL`，需确保 Redis 可访问。详情参见[后端 README](https://github.com/wjt162286793/fastapi_server/blob/master/README.en.md)。

Run `npm ci` in each frontend app directory. On Windows, run `.\start-local.ps1` from the frontend root to start the sibling backend and all five apps together. The script runs migrations first if the backend is not running. Alternatively, start the backend manually and run `npm run dev` in each frontend app. The entry point is http://localhost:9000/. All five apps share source code from `shared`, so preserve the directory structure.
> 在每个前端应用目录执行 `npm ci`。Windows 用户可从前端根目录运行 `.\start-local.ps1`，同时启动同级后端和五个应用。若后端尚未运行，脚本会先执行迁移。也可以手动启动后端，再分别在各前端目录运行 `npm run dev`。入口为 http://localhost:9000/。五个应用共用 `shared` 源码，需保留目录结构。

| Directory / 目录 | Port / 端口 | Function / 功能 |
| --- | ---: | --- |
| `main` | 9000 | Sign-in, console, and Wujie host<br>登录、控制台和 Wujie 宿主 |
| `exchange` | 9001 | Simulated trading; the Web3 test page appears only in development builds<br>模拟交易；Web3 测试页仅在开发构建中出现 |
| `admin` | 9002 | DevOps demo and form design<br>DevOps 演示和表单设计 |
| `bigdata` | 9003 | Workbench, assets, models, and chunked uploads<br>工作台、资产、模型和分片上传 |
| `aisystem` | 9004 | AI chat; sending messages requires backend AI configuration<br>AI 对话；发送消息需要配置后端 AI 服务 |

## Checks and Builds
> 检查与构建

Run `npm run typecheck` or `npm run build` in each app directory. Production builds include type checking. Also run `npm run lint` in `bigdata` and `exchange`. Use generated `dist/` output for delivery; archived `dist.zip` files in the repository may not reflect the latest build.
> 在各应用目录运行 `npm run typecheck` 或 `npm run build`。生产构建包含类型检查。还需在 `bigdata` 和 `exchange` 中运行 `npm run lint`。交付时使用生成的 `dist/`；仓库中的历史 `dist.zip` 可能不是最新构建。

## Deployment
> 部署

In `main/.env.production.local`, configure `VITE_EXCHANGE_ENTRY`, `VITE_DEVOPS_ENTRY`, `VITE_BIGDATA_ENTRY`, and `VITE_AISYSTEM_ENTRY` as needed. By default, apps use the visitor's current protocol and host, with ports listed above. Each app is deployed at the root of its own site. Static servers must support history fallbacks and asset loading from the host.
> 在 `main/.env.production.local` 中按需配置 `VITE_EXCHANGE_ENTRY`、`VITE_DEVOPS_ENTRY`、`VITE_BIGDATA_ENTRY` 和 `VITE_AISYSTEM_ENTRY`。默认使用访问者当前的协议和主机，端口见上表。每个应用部署在各自站点的根路径，静态服务器需支持 history 回退和宿主资源加载。

API requests use same-origin proxies. The host and child sites must support the relevant paths. Proxy `/mainapi`, `/api`, `/exchangeApi`, `/bigdataApi`, and `/aisystemApi` to FastAPI and remove the prefix when forwarding. In embedded mode, first strip `/exchange-sub-api`, `/bigdata-sub-api`, and `/aisystem-sub-api`, then apply the same forwarding rules. Preserve `/fileMode` and forward it to FastAPI. Proxy `/pay` as a WebSocket. Disable proxy buffering for the AI `/aisys` endpoint.
> API 请求通过同源代理转发。宿主和子站点都需支持相应路径。将 `/mainapi`、`/api`、`/exchangeApi`、`/bigdataApi` 和 `/aisystemApi` 代理到 FastAPI，并在转发时去掉前缀。嵌入模式下先剥离 `/exchange-sub-api`、`/bigdata-sub-api` 和 `/aisystem-sub-api`，再按相同规则转发。保留 `/fileMode` 路径并转发到 FastAPI。将 `/pay` 作为 WebSocket 代理。AI 的 `/aisys` 端点需关闭代理缓冲。

For local development, `VITE_API_URL` controls the development-server proxy target. In production, the gateway handles API forwarding. If `VITE_WS_URL` is empty, the WebSocket URL is derived from the current site using `ws` or `wss`. Never put private keys, database passwords, or AI keys in frontend environment variables.
> 本地开发时，`VITE_API_URL` 控制开发服务器的代理目标。生产环境由网关负责 API 转发。`VITE_WS_URL` 为空时，会根据当前站点推导 `ws` 或 `wss` 地址。不要将私钥、数据库密码或 AI 密钥写入前端环境变量。

## Encrypted Sign-In and Static Assets
> 加密登录与静态资源

The host and four child applications use [shared/credentials.ts](../shared/credentials.ts) for sign-in and registration. Use http://localhost:9000/ locally. Use HTTPS for remote access and ensure the host, child apps, and API use trusted encrypted connections. Ordinary LAN HTTP addresses cannot use Web Crypto in a browser secure context. The frontend never falls back to submitting plaintext passwords. Refresh older pages, and deploy the frontend whenever the backend is upgraded.
> 主应用和四个子应用使用 [shared/credentials.ts](../shared/credentials.ts) 提交登录和注册信息。本地使用 http://localhost:9000/。远程访问请使用 HTTPS，并确保宿主、子应用和 API 均通过可信加密连接访问。普通局域网 HTTP 地址无法在浏览器安全上下文中使用 Web Crypto。前端不会回退到明文密码提交。旧页面请刷新，后端升级时也需同步发布前端。

Each app's `npm run build` emits original assets and `.br` and `.gz` files for JS, CSS, HTML, SVG, and JSON files at least 1024 bytes in size. After building all five apps, run the following command from `integration_project` to decompress and compare each asset and print size statistics:
> 每个应用运行 `npm run build` 时，都会生成原始资源，并为大于等于 1024 字节的 JS、CSS、HTML、SVG 和 JSON 文件生成 `.br` 与 `.gz` 文件。五个应用构建完成后，在 `integration_project` 中运行以下命令，逐一解压比对资源并输出体积统计：

```powershell
node shared/verify-build.mjs
```

Keep all three variants when deploying. The static server should select the compressed version based on `Accept-Encoding` and return the matching `Content-Encoding`, the original file's correct `Content-Type`, and `Vary: Accept-Encoding`. Enable long-term caching only for static assets with content hashes; revalidate the entry HTML. Measure development-server and production-gateway traffic separately. Configure SSE and WebSocket proxies independently.
> 部署时保留这三种文件。静态服务器根据 `Accept-Encoding` 选择压缩版本，并返回匹配的 `Content-Encoding`、原始文件对应的 `Content-Type` 以及 `Vary: Accept-Encoding`。仅对带内容哈希的静态资源启用长期缓存，入口 HTML 应重新验证缓存。开发服务器和生产网关的流量需分别测量。SSE 和 WebSocket 使用独立代理配置。

Shared control styles are in [shared/controls.css](../shared/controls.css); themes, locale, and host communication are in [shared/ui-runtime.ts](../shared/ui-runtime.ts). Vue pages import Element Plus components and their styles as needed. The admin app does not currently mount the `appMode` editor page; if that route is enabled, configure the Monaco worker as well. AI code blocks highlight JavaScript, TypeScript, Python, SQL, JSON, XML, CSS, and Bash; other languages are displayed as escaped text.
> 公共控件样式位于 [shared/controls.css](../shared/controls.css)；主题、语言和宿主通信位于 [shared/ui-runtime.ts](../shared/ui-runtime.ts)。Vue 页面按需引入 Element Plus 组件及其样式。管理端目前未挂载 `appMode` 编辑器页面；如果将来开放该路由，还需配置 Monaco Worker。AI 代码块支持 JavaScript、TypeScript、Python、SQL、JSON、XML、CSS 和 Bash 高亮，其他语言会以转义文本显示。
