import React, { useEffect, useMemo, useState } from 'react'
import { Button, Card, Col, InputNumber, Modal, Progress, Row, Select, Statistic, Table, Tabs, Tag, message } from 'antd'
import { ArrowDownOutlined, ArrowUpOutlined, SwapOutlined, WalletOutlined } from '@ant-design/icons'
import './index.less'
import { assetLedgerApi, assetOperationApi, assetsApi } from '@/api'

type Asset = {
  key: string
  symbol: string
  name: string
  amount: number
  price: number
  change: number
  color: string
  available: number
  locked: number
  fundingAvailable: number
}

type LedgerEntry = { id: number; action: string; asset: string; amount: number; note: string; createdAt: string }

const Assets: React.FC = () => {
  const [assets, setAssets] = useState<Asset[]>([])
  const [ledger, setLedger] = useState<LedgerEntry[]>([])
  const [activeTab, setActiveTab] = useState('overview')
  const [modal, setModal] = useState<'充值' | '提现' | '划转' | null>(null)
  const [asset, setAsset] = useState('USDT')
  const [amount, setAmount] = useState<number | null>(null)
  const [direction, setDirection] = useState('spot_to_funding')
  const [submitting, setSubmitting] = useState(false)
  const [messageApi, contextHolder] = message.useMessage()

  const loadData = React.useCallback(() => {
    assetsApi().then((res) => {
      if (res?.code !== 200) {
        messageApi.error(res?.msg || '资产加载失败')
        return
      }
      setAssets((res.data || []).map((item) => ({
        key: item.asset,
        symbol: item.asset,
        name: item.asset,
        amount: Number(item.available) + Number(item.locked) + Number(item.fundingAvailable || 0),
        price: Number(item.price || 0),
        change: Number(item.change || 0),
        color: item.asset === 'BTC' ? '#f7931a' : item.asset === 'ETH' ? '#627eea' : item.asset === 'USDT' ? '#26a17b' : '#1769ff',
        available: Number(item.available || 0),
        locked: Number(item.locked || 0),
        fundingAvailable: Number(item.fundingAvailable || 0)
      })))
    }).catch(() => messageApi.error('资产加载失败'))
    assetLedgerApi().then((res) => {
      if (res?.code === 200) setLedger(res.data || [])
    }).catch(() => messageApi.error('资金流水加载失败'))
  }, [messageApi])

  useEffect(loadData, [loadData])

  const total = useMemo(() => assets.reduce((sum, item) => sum + item.amount * item.price, 0), [assets])
  const todayPnl = assets.reduce((sum, item) => sum + item.amount * item.price * item.change / 100, 0)

  const openAction = (action: '充值' | '提现' | '划转') => {
    setAsset('USDT')
    setAmount(null)
    setDirection('spot_to_funding')
    setModal(action)
  }

  const confirmAction = async () => {
    if (!modal || !amount || amount <= 0) {
      messageApi.warning('请输入大于 0 的数量')
      return
    }
    setSubmitting(true)
    const action = modal === '充值' ? 'deposit' : modal === '提现' ? 'withdraw' : 'transfer'
    try {
      const res = await assetOperationApi({ action, asset, amount, direction })
      if (res?.code !== 200) {
        messageApi.error(res?.msg || '模拟资产操作失败')
        return
      }
      messageApi.success(`${modal}成功，已更新演示账户`)
      setModal(null)
      loadData()
    } catch {
      messageApi.error('模拟资产操作失败')
    } finally {
      setSubmitting(false)
    }
  }

  const columns = [
    {
      title: '资产',
      dataIndex: 'symbol',
      render: (_: string, item: Asset) => (
        <div className="asset-name">
          <span className="asset-icon" style={{ background: item.color }}>{item.symbol.slice(0, 1)}</span>
          <div><strong>{item.symbol}</strong><small>{item.name}</small></div>
        </div>
      ),
    },
    { title: '数量', dataIndex: 'amount', render: (value: number) => value.toLocaleString(undefined, { maximumFractionDigits: 6 }) },
    { title: '最新价格', dataIndex: 'price', render: (value: number) => `$${value.toLocaleString()}` },
    { title: '美元估值', render: (_: unknown, item: Asset) => `$${(item.amount * item.price).toLocaleString(undefined, { maximumFractionDigits: 2 })}` },
    {
      title: '今日收益',
      render: (_: unknown, item: Asset) => <span className={item.change >= 0 ? 'positive' : 'negative'}>{item.change >= 0 ? '+' : ''}{(item.amount * item.price * item.change / 100).toFixed(2)} USDT</span>,
    },
    { title: '交易账户', render: (_: unknown, item: Asset) => `${item.available.toLocaleString(undefined, { maximumFractionDigits: 6 })} 可用 / ${item.locked.toLocaleString(undefined, { maximumFractionDigits: 6 })} 冻结` },
    { title: '资金账户', render: (_: unknown, item: Asset) => item.fundingAvailable.toLocaleString(undefined, { maximumFractionDigits: 6 }) },
    { title: '操作', render: () => <Button type="link" onClick={() => openAction('划转')}>划转</Button> },
  ]

  return (
    <div className="assets-page">
      {contextHolder}
      <div className="assets-heading">
        <div><span className="eyebrow">DEMO PORTFOLIO</span><h2>资产</h2><p>演示账户数据，仅用于模拟交易，不代表真实资金或可提现资产。</p></div>
        <div className="asset-actions">
          <Button onClick={() => openAction('充值')}>充值</Button>
          <Button onClick={() => openAction('提现')}>提现</Button>
          <Button type="primary" icon={<SwapOutlined />} onClick={() => openAction('划转')}>划转</Button>
        </div>
      </div>
      <Row gutter={[16, 16]} className="asset-stats">
        <Col xs={24} md={8}><Card><Statistic title="总资产估值 (USDT)" value={total} precision={2} prefix="$" suffix={<span className="muted">≈ ¥{(total * 7.18).toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>} /></Card></Col>
        <Col xs={24} md={8}><Card><Statistic title="今日收益" value={todayPnl} precision={2} prefix={todayPnl >= 0 ? <ArrowUpOutlined /> : <ArrowDownOutlined />} suffix=" USDT" valueStyle={{ color: todayPnl >= 0 ? '#0ecb81' : '#f6465d' }} /></Card></Col>
        <Col xs={24} md={8}><Card><Statistic title="资产币种" value={assets.length} prefix={<WalletOutlined />} suffix=" 种" /></Card></Col>
      </Row>
      <Card className="asset-card" bodyStyle={{ padding: 0 }}>
        <Tabs activeKey={activeTab} onChange={setActiveTab} items={[{ key: 'overview', label: '资产总览' }, { key: 'funding', label: '资金账户' }, { key: 'history', label: '资金流水' }]} />
        {activeTab === 'overview' && <Table rowKey="key" columns={columns} dataSource={assets} pagination={false} />}
        {activeTab === 'funding' && <div className="funding-panel"><div><h3>演示资金分布</h3>{assets.map(item => <p key={item.key}>{item.symbol}<strong>{item.fundingAvailable.toLocaleString(undefined, { maximumFractionDigits: 6 })} 可用</strong></p>)}<Progress percent={total ? 100 : 0} strokeColor="#1769ff" showInfo={false} /></div><div className="funding-note"><Tag color="gold">模拟账户</Tag><p>充值、提现和划转只更新本地演示账户余额；划转可在资金账户与交易账户之间移动余额。</p></div></div>}
        {activeTab === 'history' && <Table rowKey="id" dataSource={ledger} pagination={{ pageSize: 10 }} columns={[
          { title: '时间', dataIndex: 'createdAt', render: (value: string) => value ? new Date(value).toLocaleString() : '--' },
          { title: '类型', dataIndex: 'action', render: (value: string) => ({ deposit: '模拟充值', withdraw: '模拟提现', transfer: '账户划转', order_lock: '委托冻结', order_unlock: '撤单解冻', sample: '演示样例' }[value] || value) },
          { title: '资产', dataIndex: 'asset' },
          { title: '数量', dataIndex: 'amount', render: (value: number) => Number(value).toLocaleString(undefined, { maximumFractionDigits: 8 }) },
          { title: '说明', dataIndex: 'note' }
        ]} locale={{ emptyText: '暂无资金流水，完成演示操作后会记录在这里' }} />}
      </Card>
      <Modal title={`${modal}演示资产`} open={Boolean(modal)} confirmLoading={submitting} onCancel={() => setModal(null)} onOk={confirmAction} okText="确认操作" cancelText="取消">
        <div className="action-modal">
          <Tag color="gold">仅模拟</Tag>
          <p>{modal === '充值' ? '模拟金额将记入资金账户。' : modal === '提现' ? '从资金账户扣除演示余额，不会产生真实转账。' : '在资金账户与交易账户之间划转演示余额。'}</p>
          <Select value={asset} onChange={setAsset} options={assets.map(item => ({ value: item.symbol, label: item.symbol }))} />
          <InputNumber min={0.00000001} precision={8} value={amount} onChange={setAmount} placeholder="请输入数量" style={{ width: '100%', marginTop: 12 }} />
          {modal === '划转' && <Select value={direction} onChange={setDirection} style={{ width: '100%', marginTop: 12 }} options={[
            { value: 'spot_to_funding', label: '交易账户 → 资金账户' },
            { value: 'funding_to_spot', label: '资金账户 → 交易账户' }
          ]} />}
        </div>
      </Modal>
    </div>
  )
}

export default Assets
