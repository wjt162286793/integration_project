# One Codebase, Automated Deployment to Two Baota Servers
> 一套代码，两台宝塔服务器自动部署

The `main` branch of the `integration_project` frontend repository publishes `web`; the `master` branch of the `fastapi_server` backend repository publishes `api`. Each repository has its own `.github/workflows/publish.yml`. Workflows run only when changes are pushed to those branches or when manually dispatched from them. If `DEPLOY_REGIONS` is not set, workflows test and build without connecting to a server. After committing locally, you must still push.
> 前端 `integration_project` 的 `main` 分支发布 `web`，后端 `fastapi_server` 的 `master` 分支发布 `api`。两个仓库各有自己的 `.github/workflows/publish.yml`。只有推送到上述分支或从对应分支手动运行时，工作流才会执行。未设置 `DEPLOY_REGIONS` 时只测试和构建，不连接服务器。本地提交后还必须推送。

## One-Time Setup
> 一次性接入顺序

1. Commit the files listed below. In GitHub Actions, open **Publish web** and **Publish api**, and confirm both builds succeed. No deployment secrets are needed to verify the builds.<br>先提交下方列出的文件。在 GitHub Actions 中查看 **Publish web** 和 **Publish api**，确认两个构建都成功。验证构建不需要配置部署密钥。
2. Prepare the servers. It is recommended to validate Virginia first, then Beijing. A new server needs Linux amd64, Docker Engine, Docker Compose v2 with `up --wait` support, Python 3.9 or later, OpenSSH, and Nginx. The runner must be able to reach the server over SSH. This implementation requires root login with a restricted public key. If policy prohibits that, do not enable password login for this purpose; use a dedicated deployment account or an isolated runner instead.<br>准备服务器。建议先验证弗吉尼亚，再处理北京。新服务器需要 Linux amd64、Docker Engine、支持 `up --wait` 的 Docker Compose v2、Python 3.9 或更高版本、OpenSSH 和 Nginx。运行器必须能够通过 SSH 访问服务器。当前实现要求使用受限公钥以 root 登录。如果策略不允许这样做，不要为此开启密码登录，应改用专用部署账号或隔离运行器。
3. Run the installation script once on each server. Store separate deployment keys for each repository in both GitHub Environments. Never commit private keys, Baota passwords, application `.env` files, or DeepSeek keys.<br>在每台服务器上运行一次安装脚本。在两个 GitHub Environment 中，分别为每个仓库保存独立的部署密钥。不要将私钥、宝塔密码、业务 `.env` 文件或 DeepSeek 密钥提交到 Git。
4. Configure `DEPLOY_REGIONS` in each repository. After adding a region, open Actions and manually run **Publish api** and **Publish web** once each. On a new server, the first workflow reports `STAGED`; the second starts the full stack. Later pushes update only the corresponding service.<br>在每个仓库中配置 `DEPLOY_REGIONS`。新增区域后，进入 Actions，分别手动运行一次 **Publish api** 和 **Publish web**。首次部署到新服务器时，第一个工作流会显示 `STAGED`，第二个才启动整套服务。之后的推送只更新对应服务。

## Commit Only the Deployment Changes
> 只提交本次部署改动

Run these commands from the shared parent directory of both local repositories. Check `git status` first. If the same files are being changed in parallel, coordinate before committing. The commands use `--only` to avoid including other staged work. `admin/src/pages/logs/index.vue` is an existing page that was excluded by an ignore rule named `logs`; it must be included in this deployment change.
> 在两个本地仓库的共同父目录运行以下命令。先检查 `git status`。如果有人正在并行修改相同文件，请先协调再提交。命令使用 `--only`，避免包含其他已暂存内容。`admin/src/pages/logs/index.vue` 是已有页面，之前被名为 `logs` 的忽略规则排除；本次部署变更必须将它纳入。

```powershell
$files = @('.github/workflows/publish.yml','Dockerfile','docker/default.conf','main/src/app-config.ts','admin/.gitignore','admin/src/pages/logs/index.vue','deploy')
git -C integration_project add -- $files
git -C integration_project diff --cached --stat -- $files
git -C integration_project commit --only -m "Build and deploy web to independent regions" -- $files
git -C integration_project push origin main
git -C fastapi_server add -- .github/workflows/publish.yml
git -C fastapi_server commit --only -m "Build and deploy API to independent regions" -- .github/workflows/publish.yml
git -C fastapi_server push origin master
```

## 1. Generate Keys and Prepare Installation Packages
> 1. 生成密钥与安装包

Run these commands in PowerShell from the `integration_project` root. The script uses Windows OpenSSH to create four independent Ed25519 key pairs. Existing private keys with the same names are kept. The private keys have no interactive passphrase and are stored under the current user's `.ssh` directory; ensure only that user can read them.
> 在 `integration_project` 根目录通过 PowerShell 运行以下命令。脚本调用 Windows OpenSSH 创建四对独立的 Ed25519 密钥。已有同名私钥会保留。私钥不设置交互式口令，保存在当前用户的 `.ssh` 目录中，请确保只有该用户可以读取。

```powershell
.\deploy\prepare.ps1 -Region virginia
.\deploy\prepare.ps1 -Region beijing
```

| Local directory / 本机目录 | Purpose / 用途 |
| --- | --- |
| `~/.ssh/integration-ci/virginia/upload/` | Upload only these files to `/root/bt-setup/` on the Virginia server.<br>仅将本目录中的文件上传到弗吉尼亚服务器的 `/root/bt-setup/`。 |
| `~/.ssh/integration-ci/beijing/upload/` | Upload only these files to `/root/bt-setup/` on the Beijing server.<br>仅将本目录中的文件上传到北京服务器的 `/root/bt-setup/`。 |
| `web` and `api` in each region directory<br>各区域目录中的 `web` 和 `api` | These are two private-key files, used only to configure the matching repository's `DEPLOY_KEY` for that region.<br>这是两个私钥文件，仅用于为相应区域配置匹配仓库的 `DEPLOY_KEY`。 |

The `upload` directory contains only two `.pub` public keys, a receiver script, an installation script, and a new-server Compose template. Do not upload its parent directory. Use SSH/SFTP or an enabled HTTPS management channel.
> `upload` 目录中仅包含两个 `.pub` 公钥、接收脚本、安装脚本和新服务器 Compose 模板。不要上传其上级目录。请使用 SSH/SFTP 或已启用 HTTPS 的管理通道。

## 2. Beijing - Integrate with Existing V5
> 2. 北京：接入现有 V5

Back up the Compose file, environment variables, key volumes, database, and user uploads first. In the Baota terminal, use these commands to identify the current project name and actual Compose file. If multiple files are returned, verify them manually; the script takes over only a single Compose file.
> 先备份 Compose 文件、环境变量、密钥卷、数据库和用户上传文件。在宝塔终端运行以下命令，确认当前项目名和实际 Compose 文件。如果返回多个文件，请先人工核对；脚本只接管单个 Compose 文件。

```bash
docker inspect integrationbt-web-1 --format '{{index .Config.Labels "com.docker.compose.project"}}'
docker inspect integrationbt-web-1 --format '{{index .Config.Labels "com.docker.compose.project.config_files"}}'
```

Confirm that the existing Compose file uses the V5-style `web` and `api` services and separate `image` lines. Image names should start with `bt-integration-web:` and `bt-integration-api:`. The script does not overwrite existing configuration. Replace the path below with the actual file path found above, and change the project name if necessary.
> 确认现有 Compose 文件使用 V5 风格的 `web` 和 `api` 服务，且分别配置 `image` 行。镜像名应以 `bt-integration-web:` 和 `bt-integration-api:` 开头。脚本不会覆盖原有配置。将下面的路径替换为上一步查到的实际文件路径；如项目名不同，也需一并替换。

```bash
cd /root/bt-setup
python3 install.py /actual/path/docker-compose.yml --project integrationbt --web-key web.pub --api-key api.pub
```

The installer validates both containers' health and image IDs. Do not pass `--new` for the existing Beijing server and do not replace its Compose file with the Virginia template. Check whether Baota is managing the same file. If the panel still shows old content, refresh or reopen the file before editing so that an old editor buffer is not saved over the current configuration.
> 安装程序会校验两个容器的健康状态和镜像 ID。北京现有服务器不要传入 `--new`，也不要用弗吉尼亚模板替换北京的 Compose 文件。确认宝塔管理的是同一份文件。如果面板仍显示旧内容，编辑前先刷新或重新打开文件，避免将旧编辑器内容保存并覆盖当前配置。

## 3. Virginia - First Deployment
> 3. 弗吉尼亚：首次部署

Run these commands on a new server with no Compose file or existing volumes with the same name. If the server has already been deployed manually, use the Beijing integration procedure instead. Prepare `mysql:8.4`, `redis:7.4-alpine`, and `python:3.13-slim` on the server first; these can be imported in advance. Docker can also pull images during initial setup. A 2 GB server is suitable for a low-traffic trial; monitor `docker stats`, available disk space, and OOM records.
> 在没有同名 Compose 文件或旧数据卷的新服务器上运行以下命令。如果服务器已经手动部署，请改用北京的接入流程。先在服务器准备 `mysql:8.4`、`redis:7.4-alpine` 和 `python:3.13-slim`，也可以提前导入。首次部署时 Docker 也可以拉取镜像。2 GB 内存适合低流量试运行，请关注 `docker stats`、剩余磁盘空间和 OOM 记录。

```bash
cd /root/bt-setup
install -d -m 700 /opt/integrationbt
test ! -e /opt/integrationbt/docker-compose.yml && install -m 600 virginia.yml /opt/integrationbt/docker-compose.yml
python3 install.py /opt/integrationbt/docker-compose.yml --project integrationbt --new --web-key web.pub --api-key api.pub
```

Both application images are initially marked `pending`. The script starts Compose only after both images have arrived. Do not run `up` manually while an image is pending. The new server uses its own database, key volume, and upload volume. Register a new account on first sign-in. To enable a model, set `AI_API_KEY`, `AI_BASE_URL`, and `AI_MODEL` in `/opt/integrationbt/.env` on that server, restrict file permissions, and do not pass application secrets through CI.
> 两个应用镜像初始状态均为 `pending`。只有两个镜像都到达后，脚本才会启动 Compose。镜像仍为 pending 时不要手动运行 `up`。新服务器使用独立的数据库、密钥卷和上传卷，首次登录时自行注册账号。启用模型时，在该服务器的 `/opt/integrationbt/.env` 中配置 `AI_API_KEY`、`AI_BASE_URL` 和 `AI_MODEL`，限制文件权限，并且不要通过 CI 传递业务密钥。

Docker Compose creates the new containers, which can be managed from the Baota Docker container list. Whether Baota's **Container Orchestration** list automatically includes them depends on the panel version. To let the panel manage them, use the same project name and file path; do not create a second set of services with the same name.
> Docker Compose 会创建新容器，可在宝塔 Docker 的容器列表中管理。宝塔的“容器编排”列表是否自动收录，取决于面板版本。若需通过面板接管，请使用相同的项目名和文件路径，不要再创建一套同名服务。

## 4. Domains and Gateway
> 4. 域名与网关

| Service / 服务 | Beijing / 北京 | Virginia / 弗吉尼亚 |
| --- | --- | --- |
| Host / 宿主 | `app.wangjingtao.fun` | `en.wangjingtao.fun` |
| Exchange / 交易 | `trade.wangjingtao.fun` | `en-trade.wangjingtao.fun` |
| Data / 数据 | `data.wangjingtao.fun` | `en-data.wangjingtao.fun` |
| AI | `ai.wangjingtao.fun` | `en-ai.wangjingtao.fun` |
| DevOps / 运维 | `ops.wangjingtao.fun` | `en-ops.wangjingtao.fun` |

Keep the existing Beijing DNS, reverse proxy, and certificates if they are working. In DNSPod, add the five Virginia A records pointing to `43.166.238.172`. In Baota on the Virginia server, configure a reverse proxy for all five domains to the same site, targeting `http://127.0.0.1:19100`. Preserve the host in the forwarded request using `$http_host`, preserve `Authorization` and `X-Chat-Space`, support WebSockets, disable SSE buffering, and issue an HTTPS certificate covering all five domains. Public application traffic needs only ports 80 and 443; keep a controlled SSH channel for deployment. Do not expose MySQL, Redis, the Docker API, or loopback application ports to the public internet.
> 如果北京现有 DNS、反向代理和证书工作正常，请保持不变。在 DNSPod 中新增五条指向 `43.166.238.172` 的弗吉尼亚 A 记录。在弗吉尼亚宝塔中，为五个域名配置同一个站点的反向代理，目标为 `http://127.0.0.1:19100`。使用 `$http_host` 保留转发请求中的主机名，保留 `Authorization` 和 `X-Chat-Space`，支持 WebSocket，关闭 SSE 缓冲，并申请覆盖五个域名的 HTTPS 证书。公网业务仅需开放 80 和 443 端口；部署需保留受控 SSH 通道。不要将 MySQL、Redis、Docker API 或回环应用端口暴露到公网。

The frontend selects child sites based on the host domain. CI Docker builds do not copy a local `.env`. The existing internationalization logic selects the locale; this deployment guide only configures site addresses. Each API should allow only origins from its local host; the template already includes the `en` domains.
> 前端根据访问的宿主域名选择子站。CI 的 Docker 构建不会复制本地 `.env`。语言由现有国际化逻辑决定，本手册只配置站点地址。每台服务器的 API 只应允许本机宿主来源；模板已包含 `en` 域名。

## 5. Configure GitHub
> 5. 配置 GitHub

In **Settings → Environments** in **each repository**, create `beijing` and `virginia`. Configure allowed deployment branches as frontend `main` or backend `master`. It is recommended to enable code review for the default branch and `.github/workflows`. Deployment permissions grant high-level access to production, so grant them only to trusted maintainers.
> 在**两个仓库各自**的 **Settings → Environments** 中创建 `beijing` 和 `virginia`。允许部署的分支配置为前端 `main` 或后端 `master`。建议对默认分支和 `.github/workflows` 启用代码审查。发布权限可以访问高权限生产环境，只授予可信维护者。

Configure the following secrets in each Environment. Store private keys only in the Environment to prevent accidental cross-region use.
> 在每个 Environment 中配置以下 secrets。私钥只保存在 Environment 中，避免误用于其他区域。

| Name / 名称 | Beijing / 北京 | Virginia / 弗吉尼亚 |
| --- | --- | --- |
| `DEPLOY_HOST` | `82.157.193.128` | `43.166.238.172` |
| `DEPLOY_PORT` | Actual SSH port, `22` by default<br>实际 SSH 端口，默认 `22` | Actual SSH port, `22` by default<br>实际 SSH 端口，默认 `22` |
| `DEPLOY_KEY` | Full private key for this repository under `beijing`<br>该仓库在 `beijing` 区域对应的完整私钥 | Full private key for this repository under `virginia`<br>该仓库在 `virginia` 区域对应的完整私钥 |
| `DEPLOY_KNOWN_HOSTS` | Beijing server host-key line<br>北京服务器的主机公钥行 | Virginia server host-key line<br>弗吉尼亚服务器的主机公钥行 |

Use the `web` private key in the frontend repository and the `api` private key in the backend repository. Include both `BEGIN` and `END` lines of the private key. The SSH port is unrelated to the Baota panel port. Verify the host key through a trusted server console using the install script's final output or `/etc/ssh/ssh_host_ed25519_key.pub`. The following is a format example only; replace it with the actual key. Do not use `web.pub` or `api.pub` as the server host key.
> 前端仓库使用 `web` 私钥，后端仓库使用 `api` 私钥。私钥内容需包含 `BEGIN` 和 `END` 两行。SSH 端口与宝塔面板端口无关。通过可信服务器控制台，使用安装脚本末尾输出或 `/etc/ssh/ssh_host_ed25519_key.pub` 核对主机公钥。以下仅为格式示意，需替换成实际公钥。不要用 `web.pub` 或 `api.pub` 代替服务器主机公钥。

```text
43.166.238.172 ssh-ed25519 BASE64_PART_OF_SERVER_HOST_KEY
```

For a port other than 22, change the prefix to `[43.166.238.172]:PORT`. Do not disable host verification. GitHub-hosted runners must be able to connect over SSH. If the cloud firewall allows only your home IP, prefer a controlled runner with a fixed outbound address; do not open the panel to everyone.
> 非 22 端口时，将开头改为 `[43.166.238.172]:PORT`。不要关闭主机校验。GitHub 托管运行器必须能通过 SSH 连接服务器。如果云防火墙只允许家庭 IP，优先使用具有固定出口的受控运行器，不要向所有人开放面板。

In each repository, open **Settings → Secrets and variables → Actions → Variables** and add a **Repository variable** named `DEPLOY_REGIONS`. Use a JSON array to control rollout order:
> 在两个仓库各自打开 **Settings → Secrets and variables → Actions → Variables**，添加名为 `DEPLOY_REGIONS` 的 **Repository variable**。使用 JSON 数组控制发布顺序：

| Value / 值 | Effect / 效果 |
| --- | --- |
| Unset or `[]`<br>未设置或 `[]` | Build only; disable subsequent automatic deployments.<br>只构建，禁用后续自动部署。 |
| `["virginia"]` | Trial the overseas environment first.<br>先验证海外环境。 |
| `["beijing"]` | Deploy only to Beijing.<br>只发布到北京。 |
| `["beijing","virginia"]` | Deploy the same image to both servers; a failure in one does not cancel the other.<br>将同一镜像发布到两台服务器；其中一台失败不会取消另一台。 |

Changing the variable does not trigger a workflow. For the first deployment, manually run **Actions → Publish api / Publish web → Run workflow** in both repositories. On the first run, `STAGED` means the workflow is waiting for the other repository. Confirm `HEALTHY` and verify the actual site before considering the release complete. Later pushes to the corresponding branch start deployment. The two repositories do not publish atomically. For incompatible API changes, deploy a backward-compatible API first, then deploy the web application.
> 修改变量不会自动触发工作流。首次部署时，在两个仓库分别手动运行 **Actions → Publish api / Publish web → Run workflow**。首次运行显示 `STAGED` 表示正在等待另一个仓库。以 `HEALTHY` 状态并通过实际网站验收作为完成标准。之后推送到对应分支即可触发部署。两个仓库不会原子发布。若 API 变更不兼容，先发布向后兼容的 API，再发布 Web。

## 6. Verify and Roll Back
> 6. 检查与回退

```bash
docker ps --filter name=integrationbt --format '{{.Names}} {{.Image}} {{.Status}}'
curl -fsS -H 'Host: en.wangjingtao.fun' http://127.0.0.1:19100/release.json
curl -fsS http://127.0.0.1:19100/mainapi/auth/public-key >/dev/null
```

For Beijing, change the `Host` to `app.wangjingtao.fun`. Open `https://en.wangjingtao.fun/release.json` or `https://app.wangjingtao.fun/release.json` and verify the frontend commit SHA. Then test sign-in, child applications, AI history, static images, and uploads. An internal health check cannot verify public DNS, TLS, or the outer proxy.
> 北京环境将 `Host` 改为 `app.wangjingtao.fun`。打开 `https://en.wangjingtao.fun/release.json` 或 `https://app.wangjingtao.fun/release.json`，核对前端提交 SHA。然后测试登录、子应用、AI 历史、静态图片和上传。内部健康检查无法验证公网 DNS、TLS 或外层代理。

The server serializes imports and updates with a lock. An existing environment updates only the requested service. If startup or health checks fail, the script attempts to restore the previous `image` line and recreate the old service. A first-time installation has no version to roll back to. If a release is healthy but has a business issue, pause further deployments and roll back only the affected service on the target server as needed.
> 服务器通过锁串行执行导入和更新。现有环境只更新指定服务。如果启动或健康检查失败，脚本会尝试恢复之前的 `image` 行并重建旧服务。首次安装没有可回退版本。如果发布状态健康但存在业务问题，应暂停后续部署，并按需只在目标服务器回退受影响的服务。

```bash
python3 -I /usr/local/sbin/bt-release.py rollback web
python3 -I /usr/local/sbin/bt-release.py rollback api
```

Rollback restores only the image; it cannot undo database migrations. Keep the previous image. Do not edit the Compose file in the panel during a release. Check `docker system df` regularly and remove old tags only after confirming they are no longer needed; volumes are not cleaned automatically. If less than 1 GiB of disk space remains, the script refuses to stage a new package.
> 回退只恢复镜像，不能撤销数据库迁移。请保留上一版镜像。发布期间不要通过面板修改 Compose 文件。定期检查 `docker system df`，确认旧标签不再需要后再删除；数据卷不会自动清理。剩余磁盘空间不足 1 GiB 时，脚本会拒绝暂存新包。

## Maintenance Boundaries
> 维护边界

- The receiver writes `/var/lib/integration-release/config.json`, `previous-web`, and `previous-api`. Only one project is configured per host. The installer appends two authorization entries with `restrict` and forced commands; it does not enable a regular SSH shell. The server must trust the released images and maintainers; restricted commands cannot make an untrusted image safe.<br>接收端写入 `/var/lib/integration-release/config.json`、`previous-web` 和 `previous-api`。每台主机只配置一个项目。安装脚本仅追加两条带 `restrict` 和强制命令的授权，不启用普通 SSH shell。服务器必须信任发布镜像和维护者；受限命令无法让不可信镜像变得安全。
- To stop access, set `DEPLOY_REGIONS` to `[]` in both repositories and cancel pending jobs. Then have an administrator remove only the matching `integration-web` and `integration-api` entries from `/root/.ssh/authorized_keys`, verifying public-key fingerprints first. Do not remove other administrative keys.<br>如需停止访问，在两个仓库都将 `DEPLOY_REGIONS` 设为 `[]` 并取消待执行任务。然后由管理员先核对公钥指纹，再从 `/root/.ssh/authorized_keys` 中只移除对应的 `integration-web` 和 `integration-api` 条目。不要删除其他管理密钥。
- GitHub Actions artifacts are retained for only two days. Treat public repositories as public images; never add private configuration to the Docker build context. Review server-script upgrades manually. Normal application releases do not replace those scripts.<br>GitHub Actions 产物只保留两天。公开仓库应按公开镜像处理；不要将私有配置加入 Docker 构建上下文。服务器脚本升级需人工审核，应用日常发布不会替换这些脚本。
- See [GitHub Actions workflow syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax-for-github-actions) and [GitHub deployment environments](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments).<br>参见 [GitHub Actions 工作流语法](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax-for-github-actions) 和 [GitHub 部署环境](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments)。
