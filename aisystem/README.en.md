# AI Workspace
> AI 工作台

Try the workspace on the [standalone site](https://ai.wangjingtao.fun/) or open the AI application from the [main application](https://app.wangjingtao.fun/). It is built with Vue 3, TypeScript, and Vite, and uses Fetch to receive Server-Sent Events (SSE) from FastAPI.
> 可在 [独立站](https://ai.wangjingtao.fun/) 体验，也可从[主应用](https://app.wangjingtao.fun/)进入 AI 系统。工作台基于 Vue 3、TypeScript 和 Vite 构建，并使用 Fetch 接收 FastAPI 的服务器发送事件（SSE）响应。

![Conversation list and source references / 会话列表与原文引用](../docs/images/ai-chat.png)

## Try It in Three Steps
> 三步体验

1. Select the example prompt about an interrupted large-file upload. Click **Sources** below the answer and check the source title, excerpt number, and text.<br>选择“大文件分片上传中断怎么办？”示例。点击回答下方的“参考资料”，核对原文标题、片段编号和内容。
2. Refresh the page and reopen the conversation. After configuring DeepSeek, turn off the knowledge base and ask, "What timeout did you mention earlier?" to check whether conversation history is being used.<br>刷新页面并重新打开刚才的对话。配置 DeepSeek 后，关闭知识库并追问“刚才提到的超时时间是多少？”，检查历史记录是否生效。
3. Select **New Chat** to test context isolation. Deleting a conversation also deletes all of its messages.<br>选择“新建对话”测试上下文隔离。删除会话也会一并删除其中的所有问答。

| UI label / 页面提示 | Behavior / 实际行为 |
| --- | --- |
| Local retrieval<br>本地检索 | No model key is configured on the server. The app only shows source excerpts and asks you to try another question if nothing is found.<br>服务端未配置模型密钥。应用只展示资料摘录；如果没有检索到内容，会提示尝试其他问题。 |
| Model name<br>模型名称 | A configured backend model supports streaming generation. Successful calls still depend on the key, model permissions, and network access.<br>后端配置模型后支持流式生成。能否正常调用还取决于密钥、模型权限和网络。 |
| N turns saved<br>已保存 N 轮 | The client received the `end` event after the database commit. Reopen the conversation to verify its final state after an interruption or network failure.<br>客户端已收到数据库提交后的 `end` 事件。发生中止或网络故障后，请重新打开会话确认最终状态。 |

## Development
> 开发

Run `npm ci` and `npm run dev` in the `aisystem` directory of the frontend repository. The default URL is [localhost:9004](http://localhost:9004/). Before integration testing, prepare the database and API as described in the [backend guide](https://github.com/wjt162286793/fastapi_server/blob/master/docs/chat.en.md). With the full Docker Compose stack, open [localhost:9104](http://localhost:9104/); see the [deployment guide](../docker/README.en.md).
> 在前端仓库的 `aisystem` 目录执行 `npm ci` 和 `npm run dev`。默认地址为 [localhost:9004](http://localhost:9004/)。联调前，按[后端说明](https://github.com/wjt162286793/fastapi_server/blob/master/docs/chat.en.md)准备数据库和 API。使用完整 Docker Compose 时，访问 [localhost:9104](http://localhost:9104/)；参见[部署说明](../docker/README.en.md)。

- The [chat page](src/pages/chatCom.vue) handles conversation history, source toggles, SSE framing, stop generation, and Markdown rendering. Messages load 30 turns per page, and the conversation list loads 30 entries per page.<br>[聊天页](src/pages/chatCom.vue)负责历史列表、资料开关、SSE 分帧、停止生成和 Markdown 渲染。消息每页加载 30 轮，会话列表每页加载 30 条。
- The [API prefix](../shared/api-runtime.ts) is `/aisystemApi` on the standalone site and `/aisystem-sub-api/aisystemApi` when embedded. The gateway removes the prefix and forwards the request to `/aisys`. The reverse proxy must preserve `Authorization` and `X-Chat-Space` and disable buffering for streaming responses.<br>[接口前缀](../shared/api-runtime.ts)在独立站使用 `/aisystemApi`，嵌入时使用 `/aisystem-sub-api/aisystemApi`。网关移除前缀后将请求转发到 `/aisys`。反向代理必须保留 `Authorization` 和 `X-Chat-Space`，并关闭流式响应缓冲。
- Successful conversations and citations are persisted in MySQL. History is isolated by account and browser-site identifier. Records may not be visible after changing browsers, clearing site data, or switching entry points. Shared accounts are not suitable for sensitive conversations.<br>成功的问答和引用会持久化到 MySQL。历史记录按账号和浏览器站点标识隔离。更换浏览器、清理站点数据或切换入口后，可能无法看到原有记录。共享账号不适合用于敏感对话。
- Keys are sent only to the backend. Standard Compose reads `DOCKER_AI_API_KEY`; the Baota-specific configuration reads `AI_API_KEY`. Do not put keys in `VITE_` variables.<br>密钥只发送给后端。标准 Compose 读取 `DOCKER_AI_API_KEY`；宝塔专用配置读取 `AI_API_KEY`。不要将密钥放入 `VITE_` 变量。
