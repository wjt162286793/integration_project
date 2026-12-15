<template>
  <div class="mainDom">
    <div style="height: 60px" v-if="!isSubApp"></div>
    <div class="chatDom" id="chatDom" data-i18n-skip>
      <div v-if="errorMessage" class="streamError">{{ errorMessage }}</div>
      <div v-for="(chatItem, chatIndex) in msgList" :key="chatIndex">
        <!--用户 -->
        <div
          v-if="chatItem.type === 'user'"
          :class="['chatItem', 'chatItem_user']"
        >
          <div class="chatContent">
            {{ chatItem.content }}
          </div>
          <img src="@/assets/svg/human.svg" alt="" />
        </div>
        <!-- AI -->
        <div
          v-else-if="chatItem.type === 'ai'"
          :class="['chatItem', 'chatItem_ai']"
        >
          <img src="@/assets/svg/ai.svg" alt="" />
          <div
            class="chatContent"
            v-html="renderMdText(chatItem.content)"
          ></div>
        </div>
        <!-- 加载中 -->
      </div>
      <div v-if="loading" :class="['chatItem', 'chatItem_ai']">
        <img src="@/assets/svg/ai.svg" alt="" />
        <div
          class="chatContent"
          v-html="renderMdText(text)"
          v-if="text.length > 0"
        ></div>
          <div class="loadingText">{{ errorMessage || "思考中..." }}</div>
      </div>
    </div>
    <div class="searchBox">
      <el-input type="textarea" style="width: 1000px" :rows="4" v-model="msg">
      </el-input>
      <img
        v-if="!loading"
        src="@/assets/svg/sendBtn.svg"
        alt=""
        class="sendBtn"
        @click="sendMsg"
      />
      <img src="@/assets/svg/stop.svg" v-else alt="" class="sendBtn" @click="stopSend" />
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, nextTick, onBeforeUnmount } from "vue";
import type { Ref } from "vue";
import MarkdownIt from "markdown-it";
import MarkdownItAbbr from "markdown-it-abbr";
import MarkdownItAnchor from "markdown-it-anchor";
import MarkdownItFootnote from "markdown-it-footnote";
import MarkdownItHighlightjs from "markdown-it-highlightjs";
import MarkdownItSub from "markdown-it-sub";
import MarkdownItSup from "markdown-it-sup";
import MarkdownItTasklists from "markdown-it-task-lists";
import MarkdownItTOC from "markdown-it-toc-done-right";
import "highlight.js/styles/default.css";
import { clearAuthToken, getAuthToken } from "../../../shared/auth-runtime";

interface MsgItem {
  type: "user" | "ai";
  content: string;
}

const isSubApp = window.__POWERED_BY_WUJIE__

const msg: Ref<string> = ref("");
const message: Ref<string> = ref("");
const text: Ref<string> = ref("");

const markdownRender = new MarkdownIt({
  html: false,
  linkify: true,
  typographer: true,
})
  .use(MarkdownItAbbr)
  .use(MarkdownItAnchor)
  .use(MarkdownItFootnote)
  .use(MarkdownItHighlightjs)
  .use(MarkdownItSub)
  .use(MarkdownItSup)
  .use(MarkdownItTasklists)
  .use(MarkdownItTOC);

const msgList: Ref<MsgItem[]> = ref([
  {
    type: "ai",
    content: "你好啊,您可以提问我一些问题(暂时只支持纯文本哦)",
  },
]);

const loading: Ref<boolean> = ref(false);
const newAiContext: Ref<string> = ref("");
const errorMessage: Ref<string> = ref("");
const streamController: Ref<AbortController | null> = ref(null);
const streamFinished = ref(false);


import { apiBase } from '../../../shared/api-runtime'
const baseURL = apiBase('aisystem')

const finishStream = () => {
  if (streamFinished.value) return;
  streamFinished.value = true;
  loading.value = false;
  streamController.value = null;
  newAiContext.value = text.value;
  text.value = "";
  if (newAiContext.value) {
    msgList.value.push({
      type: "ai",
      content: newAiContext.value,
    });
  }
};

const sendMsg = () => {
  message.value = msg.value.trim();
  if (!message.value || loading.value) return;
  const token = getAuthToken();
  if (!token) {
    errorMessage.value = "请先登录后再发送消息";
    return;
  }
  errorMessage.value = "";
  msgList.value.push({
    type: "user",
    content: message.value,
  });
  msg.value = "";
  loading.value = true;
  streamFinished.value = false;
  text.value = "";
  const controller = new AbortController();
  streamController.value = controller;
  async function postStream() {
    const response = await fetch(`${baseURL}/aisys`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream", // 明确告知我们需要SSE
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ message: message.value }),
      signal: controller.signal,
    });

    const type = response.headers.get("content-type") ?? ""
    if (type.includes("application/json")) {
      const error = await response.json()
      if ([7001, 7002].includes(error.code) && token === getAuthToken()) clearAuthToken()
      throw new Error(error.msg || "AI 服务请求失败")
    }
    if (!type.includes("text/event-stream") || !response.body) {
      throw new Error("AI 服务暂不可用")
    }

    const reader = response.body
      .pipeThrough(new TextDecoderStream())
      .getReader();

    let buffer = "";
    const processFrame = (frame: string) => {
      let eventName = "message";
      const data: string[] = [];
      for (const line of frame.split(/\r?\n/)) {
        if (line.startsWith("event:")) eventName = line.slice(6).trim();
        else if (line.startsWith("data:")) data.push(line.slice(5).replace(/^\s/, ""));
      }
      const payload = data.join("\n");
      if (eventName === "connected") {
        text.value = "";
        newAiContext.value = "";
        return;
      }
      if (eventName === "error") {
        let detail = "AI服务暂时不可用，请稍后重试";
        try {
          detail = JSON.parse(payload).error || detail;
        } catch {
          // Keep the generic message for malformed server events.
        }
        throw new Error(detail);
      }
      if (eventName === "end") {
        finishStream();
        return;
      }
      if (!payload) return;
      const parsed = JSON.parse(payload);
      if (typeof parsed.content === "string") {
        text.value += parsed.content;
        nextTick(() => {
          const chatDom = document.getElementById("chatDom");
          if (chatDom) chatDom.scrollTop = chatDom.scrollHeight;
        });
      }
    };

    try {
      while (!streamFinished.value) {
        const { done, value } = await reader.read();
        if (streamController.value !== controller) return
        if (done) {
          if (buffer.trim()) processFrame(buffer);
          break;
        }
        buffer += value;
        const frames = buffer.split(/\r?\n\r?\n/);
        buffer = frames.pop() ?? "";
        for (const frame of frames) processFrame(frame);
      }
      if (!streamFinished.value) throw new Error("AI流连接意外结束");
    } finally {
      reader.releaseLock();
    }
  }

  postStream().catch((error: unknown) => {
    if (streamController.value !== controller) return
    if (error instanceof DOMException && error.name === "AbortError") return;
    errorMessage.value = error instanceof Error ? error.message : "AI请求失败，请稍后重试";
    finishStream();
  });
};

const stopSend = () => {
  streamController.value?.abort();
  finishStream();
};
onBeforeUnmount(stopSend)
const renderMdText = (text: string) => {
  return markdownRender.render(text);
};
</script>
<style lang="less" scoped>
.mainDom {
  font-size: 14px;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
}
.chatDom {
  width: min(1000px, calc(100% - 32px));
  margin: 32px auto;
  height: min(700px, calc(100vh - 260px));
  min-height: 260px;
  overflow: auto;
}
.searchBox {
  width: min(1000px, calc(100% - 32px));
  margin: auto;
    border: 1px solid color-mix(in srgb, var(--app-primary) 35%, white);
  border-radius: 8px;
  position: relative;
  .sendBtn {
    position: absolute;
    right: 16px;
    top: 32px;
    cursor: pointer;
  }
  :deep(.el-textarea__inner) {
    padding-right: 56px !important;
  }
}

.chatItem {
  display: flex;
  align-items: flex-start;
  margin-bottom: 16px;
  min-width: 50px;
  min-height: 30px;
  position: relative;
  .chatContent {
    white-space: pre-wrap; /* 保留换行符并允许自动换行 */
    overflow-wrap: break-word; /* 处理长单词 */
    word-break: break-all; /* 强制换行（可选） */

    /* 添加列表样式恢复 */
    :deep(ol),
    :deep(ul) {
      list-style-type: initial;
      padding-left: 2em;
    }

    :deep(li) {
      list-style-position: inside;
    }

    :deep(h1) {
      font-size: 24px;
      line-height: 48px;
      font-weight: 800;
    }
    :deep(h2) {
      font-size: 22px;
      line-height: 42px;
      font-weight: 700;
    }
    :deep(h3) {
      font-size: 20px;
      line-height: 36px;
      font-weight: 600;
    }
    :deep(h4) {
      width: 500px;
    }
    :deep(a) {
      color: var(--app-primary);
      line-height: 20px;
    }
    :deep(p) {
      line-height: 20px;
    }
  }
  .loadingText {
    position: absolute;
    left: 48px;
    bottom: -32px;
    padding: 4px 8px;
    background: #eee;
  }
}
.streamError {
  margin-bottom: 12px;
  color: #b42318;
  text-align: center;
}
.chatItem_user {
  justify-content: flex-end;
  .chatContent {
    padding: 16px;
    border-radius: 8px;
    background: var(--app-primary);
    max-width: 900px;
    line-height: 14px;
  }
}
.chatItem_ai {
  .chatContent {
    padding: 16px;
    box-shadow: 1px 1px 6px 6px #eee;
    border-radius: 8px;
    max-width: 900px;
    line-height: 14px;
  }
}
</style>
// 首先在文件开头导入nextTick
import { nextTick } from 'vue';
