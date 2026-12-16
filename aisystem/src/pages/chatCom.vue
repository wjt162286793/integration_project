<template>
  <div class="workspace">
    <aside :class="{ opened: sidebar }">
      <div class="brand"><span>✦</span> AI 工作台</div>
      <button class="new" :disabled="busy" @click="choose()">＋ 新建对话</button>
      <div class="caption">历史会话</div>
      <div class="sessions">
        <button v-for="item in sessions" :key="item.id" :disabled="busy" data-i18n-skip
          :class="{ selected: item.id === current?.id }" @click="choose(item)" :title="item.title">
          {{ item.title }}
        </button>
        <button v-if="more" :disabled="busy" @click="refresh(true)">加载更多</button>
        <small v-if="!sessions.length">首轮完成后自动保存</small>
      </div>
      <small>记录保存在服务器，仅当前账号与本浏览器站点可见。请勿输入敏感信息。</small>
    </aside>
    <button v-if="sidebar" class="shade" aria-label="关闭历史" @click="sidebar = false"></button>
    <div class="mainDom">
      <header class="chatHeader">
        <button class="mobile" @click="sidebar = !sidebar">☰ 历史</button>
        <strong data-i18n-skip>{{ current?.title || '新对话' }}</strong>
        <button v-if="current" :disabled="busy" @click="remove">删除对话</button>
      </header>
      <div class="chatDom" ref="transcript" role="log" aria-label="对话记录">
        <section class="welcome" v-if="!current && !loading && !fetching">
          <div class="spark">✦</div>
          <div class="mode">{{ model ? '多轮对话' : '知识库演示' }}　/　MySQL 记忆　/　来源追溯</div>
          <h1>{{ model ? '今天想聊些什么？' : '探索项目知识库' }}</h1>
          <p>{{ model ? '可连续追问，也可以开启知识库查看参考原文。' : '当前为本地检索模式，返回原文摘录。配置 DeepSeek 后可多轮生成。' }}</p>
          <div class="suggest">
            <button v-for="q in examples" :key="q" :disabled="busy" @click="suggest(q)">{{ q }} ↗</button>
          </div>
        </section>
        <button class="earlier" v-if="turns.length && turns[0].seq > 1" :disabled="busy" @click="earlier">查看更早消息</button>
        <article v-for="turn in turns" :key="turn.seq" v-memo="[current?.id,turn.seq]">
          <div class="chatItem chatItem_user"><div class="chatContent" data-i18n-skip>{{ turn.question }}</div></div>
          <div class="chatItem chatItem_ai">
            <img src="@/assets/svg/ai.svg" alt="" />
            <div class="chatContent">
              <small v-if="turn.mode === 'extract'">资料摘录 · 未调用模型</small>
              <div v-html="renderMdText(turn.answer)" data-i18n-skip></div>
              <details v-if="turn.sources.length">
                <summary>参考资料 · {{ turn.sources.length }} 条</summary>
                <section v-for="(source, i) in turn.sources" :key="source.source_id">
                    <b data-i18n-skip>[{{ i+1 }}] {{ source.title }}</b>
                  <small>{{ source.source_id }}</small>
                  <div class="excerpt" data-i18n-skip>{{ source.content.replace(/^#+ [^\n]*\n/, '').trim() }}</div>
                </section>
              </details>
            </div>
          </div>
        </article>
        <template v-if="loading">
          <div class="chatItem chatItem_user"><div class="chatContent" data-i18n-skip>{{ question }}</div></div>
          <div class="chatItem chatItem_ai"><img src="@/assets/svg/ai.svg" alt="" />
            <div class="chatContent" v-if="text" v-html="renderMdText(text)"></div>
            <div v-else class="loadingText">{{ knowledge ? '正在检索资料…' : '正在生成…' }}</div>
          </div>
        </template>
      </div>
      <footer>
        <div class="tools">
          <label><input v-model="knowledge" type="checkbox" :disabled="busy || !model"> 项目知识库 · {{ documents }} 个片段</label>
          <small>{{ model || '本地检索' }}{{ current ? ' · 已保存 ' + current.revision + ' 轮' : '' }}</small>
        </div>
        <div v-if="errorMessage" class="streamError" role="alert">{{ errorMessage }}</div>
      <div class="searchBox">
        <el-input type="textarea" :rows="3" v-model="msg" resize="none" :maxlength="8000"
          aria-label="输入问题" placeholder="输入问题，Enter 发送，Shift + Enter 换行"
          @keydown="handleKey" />
        <button type="button" class="sendBtn" :disabled="fetching || (!loading && !msg.trim())"
          :aria-label="loading ? '停止生成' : '发送消息'" @click="loading ? stopSend() : sendMsg()">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <rect v-if="loading" width="12" height="12" x="6" y="6" rx="2" />
            <path v-else d="M12 19V5m-7 7 7-7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
      </div>
    </footer>
  </div>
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
import { getUiPreferences } from "../../../shared/ui-runtime";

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

import { computed, onMounted } from 'vue'
import { apiBase } from '../../../shared/api-runtime'

type Session = { id: string; title: string; revision: number }
type Source = { source_id: string; title: string; content: string }
type Turn = { seq: number; question: string; answer: string; sources: Source[]; mode: string }
const base = apiBase('aisystem') + '/aisys'
const sessions = ref<Session[]>([])
const current = ref<Session>()
const turns = ref<Turn[]>([])
const examples = ['微前端如何集成子应用？','大文件分片上传中断怎么办？','对话的上下文记忆如何保存？','快捷买币订单有哪些状态？']
const loading = ref(false), fetching = ref(true), more = ref(false), sidebar = ref(false)
const busy = computed(() => loading.value || fetching.value)
const model = ref(''), knowledge = ref(true), documents = ref(0)
const question = ref(''), errorMessage = ref('')
let active: AbortController | undefined
let disposed = false

function space() {
  const key = 'ai.workspace.v1'
  let value = localStorage.getItem(key)
  if (!value || !/^[a-f0-9]{64}$/.test(value)) {
    value = Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2,'0')).join('')
    localStorage.setItem(key, value)
  }
  return value
}

async function call(path: string, init: RequestInit = {}) {
  const token = getAuthToken()
  if (!token) throw Error('请先登录')
  const res = await fetch(base + path, {
    ...init, cache: 'no-store', signal: init.signal ?? AbortSignal.timeout(15000),
    headers: {
      Authorization: 'Bearer ' + token,
      'X-Chat-Space': space(),
      'Accept-Language': getUiPreferences().locale,
      ...init.headers
    }
  })
  if (token !== getAuthToken()) throw Error('账号已切换，请刷新页面')
  if (res.ok && res.headers.get('content-type')?.includes('text/event-stream')) return res
  const data = await res.json().catch(() => null)
  if (!data || !res.ok || data.code) {
    if ([7001,7002].includes(data?.code)) clearAuthToken()
    throw Error(data?.msg || (typeof data?.detail === 'string' && data.detail) || '请求失败，请检查服务并刷新')
  }
  return data
}

async function loadList(append = false) {
  const result = await call('/sessions?offset=' + (append ? sessions.value.length : 0))
  sessions.value = append ? [...sessions.value, ...result.sessions] : result.sessions
  more.value = result.more
  model.value = result.model || ''
  documents.value = result.documents
  if (!model.value) knowledge.value = true
}
async function guard(fn: () => Promise<void>) {
  fetching.value = true
  errorMessage.value = ''
  try { await fn() }
  catch (e) { errorMessage.value = e instanceof Error ? e.message : '读取失败' }
  finally { fetching.value = false }
}
function refresh(append = false) { return guard(() => loadList(append)) }
async function openSession(item?: Session) {
  const data = item ? await call('/sessions/' + item.id) : undefined
  current.value = data && {id: data.id, title: data.title, revision: data.revision}
  turns.value = data?.turns || []
  msg.value = ''
  sidebar.value = false
  scrollToLatest(true)
}
function choose(item?: Session) { return guard(() => openSession(item)) }
onMounted(() => guard(async () => {
  await loadList()
  await openSession(sessions.value[0])
}))
function earlier() {
  return guard(async () => {
    const rows = await call('/sessions/' + current.value!.id + '?before=' + turns.value[0].seq)
    const el = transcript.value!
    const previous = el.scrollHeight
    turns.value = [...rows.turns, ...turns.value]
    await nextTick()
    el.scrollTop += el.scrollHeight - previous
  })
}
function remove() {
  if (!current.value || !window.confirm('永久删除本次对话及全部问答？')) return
  return guard(async () => {
    await call('/sessions/' + current.value!.id, {method:'DELETE'})
    await openSession()
    await loadList()
  })
}
function suggest(q: string) {
  knowledge.value = true
  msg.value = q
  void sendMsg()
}

async function sendMsg() {
  if (busy.value || !msg.value.trim()) return
  question.value = msg.value.trim()
  msg.value = text.value = errorMessage.value = ''
  const controller = new AbortController()
  active = controller
  loading.value = true
  scrollToLatest(true)
  const previous = current.value
  let sources: Source[] = [], mode = 'model', pending = ''
  try {
    const res: Response = await call('', {
      method:'POST', signal: controller.signal,
      headers: { 'Content-Type':'application/json', Accept:'text/event-stream' },
      body: JSON.stringify({ message:question.value, session_id:previous?.id,
        revision:previous?.revision ?? 0, knowledge:knowledge.value })
    })
    if (!res.body) throw Error('响应为空')
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
    while (true) {
      const {value, done} = await reader.read()
      if (controller.signal.aborted || disposed) return
      if (done) throw Error('连接中断，请重新打开会话确认保存状态')
      pending += value
      const frames = pending.split(/\r?\n\r?\n/)
      pending = frames.pop() || ''
      for (const frame of frames) {
        const lines = frame.split(/\r?\n/)
        const kind = lines.find(x => x.startsWith('event:'))?.slice(6).trim()
        const raw = lines.filter(x => x.startsWith('data:')).map(x => x.slice(5)).join('\n')
        if (!raw) continue
        const data = JSON.parse(raw)
        if (kind === 'error') throw Error(data.error)
        if (kind === 'connected') { sources = data.sources || []; mode = data.mode }
        else if (kind === 'end') {
          if (!data.id) throw Error('请同步升级后端以保存对话')
          const session = {id:data.id, revision:data.revision, title:previous?.title || question.value.slice(0,48)}
          current.value = session
          turns.value.push({seq:data.revision, question:question.value, answer:text.value, sources, mode})
          sessions.value = [session,...sessions.value.filter(s => s.id !== data.id)]
          scrollToLatest()
          return
        } else if (data.content) { text.value += data.content; scrollToLatest() }
      }
    }
  } catch (e) {
    if (!disposed) {
      errorMessage.value = controller.signal.aborted ? '已停止，请重新打开会话确认保存状态' :
        (e instanceof Error ? e.message : '发送失败')
      if (!msg.value) msg.value = question.value
    }
  } finally {
    controller.abort()
    loading.value = false
    active = undefined
  }
}
function stopSend() { active?.abort() }
onBeforeUnmount(() => { disposed = true; stopSend() })
markdownRender.disable('image')
const renderMdText = (content: string) => markdownRender.render(content)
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
.workspace {
  display: flex; position: relative; height: var(--workspace-height,100dvh);
  background: #f6f8fc; color: var(--app-ink);
  button { cursor:pointer; background:none; border:0; color:inherit; text-align:left; }
  button:disabled {cursor:default;opacity:.6}
  small,.caption { color:var(--app-muted); font-size:12px; line-height:1.75; }
  aside {display:flex;flex-direction:column;gap:16px;width:248px;background:#fff;border-right:1px solid var(--app-line);padding:24px 18px}
  .brand {font-size:18px;font-weight:700;span {color:var(--app-primary);margin-right:6px}}
  .new {background:var(--app-primary);color:white;border-radius:10px;padding:12px 16px;text-align:center}
  .sessions {overflow:auto;flex:1;button{white-space:nowrap;text-overflow:ellipsis;overflow:hidden;width:100%;padding:12px 10px;border-radius:8px;margin-bottom:4px}}
  .sessions button:hover,.selected,.suggest button:hover {background:#eef3ff;color:var(--app-primary)}
  .mainDom {flex:1;min-width:0;height:100%}
  .mobile,.shade {display:none}
  .chatHeader {gap:12px;strong{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}button{flex-shrink:0;font-size:13px;color:var(--app-muted)}}
  .tools {display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px;font-size:13px;input{vertical-align:middle;accent-color:var(--app-primary)}}
  .welcome {max-width:620px;margin:clamp(8px,10vh,125px) auto 0;text-align:center;
    h1{font-size:clamp(22px,3vw,30px);margin:16px 0 10px}
    p{font-size:14px;color:var(--app-muted);line-height:1.7}
  }
  .mode {margin-top:18px;font-size:12px;color:var(--app-primary);letter-spacing:1px}
  .spark {margin:auto;color:white;background:linear-gradient(135deg,#3466ed,#7671de);width:56px;line-height:56px;font-size:32px;border-radius:18px}
  .suggest {display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:28px;button{background:white;border:1px solid var(--app-line);padding:16px;border-radius:12px;font-size:14px}}
  details {margin-top:16px;border-top:1px solid var(--app-line);padding-top:10px;font-size:13px}
  summary,.earlier {color:var(--app-primary);cursor:pointer}
  details section {margin-top:10px;background:#f5f8fd;padding:12px;border-radius:10px}
  .excerpt {white-space:pre-wrap;overflow-wrap:anywhere;max-height:200px;overflow:auto}
  .chatContent small {display:block;margin-bottom:6px}
  .sendBtn {background:var(--app-primary);color:white}
  @media(max-width:760px){
    aside{display:none}
    aside.opened{display:flex;position:absolute;inset:0 auto 0 0;z-index:4}
    .shade {display:block;position:absolute;inset:0;background:#10204055;z-index:3}
    .mobile{display:block}
    .suggest{grid-template-columns:1fr;gap:6px;button{padding:10px}}
    .welcome{margin-top:0}
  }
}
</style>
