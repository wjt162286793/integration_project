import { getUiPreferences } from '../../../../shared/ui-runtime.ts'

interface UploadResponse {
  code: number
  msg?: string
  data?: { duplicate?: boolean }
}

class TransientError extends Error {}

// An active slow upload should not time out. Restart the idle timer on actual progress.
function send(url: string, body: FormData | string, token: string, signal: AbortSignal,
              progress?: (fraction: number) => void): Promise<UploadResponse> {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted()
    if (!token) throw new Error('登录状态已失效，请重新登录')
    const xhr = new XMLHttpRequest()
    const merging = typeof body === 'string'
    let timer: ReturnType<typeof setTimeout>
    const abort = () => {
      reject(signal.reason)
      xhr.abort()
    }
    const resetTimer = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        reject(new TransientError(merging ? '合并等待超时，请刷新列表确认结果' : '分片连续 45 秒无响应'))
        xhr.abort()
      }, merging ? 180000 : 45000)
    }
    const cleanup = () => {
      clearTimeout(timer)
      signal.removeEventListener('abort', abort)
    }
    xhr.upload.onprogress = event => {
      if (!event.loaded || signal.aborted) return
      resetTimer()
      if (event.lengthComputable && event.total) progress?.(event.loaded / event.total)
    }
    xhr.onloadend = cleanup
    xhr.onerror = () => reject(new TransientError('网络连接失败'))
    xhr.onabort = () => reject(new Error('请求已中止'))
    xhr.onload = () => {
      const result: UploadResponse | null = xhr.response
      const status = xhr.status
      if (status >= 200 && status < 300 && result?.code === 200) {
        resolve(result)
        return
      }
      const detail = result?.msg || (status === 413 ? '分片超出代理或服务端大小限制' : '上传请求失败')
      const Failure = [408, 502, 503, 504].includes(status) ? TransientError : Error
      reject(new Failure(detail + ' (HTTP ' + status + ')'))
    }
    xhr.open('POST', url)
    xhr.responseType = 'json'
    xhr.setRequestHeader('Authorization', 'Bearer ' + token)
    xhr.setRequestHeader('Accept-Language', getUiPreferences().locale)
    if (merging) xhr.setRequestHeader('Content-Type', 'application/json')
    signal.addEventListener('abort', abort, { once: true })
    resetTimer()
    try {
      xhr.send(body)
    } catch (error) {
      cleanup()
      reject(error)
    }
  })
}

function delay(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    signal.throwIfAborted()
    const abort = () => {
      clearTimeout(timer)
      reject(signal.reason)
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', abort)
      resolve()
    }, ms)
    signal.addEventListener('abort', abort, { once: true })
  })
}

export async function uploadRequest(url: string, body: FormData | string, token: () => string,
  signal: AbortSignal, progress?: (fraction: number) => void, retry?: (attempt: number) => void) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await send(url, body, token(), signal, progress)
    } catch (error) {
      // Only replay identical chunks. A merge may still be running on the server.
      if (signal.aborted || typeof body === 'string' || !(error instanceof TransientError) || attempt >= 2) throw error
      retry?.(attempt + 1)
      await delay(1000 * 2 ** attempt, signal)
    }
  }
}
