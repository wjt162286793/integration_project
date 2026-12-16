# Docker 部署与维护

适用于本机 Docker Desktop 的 Linux 容器模式。将 integration_project 和 fastapi_server 放在同一父目录。以下命令均在 integration_project 中运行。Compose 项目名为 integration-platform。

## Windows 快速启动

已在本机生成镜像，平时运行

~~~powershell
.\start-docker.ps1 -NoBuild
~~~

修改代码后，在有 Node.js 22 和 npm 的本机运行

~~~powershell
.\start-docker.ps1 -LocalAssets
~~~

这个模式使用各应用目录已有的 node_modules，缺失时执行 npm ci。锁文件变化后先在相应目录执行 npm ci。脚本重新构建五个应用，校验压缩资源，再打包 Nginx 与后端。若网络畅通，直接运行 .\start-docker.ps1 可使用容器内 Node 构建，无需在宿主安装 Node 或 Python。首次拉取镜像、安装 npm 和 Python 依赖需要网络。

脚本只在缺少 .env 且没有项目数据卷时生成随机密钥。已有数据卷时请从备份恢复原 .env。仅初始化配置可使用 .\start-docker.ps1 -InitOnly。后续可直接使用 docker compose 命令。

## 入口与数据

| 站点 | 本机访问 |
|---|---|
| 统一登录和控制台 | http://localhost:9100/ |
| 交易、运维、大数据、AI | 分别使用 localhost 的 9101、9102、9103、9104 |
| FastAPI 文档 | http://127.0.0.1:8151/docs |

首次访问在统一入口注册。容器使用独立的 MySQL、Redis 和文件卷，不会自动导入原开发环境的账号、订单、上传文件或 AI 密钥。原开发环境仍可使用 start-local.ps1 启动。DevOps 演示数据仍随后端进程重启复位。

- web 使用 Nginx 托管五份前端产物，处理 SPA 路由回退、宿主跨域、静态 Gzip、文件分片、SSE 与 WebSocket 转发。网关单次请求限制为 12 MiB，前端默认分片为 5 MiB。主应用从入口 HTML 的 data-app-base 读取端口基数。修改端口需同步调整网关、入口标记、跨域设置和 Compose 端口。
- api 使用非 root 用户，先执行 python -m app.migrate，再运行单进程 Uvicorn。文件存储在 uploads 卷。构建时可使用同级后端 wheelhouse 目录中的 Linux Python 3.13 离线包。当前机器备有 x86_64 包，Git 不跟踪这些二进制文件。使用其他平台时请使用相应架构的包，或保留 README.md 并移出全部 .whl 以恢复在线安装。
- db 使用 MySQL 8.4，cache 使用 Redis 7.4。两个服务均只在容器网络内提供服务，分别使用 database 和 cache 数据卷。端口绑定本机回环地址，未对局域网和公网开放。
- 如需 AI 对话，在 integration_project/.env 增加 DOCKER_AI_API_KEY，可选 DOCKER_AI_BASE_URL 和 DOCKER_AI_MODEL，随后运行 docker compose up -d --no-build --wait。请勿提交或分享 .env。多副本、外部 TLS、域名和独立 Tus 服务需要另行配置。

## 日常操作

~~~powershell
docker compose ps
docker compose logs --tail 80 api web
docker compose stop
docker compose up -d --no-build --wait
~~~

查看状态时四个服务均应显示 healthy。若首次启动前端提示 502，先查看 api、db 和 cache 的状态，再检查迁移日志。使用 docker compose config --quiet 校验配置，避免输出配置中的密钥。

升级前备份 .env、数据库和 uploads 文件卷，备份应保存在仓库外。普通 docker compose down 会保留命名卷。不要使用带 -v 的 down 清理日常环境，该选项会删除项目数据卷。现有 MySQL 数据卷的密码不会随 .env 编辑自动更改。

## 纯 Docker 部署

无需 PowerShell 时，可在 Linux 的 integration_project 根目录准备私有 .env。下列命令只适用于没有旧卷的全新部署。

~~~sh
umask 077
(
  set -eC
  test -z "$(docker volume ls -q --filter label=com.docker.compose.project=integration-platform)"
  for key in DB_ROOT_SECRET DB_APP_SECRET CACHE_SECRET LEGACY_SECRET JWT_SECRET
  do
    secret=$(openssl rand -hex 32)
    printf '%s=%s\n' "$key" "$secret"
  done > .env
) && docker compose up -d --build --wait
~~~

本机已验证宿主构建前端产物、容器构建后端、Nginx 服务、四个子应用登录切换、WebSocket 连接、原生分片上传与重启后下载。容器内 npm ci 已针对五份锁文件完成 Linux 安装计划检查，尚未完成全量在线安装和构建。
