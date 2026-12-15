import type { Merchant } from '@/api'
import React, { useEffect, useState } from 'react'
import { Button, Col, InputNumber, Modal, Row, Tag, message } from 'antd'
import { useNavigate } from 'react-router-dom'
import { createOtcOrderApi, otcMerchantsApi } from '@/api'

const OtcListReal: React.FC<{ side: 'buy' | 'sell' }> = ({ side }) => {
  const [data, setData] = useState<Merchant[]>([])
  const [selected, setSelected] = useState<Merchant | null>(null)
  const [amount, setAmount] = useState<number | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [messageApi, contextHolder] = message.useMessage()
  const navigate = useNavigate()
  useEffect(() => {
    otcMerchantsApi({ side }).then((res) => {
      if (res?.code === 200) setData(res.data || [])
      else messageApi.error(res?.msg || '商家列表加载失败')
    }).catch(() => messageApi.error('商家列表加载失败'))
    setSelected(null)
    setAmount(null)
  }, [side, messageApi])
  const submitOrder = async () => {
    if (!selected || !amount || amount <= 0) {
      messageApi.warning('请输入交易数量')
      return
    }
    setSubmitting(true)
    try {
      const res = await createOtcOrderApi({ merchantId: selected.id, side, amount })
      if (res?.code !== 200) {
        messageApi.error(res?.msg || '订单创建失败')
        return
      }
      messageApi.success('演示订单已创建，前往完成模拟支付')
      navigate(`/home/buyCoin/fast/payMethod?pay_id=${res.id}`)
    } catch {
      messageApi.error('订单创建失败')
    } finally {
      setSubmitting(false)
    }
  }
  return <div>{contextHolder}
    <Row className="titleRow"><Col span={8}>商家</Col><Col span={4}>单价</Col><Col span={6}>数量/限额</Col><Col span={3}>支付方式</Col><Col span={3}>操作</Col></Row>
    {data.map((item) => <Row key={item.id} className="dataRow">
      <Col span={8}><p className="nameP">{item.name} <Tag color="gold">模拟</Tag></p><p>{item.orderCount}单 · {item.completionRate}%成交率 · {item.responseTime}</p></Col>
      <Col span={4}><p className="nameP">{item.unitPrice} CNY</p></Col>
      <Col span={6}><p>{item.availableAmount}</p><p>{item.minLimit} - {item.maxLimit} CNY</p></Col>
      <Col span={3}>{item.paymentMethod}</Col>
      <Col span={3}><Button type="primary" onClick={() => { setSelected(item); setAmount(null) }}>{side === 'buy' ? '购买' : '出售'}</Button></Col>
    </Row>)}
    {!data.length && <div className="empty-orders">演示商家加载中或暂不可用</div>}
    <Modal title={`${side === 'buy' ? '向商家购买' : '向商家出售'} USDT`} open={Boolean(selected)} onCancel={() => setSelected(null)} onOk={submitOrder} confirmLoading={submitting} okText="创建演示订单" cancelText="取消">
      {selected && <>
        <Tag color="gold">模拟商家 · 不涉及真实资金</Tag>
        <p>{selected.name} · 单价 {selected.unitPrice} CNY/USDT · {selected.paymentMethod}</p>
        <InputNumber min={0.00000001} precision={side === 'buy' ? 2 : 6} value={amount} onChange={setAmount} style={{ width: '100%' }} placeholder={side === 'buy' ? `输入支付金额 ${selected.minLimit}-${selected.maxLimit} CNY` : '输入出售 USDT 数量'} />
        <p style={{ color: '#888', marginTop: 8 }}>{side === 'buy' ? '输入 CNY 金额，系统将按演示报价计算到账 USDT。' : `订单折合金额需为 ${selected.minLimit}-${selected.maxLimit} CNY。`}</p>
      </>}
    </Modal>
  </div>
}

export default OtcListReal
