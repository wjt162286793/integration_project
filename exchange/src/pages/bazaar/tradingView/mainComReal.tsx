import React, { useEffect, useRef, useState } from 'react'
import { Button, Modal } from 'antd'
import { useNavigate } from 'react-router-dom'
import { ColorType, createChart, CandlestickSeries, HistogramSeries, LineSeries } from 'lightweight-charts'
import { marketKlineApi } from '@/api'

const toolDetails: Record<string, string> = {
  '现货网格': '适用于区间震荡的演示策略。真实网格下单与收益计算尚未开放。',
  '现货马丁格尔': '按预设间隔分批挂单的策略说明。此处只展示策略用途，不会自动创建委托。',
  '策略交易': '策略运行、风险参数和历史表现目前仅为演示说明。',
  '现货跟单': '跟随交易员的服务尚未开放，不会连接或复制任何真实账户。'
}

const MainComReal: React.FC<{ symbol: string }> = ({ symbol }) => {
  const ref = useRef<HTMLDivElement>(null)
  const [error, setError] = useState('')
  const [selectedTool, setSelectedTool] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    let chart: ReturnType<typeof createChart> | null = null
    let onResize: (() => void) | undefined
    let disposed = false
    const load = async () => {
      try {
        setError('')
        const res = await marketKlineApi({ symbol, interval: '15m', limit: 500 })
        if (disposed) return
        if (res?.code !== 200 || !res.data?.length || !ref.current) {
          setError(res?.msg || '暂无行情数据')
          return
        }
        chart = createChart(ref.current, { width: ref.current.clientWidth, height: 400, layout: { textColor: '#fff', background: { type: ColorType.Solid as const, color: '#000' } } })
        const resize = () => {
          if (ref.current) chart?.applyOptions({ width: ref.current.clientWidth })
        }
        window.addEventListener('resize', resize)
        const candles = chart.addSeries(CandlestickSeries, {
          upColor: '#26a69a',
          downColor: '#ef5350',
          borderVisible: false,
          wickUpColor: '#26a69a',
          wickDownColor: '#ef5350'
        })
        const line = chart.addSeries(LineSeries, { color: '#2962ff', lineWidth: 2, priceScaleId: 'right' })
        const volume = chart.addSeries(HistogramSeries, { color: '#26a69a', priceFormat: { type: 'volume' }, priceScaleId: '' })
        candles.setData(res.data)
        line.setData(res.data.map((item) => ({ time: item.time, value: item.close })))
        volume.setData(res.data.map((item) => ({ time: item.time, value: item.volume, color: item.close >= item.open ? '#26a69a' : '#ef5350' })))
        chart.timeScale().fitContent()
        window.setTimeout(resize, 0)
        onResize = resize
      } catch {
        setError('行情数据加载失败')
      }
    }
    load()
    return () => {
      disposed = true
      if (chart) {
        if (onResize) window.removeEventListener('resize', onResize)
        chart.remove()
      }
    }
  }, [symbol])

  return <div className="tradingmainDom">
    <div className="topTitle"><h5>图表</h5>{error && <span>{error}</span>}</div>
    <div className="mainChartOutDom"><div ref={ref} className="mainChartDom" /></div>
    <div className="chartBottomDom"><h5>工具 · 策略说明</h5><ul className="toolsUl">
      <li role="button" tabIndex={0} onClick={() => setSelectedTool('现货网格')}><p className="label">现货网格</p><p>低买高卖 / 震荡行情 / 区间策略演示</p></li>
      <li role="button" tabIndex={0} onClick={() => setSelectedTool('现货马丁格尔')}><p className="label">现货马丁格尔</p><p>信号触发 / 震荡行情 / 分批加仓</p></li>
      <li role="button" tabIndex={0} onClick={() => setSelectedTool('策略交易')}><p className="label">策略交易</p><p>查看策略说明与当前开放能力</p></li>
      <li role="button" tabIndex={0} onClick={() => setSelectedTool('现货跟单')}><p className="label">现货跟单</p><p>了解跟单功能当前状态</p></li>
    </ul></div>
    <Modal title={`${selectedTool} · 演示说明`} open={Boolean(selectedTool)} onCancel={() => setSelectedTool('')} footer={[
      <Button key="close" onClick={() => setSelectedTool('')}>关闭</Button>,
      <Button key="spot" type="primary" onClick={() => navigate('/home/trade/spot')}>前往现货交易</Button>
    ]}>
      <p>{toolDetails[selectedTool] || ''}</p>
      <p>演示内容不会自动下单，也不构成投资建议。</p>
    </Modal>
  </div>
}

export default MainComReal
