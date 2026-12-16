# AI 工作台

在 [独立站](https://ai.wangjingtao.fun/) 或 [主应用](https://app.wangjingtao.fun/) 的 AI 系统中体验。工作台基于 Vue 3、TypeScript 与 Vite，使用 Fetch 接收 FastAPI 的 SSE 响应。

![会话列表与原文引用](../docs/images/ai-chat.png)

## 三步体验

1. 选择「大文件分片上传中断怎么办？」。点击回答下的「参考资料」，核对原文标题、片段编号和内容。
2. 刷新页面，打开刚才的对话。配置 DeepSeek 后，关闭知识库并追问「刚才提到的超时时间是多少？」，检查历史是否生效。
3. 选择「新建对话」测试上下文隔离。删除会话会一并删除所有问答。

| 页面提示 | 实际行为 |
| --- | --- |
| 本地检索 | 服务端未配置模型密钥。只展示资料摘录，检索不到时会提示换个问题 |
| 模型名称 | 后端配置了模型，支持流式生成。能否正常调用还取决于密钥、模型权限和网络 |
| 已保存 N 轮 | 已收到数据库提交后的 end 事件。中止或断网时重新打开会话确认最终状态 |

## 开发

在此前端仓库的 aisystem 目录执行 `npm ci` 和 `npm run dev`。默认访问 [localhost:9004](http://localhost:9004/)，联调前按[后端说明](https://github.com/wjt162286793/fastapi_server/blob/master/docs/chat.md)准备数据库和 API。使用完整 Docker Compose 时访问 [localhost:9104](http://localhost:9104/)，详见[部署说明](../docker/README.md)。

- [聊天页](src/pages/chatCom.vue)负责历史列表、资料开关、事件分帧、停止生成和 Markdown 渲染。消息按每页 30 轮加载，会话列表按每页 30 条加载。
- [接口前缀](../shared/api-runtime.ts)在独立站使用 `/aisystemApi`，嵌入时使用 `/aisystem-sub-api/aisystemApi`。网关去掉前缀后保留 `/aisys`。反向代理需保留 Authorization、X-Chat-Space 并关闭流式响应缓冲。
- MySQL 持久化成功的问答和引用。历史按账号及浏览器站点标识隔离。更换浏览器、清理站点数据或切换入口后可能看不到原记录。共享账号不适合敏感对话。
- 密钥只传给后端。标准 Compose 读取 `DOCKER_AI_API_KEY`，宝塔专用编排读取 `AI_API_KEY`。避免将密钥放进 VITE 变量。
