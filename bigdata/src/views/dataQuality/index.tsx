import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Button, Card, Col, Progress, Row, Select, Space, Statistic, Table, Tag, message } from 'antd'
import { CheckCircleOutlined, ExclamationCircleOutlined, FilterOutlined, ReloadOutlined } from '@ant-design/icons'
import { qualityListApi, runQualityChecksApi } from '@/api'
import './index.less'

type QualityItem = { key: string; name: string; source: string; rule: string; score: number; issues: number; status: string; owner: string; checked: string }
const Quality: React.FC = () => {
  const [filter, setFilter] = useState('全部')
  const [data, setData] = useState<QualityItem[]>([])
  const [loading, setLoading] = useState(false)
  const [checking, setChecking] = useState(false)
  const [messageApi, contextHolder] = message.useMessage()
  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const response: any = await qualityListApi()
      if (response?.code !== 200 || !Array.isArray(response.data)) throw new Error(response?.msg || '质量记录加载失败')
      setData(response.data)
    } catch (error: any) {
      messageApi.error(error?.message || '质量记录加载失败')
    } finally {
      setLoading(false)
    }
  }, [messageApi])
  useEffect(() => { void refresh() }, [refresh])
  const runChecks = async () => {
    setChecking(true)
    try {
      const response: any = await runQualityChecksApi()
      if (response?.code !== 200) throw new Error(response?.msg || '检测失败')
      messageApi.success(`已完成 ${response.data?.checked || 0} 项演示规则检查`)
      await refresh()
    } catch (error: any) {
      messageApi.error(error?.message || '检测失败')
    } finally {
      setChecking(false)
    }
  }
  const visibleData = useMemo(() => data.filter((item) => filter === '全部' || item.status === filter), [data, filter])
  const averageScore = data.length ? Number((data.reduce((sum, item) => sum + Number(item.score || 0), 0) / data.length).toFixed(1)) : 0
  const issuesCount = data.reduce((sum, item) => sum + Number(item.issues || 0), 0)
  const columns = [{ title: '数据资产', dataIndex: 'name', render: (value: string, item: QualityItem) => <div><strong>{value}</strong><small>{item.source}</small></div> }, { title: '检测规则', dataIndex: 'rule' }, { title: '质量评分', dataIndex: 'score', render: (value: number) => <div className="score-cell"><Progress percent={value} size="small" strokeColor={value > 95 ? '#16a673' : '#e9a52d'} showInfo={false} /><b>{value}</b></div> }, { title: '异常数', dataIndex: 'issues', render: (value: number) => <span className={value ? 'warning-number' : 'ok-number'}>{value}</span> }, { title: '状态', dataIndex: 'status', render: (value: string) => <Tag color={value === '正常' ? 'green' : 'orange'}>{value}</Tag> }, { title: '负责人', dataIndex: 'owner' }, { title: '最近检测', dataIndex: 'checked' }]
  return <div className="quality-page">{contextHolder}<div className="page-heading"><div><span className="eyebrow">DATA GOVERNANCE</span><h2>数据质量中心</h2><p>通过规则检测持续监控数据的完整性、准确性和及时性；结果为当前账号的演示规则记录。</p></div><Space><Select value={filter} onChange={setFilter} options={['全部', '正常', '待整改'].map((value) => ({ value, label: value === '全部' ? '全部状态' : value }))} /><Button icon={<ReloadOutlined />} loading={checking} onClick={() => void runChecks()}>重新检测</Button></Space></div><Row gutter={16} className="quality-stats"><Col xs={24} sm={8}><Card><Statistic title="平均质量评分" value={averageScore} suffix="分" valueStyle={{ color: '#16a673' }} /><Progress percent={averageScore} showInfo={false} strokeColor="#16a673" /></Card></Col><Col xs={24} sm={8}><Card><Statistic title="检测数据资产" value={data.length} suffix="项" prefix={<CheckCircleOutlined />} /></Card></Col><Col xs={24} sm={8}><Card><Statistic title="待处理质量问题" value={issuesCount} suffix="个" prefix={<ExclamationCircleOutlined />} valueStyle={{ color: '#e29b31' }} /></Card></Col></Row><Card className="quality-card" title={<><FilterOutlined /> 检测结果</>} extra={<span className="muted">最近更新：{data[0]?.checked || '-'}</span>}><Table rowKey="key" loading={loading} columns={columns} dataSource={visibleData} pagination={{ defaultPageSize: 10, pageSizeOptions: ['10', '20', '50'], showSizeChanger: true, showTotal: (total) => `共 ${total} 项` }} /></Card></div>
}
export default Quality
