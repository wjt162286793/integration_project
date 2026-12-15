import type { Market } from '@/api'
import React, { useEffect, useMemo, useState } from 'react'
import { Input, Row, Col, Tabs, message } from 'antd'
import { useNavigate } from 'react-router-dom'
import { marketOverviewApi } from '@/api'

const BazaarComReal: React.FC<{ selectedSymbol: string }> = ({ selectedSymbol }) => {
  const [search, setSearch] = useState('')
  const [activeKey, setActiveKey] = useState('1')
  const [data, setData] = useState<Market[]>([])
  const [messageApi, contextHolder] = message.useMessage()
  const navigate = useNavigate()
  useEffect(() => {
    const load = () => marketOverviewApi().then((res) => {
      if (res?.code === 200) {
        const uniquePairs = new Map<string, Market>()
        for (const item of res.data || []) {
          if (item?.symbol && !uniquePairs.has(item.symbol)) uniquePairs.set(item.symbol, item)
        }
        setData(Array.from(uniquePairs.values()))
      }
      else messageApi.error(res?.msg || '市场行情加载失败')
    }).catch(() => messageApi.error('市场行情加载失败'))
    load()
    const timer = window.setInterval(load, 5000)
    return () => window.clearInterval(timer)
  }, [messageApi])
  const visible = useMemo(() => {
    const matches = data.filter((item) => item.symbol.toLowerCase().includes(search.toLowerCase()))
    return activeKey === '2'
      ? matches.slice().sort((left, right) => Math.abs(right.changePct) - Math.abs(left.changePct)).slice(0, 6)
      : matches
  }, [activeKey, data, search])
  const selectSymbol = (symbol: string) => {
    navigate(`/home/bazaar/tradingView?type=${symbol.replace('USDT', '')}`)
  }
  const items = [{ key: '1', label: '市场' }, { key: '2', label: '市场异动' }]
  return <div className="bazaarComDom">{contextHolder}<Tabs activeKey={activeKey} items={items} onChange={setActiveKey} className="dark-theme-tabs" /><div className="searchDom"><Input placeholder="搜索币对" value={search} onChange={(event) => setSearch(event.target.value)} /><div className="listDom1"><Row className="titleRow"><Col span={10}>名称/24小时量</Col><Col span={7} className="rightItem">最新价</Col><Col span={7} className="rightItem">涨跌幅</Col></Row>{visible.map((item) => <Row key={item.symbol} className={`dataRow market-row ${selectedSymbol === item.symbol ? 'selected' : ''}`} onClick={() => selectSymbol(item.symbol)}><Col span={10}><p>{item.symbol} <span style={{ color: '#8b9099', fontSize: 11 }}>模拟</span></p><p style={{ color: '#888' }}>{Number(item.volume || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}</p></Col><Col span={7} className="rightItem">{Number(item.price).toLocaleString(undefined, { maximumFractionDigits: item.price < 1 ? 6 : 2 })}</Col><Col span={7} className="rightItem" style={{ color: item.changePct >= 0 ? '#4fb850' : '#d93a2c' }}>{item.changePct >= 0 ? '+' : ''}{item.changePct}%</Col></Row>)}{!visible.length && <div className="empty-orders">暂无市场数据</div>}</div></div></div>
}

export default BazaarComReal
