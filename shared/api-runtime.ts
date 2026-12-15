// Both the Vite host and child servers proxy this same prefix. Wujie can
// resolve relative requests against either origin depending on the transport.
export function apiBase(app: 'exchange' | 'bigdata' | 'aisystem') {
  return window.__POWERED_BY_WUJIE__ ? '/' + app + '-sub-api/' + app + 'Api' : '/' + app + 'Api'
}
