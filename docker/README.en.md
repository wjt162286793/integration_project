# Docker Deployment and Maintenance
> Docker 部署与维护

For Linux-container mode in Docker Desktop. Place `integration_project` and `fastapi_server` under the same parent directory. Run all commands below from `integration_project`. The Compose project name is `integration-platform`.
> 本说明适用于 Docker Desktop 的 Linux 容器模式。将 `integration_project` 和 `fastapi_server` 放在同一父目录下。以下命令均在 `integration_project` 中运行。Compose 项目名为 `integration-platform`。

## Quick Start on Windows
> Windows 快速启动

Images have already been built locally. For routine startup:
> 本机已生成镜像，日常启动时运行：

~~~powershell
.\start-docker.ps1 -NoBuild
~~~

After changing code, run this on a machine with Node.js 22 and npm:
> 修改代码后，在安装了 Node.js 22 和 npm 的本机运行：

~~~powershell
.\start-docker.ps1 -LocalAssets
~~~

This mode uses the existing `node_modules` directories in each app and runs `npm ci` when dependencies are missing. If a lockfile changes, run `npm ci` in the corresponding app first. The script rebuilds all five applications, verifies compressed assets, then packages Nginx and the backend. If the network is available, run `.\start-docker.ps1` to build with Node inside containers; Node and Python do not need to be installed on the host. Pulling images and installing npm and Python dependencies requires an internet connection the first time.
> 此模式使用各应用目录中现有的 `node_modules`，并在依赖缺失时执行 `npm ci`。锁文件发生变化后，先在相应应用目录执行 `npm ci`。脚本会重新构建五个应用、校验压缩资源，再打包 Nginx 和后端。如果网络畅通，运行 `.\start-docker.ps1` 即可在容器内使用 Node 构建，宿主机无需安装 Node 或 Python。首次拉取镜像以及安装 npm、Python 依赖需要网络。

The script generates random secrets only when `.env` is missing and no project data volume exists. If a data volume already exists, restore the original `.env` from backup. To initialize configuration only, run `.\start-docker.ps1 -InitOnly`. You can use Docker Compose commands directly afterward.
> 只有在 `.env` 不存在且项目数据卷也不存在时，脚本才会生成随机密钥。如果数据卷已经存在，请从备份恢复原 `.env`。只初始化配置时运行 `.\start-docker.ps1 -InitOnly`。此后可直接使用 Docker Compose 命令。

## Entry Points and Data
> 入口与数据

| Site / 站点 | Local URL / 本机访问 |
| --- | --- |
| Unified sign-in and console<br>统一登录和控制台 | http://localhost:9100/ |
| Exchange, DevOps, Big Data, and AI<br>交易、运维、大数据和 AI | Ports 9101, 9102, 9103, and 9104 on localhost, respectively<br>分别使用 localhost 的 9101、9102、9103、9104 端口 |
| FastAPI docs<br>FastAPI 文档 | http://127.0.0.1:8151/docs |

Register through the unified entry point on first use. Containers use isolated MySQL, Redis, and file volumes; they do not automatically import development accounts, orders, uploads, or AI keys. The original development environment can still be started with `start-local.ps1`. DevOps demo data resets when the backend process restarts.
> 首次访问时在统一入口注册。容器使用独立的 MySQL、Redis 和文件卷，不会自动导入原开发环境的账号、订单、上传文件或 AI 密钥。原开发环境仍可通过 `start-local.ps1` 启动。后端进程重启后，DevOps 演示数据会复位。

- **web** uses Nginx to serve five frontend builds and handle SPA fallbacks, host cross-origin access, static Gzip, chunked uploads, SSE, and WebSocket proxying. The gateway limits a single request to 12 MiB; the frontend default chunk size is 5 MiB. The host reads its port base from `data-app-base` in the entry HTML. If you change ports, update the gateway, entry marker, CORS settings, and Compose ports together.<br>**web** 使用 Nginx 托管五份前端构建产物，并处理 SPA 路由回退、宿主跨域、静态 Gzip、分片上传、SSE 和 WebSocket 转发。网关单次请求限制为 12 MiB；前端默认分片大小为 5 MiB。主应用从入口 HTML 的 `data-app-base` 读取端口基数。修改端口时，需同步调整网关、入口标记、CORS 设置和 Compose 端口。
- **api** runs as a non-root user, executes `python -m app.migrate`, and starts a single Uvicorn process. Files are stored in the `uploads` volume. During a build, offline Linux Python 3.13 packages may be read from the sibling backend `wheelhouse` directory. This machine has x86_64 packages, which Git does not track. For another platform, use packages for that architecture, or keep `README.md` and remove all `.whl` files to restore online installation.<br>**api** 使用非 root 用户运行，先执行 `python -m app.migrate`，再启动单进程 Uvicorn。文件保存在 `uploads` 卷。构建时可从同级后端的 `wheelhouse` 目录读取 Linux Python 3.13 离线包。本机备有 x86_64 包，这些二进制文件不由 Git 跟踪。其他平台请使用相应架构的包，或保留 `README.md` 并移除全部 `.whl` 文件，以恢复在线安装。
- **db** uses MySQL 8.4, and **cache** uses Redis 7.4. Both services are available only on the container network and use the `database` and `cache` data volumes. Ports bind to the local loopback address and are not exposed to the LAN or public internet.<br>**db** 使用 MySQL 8.4，**cache** 使用 Redis 7.4。两个服务仅在容器网络内提供服务，分别使用 `database` 和 `cache` 数据卷。端口绑定到本机回环地址，不对局域网或公网开放。
- To enable AI chat, add `DOCKER_AI_API_KEY` and optionally `DOCKER_AI_BASE_URL` and `DOCKER_AI_MODEL` to `integration_project/.env`, then run `docker compose up -d --no-build --wait`. Do not commit or share `.env`. Multiple replicas, external TLS, domains, and a standalone Tus service require additional configuration.<br>如需启用 AI 对话，在 `integration_project/.env` 中增加 `DOCKER_AI_API_KEY`，并可选配置 `DOCKER_AI_BASE_URL` 和 `DOCKER_AI_MODEL`，然后运行 `docker compose up -d --no-build --wait`。不要提交或分享 `.env`。多副本、外部 TLS、域名和独立 Tus 服务需要另行配置。

## Routine Operations
> 日常操作

~~~powershell
docker compose ps
docker compose logs --tail 80 api web
docker compose stop
docker compose up -d --no-build --wait
~~~

All four services should show `healthy`. If the frontend returns 502 on first startup, check the status of `api`, `db`, and `cache`, then review migration logs. Validate configuration with `docker compose config --quiet` to avoid printing secrets.
> 四个服务均应显示 `healthy`。首次启动时如果前端提示 502，先检查 `api`、`db` 和 `cache` 的状态，再查看迁移日志。使用 `docker compose config --quiet` 校验配置，避免输出密钥。

Before an upgrade, back up `.env`, the database, and the `uploads` volume outside the repository. A regular `docker compose down` preserves named volumes. Do not use `down -v` for routine cleanup; it deletes project data volumes. Editing `.env` does not automatically change the password in an existing MySQL data volume.
> 升级前，在仓库之外备份 `.env`、数据库和 `uploads` 文件卷。普通的 `docker compose down` 会保留命名卷。日常清理不要使用 `down -v`，该选项会删除项目数据卷。修改 `.env` 不会自动更改现有 MySQL 数据卷中的密码。

## Deploy with Docker Only
> 仅使用 Docker 部署

If PowerShell is unavailable, create a private `.env` in the `integration_project` root on Linux. The commands below are for a new deployment with no existing volumes.
> 如果没有 PowerShell，可在 Linux 的 `integration_project` 根目录创建私有 `.env`。以下命令仅适用于没有旧数据卷的全新部署。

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

Local verification covered host-built frontend assets, a container-built backend, Nginx, sign-in and navigation across all four child apps, WebSocket connections, native chunked uploads, and downloads after restart. Linux dependency installation plans were checked with container `npm ci` for all five lockfiles; a full online installation and build have not yet been completed.
> 本机已验证宿主机构建的前端产物、容器构建的后端、Nginx、四个子应用的登录与切换、WebSocket 连接、原生分片上传以及重启后的下载。已针对五份锁文件检查容器内 `npm ci` 的 Linux 依赖安装计划，但尚未完成全量在线安装和构建。
