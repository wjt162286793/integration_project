<div align="center">

<img src="docs/images/cover.png" width="100%" alt="Wujie Workspace · Vue 3 与 React 微前端">

# 无界微前端集成平台

**在同一个控制台切换 Vue 3 和 React 应用，也可以单独打开每个子站。**

[![GitHub Stars](https://img.shields.io/github/stars/wjt162286793/integration_project?style=flat&logo=github)](https://github.com/wjt162286793/integration_project/stargazers)
![Vue](https://img.shields.io/badge/Vue-3-42b883)
![React](https://img.shields.io/badge/React-18-087ea4)
![Wujie](https://img.shields.io/badge/Wujie-Microfrontend-465cce)
![TypeScript](https://img.shields.io/badge/TypeScript-Vite-3178c6)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ed)

[在线体验](https://app.wangjingtao.fun/) · [快速启动](#快速启动) · [后端仓库](https://github.com/wjt162286793/fastapi_server) · [开发与部署](docs/development.md) · [反馈问题](https://github.com/wjt162286793/integration_project/issues)

</div>

## 先看效果

| 体验入口 | 共享测试账号 | 测试密码 |
| --- | --- | --- |
| [打开集成平台](https://app.wangjingtao.fun/) | `admin` | `admin123` |

> 仅供技术演示。多人共用同一身份，操作可能互相影响。请勿上传个人文件、提交密钥或填写真实交易信息。自建环境需先注册，线上账号不随代码分发。

从控制台进入 **大数据系统 → 工作台**，侧栏切换到「大文件上传」。再点「返回控制台」进入 **交易所 → 市场**，观察主导航如何随子应用变化。下图取自本地 Docker 环境。

[![Vue 主应用内嵌 React 数据工作台，保留顶部导航和子应用侧栏](docs/images/workbench.png)](https://data.wangjingtao.fun/)

| [统一控制台](https://app.wangjingtao.fun/) | [模拟交易行情](https://trade.wangjingtao.fun/) |
| --- | --- |
| ![四个子应用入口](docs/images/console.png) | ![交易所市场与自选列表](docs/images/trade.png) |

## 体验带记忆的 AI 助手

[打开 AI 工作台](https://ai.wangjingtao.fun/) 或从控制台进入 AI 系统。选择「大文件分片上传中断怎么办？」，展开参考资料核对原文。刷新后可从侧栏继续已保存的对话。

| 功能 | 如何验证 |
| --- | --- |
| 历史会话 | 新建、切换或删除对话。使用相同账号、浏览器和站点，刷新后恢复最近完成的会话 |
| DeepSeek 多轮对话 | 配置模型后关闭知识库，追问「刚才提到的超时时间是多少？」。模型输入最多使用最近 8 轮、合计 12000 字符的历史 |
| 轻量 RAG | 开启项目知识库检索最多 3 个片段，查看来源和原文。未配置模型时提供原文摘录，不调用外部模型 |

[AI 模块说明与开发步骤](aisystem/README.md) · [会话存储、检索和部署](https://github.com/wjt162286793/fastapi_server/blob/master/docs/chat.md)

![AI 工作台的历史会话与项目资料](docs/images/ai-chat.png)

[查看 Vue 流式对话实现](aisystem/src/pages/chatCom.vue)

## 这个项目能学到什么

- **混合技术栈怎样共享登录？** [宿主注册应用](main/src/app-config.ts)，通过 [Wujie 通信](shared/ui-runtime.ts) 传递主题、语言和会话能力。[认证模块](shared/auth-runtime.ts) 在独立运行时读取本站会话。直接打开另一个域名可能需要重新登录。
- **同一个页面如何兼容两种访问路径？** 对照 [请求前缀](shared/api-runtime.ts)、[宿主代理](main/vite.config.ts) 和 [Nginx 配置](docker/default.conf)，追踪请求如何到达 FastAPI。
- **网络中断后如何继续上传？** [上传页面](bigdata/src/views/fileMode/index.tsx) 记录已确认的分片，[传输层](bigdata/src/views/fileMode/transport.ts) 处理超时、取消和有限重试。保留当前页面即可继续，刷新页面会丢失本次进度。

## 应用地图

| 应用与源码 | 单独体验 | 开发 / Docker 端口 | 主要功能 |
| --- | --- | --- | --- |
| [main](main/) | [集成平台](https://app.wangjingtao.fun/) | 9000 / 9100 | 登录、控制台、主题与导航 |
| [exchange](exchange/) | [交易所](https://trade.wangjingtao.fun/) | 9001 / 9101 | 行情、自选、模拟订单，无真实支付 |
| [admin](admin/) | [运维管理](https://ops.wangjingtao.fun/) | 9002 / 9102 | 流水线演示、表单设计，不执行真实部署 |
| [bigdata](bigdata/) | [大数据系统](https://data.wangjingtao.fun/) | 9003 / 9103 | 图表、资产、模型、文件上传 |
| [aisystem](aisystem/) | [AI 对话](https://ai.wangjingtao.fun/) | 9004 / 9104 | DeepSeek 多轮对话、知识库原文检索和历史会话 |

## 快速启动

Windows PowerShell 下安装 Git 和 Docker Desktop，切换到 Linux 容器。两个仓库需要放在同一父目录，首次构建需要联网。

```powershell
git clone https://github.com/wjt162286793/integration_project.git
git clone https://github.com/wjt162286793/fastapi_server.git
cd integration_project
.\start-docker.ps1
```

打开 [本地控制台](http://localhost:9100/)，首次使用点「立即注册」。[本地 API 文档](http://127.0.0.1:8151/docs) 可查看请求结构。如遇启动失败，在前端根目录运行 `docker compose ps` 和 `docker compose logs --tail 80 api web`。

### 修改代码

先按[后端安装步骤](https://github.com/wjt162286793/fastapi_server#快速启动)准备 Python 虚拟环境、MySQL 和配置文件。在前端根目录使用 Node.js 22 和 npm 执行以下命令。

```powershell
foreach ($app in 'main','exchange','admin','bigdata','aisystem') {
    npm.cmd --prefix $app ci
    if ($LASTEXITCODE -ne 0) { throw "安装失败 $app" }
}
.\start-local.ps1
```

本地开发入口为 [localhost:9000](http://localhost:9000/)。只改一个应用时，可以在该应用目录执行 `npm run dev`，后端另行启动。

| 任务 | 操作 |
| --- | --- |
| 检查单个应用 | 在应用目录运行 `npm run typecheck` 和 `npm run build` |
| 验证分片上传 | 在 bigdata 目录运行 `node --experimental-strip-types --test tests/upload.test.mjs`（Node 22.16） |
| 验证压缩文件 | 五个应用构建完成后在前端根目录运行 `node shared/verify-build.mjs` |
| 部署和排错 | [Docker 维护](docker/README.md) · [多域名代理、加密登录与静态文件](docs/development.md) |

部署时复制完整的 `dist/`。图片、字体和原始 JS/CSS 都要保留，入口 HTML 应重新验证缓存。远程登录请使用 HTTPS。

## 参与改进

欢迎提交 [Issue](https://github.com/wjt162286793/integration_project/issues)。请注明独立运行或嵌入模式、访问路径、复现步骤和预期结果。截图请遮住令牌、Cookie 和个人信息。

## Internationalization

The frontend supports Simplified Chinese and English across the host and its child applications. Locale preferences are synchronized with Wujie and sent to the API through `Accept-Language`. See the [internationalization guide](docs/internationalization.md) for the dictionary workflow, content boundaries, and validation commands.
