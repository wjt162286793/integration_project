# 一套代码，两台宝塔服务器自动部署

前端 integration_project 的 main 分支发布 web，后端 fastapi_server 的 master 分支发布 api。两个仓库各有 .github/workflows/publish.yml。只在 push 到上述分支或从该分支手动运行时执行。没有设置 DEPLOY_REGIONS 时只测试和构建，不连接服务器。提交到本地后还必须 push。

## 一次性接入顺序

1. 先提交下面列出的文件。到 GitHub Actions 查看 Publish web、Publish api，先让两个 build 成功。无需设置任何部署密钥即可验证构建。
2. 准备服务器。推荐先开弗吉尼亚验证，再开北京。新服务器需要 Linux amd64、Docker Engine、支持 up --wait 的 Docker Compose v2、Python 3.9+、OpenSSH、Nginx。运行端需能通过 SSH 到达服务器。此实现要求允许 root 用受限公钥登录。若策略禁止，请不要为此开放密码登录，应改用专用部署账号或隔离运行器。
3. 各服务器运行一次安装脚本。每个仓库在两个 GitHub Environment 分别保存独立的部署密钥。不要把私钥、宝塔密码、业务 .env 或 DeepSeek 密钥提交到 Git。
4. 在两个仓库各自配置 DEPLOY_REGIONS。新增区域后进入 Actions，分别手工执行一次 Publish api 和 Publish web。首次部署到新机时，前一个会显示 STAGED，后一个才启动整套服务。后续推送只升级对应的服务。

### 只提交本次部署改动

在本机两个仓库的父目录执行。先看 git status，若正在并行修改同一文件，先协调再提交。下方使用 --only，避免提交其他已暂存的工作。admin/src/pages/logs/index.vue 是原有页面，此前被名为 logs 的忽略规则排除，必须随本次提交。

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

## 一、本地生成密钥与安装包

从 integration_project 根目录用 PowerShell 运行。脚本调用 Windows OpenSSH，创建四对独立的 Ed25519 密钥。已有同名私钥会保留。私钥不设交互式口令，存放在当前用户的 .ssh 下，确保只有自己可读。

```powershell
.\deploy\prepare.ps1 -Region virginia
.\deploy\prepare.ps1 -Region beijing
```

| 本机目录 | 用法 |
| --- | --- |
| `/.ssh/integration-ci/virginia/upload/ | 仅将本目录中的文件上传到弗吉尼亚 /root/bt-setup/ |
| `/.ssh/integration-ci/beijing/upload/ | 仅将本目录中的文件上传到北京 /root/bt-setup/ |
| 对应区域目录里的 web 和 api | 这是两个私钥文件，只用于填写各仓库对应区域的 DEPLOY_KEY |

upload 中只有两个 .pub 公钥、接收脚本、安装脚本和新机编排模板。不要上传上级目录。请使用 SSH/SFTP 或已启用 HTTPS 的管理通道。

## 二、北京，接入已有 V5

先备份编排、环境变量、密钥卷、数据库和用户上传。宝塔终端用以下命令确定当前项目名和实际编排文件。若返回多份文件，请先人工核对，本脚本只接管单一编排文件。

```bash
docker inspect integrationbt-web-1 --format '{{index .Config.Labels "com.docker.compose.project"}}'
docker inspect integrationbt-web-1 --format '{{index .Config.Labels "com.docker.compose.project.config_files"}}'
```

确认原编排使用 V5 风格的 web、api 两个服务及其独立的 image 行，镜像名以 bt-integration-web: 和 bt-integration-api: 开头。脚本不会覆盖原有配置。将下方路径替换为上一步的真实文件路径，项目名若不同也要替换。

```bash
cd /root/bt-setup
python3 install.py /实际目录/docker-compose.yml --project integrationbt --web-key web.pub --api-key api.pub
```

安装过程校验两个容器的健康状态与镜像 ID。已上线北京机器不要传 --new，不要用弗吉尼亚的模板替换北京编排。检查宝塔是否管理同一份文件；若面板还显示旧内容，先刷新或重新打开文件，避免将旧编辑器内容保存回去。

## 三、弗吉尼亚，首次部署

在没有同名编排或旧卷的新机执行。若已手动部署，直接参考北京的接入方式。先在服务器准备 mysql:8.4、redis:7.4-alpine、python:3.13-slim（可以预先导入），Docker 也可在首次创建时拉取。2 GB 内存适合先小流量试运行，留意 docker stats、剩余磁盘和 OOM 记录。

```bash
cd /root/bt-setup
install -d -m 700 /opt/integrationbt
test ! -e /opt/integrationbt/docker-compose.yml && install -m 600 virginia.yml /opt/integrationbt/docker-compose.yml
python3 install.py /opt/integrationbt/docker-compose.yml --project integrationbt --new --web-key web.pub --api-key api.pub
```

两项应用镜像初始标记为 pending。脚本在两份镜像到达后才启动 Compose。不要对 pending 手动执行 up。默认采用服务器独立的新数据库、密钥卷及上传卷，首次登录自行注册。启用模型时在该服务器的 /opt/integrationbt/.env 配置 AI_API_KEY、AI_BASE_URL、AI_MODEL，限制文件权限，不在 CI 传递业务密钥。

新机由 Docker Compose 创建容器，可以在宝塔 Docker 的容器列表管理。宝塔自有“容器编排”列表是否自动收录取决于面板版本。若要通过面板接管，请使用同一项目名和文件路径，不要新建第二套同名服务。

## 四、域名与网关

| 服务 | 北京 | 弗吉尼亚 |
| --- | --- | --- |
| 宿主 | app.wangjingtao.fun | en.wangjingtao.fun |
| 交易 | trade.wangjingtao.fun | en-trade.wangjingtao.fun |
| 数据 | data.wangjingtao.fun | en-data.wangjingtao.fun |
| AI | ai.wangjingtao.fun | en-ai.wangjingtao.fun |
| 运维 | ops.wangjingtao.fun | en-ops.wangjingtao.fun |

北京原 DNS、反向代理和证书正常就保留。在 DNSPod 新增右列五个 A 记录到 43.166.238.172。在弗吉尼亚宝塔网站添加反向代理，五个域名绑定到同一个站点，目标 http://127.0.0.1:19100，发送域名保留 $http_host，保留 Authorization 和 X-Chat-Space，支持 WebSocket，关闭 SSE 缓冲，申请覆盖这五个域名的 HTTPS 证书。公网业务只需 80、443，另为部署保留受控 SSH 通道。不要向公网开放 MySQL、Redis、Docker API 或回环应用端口。

前端以访问的宿主域名选择子站。CI 的 Docker 构建不复制本地 .env。语言由已有国际化逻辑决定，本次只负责站点地址。北京和美国各自的 API 只应允许本地宿主的来源，模板已配置 en 域名。

## 五、配置 GitHub

在**两个仓库分别**打开 Settings → Environments，建立 beijing、virginia。配置可发布分支为前端 main 或后端 master，建议对默认分支和 .github/workflows 启用代码审查。发布权限相当于对生产环境的高权限，请只授予可信维护者。

每个 Environment 的 Secrets 配置下表。只在 Environment 下保存私钥，避免跨区域误用。

| 名称 | 北京 | 弗吉尼亚 |
| --- | --- | --- |
| DEPLOY_HOST | 82.157.193.128 | 43.166.238.172 |
| DEPLOY_PORT | 实际 SSH 端口，默认 22 | 实际 SSH 端口，默认 22 |
| DEPLOY_KEY | beijing 下对应仓库的完整私钥 | virginia 下对应仓库的完整私钥 |
| DEPLOY_KNOWN_HOSTS | 北京主机公钥行 | 弗吉尼亚主机公钥行 |

前端仓库选 web 私钥，后端选 api。私钥包含 BEGIN 和 END 两行。SSH 端口与宝塔面板端口无关。主机公钥通过可信服务器控制台核对安装脚本末尾输出或 /etc/ssh/ssh_host_ed25519_key.pub。以下是格式示意，请替换为实际公钥，不能使用 web.pub 或 api.pub 代替。

```text
43.166.238.172 ssh-ed25519 服务器主机公钥的Base64部分
```

非 22 端口将开头换成 [43.166.238.172]:实际端口。不要关闭主机校验。GitHub 托管运行器需要能连接 SSH；如果云防火墙只允许你的家庭 IP，请优先使用可控固定出口的运行器，不要把面板开放给所有人。

再到两个仓库各自的 Settings → Secrets and variables → Actions → Variables，添加 **Repository variable**，名称 DEPLOY_REGIONS。值是 JSON 数组，按以下顺序切换。

| 值 | 效果 |
| --- | --- |
| 未设置或 [] | 只构建，禁用后续自动部署 |
| ["virginia"] | 先试海外环境 |
| ["beijing"] | 只发北京 |
| ["beijing","virginia"] | 同一份镜像分别发到两台，任一失败不取消另一台 |

变量变化不会自动触发。首次两仓库各执行一次 Actions → Publish api / Publish web → Run workflow。第一次看到 STAGED 表明等待另一仓库，最终以 HEALTHY 和实际网站验收为准。以后向对应分支推送即可。两个仓库不会原子发布，涉及不兼容接口时先发布向后兼容的 API，再发布 Web。

## 六、检查和回退

```bash
docker ps --filter name=integrationbt --format '{{.Names}} {{.Image}} {{.Status}}'
curl -fsS -H 'Host: en.wangjingtao.fun' http://127.0.0.1:19100/release.json
curl -fsS http://127.0.0.1:19100/mainapi/auth/public-key >/dev/null
```

北京的 Host 改成 app.wangjingtao.fun。访问 https://en.wangjingtao.fun/release.json 或 https://app.wangjingtao.fun/release.json 应看到对应前端提交 SHA。再测登录、子应用、AI 历史、静态图片和上传。内层健康检查无法证明公网 DNS、TLS 和外层代理已配置正确。

服务器锁串行执行导入与更新。已运行的环境只更新本次服务，启动或健康检查失败会尝试恢复原 image 行并重建旧服务。首次安装没有可回退版本。健康但有业务问题时先暂停后续部署，在目标服务器按需回退单个服务。

```bash
python3 -I /usr/local/sbin/bt-release.py rollback web
python3 -I /usr/local/sbin/bt-release.py rollback api
```

回退只恢复镜像，不能撤销数据库迁移。需保留上一版镜像。不要在发布期间同时用面板修改编排。定期检查 docker system df，按需要清理已确认不用的旧标签，不自动清理卷。若服务器磁盘剩余不足 1 GiB，脚本会拒绝暂存新包。

## 维护边界

- 接收端写入 /var/lib/integration-release/config.json 和 previous-web、previous-api。每台主机只配置一个项目。安装脚本只追加两条带 restrict 和强制命令的授权，不启用普通 SSH shell。服务器必须信任发布的镜像及维护者，受限命令不能使不可信镜像安全。
- 要停止访问，先将两个仓库 DEPLOY_REGIONS 设为 []，取消待执行任务，再由管理员按公钥指纹移除 /root/.ssh/authorized_keys 中对应的 integration-web、integration-api 条目。不要删除其他管理密钥。
- GitHub Actions 归档仅保留两天。公开仓库按公开镜像处理，不得把私有配置加入 Docker 构建上下文。服务器脚本升级需人工审核安装，不会被应用日常发布替换。
- 参考 [GitHub Actions 工作流语法](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax-for-github-actions) 与 [GitHub 部署环境](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments)。
