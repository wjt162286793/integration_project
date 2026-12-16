import { test } from 'node:test'
import assert from 'node:assert/strict'
import { uploadRequest } from '../src/views/fileMode/transport.ts'

function setup(t, body = new FormData()) {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const sent = []
  const controller = new AbortController()
  const original = globalThis.XMLHttpRequest
  t.after(() => { globalThis.XMLHttpRequest = original })
  globalThis.XMLHttpRequest = class {
    upload = {}
    open() {}
    setRequestHeader() {}
    send(value) {
      assert.equal(value, body)
      sent.push(this)
    }
    abort() {
      this.aborted = true
      this.onabort()
      this.onloadend()
    }
    reply(status) {
      this.status = status
      this.response = { code: status }
      this.onload()
      this.onloadend()
    }
  }
  const result = uploadRequest('/test', body, () => 'test', controller.signal)
  return { sent, controller, result }
}

test('progress extends idle deadline and a stalled chunk retries', async t => {
  const { sent, result } = setup(t)
  t.mock.timers.tick(40000)
  sent[0].upload.onprogress({ loaded: 12 })
  t.mock.timers.tick(40000)
  assert.ok(!sent[0].aborted)
  t.mock.timers.tick(5000)
  await Promise.resolve()
  assert.ok(sent[0].aborted)
  t.mock.timers.tick(1000)
  await Promise.resolve()
  sent[1].reply(200)
  assert.equal((await result).code, 200)
})

test('pause cancels backoff', async t => {
  const { sent, controller, result } = setup(t)
  sent[0].reply(503)
  await Promise.resolve()
  controller.abort()
  await assert.rejects(result, { name: 'AbortError' })
  t.mock.timers.tick(10000)
  assert.equal(sent.length, 1)
})

test('pause aborts the active request', async t => {
  const { sent, controller, result } = setup(t)
  controller.abort()
  await assert.rejects(result, { name: 'AbortError' })
  assert.ok(sent[0].aborted)
})

test('413 reports size limit without retry', async t => {
  const { sent, result } = setup(t)
  sent[0].reply(413)
  await assert.rejects(result, /413/)
  assert.equal(sent.length, 1)
})

test('merge timeout never starts another merge', async t => {
  const { sent, result } = setup(t, '{}')
  t.mock.timers.tick(180000)
  await assert.rejects(result, /合并等待超时/)
  assert.equal(sent.length, 1)
})
