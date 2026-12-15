import React, { useEffect, useState } from 'react'
import { Button, Row, Col, Tag, Checkbox, message } from 'antd'
import { useNavigate } from 'react-router-dom';
import { Radio, Card, type RadioChangeEvent, type CheckboxProps } from 'antd';
import type { CheckboxGroupProps } from 'antd/es/checkbox';
import {
  RightOutlined,
} from '@ant-design/icons';
import './index.less'
import useAuthCheck from '@/hooks/useAuthCheck'; // 导入登录检查Hook
import { type PaymentOrder, buyInfoApi, orderApi, cancelOrderApi,payhdApi } from '@/api'
import { useSearchParams } from 'react-router-dom';
import { getAuthToken } from '../../../../../shared/auth-runtime'

const options: CheckboxGroupProps<string>['options'] = [
  { label: '支付宝', value: 'zfb' },
  { label: '微信支付', value: 'wx' },
];


const Index: React.FC = () => {

  const [searchParams] = useSearchParams();


  const islogin = useAuthCheck()

  const [payType, setPayType] = useState('')
  const changeRadio = (e: RadioChangeEvent) => {
    setPayType(e.target.value)
  }

  const navigate = useNavigate();

  const [checked, setChecked] = useState(false);
  const [payLoading, setPayLoading] = useState(false)
  const onChangeForm: CheckboxProps["onChange"] = (e) => {
    setChecked(e.target.checked)
  }

  const [order, setOrder] = useState(false)
  const [orderLoading, setOrderLoading] = useState(false)

  const orderHandler = async () => {
    if (!payInfo?.id || !payType) {
      messageApi.warning('请先选择支付方式')
      return
    }
    if (!checked) {
      messageApi.warning('请先确认委托单信息')
      return
    }
    setOrderLoading(true)
    try {
      const res = await orderApi({
        id: payInfo.id,
        pay_from: payType,
        pay_with: 'demo'
      })
      if (res.code === 200) {
        messageApi.success('委托单下单成功,请尽快支付');
        setPayInfo({ ...payInfo, status: 'pending', pay_from: payType })
        setOrder(true)
      } else {
        messageApi.error(res.msg || '委托单下单失败，请重试')
      }
    } catch {
      messageApi.error('委托单下单失败，请重试')
    } finally {
      setOrderLoading(false)
    }
  }

  const [payInfo, setPayInfo] = useState<PaymentOrder | null>(null)
  const payId = searchParams.get('pay_id')
  const [messageApi, contextHolder] = message.useMessage()

  useEffect(() => {
    if (!payId || payInfo?.id !== payId || payInfo.status !== 'pending') return
    let disposed = false
    let socket: WebSocket | undefined
    let retry: number | undefined
    const connect = () => {
      const token = getAuthToken()
      if (disposed || !token) return
      const scheme = location.protocol === 'https:' ? 'wss://' : 'ws://'
      const url = import.meta.env.VITE_WS_URL || scheme + location.host
      const ws = new WebSocket(url + '/pay')
      socket = ws
      ws.onopen = () => {
        if (!disposed) ws.send(JSON.stringify({ id: payId, token }))
      }
      ws.onmessage = (event) => {
        if (disposed) return
        try {
          const { id, status } = JSON.parse(event.data)
          if (id === payId && (status === 'success' || status === 'cancel')) {
            setPayInfo(previous => previous && previous.id === id ? { ...previous, status } : previous)
          }
        } catch { messageApi.error('无法解析订单状态') }
      }
      ws.onclose = ({ code }) => {
        if (!disposed && code !== 1000 && code !== 1008) retry = window.setTimeout(connect, 3000)
      }
    }
    connect()
    return () => {
      disposed = true
      window.clearTimeout(retry)
      socket?.close(1000, '结束监听')
    }
  }, [payId, payInfo?.id, payInfo?.status, messageApi])

  const payHandler = async () => {
    if (!payInfo?.id || payLoading) return
    setPayLoading(true)
    try {
      const res = await payhdApi({
        id: payInfo.id,
        pay_from: payType,
        pay_with: 'chinaBank'
      })
      if (res.code === 200) {
        messageApi.success('演示支付成功')
        setPayInfo({ ...payInfo, status: 'success' })

      } else {
        messageApi.error(res.msg || '模拟支付失败，请重试')
      }
    } catch {
      messageApi.error('模拟支付失败，请重试')
    } finally {
      setPayLoading(false)
    }
  }

  const jumptoPortal = () => {
    navigate('/home/buyCoin/fast/portal')
  }
  const cancelHandler = () => {
    if (!payInfo?.id) return
    cancelOrderApi({ id: payInfo.id }).then(res => {
      if (res.code === 200) {
        messageApi.success('取消支付')
        setPayInfo(res.data)

      } else messageApi.error(res.msg || '取消订单失败')
    }).catch(() => messageApi.error('取消订单失败'))
  }

  const callBack = ()=>{
    navigate('/home/buyCoin/fast/portal')
  }


  useEffect(() => {
    let current = true
    setPayInfo(null)
    if (!payId) return
    buyInfoApi({ id: payId }).then(res => {
      if (!current) return
      if (res.code === 200) setPayInfo(res.data)
      else messageApi.error(res.msg || '该交易单不存在')
    }).catch(() => { if (current) messageApi.error('加载订单失败') })
    return () => { current = false }
  }, [payId, messageApi])

  useEffect(() => {
    if (payInfo) {
      const orderPlaced = ['pending', 'cancel', 'success'].includes(payInfo.status)
      setOrder(orderPlaced)
      if (orderPlaced) {
        setPayType(payInfo.pay_from || '')
        setChecked(true)
      } else {
        setPayType('')
        setChecked(false)
      }
    }
  }, [payInfo])


  return (
    <>
      {
        islogin ? (<div className='payMethodDom'>
          {/* 必须渲染contextHolder以提供message上下文 */}
          {contextHolder}
          <p className='breadCrumbs'>
            <span className='breadCrumbsItem' onClick={jumptoPortal}>快捷交易</span>
            &nbsp;<RightOutlined />&nbsp;
            <span className='breadCrumbsItem'>选择付款方式</span>
          </p>
          <h3>选择付款方式</h3>
          <Radio.Group
            block
            options={options}
            value={payType}
            optionType="button"
            onChange={changeRadio}
            disabled={order} // 添加禁用条件
          />
          {
            payType && payInfo && (<>
              <h3>选择委托单</h3>

              <Row>
                <Col span={12} className='colItem'>
                  <Card type="inner" title="委托单">
                    <div className='delegateDom'>
                      <div className='delegateTitle'>
                        <Tag color="#bcff2f" style={{ padding: '6px 8px' }}><span style={{ color: '#000' }}>推荐</span></Tag>
                        <span className='coinNum'>{`${payInfo.to_value} ${payInfo.to_type}`}</span>
                      </div>
                      <div className='entrustInfo'>
                        <div className='left'>
                          <h6 className='bankTitle'>中华XX银行</h6>
                          <span>21000单 . 99.9%成交率 . 20s</span>
                        </div>
                        <Checkbox
                          onChange={onChangeForm}
                          checked={checked}
                          disabled={order} // 添加禁用条件
                        >确认委托单信息</Checkbox>
                      </div>
                      
                      <Button style={{ width: '100%' }} type='primary' loading={orderLoading} disabled={order} onClick={orderHandler}>下&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;单</Button>
                    </div>
                  </Card>
                </Col>
                <Col span={12} className='colItem'>
                  <Card type="inner" title="订单预览">
                    <p className='infoItem'>
                      <span className='normal'>交易类型</span>
                      <span className='weight'>{payInfo.pay_type === 'buy' ? '购买' : '出售'}</span>
                    </p>
                    <p className='infoItem'>
                      <span className='normal'>我要支付</span>
                      <span className='weight'>{`${payInfo.to_value} ${payInfo.to_type}`}</span>
                    </p>

                    <p className='infoItem'>
                      <span className='normal'>买币途径</span>
                      <span className='weight'>{payType === 'zfb' ? '支付宝' : '微信'}</span>
                    </p>
                    <p className='infoItem'>
                      <span className='normal'>我将收到</span>
                      <span className='weight'>{`${payInfo.get_value} ${payInfo.get_type}`}</span>
                    </p>
                  </Card>
                </Col>
              </Row>
            </>)
          }
          {
            (payInfo && payType && order) && (<>
              <h3>订单详情</h3>
              <Row>
                <Col span={12}>
                  <div className='orderInfoDom'>
                    <p className='orderItem'>
                      <span>订单号</span>
                      <span>{payInfo.id}</span>
                    </p>
                    <p className='orderItem'>
                      <span>下单时间</span>
                      <span>{payInfo.create_time}</span>
                    </p>
                    <p className='orderItem'>
                      <span>数量</span>
                      <span>{`${payInfo.to_value} ${payInfo.to_type}`}</span>
                    </p>
                    <p className='orderItem'>
                      <span>总金额</span>
                      <span>{`${payInfo.get_value} ${payInfo.get_type}`}</span>
                    </p>
                    <p className='orderItem'>
                      <span>支付方式</span>
                      <span>{payInfo.pay_from === 'zfb' ? '支付宝' : '微信'}</span>
                    </p>
                  </div>
                </Col>
                {
                  (payInfo.status === 'pending' || !payInfo.status) && (
                    <Col span={12}>
                      <div className="demo-payment-card">
                        <Tag color="gold">演示支付入口</Tag>
                        <p>不会展示或调用真实收款码、银行账户或支付渠道。</p>
                        <p>点击下方“我已支付”仅更新当前账号的演示订单和演示余额。</p>
                      </div>
                    </Col>
                  )
                }

              </Row>
              {
                (payInfo.status === 'pending' || !payInfo.status) && (
                  <p style={{ color: '#a86b00' }}>仅用于本地演示，不会产生真实付款；请勿在此页面输入或转账。</p>
                )
              }

              {
                (payInfo.status === 'pending' || !payInfo.status) && (
                  <div className='paySureDom'>
                    <Button type='primary' loading={payLoading} onClick={payHandler}>我已支付</Button>
                    <Button type="link" style={{ color: '#000' }} onClick={cancelHandler}>取消支付</Button>
                  </div>
                )
              }
              {
                payInfo.status === 'cancel' && (
                  <div className='paySureDom'>
                    <p className='cancelTitle'>订单已取消</p>
                    <Button type='primary' onClick={callBack} style={{ marginLeft: '24px' }}>返回</Button>
                  </div>
                )
              }
              {
                payInfo.status === 'success' && (
                  <div className='paySureDom'>
                    <p className='successTitle'>支付成功</p>
                    <Button type='primary' onClick={callBack} style={{ marginLeft: '24px' }}>返回</Button>
                  </div>
                )
              }


            </>
            )
          }


        </div>) : <></>
      }
    </>

  )
}

export default Index
