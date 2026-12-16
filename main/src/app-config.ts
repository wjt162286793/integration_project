// Docker sets the gateway base port. Other builds retain their defaults.
const basePort = Number(document.documentElement.dataset.appBase || 9000)
const appOrigin = (offset: number) => {
  // The same image serves two independent installations. Only accept known hosts.
  const sites: Record<string, string> = {
    'app.wangjingtao.fun': '',
    'en.wangjingtao.fun': 'en-',
  }
  const host = window.location.hostname
  const child = ['', 'trade', 'ops', 'data', 'ai'][offset]
  if (child && Object.prototype.hasOwnProperty.call(sites, host)) {
    return 'https://' + sites[host] + child + '.wangjingtao.fun'
  }
  const url = new URL(window.location.origin)
  url.port = String(basePort + offset)
  return url.origin
}

interface listItem {
  name: string;
  url: string;
  cname: string;
  sync: boolean;
  symbol: string;
  description: string;
}

const list:listItem[] = [
    {
      name: 'exchange',
      url: import.meta.env.VITE_EXCHANGE_ENTRY || appOrigin(1),
      cname: '交易所',
      sync: true,
      symbol: '交',
      description: '进入数字资产交易与市场行情工作区。'
    },
    {
      name: 'bigdata',
      url: import.meta.env.VITE_BIGDATA_ENTRY || appOrigin(3),
      cname: '大数据系统',
      sync: true,
      symbol: '数',
      description: '查看数据看板、管理资产并构建流程模型。'
    },
    {
      name: 'aisystem',
      url: import.meta.env.VITE_AISYSTEM_ENTRY || appOrigin(4),
      cname: 'AI 系统',
      sync: true,
      symbol: 'AI',
      description: '使用 AI 对话与智能能力辅助业务工作。'
    },
    {
      name: 'devops',
      url: import.meta.env.VITE_DEVOPS_ENTRY || appOrigin(2),
      cname: '运维管理',
      sync: true,
      symbol: '运',
      description: '管理运维任务、流水线和部署状态。'
    }
]

export default list
