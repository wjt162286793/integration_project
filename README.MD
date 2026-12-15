## 项目介绍:

该项目是一个多技术栈构成的微前端项目,main为基座应用,其余都是子项目。

## 个人声明:

本项目不涉及任何具体的实际业务,仅用来技术展示和交流。

项目目前在不断更新阶段,不断新增技术栈和各类功能模块。

我个人有动力,也有信心把这个项目做下去。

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
