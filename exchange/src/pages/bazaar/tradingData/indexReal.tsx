import type { Market } from '@/api'
import React, { useEffect, useState } from 'react'
import { Table, Tag, message } from 'antd'
import { marketOverviewApi } from '@/api'
import './index.less'

const TradingDataReal: React.FC = () => {
  const [data, setData] = useState<Market[]>([])
  const [messageApi, contextHolder] = message.useMessage()
  useEffect(() => {
    const load = () => marketOverviewApi().then((res) => {
      if (res?.code === 200) setData(res.data || [])
      else messageApi.error(res?.msg || '交易数据加载失败')
    }).catch(() => messageApi.error('交易数据加载失败'))
    load()
    const timer = window.setInterval(load, 5000)
    return () => window.clearInterval(timer)
  }, [messageApi])
  return <div className="tradingDom">{contextHolder}<div className="trading-data-panel"><h3>交易数据 <Tag color="gold">实时模拟</Tag></h3><Table rowKey="symbol" dataSource={data} pagination={{ pageSize: 10 }} locale={{ emptyText: '暂无交易数据' }} columns={[
    { title: '交易对', dataIndex: 'symbol' },
    { title: '最新价', dataIndex: 'price', render: (value: number) => Number(value).toLocaleString(undefined, { maximumFractionDigits: value < 1 ? 6 : 2 }) },
    { title: '涨跌幅', dataIndex: 'changePct', render: (value: number) => `${value >= 0 ? '+' : ''}${value}%` },
    { title: '24h 模拟成交量', dataIndex: 'volume', render: (value: number) => Number(value).toLocaleString(undefined, { maximumFractionDigits: 2 }) },
  ]} /></div></div>
}

export default TradingDataReal
