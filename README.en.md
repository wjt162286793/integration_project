<div align="center">

<img src="docs/images/cover.png" width="100%" alt="Wujie Workspace - Vue 3 and React micro-frontends / 无界工作台 - Vue 3 与 React 微前端">

# Wujie Micro-Frontend Integration Platform
> 无界微前端集成平台

**Switch between Vue 3 and React applications in one console, or open each sub-site independently.**
> **在同一个控制台切换 Vue 3 和 React 应用，也可以单独打开各个子站。**

[![GitHub Stars](https://img.shields.io/github/stars/wjt162286793/integration_project?style=flat&logo=github)](https://github.com/wjt162286793/integration_project/stargazers)
![Vue](https://img.shields.io/badge/Vue-3-42b883)
![React](https://img.shields.io/badge/React-18-087ea4)
![Wujie](https://img.shields.io/badge/Wujie-Microfrontend-465cce)
![TypeScript](https://img.shields.io/badge/TypeScript-Vite-3178c6)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ed)

[Chinese README](README.MD) · [Live Demo / 在线体验](https://app.wangjingtao.fun/) · [Quick Start / 快速启动](#quick-start) · [Backend Repository / 后端仓库](https://github.com/wjt162286793/fastapi_server/blob/master/README.en.md) · [Development and Deployment / 开发与部署](docs/development.en.md) · [Report an Issue / 反馈问题](https://github.com/wjt162286793/integration_project/issues)

</div>

## See It in Action
> 先看效果

| Entry point / 体验入口 | Shared demo account / 共享测试账号 | Password / 测试密码 |
| --- | --- | --- |
| [Open the Integration Platform / 打开集成平台](https://app.wangjingtao.fun/) | `admin` | `admin123` |

> For technical demonstration only. Multiple visitors share one identity, so actions may affect one another. Do not upload personal files, submit secrets, or enter real trading information. Register first in a self-hosted environment; online credentials are not distributed with the source code.
> 仅供技术演示。多人共用同一身份，操作可能互相影响。请勿上传个人文件、提交密钥或填写真实交易信息。自建环境需先注册，线上账号不随代码分发。

From the console, open **Big Data → Workbench** and select **Large File Upload** in the sidebar. Then select **Back to Console**, open **Exchange → Markets**, and observe how the main navigation changes with the child application. The screenshot below is from a local Docker environment.
> 从控制台进入 **大数据系统 → 工作台**，在侧栏选择“大文件上传”。再点击“返回控制台”进入 **交易所 → 市场**，观察主导航如何随子应用变化。下图来自本地 Docker 环境。

[![React data workspace embedded in the Vue host, with top navigation and child-app sidebar / Vue 主应用内嵌 React 数据工作台，并保留顶部导航和子应用侧栏](docs/images/workbench.png)](https://data.wangjingtao.fun/)

| [Unified Console / 统一控制台](https://app.wangjingtao.fun/) | [Simulated Market / 模拟交易行情](https://trade.wangjingtao.fun/) |
| --- | --- |
| ![Four child-application entry points / 四个子应用入口](docs/images/console.png) | ![Exchange market and watchlist / 交易所市场与自选列表](docs/images/trade.png) |

## Try the AI Assistant with Conversation Memory
> 体验带记忆的 AI 助手

[Open the AI Workspace](https://ai.wangjingtao.fun/) or open the AI application from the console. Select the example prompt about an interrupted large-file upload, then expand the references and compare them with the source text. After refreshing, continue a saved conversation from the sidebar.
> [打开 AI 工作台](https://ai.wangjingtao.fun/)或从控制台进入 AI 系统。选择“大文件分片上传中断怎么办？”示例，展开参考资料并核对原文。刷新后可从侧栏继续已保存的对话。

| Feature / 功能 | How to verify / 如何验证 |
| --- | --- |
| Conversation history<br>历史会话 | Create, switch, or delete conversations. On the same site, browser, and account, the most recently completed conversation is restored after refresh.<br>新建、切换或删除对话。在相同站点、浏览器和账号下，刷新后会恢复最近完成的会话。 |
| DeepSeek multi-turn chat<br>DeepSeek 多轮对话 | Configure a model, turn off the knowledge base, and ask, "What timeout did you mention earlier?" The model uses at most the latest 8 turns and 12,000 characters of history.<br>配置模型后关闭知识库，并追问“刚才提到的超时时间是多少？”。模型输入最多使用最近 8 轮、合计 12000 个字符的历史。 |
| Lightweight RAG<br>轻量 RAG | Enable project knowledge retrieval to return up to 3 excerpts, then inspect their sources and original text. Without a configured model, the app provides source excerpts without calling an external model.<br>开启项目知识库检索，最多返回 3 个片段，并查看来源和原文。未配置模型时只提供原文摘录，不调用外部模型。 |

[AI module and development guide / AI 模块说明与开发步骤](aisystem/README.en.md) · [Conversation storage, retrieval, and deployment / 会话存储、检索和部署](https://github.com/wjt162286793/fastapi_server/blob/master/docs/chat.en.md)

![AI workspace with conversation history and project references / AI 工作台的历史会话与项目资料](docs/images/ai-chat.png)

[View the Vue streaming chat implementation / 查看 Vue 流式对话实现](aisystem/src/pages/chatCom.vue)

## What You Can Learn
> 这个项目能学到什么

- **How can different frontend stacks share sign-in?** The [host registers applications](main/src/app-config.ts) and uses [Wujie communication](shared/ui-runtime.ts) to share themes, locale, and session capabilities. The [authentication module](shared/auth-runtime.ts) reads the local session when an app runs independently. Opening another domain directly may require signing in again.<br>**混合技术栈如何共享登录？** [宿主应用注册子应用](main/src/app-config.ts)，通过 [Wujie 通信](shared/ui-runtime.ts)传递主题、语言和会话能力。[认证模块](shared/auth-runtime.ts)在应用独立运行时读取本站会话。直接打开另一个域名可能需要重新登录。
- **How can one page support two access paths?** Trace requests through the [API prefix](shared/api-runtime.ts), [host proxy](main/vite.config.ts), and [Nginx configuration](docker/default.conf) to see how they reach FastAPI.<br>**同一个页面如何兼容两种访问路径？** 对照 [请求前缀](shared/api-runtime.ts)、[宿主代理](main/vite.config.ts)和 [Nginx 配置](docker/default.conf)，追踪请求如何到达 FastAPI。
- **How can an upload resume after a network interruption?** The [upload page](bigdata/src/views/fileMode/index.tsx) records confirmed chunks, while the [transport layer](bigdata/src/views/fileMode/transport.ts) handles timeouts, cancellation, and limited retries. Keep the current page open to resume; refreshing clears the current progress.<br>**网络中断后如何继续上传？** [上传页面](bigdata/src/views/fileMode/index.tsx)记录已确认的分片，[传输层](bigdata/src/views/fileMode/transport.ts)处理超时、取消和有限重试。保留当前页面可继续上传；刷新会丢失本次进度。

## Application Map
> 应用地图

| Application and source / 应用与源码 | Standalone demo / 单独体验 | Development / Docker ports / 开发 / Docker 端口 | Main features / 主要功能 |
| --- | --- | --- | --- |
| [main](main/) | [Integration Platform / 集成平台](https://app.wangjingtao.fun/) | 9000 / 9100 | Sign-in, console, themes, and navigation<br>登录、控制台、主题和导航 |
| [exchange](exchange/) | [Exchange / 交易所](https://trade.wangjingtao.fun/) | 9001 / 9101 | Market data, watchlists, simulated orders, no real payments<br>行情、自选和模拟订单，不涉及真实支付 |
| [admin](admin/) | [DevOps](https://ops.wangjingtao.fun/) | 9002 / 9102 | Pipeline demo and form design; no real deployments<br>流水线演示和表单设计，不执行真实部署 |
| [bigdata](bigdata/) | [Big Data / 大数据](https://data.wangjingtao.fun/) | 9003 / 9103 | Charts, assets, models, and file uploads<br>图表、资产、模型和文件上传 |
| [aisystem](aisystem/) | [AI Chat / AI 对话](https://ai.wangjingtao.fun/) | 9004 / 9104 | DeepSeek conversations, source retrieval, and history<br>DeepSeek 多轮对话、知识库原文检索和历史会话 |

## Quick Start
> 快速启动

On Windows, install Git and Docker Desktop and switch to Linux containers. Clone both repositories under the same parent directory. The first build requires an internet connection.
> Windows PowerShell 下安装 Git 和 Docker Desktop，并切换到 Linux 容器模式。两个仓库需放在同一父目录中；首次构建需要联网。

```powershell
git clone https://github.com/wjt162286793/integration_project.git
git clone https://github.com/wjt162286793/fastapi_server.git
cd integration_project
.\start-docker.ps1
```

Open the [local console](http://localhost:9100/) and select **Register** the first time. Use the [local API docs](http://127.0.0.1:8151/docs) to inspect request schemas. If startup fails, run `docker compose ps` and `docker compose logs --tail 80 api web` from the frontend root.
> 打开[本地控制台](http://localhost:9100/)，首次使用时选择“立即注册”。可在[本地 API 文档](http://127.0.0.1:8151/docs)查看请求结构。如果启动失败，在前端根目录运行 `docker compose ps` 和 `docker compose logs --tail 80 api web`。

### Change the Code
> 修改代码

Follow the [backend installation steps](https://github.com/wjt162286793/fastapi_server/blob/master/README.en.md#quick-start) to prepare a Python virtual environment, MySQL, and configuration. From the frontend root, use Node.js 22 and npm to run:
> 按照[后端安装步骤](https://github.com/wjt162286793/fastapi_server/blob/master/README.en.md#quick-start)准备 Python 虚拟环境、MySQL 和配置。在前端根目录使用 Node.js 22 和 npm 执行：

```powershell
foreach ($app in 'main','exchange','admin','bigdata','aisystem') {
    npm.cmd --prefix $app ci
    if ($LASTEXITCODE -ne 0) { throw "Installation failed for $app" }
}
.\start-local.ps1
```

The local development entry point is [localhost:9000](http://localhost:9000/). To work on a single app, run `npm run dev` in that app's directory and start the backend separately.
> 本地开发入口为 [localhost:9000](http://localhost:9000/)。只修改一个应用时，可在该应用目录运行 `npm run dev`，并单独启动后端。

| Task / 任务 | Command or guide / 命令或说明 |
| --- | --- |
| Check one application<br>检查单个应用 | Run `npm run typecheck` and `npm run build` in its directory.<br>在应用目录运行 `npm run typecheck` 和 `npm run build`。 |
| Test chunked uploads<br>验证分片上传 | In `bigdata`, run `node --experimental-strip-types --test tests/upload.test.mjs` (Node 22.16).<br>在 `bigdata` 目录运行 `node --experimental-strip-types --test tests/upload.test.mjs`（Node 22.16）。 |
| Verify compressed files<br>验证压缩文件 | After building all five apps, run `node shared/verify-build.mjs` from the frontend root.<br>五个应用构建完成后，在前端根目录运行 `node shared/verify-build.mjs`。 |
| Deploy and troubleshoot<br>部署与排错 | [Docker maintenance / Docker 维护](docker/README.en.md) · [Multi-domain proxy, encrypted sign-in, and static files / 多域名代理、加密登录与静态文件](docs/development.en.md) |

Deploy the complete `dist/` directory. Keep images, fonts, and original JS/CSS files, and configure the entry HTML to revalidate its cache. Use HTTPS for remote sign-in.
> 部署时复制完整的 `dist/`。保留图片、字体和原始 JS/CSS 文件，并设置入口 HTML 重新验证缓存。远程登录请使用 HTTPS。

## Contributing
> 参与改进

Feel free to open an [Issue](https://github.com/wjt162286793/integration_project/issues). Include whether the app is standalone or embedded, the access path, reproduction steps, and expected result. Redact tokens, cookies, and personal information from screenshots.
> 欢迎提交 [Issue](https://github.com/wjt162286793/integration_project/issues)。请注明独立运行还是嵌入模式、访问路径、复现步骤和预期结果。截图请遮挡令牌、Cookie 和个人信息。

## Internationalization
> 国际化

The frontend supports Simplified Chinese and English across the host and child applications. Locale preferences are synchronized through Wujie and sent to the API with `Accept-Language`. See the [internationalization guide](docs/internationalization.md) for the dictionary workflow, content boundaries, and validation commands.
> 宿主和子应用均支持简体中文与英文。语言偏好通过 Wujie 同步，并通过 `Accept-Language` 发送给 API。词典维护流程、内容边界和验证命令见[国际化指南](docs/internationalization.md)。
