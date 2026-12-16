<template>
  <div class="mainDom">
    <header class="chatHeader">
      <strong>AI 助手</strong>
      <span role="status">{{ loading ? '正在生成回答' : '文本对话' }}</span>
    </header>
    <div class="chatDom" ref="transcript" role="log" aria-label="对话记录" data-i18n-skip>
      <div v-for="(chatItem, chatIndex) in msgList" :key="chatIndex" v-memo="[chatItem.content]">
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
    <footer>
      <div v-if="errorMessage" class="streamError" role="alert">{{ errorMessage }}</div>
      <div class="searchBox">
        <el-input type="textarea" :rows="3" v-model="msg" resize="none"
          aria-label="输入问题" placeholder="输入问题，Enter 发送，Shift + Enter 换行"
          @keydown="handleKey" />
        <button type="button" class="sendBtn" :disabled="!loading && !msg.trim()"
          :aria-label="loading ? '停止生成' : '发送消息'" @click="loading ? stopSend() : sendMsg()">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <rect v-if="loading" width="12" height="12" x="6" y="6" rx="2" />
            <path v-else d="M12 19V5m-7 7 7-7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
      </div>
    </footer>
  </div>
</template>

<script lang="ts" setup>
import { ElInput } from 'element-plus'
import 'element-plus/es/components/input/style/css'
import { ref, nextTick, onBeforeUnmount } from "vue";
import type { Ref } from "vue";
import MarkdownIt from "markdown-it";
import MarkdownItAbbr from "markdown-it-abbr";
import MarkdownItAnchor from "markdown-it-anchor";
import MarkdownItFootnote from "markdown-it-footnote";
import hljs from 'highlight.js/lib/core'
import javascript from 'highlight.js/lib/languages/javascript'
import typescript from 'highlight.js/lib/languages/typescript'
import python from 'highlight.js/lib/languages/python'
import sql from 'highlight.js/lib/languages/sql'
import json from 'highlight.js/lib/languages/json'
import xml from 'highlight.js/lib/languages/xml'
import css from 'highlight.js/lib/languages/css'
import bash from 'highlight.js/lib/languages/bash'

for (const [name, syntax] of Object.entries({ javascript, typescript, python, sql, json, xml, css, bash })) {
  hljs.registerLanguage(name, syntax)
}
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

const transcript = ref<HTMLDivElement>()
const handleKey = (event: Event | KeyboardEvent) => {
  if (!('key' in event) || event.key !== 'Enter' || event.isComposing || event.shiftKey || event.keyCode === 229) return
  event.preventDefault()
  if (!loading.value && !event.repeat) sendMsg()
}
function scrollToLatest(force = false) {
  const el = transcript.value
  if (!el || (!force && el.scrollHeight - el.scrollTop - el.clientHeight > 70)) return
  nextTick(() => { el.scrollTop = el.scrollHeight })
}

const msg: Ref<string> = ref("");
const message: Ref<string> = ref("");
const text: Ref<string> = ref("");

const markdownRender = new MarkdownIt({
  html: false,
  highlight(code, language) {
    if (!language || !hljs.getLanguage(language)) return ''
    return hljs.highlight(code, { language, ignoreIllegals: true }).value
  },
  linkify: true,
  typographer: true,
})
  .use(MarkdownItAbbr)
  .use(MarkdownItAnchor)
  .use(MarkdownItFootnote)
  .use(MarkdownItSub)
  .use(MarkdownItSup)
  .use(MarkdownItTasklists)
  .use(MarkdownItTOC);

const msgList: Ref<MsgItem[]> = ref([
  {
    type: "ai",
    content: "你好，今天想讨论什么？",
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
  scrollToLatest(true)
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
        scrollToLatest();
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
    if (!msg.value && !text.value) msg.value = message.value;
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
  display: flex;
  flex-direction: column;
  height: 100vh;
  height: var(--workspace-height, 100dvh);
  color: var(--app-ink);
  background: #f6f8fc;
  font-size: 15px;
}
.chatHeader, footer, .chatDom {
  box-sizing: border-box;
  width: min(920px, 100%);
  margin: 0 auto;
  padding: 18px clamp(14px, 3vw, 28px);
}
.chatHeader {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--app-line);
  strong { font-size: 18px; }
  span { color: var(--app-muted); font-size: 13px; }
}
.chatDom { flex: 1; min-height: 0; overflow-y: auto; }
.chatItem {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin: 8px 0 22px;
  img { width: 32px; height: 32px; }
}
.chatContent {
  background: white;
  border: 1px solid var(--app-line);
  padding: 12px 16px;
  border-radius: 4px 16px 16px;
  line-height: 1.75;
  overflow-wrap: anywhere;
  min-width: 0;
  max-width: 86%;
  :deep(pre), :deep(table) { display: block; overflow-x: auto; }
  :deep(pre) { padding: 14px; background: #f6f8fc; border-radius: 8px; }
  :deep(img) { max-width: 100%; }
  :deep(ul), :deep(ol) { padding-left: 1.6em; list-style: revert; }
  :deep(a) { color: var(--app-primary); text-decoration: underline; }
  :deep(p + p) { margin-top: .7em; }
}
.chatItem_user {
  justify-content: flex-end;
  .chatContent {
    background: var(--app-primary);
    color: white;
    border-radius: 16px 4px 16px 16px;
    border: 0;
    white-space: pre-wrap;
  }
}
.loadingText { font-size: 13px; color: var(--app-muted); }
.chatContent + .loadingText { display: none; }
.streamError { color: #ae291b; margin-bottom: 12px; }
.searchBox {
  position: relative;
  border: 1px solid var(--app-line);
  border-radius: 16px;
  background: white;
  padding: 12px 52px 12px 12px;
  box-shadow: 0 4px 18px #22365a0a;
  &:focus-within { border-color: var(--app-primary); box-shadow: 0 0 0 3px var(--app-ring); }
  :deep(.el-textarea__inner) { box-shadow: none; font-size: 16px; }
}
.sendBtn {
  position: absolute;
  right: 12px;
  bottom: 12px;
  width: 38px;
  height: 38px;
  border: 0;
  border-radius: 50%;
  color: white;
  background: var(--app-primary);
  display: grid;
  place-items: center;
  cursor: pointer;
  &:disabled { opacity: .45; cursor: not-allowed; }
}
</style>
