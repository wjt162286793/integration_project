import React, { useEffect, useMemo, useState } from 'react'
import './index.less'
import { Row, Col, Button, Input, InputNumber, Modal, Segmented, Select, Tag, message } from 'antd'
import { StarFilled, StarOutlined } from '@ant-design/icons'

import BTCImg from '@/assets/img/BTC.png'
import ETHImg from '@/assets/img/ETH.png'
import DOGEImg from '@/assets/img/DOGE.png'
import USDTImg from '@/assets/img/USDT.png'
import SOLImg from '@/assets/img/SOL.png'

import {useNavigate} from 'react-router-dom'
import { marketOverviewApi } from '@/api'

type Quote = { name: { label: string; value: string; img: string }; newPrice: number; range: string; marketValue: number | null }
const imageMap: Record<string, string> = { BTC: BTCImg, ETH: ETHImg, SOL: SOLImg, USDT: USDTImg, DOGE: DOGEImg }
const labelMap: Record<string, string> = { BTC: '比特币', ETH: '以太坊', SOL: 'Solana', USDT: 'Tether', DOGE: 'Dogecoin' }

const Index: React.FC = () => {
    const navigate = useNavigate()
    const [filter, setFilter] = useState<'全部' | '自选'>('全部')
    const [search, setSearch] = useState('')
    const [favorites, setFavorites] = useState<string[]>(() => {
      try { return JSON.parse(localStorage.getItem('exchange-market-favorites') || '["BTC","ETH"]') } catch { return ['BTC', 'ETH'] }
    })
    const [list, setList] = useState<Quote[]>([])
    const [reminderItem, setReminderItem] = useState<Quote | null>(null)
    const [targetPrice, setTargetPrice] = useState<number | null>(null)
    const [direction, setDirection] = useState<'above' | 'below'>('above')
    const [alerts, setAlerts] = useState<{ id: string; symbol: string; targetPrice: number; direction: 'above' | 'below' }[]>(() => {
      try { return JSON.parse(localStorage.getItem('exchange-market-alerts') || '[]') } catch { return [] }
    })
    const [messageApi, contextHolder] = message.useMessage();
    const previousPrices = React.useRef<Record<string, number>>({})
    const alertsRef = React.useRef(alerts)
    const startWithFn = (str: string) => {
        return str.startsWith('-')
    }

    const toTradingView = (name:string)=>{
       navigate(`/home/bazaar/tradingView?type=${name}`)
    }

    const visibleList = useMemo(() => list.filter((item) => {
      const matchesSearch = `${item.name.label}${item.name.value}`.toLowerCase().includes(search.toLowerCase())
      return matchesSearch && (filter === '全部' || favorites.includes(item.name.value))
    }), [favorites, filter, search, list])

    const toggleFavorite = (symbol: string) => {
      setFavorites((current) => current.includes(symbol) ? current.filter((item) => item !== symbol) : [...current, symbol])
    }

    useEffect(() => { localStorage.setItem('exchange-market-favorites', JSON.stringify(favorites)) }, [favorites])
    useEffect(() => {
      alertsRef.current = alerts
      localStorage.setItem('exchange-market-alerts', JSON.stringify(alerts))
    }, [alerts])

    useEffect(() => {
      const load = () => marketOverviewApi().then((res) => {
        if (res?.code === 200) {
          const nextList = (res.data || []).map((item) => {
            const asset = String(item.symbol).replace('USDT', '')
            return {
              name: { label: labelMap[asset] || asset, value: asset, img: imageMap[asset] },
              newPrice: item.price,
              range: `${item.changePct >= 0 ? '+' : ''}${item.changePct}%`,
              marketValue: item.marketValue
            }
          })
          const currentPrices = Object.fromEntries(nextList.map((item) => [item.name.value, Number(item.newPrice)]))
          const triggered = alertsRef.current.filter((alert) => {
            const previous = previousPrices.current[alert.symbol]
            const current = currentPrices[alert.symbol]
            if (current === undefined || previous === undefined) return false
            return alert.direction === 'above'
              ? previous < alert.targetPrice && current >= alert.targetPrice
              : previous > alert.targetPrice && current <= alert.targetPrice
          })
          if (triggered.length) {
            triggered.forEach((alert) => messageApi.success(`${alert.symbol} 已${alert.direction === 'above' ? '达到' : '跌至'}提醒价格 ${alert.targetPrice}`))
            setAlerts((current) => current.filter((alert) => !triggered.some((item) => item.id === alert.id)))
          }
          previousPrices.current = currentPrices
          setList(nextList)
        } else {
          messageApi.error(res?.msg || '市场行情加载失败')
        }
      }).catch(() => messageApi.error('市场行情加载失败'))
      load()
      const timer = window.setInterval(load, 5000)
      return () => window.clearInterval(timer)
    }, [messageApi])

    const saveReminder = () => {
      if (!reminderItem || !targetPrice || targetPrice <= 0) {
        messageApi.warning('请输入有效提醒价格')
        return
      }
      setAlerts((current) => [...current, {
        id: `${reminderItem.name.value}-${Date.now()}`,
        symbol: reminderItem.name.value,
        targetPrice,
        direction
      }])
      messageApi.success(`已创建 ${reminderItem.name.value} 模拟价格提醒`)
      setReminderItem(null)
    }

    return (<div className='currencyDom'>
        {contextHolder}
        <div className="market-heading">
          <div><h5>市场行情</h5><p className="tips">追踪热门资产价格、涨跌幅与市值，快速进入交易。</p></div>
          <div className="market-tools"><Segmented value={filter} onChange={(value) => setFilter(value as '全部' | '自选')} options={['全部', '自选']} /><Input allowClear prefix="⌕" placeholder="搜索币种" value={search} onChange={(event) => setSearch(event.target.value)} /></div>
        </div>
        <div className='listDom'>
            <Row className='titleRow'>
                <Col span={12}>名称</Col>
                <Col span={3}>最新价</Col>
                <Col span={3}>涨跌幅</Col>
                <Col span={3}>市值</Col>
                <Col span={3}>操作</Col>
            </Row>
            {
                visibleList.map(Item => {
                    return (
                        <Row className='dataRow' key={Item.name.value}>
                            <Col span={12} className='nameCol'>
                                <Button type="text" className="favorite-btn" onClick={() => toggleFavorite(Item.name.value)}>{favorites.includes(Item.name.value) ? <StarFilled /> : <StarOutlined />}</Button>
                                <img src={Item.name.img || USDTImg} alt={Item.name.value} />
                                <div>
                                    <p className='labelP'>{Item.name.label}</p>
                                    <p className='nameP'>{Item.name.value}</p>
                                </div>
                            </Col>
                            <Col span={3}>
                                <span className='textSpan'>${Item.newPrice}</span>

                            </Col>
                            <Col span={3}>
                                <span className='textSpan' style={startWithFn(Item.range) === true ? { color: '#ec0a2b' } : { color: '#10d269' }}>{Item.range}</span>

                            </Col>
                            <Col span={3}>
                                <span className='textSpan'>{Item.marketValue ?? '--'}</span>

                            </Col>
                            <Col span={3} className="action-col">
                                <Button type="text" onClick={()=>toTradingView(Item.name.value)}>交易</Button>
                                <Button type="text" onClick={() => { setReminderItem(Item); setTargetPrice(Number(Item.newPrice)); setDirection('above') }}>
                                  提醒{alerts.some((alert) => alert.symbol === Item.name.value) ? ` (${alerts.filter((alert) => alert.symbol === Item.name.value).length})` : ''}
                                </Button>
                            </Col>
                        </Row>
                    )
                })
            }

        </div>
        {!visibleList.length && <div className="market-empty">没有找到匹配的资产</div>}
        <Modal open={Boolean(reminderItem)} title={`${reminderItem?.name.value || ''} 模拟价格提醒`} onCancel={() => setReminderItem(null)} onOk={saveReminder} okText="创建提醒" cancelText="取消">
          <Tag color="gold">提醒仅在本页面打开时监测</Tag>
          <p style={{ marginTop: 16 }}>当后台模拟行情触及目标价格时提醒一次，触发后会自动移除。</p>
          <Select value={direction} onChange={setDirection} style={{ width: '100%', marginBottom: 12 }} options={[
            { value: 'above', label: '价格达到或高于' },
            { value: 'below', label: '价格达到或低于' }
          ]} />
          <InputNumber value={targetPrice} min={0.00000001} onChange={setTargetPrice} style={{ width: '100%' }} />
          {alerts.length > 0 && <div style={{ marginTop: 16 }}><strong>待触发提醒</strong>{alerts.map((alert) => <p key={alert.id}>{alert.symbol} {alert.direction === 'above' ? '≥' : '≤'} {alert.targetPrice} <Button type="link" onClick={() => setAlerts((current) => current.filter((item) => item.id !== alert.id))}>移除</Button></p>)}</div>}
        </Modal>
    </div>)
}

export default Index
