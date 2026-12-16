## 项目介绍:

该项目是一个多技术栈构成的微前端项目,main为基座应用,其余都是子项目。

## 个人声明:

本项目不涉及任何具体的实际业务,仅用来技术展示和交流。

项目目前在不断更新阶段,不断新增技术栈和各类功能模块。

我个人有动力,也有信心把这个项目做下去。

## Docker 部署

参见 [Docker 部署与维护](docker/README.md)。在本目录执行 .\start-docker.ps1 -LocalAssets 构建并启动，已有镜像可用 .\start-docker.ps1 -NoBuild。入口 http://localhost:9100/ ，独立数据库需要首次注册。原有本地开发方式继续使用 9000 端口。

## 本地开发

启动同级 fastapi_server 前，确保已配置 MySQL 与 .env。首次运行和升级使用 python -m app.migrate，再运行 python -m app。配置 REDIS_URL 时需要可访问的 Redis。详细说明见后端 README。

在每个前端应用目录执行 npm ci。Windows 下可从前端根目录运行 .\start-local.ps1，一并启动同级后端和五个应用。后端未运行时脚本会先执行迁移。也可手动启动后端后在每个前端目录分别执行 npm run dev。入口为 http://localhost:9000/ 。五个应用共用 shared 源码，需保留目录层级。

| 目录 | 端口 | 功能 |
|---|---:|---|
| main | 9000 | 登录、控制台、Wujie 宿主 |
| exchange | 9001 | 模拟交易，Web3 测试页仅在开发构建出现 |
| admin | 9002 | DevOps 演示与表单设计 |
| bigdata | 9003 | 工作台、资产、模型和分片上传 |
| aisystem | 9004 | AI 对话，发送消息需要后端配置 AI 服务 |

## 检查与构建

在各应用目录运行 npm run typecheck 或 npm run build。生产构建包含类型检查。bigdata、exchange 另运行 npm run lint。使用生成的 dist 交付，仓库中的历史 dist.zip 不代表最新构建。

## 部署

在 main 的 .env.production.local 中按需配置 VITE_EXCHANGE_ENTRY、VITE_DEVOPS_ENTRY、VITE_BIGDATA_ENTRY 和 VITE_AISYSTEM_ENTRY。默认沿用访问者所用的协议和主机，端口见上表。各应用部署在独立站点根路径，静态服务器应支持 history 回退和来自宿主的资源加载。

API 请求走同源代理。宿主和子站点均需支持对应的路径。代理 /mainapi、/api、/exchangeApi、/bigdataApi、/aisystemApi 到 FastAPI，转发时去掉前缀。嵌入模式先剥离 /exchange-sub-api、/bigdata-sub-api、/aisystem-sub-api，再按相同规则转发。/fileMode 保留路径并指向 FastAPI。/pay 使用 WebSocket 转发。AI 的 /aisys 关闭代理缓冲。

本地开发的 VITE_API_URL 控制开发服务器代理目标。生产环境的 API 转发由网关负责，VITE_WS_URL 留空时从当前站点推导 ws 或 wss。不要将私钥、数据库口令或 AI 密钥写入前端环境变量。

## 加密登录与静态资源

主应用和四个子应用使用 [shared/credentials.ts](shared/credentials.ts) 提交登录及注册信息。本机使用 http://localhost:9000/ 。远程访问请使用 HTTPS，确保宿主、子应用与 API 都在受信任的加密连接下访问。普通局域网 HTTP 地址无法使用浏览器安全上下文中的 Web Crypto。前端不会自动回退到明文密码。旧页面请刷新，后端升级需同步发布前端。

各应用的 npm run build 会在 dist 生成原始资源，以及大于等于 1024 字节的 JS、CSS、HTML、SVG 和 JSON 的 .br、.gz 文件。五个应用构建完成后在 integration_project 运行下列命令，逐一解压比对并输出体积统计。

```powershell
node shared/verify-build.mjs
```

部署时保留三种文件。静态服务器按 Accept-Encoding 选择压缩版本，设置匹配的 Content-Encoding、正确的原文件 Content-Type 与 Vary: Accept-Encoding。仅对带内容哈希的静态资源启用长期缓存，入口 HTML 需要重新验证。开发服务器与生产网关的实际流量应分别测量。SSE 与 WebSocket 沿用独立代理配置。

公共控件样式在 [shared/controls.css](shared/controls.css)，主题、语言与宿主通信在 [shared/ui-runtime.ts](shared/ui-runtime.ts)。Vue 页面按需引入 Element Plus 组件及对应样式。管理端目前未挂载 appMode 编辑器页面，将来若开放该路由，需要配套配置 Monaco Worker。AI 代码块内置 JavaScript、TypeScript、Python、SQL、JSON、XML、CSS 和 Bash 高亮，其他语言使用转义文本展示。
