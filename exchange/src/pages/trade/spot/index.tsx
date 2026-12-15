import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Button, InputNumber, Table, Tag, message } from 'antd'
import { StarFilled, StarOutlined } from '@ant-design/icons'
import { ColorType, createChart, CandlestickSeries, HistogramSeries } from 'lightweight-charts'
import { assetsApi, cancelSpotOrderApi, createSpotOrderApi, marketKlineApi, marketOverviewApi, orderBookApi, spotOrdersApi } from '@/api'
import './index.less'

type Order = { id: string; side: 'buy' | 'sell'; price: number; amount: number; status: string; source?: string }
type Market = { symbol: string; price: number; changePct: number }
type BookRow = { price: number; amount: number }

const SpotChart: React.FC<{ symbol?: string }> = ({ symbol }) => {
  const ref = useRef<HTMLDivElement>(null)
  const [hasData, setHasData] = useState(false)
  useEffect(() => {
    if (!symbol || !ref.current) return
    let chart: ReturnType<typeof createChart> | null = null
    let disposed = false
    marketKlineApi({ symbol, interval: '15m', limit: 500 }).then((res) => {
      if (disposed || res?.code !== 200 || !res.data?.length || !ref.current) return
      setHasData(true)
      chart = createChart(ref.current, {
        width: ref.current.clientWidth,
        height: 320,
        layout: { textColor: '#687386', background: { type: ColorType.Solid as const, color: '#fff' } },
        grid: { vertLines: { color: '#edf1f7' }, horzLines: { color: '#edf1f7' } },
        rightPriceScale: { borderColor: '#edf1f7' },
        timeScale: { borderColor: '#edf1f7' }
      })
      const candles = chart.addSeries(CandlestickSeries, {
        upColor: '#0baf70', downColor: '#e33e54', borderVisible: false,
        wickUpColor: '#0baf70', wickDownColor: '#e33e54'
      })
      const volume = chart.addSeries(HistogramSeries, { priceFormat: { type: 'volume' }, priceScaleId: '' })
      candles.setData(res.data)
      volume.setData(res.data.map((item) => ({
        time: item.time, value: item.volume,
        color: item.close >= item.open ? 'rgba(11,175,112,.45)' : 'rgba(227,62,84,.45)'
      })))
      chart.timeScale().fitContent()
    })
    return () => {
      disposed = true
      chart?.remove()
    }
  }, [symbol])
  return <div className="spot-chart">{!hasData && <div className="chart-empty">暂无价格走势数据</div>}<div ref={ref} className="spot-chart-canvas" /></div>
}

const SpotTrade: React.FC = () => {
  const [markets, setMarkets] = useState<Market[]>([])
  const [selected, setSelected] = useState<Market | null>(null)
  const [side, setSide] = useState<'buy' | 'sell'>('buy')
  const [price, setPrice] = useState(0)
  const [amount, setAmount] = useState(0)
  const [orders, setOrders] = useState<Order[]>([])
  const [book, setBook] = useState<{ midPrice?: number; asks: BookRow[]; bids: BookRow[] }>({ asks: [], bids: [] })
  const [balances, setBalances] = useState<{ asset: string; available: number }[]>([])
  const [orderFilter, setOrderFilter] = useState<'open' | 'closed'>('open')
  const [submitting, setSubmitting] = useState(false)
  const [favorite, setFavorite] = useState(false)
  const [messageApi, contextHolder] = message.useMessage()
  const total = useMemo(() => price * amount, [price, amount])
  const baseAsset = selected?.symbol.replace('USDT', '') || ''
  const availableBalance = balances.find((item) => item.asset === (side === 'buy' ? 'USDT' : baseAsset))?.available || 0

  const selectMarket = (market: Market) => {
    setSelected(market)
    setPrice(market.price)
  }
  const loadOrders = React.useCallback(() => spotOrdersApi({ status: orderFilter }).then((res) => {
    if (res?.code === 200) setOrders(res.data || [])
    else messageApi.error(res?.msg || '委托列表加载失败')
  }).catch(() => messageApi.error('委托列表加载失败')), [orderFilter, messageApi])
  const loadBalances = () => assetsApi().then((res) => {
    if (res?.code === 200) setBalances(res.data || [])
  })
  useEffect(() => {
    const loadMarkets = (initial = false) => marketOverviewApi().then((res) => {
      if (res?.code === 200) {
        const next = res.data || []
        setMarkets(next)
        if (initial && next[0]) {
          setSelected((current) => current || next[0])
          setPrice((current) => current || next[0].price)
        } else {
          setSelected((current) => next.find((item: Market) => item.symbol === current?.symbol) || current)
        }
      }
    }).catch(() => messageApi.error('行情加载失败'))
    loadMarkets(true)
    const timer = window.setInterval(() => loadMarkets(), 5000)
    loadBalances()
    return () => window.clearInterval(timer)
  }, [messageApi])
  const symbol = selected?.symbol
  useEffect(() => {
    if (!symbol) return
    const loadBook = () => orderBookApi({ symbol }).then((res) => {
      if (res?.code === 200) setBook(res.data)
    }).catch(() => messageApi.error('模拟订单簿加载失败'))
    loadBook()
    const timer = window.setInterval(loadBook, 1200)
    loadOrders()
    return () => window.clearInterval(timer)
  }, [symbol, loadOrders, messageApi])
  const submitOrder = async () => {
    if (!selected || !amount || amount <= 0 || !price || price <= 0) {
      messageApi.warning('请输入下单数量')
      return
    }
    setSubmitting(true)
    try {
      const res = await createSpotOrderApi({ symbol: selected.symbol, side, orderType: 'limit', price, amount })
      if (res?.code !== 200) {
        messageApi.error(res?.msg || '下单失败')
        return
      }
      setAmount(0)
      loadOrders()
      loadBalances()
      messageApi.success(`模拟${side === 'buy' ? '买入' : '卖出'}委托已提交，余额已冻结`)
    } catch {
      messageApi.error('下单失败')
    } finally {
      setSubmitting(false)
    }
  }
  const cancelOrder = async (id: string) => {
    try {
      const res = await cancelSpotOrderApi(id)
      if (res?.code !== 200) {
        messageApi.error(res?.msg || '撤单失败')
        return
      }
      messageApi.success('模拟委托已撤销，冻结余额已释放')
      loadOrders()
      loadBalances()
    } catch {
      messageApi.error('撤单失败')
    }
  }

  const orderColumns = [
    { title: '方向', dataIndex: 'side', render: (value: string) => <span className={value === 'buy' ? 'buy-text' : 'sell-text'}>{value === 'buy' ? '买入' : '卖出'}</span> },
    { title: '价格', dataIndex: 'price', render: (value: number) => value.toLocaleString() },
    { title: '数量', dataIndex: 'amount' },
    { title: '状态', dataIndex: 'status', render: (value: string, row: Order) => <Tag color={row.source === 'sample' ? 'gold' : value === 'open' ? 'blue' : 'default'}>{row.source === 'sample' ? '展示样例' : value === 'open' ? '挂单中' : value === 'cancelled' ? '已撤销' : value}</Tag> },
    { title: '类型', render: (_: unknown, row: Order) => <Tag color="gold">{row.source === 'sample' ? '演示样例' : '模拟委托'}</Tag> },
    { title: '操作', render: (_: unknown, row: Order) => row.status === 'open' && row.source !== 'sample' ? <Button type="link" onClick={() => cancelOrder(row.id)}>撤单</Button> : '—' },
  ]
  const bookRows = [...book.asks.slice().reverse(), ...book.bids]
  const maxBookAmount = Math.max(...bookRows.map((row) => row.amount), 0.001)
  const renderBookRow = (row: BookRow, type: 'ask' | 'bid') => {
    const ratio = Math.max(8, (row.amount / maxBookAmount) * 100)
    const tint = type === 'ask' ? 'rgba(227,62,84,.14)' : 'rgba(11,175,112,.14)'
    return <div className="depth-row" key={`${type}-${row.price}`} style={{ background: `linear-gradient(to left, ${tint} ${ratio}%, transparent ${ratio}%)` }}>
      <span className={type === 'ask' ? 'sell-text' : 'buy-text'}>{row.price.toLocaleString()}</span>
      <span>{row.amount.toFixed(6)}</span>
    </div>
  }

  return (
    <div className="spot-page">
      {contextHolder}
      <div className="spot-topbar">
        <div className="pair-title"><button className="favorite" onClick={() => setFavorite(!favorite)}>{favorite ? <StarFilled /> : <StarOutlined />}</button><div><h2>{selected?.symbol || '--'}</h2><span>现货交易</span></div></div>
        <div className="ticker"><strong className="buy-text">{selected?.price?.toLocaleString() || '--'}</strong><span>≈ ${selected?.price?.toLocaleString() || '--'} </span><b className={(selected?.changePct || 0) >= 0 ? 'buy-text' : 'sell-text'}>{selected ? `${selected.changePct >= 0 ? '+' : ''}${selected.changePct}%` : '--'}</b></div>
        <div className="market-switch">{markets.map((market) => <button className={market.symbol === selected?.symbol ? 'selected' : ''} key={market.symbol} onClick={() => selectMarket(market)}>{market.symbol}</button>)}</div>
      </div>
      <div className="spot-grid">
        <section className="chart-card"><div className="chart-head"><span>价格走势</span><span>15分钟 K 线</span></div><SpotChart symbol={selected?.symbol} /></section>
        <section className="orderbook-card"><div className="section-title">订单簿 <small><i className="live-dot" />实时模拟深度</small></div><div className="book-head"><span>价格(USDT)</span><span>数量</span></div><div className="book-rows">{book.asks.slice().reverse().map((row) => renderBookRow(row, 'ask'))}<div className="mid-price">{(book.midPrice || selected?.price)?.toLocaleString() || '--'} <small>USDT</small></div>{book.bids.map((row) => renderBookRow(row, 'bid'))}</div></section>
        <section className="form-card"><div className="section-title">下单 <small>模拟账户</small></div><div className="side-tabs"><button className={side === 'buy' ? 'active-buy' : ''} onClick={() => setSide('buy')}>买入</button><button className={side === 'sell' ? 'active-sell' : ''} onClick={() => setSide('sell')}>卖出</button></div><label>价格 (USDT)<InputNumber value={price} onChange={(value) => setPrice(value || 0)} controls={false} /></label><label>数量<InputNumber value={amount || null} onChange={(value) => setAmount(value || 0)} controls={false} placeholder="请输入数量" /></label><div className="amount-total">交易额 <span>{total.toFixed(2)} USDT</span></div><div className="balance-hint">可用 {availableBalance.toLocaleString(undefined, { maximumFractionDigits: 6 })} {side === 'buy' ? 'USDT' : baseAsset}</div><Button className="submit-order" type="primary" danger={side === 'sell'} loading={submitting} onClick={submitOrder}>{side === 'buy' ? '模拟买入' : '模拟卖出'} {baseAsset}</Button></section>
      </div>
      <section className="orders-card"><div className="section-title"><span>{orderFilter === 'open' ? '当前委托' : '历史委托'} <small>{orders.length} 条 · 模拟</small></span><div className="order-filter"><button className={orderFilter === 'open' ? 'active' : ''} onClick={() => setOrderFilter('open')}>当前委托</button><button className={orderFilter === 'closed' ? 'active' : ''} onClick={() => setOrderFilter('closed')}>历史委托</button></div></div>{orders.length ? <Table size="small" rowKey="id" columns={orderColumns} dataSource={orders} pagination={{ pageSize: 8 }} /> : <div className="empty-orders">{orderFilter === 'open' ? '暂无当前委托' : '暂无历史委托'}<br /><small>下单和撤单仅改变演示账户数据，不会撮合真实交易</small></div>}</section>
    </div>
  )
}

export default SpotTrade
