import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Button, Card, Col, Drawer, List, Row, Segmented, Statistic, Tag, message } from 'antd'
import { AlertOutlined, CheckOutlined, CloseOutlined, ThunderboltOutlined } from '@ant-design/icons'
import { alertListApi, checkAlertRulesApi, updateAlertStatusApi } from '@/api'
import './index.less'

type AlertItem = { id: string; title: string; detail: string; level: string; source: string; time: string; status: string }
const AlertCenter: React.FC = () => {
  const [alerts, setAlerts] = useState<AlertItem[]>([])
  const [loading, setLoading] = useState(false)
  const [checking, setChecking] = useState(false)
  const [filter, setFilter] = useState('全部')
  const [active, setActive] = useState<AlertItem | null>(null)
  const [messageApi, contextHolder] = message.useMessage()
  const visible = useMemo(() => alerts.filter((item) => filter === '全部' || item.status === filter), [alerts, filter])
  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const response: any = await alertListApi()
      if (response?.code !== 200 || !Array.isArray(response.data)) throw new Error(response?.msg || '告警列表加载失败')
      setAlerts(response.data)
    } catch (error: any) {
      messageApi.error(error?.message || '告警列表加载失败')
    } finally {
      setLoading(false)
    }
  }, [messageApi])
  useEffect(() => { void refresh() }, [refresh])
  const updateStatus = async (id: string, status: string) => {
    try {
      const response: any = await updateAlertStatusApi(id, status)
      if (response?.code !== 200) throw new Error(response?.msg || '告警状态更新失败')
      messageApi.success(status === '处理中' ? '告警已确认' : '告警已关闭')
      await refresh()
      setActive((current) => current?.id === id ? response.data : current)
    } catch (error: any) {
      messageApi.error(error?.message || '告警状态更新失败')
    }
  }
  const checkRules = async () => {
    setChecking(true)
    try {
      const response: any = await checkAlertRulesApi()
      if (response?.code !== 200) throw new Error(response?.msg || '规则检查失败')
      messageApi.success(response.data?.message || '告警规则检查完成')
      await refresh()
    } catch (error: any) {
      messageApi.error(error?.message || '规则检查失败')
    } finally {
      setChecking(false)
    }
  }
  return <div className="alert-page">{contextHolder}<div className="page-heading"><div><span className="eyebrow">OBSERVABILITY CENTER</span><h2>告警中心</h2><p>统一接收数据、模型和平台服务告警；当前记录为账号隔离的演示告警。</p></div><Button type="primary" icon={<ThunderboltOutlined />} loading={checking} onClick={() => void checkRules()}>检查规则</Button></div><Row gutter={16} className="alert-stats"><Col xs={24} sm={8}><Card><Statistic title="活跃告警" value={alerts.filter((item) => item.status !== '已关闭').length} suffix="条" prefix={<AlertOutlined />} valueStyle={{ color: '#e05b59' }} /></Card></Col><Col xs={24} sm={8}><Card><Statistic title="高优先级" value={alerts.filter((item) => item.level === '高' && item.status !== '已关闭').length} suffix="条" /></Card></Col><Col xs={24} sm={8}><Card><Statistic title="平均响应时间" value={12} suffix="分钟" /></Card></Col></Row><Card className="alert-card"><div className="alert-toolbar"><Segmented value={filter} onChange={(value) => setFilter(String(value))} options={['全部', '待确认', '处理中', '已关闭']} /><span className="muted">共 {visible.length} 条记录</span></div><List loading={loading} dataSource={visible} renderItem={(item) => <List.Item className={`alert-item level-${item.level}`} actions={[item.status === '待确认' && <Button key="confirm" type="link" icon={<CheckOutlined />} onClick={(event) => { event.stopPropagation(); void updateStatus(item.id, '处理中') }}>确认</Button>, item.status !== '已关闭' && <Button key="close" type="link" icon={<CloseOutlined />} onClick={(event) => { event.stopPropagation(); void updateStatus(item.id, '已关闭') }}>关闭</Button>]} onClick={() => setActive(item)}><List.Item.Meta avatar={<span className="alert-icon"><AlertOutlined /></span>} title={<span>{item.title} <Tag color={item.level === '高' ? 'red' : item.level === '中' ? 'orange' : 'blue'}>{item.level}优先级</Tag><Tag>{item.status}</Tag></span>} description={<>{item.detail}<div className="alert-meta">{item.source} · {item.time}</div></>} /></List.Item>} /></Card><Drawer title="告警详情" open={Boolean(active)} onClose={() => setActive(null)}>{active && <div className="alert-detail"><Tag color="red">{active.level}优先级</Tag><h3>{active.title}</h3><p>{active.detail}</p><dl><dt>来源</dt><dd>{active.source}</dd><dt>发生时间</dt><dd>{active.time}</dd><dt>当前状态</dt><dd>{active.status}</dd></dl></div>}</Drawer></div>
}
export default AlertCenter
