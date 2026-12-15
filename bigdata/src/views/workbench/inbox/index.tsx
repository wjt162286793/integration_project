import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Button, Card, Drawer, Empty, List, Segmented, Tabs, Tag, message } from 'antd'
import { CheckOutlined, MailOutlined, ReloadOutlined } from '@ant-design/icons'
import { useSearchParams } from 'react-router-dom'
import { finishTodoApi, readSystemMessageApi, systemMessageListApi, todoListApi } from '@/api'
import './index.less'

type Todo = { id: string; title: string; source: string; status: string; priority: string; due: string }
type Msg = { id: string; title: string; source: string; time: string; text: string; unread: boolean }

const Inbox: React.FC = () => {
  const [searchParams] = useSearchParams()
  const [tab, setTab] = useState(searchParams.get('tab') === 'message' ? 'message' : 'todo')
  const [todoFilter, setTodoFilter] = useState('全部')
  const [todos, setTodos] = useState<Todo[]>([])
  const [messages, setMessages] = useState<Msg[]>([])
  const [loading, setLoading] = useState(false)
  const [activeMessage, setActiveMessage] = useState<Msg | null>(null)
  const [messageApi, contextHolder] = message.useMessage()
  const visibleTodos = useMemo(() => todos.filter((item) => todoFilter === '全部' || item.status === todoFilter), [todoFilter, todos])

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const [todoResponse, messageResponse] = await Promise.all([todoListApi(), systemMessageListApi()])
      if (todoResponse?.code !== 200 || messageResponse?.code !== 200) throw new Error(todoResponse?.msg || messageResponse?.msg || '数据加载失败')
      setTodos((todoResponse.data || []).map((item) => ({
        id: String(item.id), title: item.title, source: item.detail || '工作台任务',
        status: ['done', '已完成'].includes(item.status) ? '已完成' : ['running', '进行中'].includes(item.status) ? '进行中' : '待处理',
        priority: Number(item.level) === 1 ? '高' : Number(item.level) === 2 ? '中' : '低', due: item.update_at || '未设置',
      })))
      setMessages((messageResponse.data || []).map((item) => ({
        id: String(item.id), title: item.title, source: '系统通知', time: item.create_at || '',
        text: item.content || '', unread: Number(item.msg_status) === 0,
      })))
    } catch (error) {
      messageApi.error((error instanceof Error && error.message) || '数据加载失败')
    } finally {
      setLoading(false)
    }
  }, [messageApi])

  useEffect(() => { void refresh() }, [refresh])

  const complete = async (id: string) => {
    try {
      const response = await finishTodoApi({ id, status: '已完成' })
      if (response?.code !== 200) throw new Error(response?.msg || '待办更新失败')
      messageApi.success('待办已完成')
      await refresh()
    } catch (error) {
      messageApi.error((error instanceof Error && error.message) || '待办更新失败')
    }
  }
  const openMessage = async (item: Msg) => {
    setActiveMessage(item)
    if (item.unread) {
      const response = await readSystemMessageApi({ id: item.id })
      if (response?.code === 200) await refresh()
      else messageApi.error(response?.msg || '消息状态更新失败')
    }
  }

  return <div className="inbox-page">{contextHolder}<div className="inbox-heading"><div><span className="eyebrow">WORKSPACE CENTER</span><h2>待办与站内信</h2><p>集中处理工作任务和系统通知，重要事项不再遗漏。</p></div><Button icon={<ReloadOutlined />} loading={loading} onClick={() => void refresh()}>刷新</Button></div><Card className="inbox-card"><Tabs activeKey={tab} onChange={setTab} items={[{ key: 'todo', label: <span>待办事项 <Badge count={todos.filter((item) => item.status !== '已完成').length} /></span> }, { key: 'message', label: <span><MailOutlined /> 站内信 <Badge count={messages.filter((item) => item.unread).length} /></span> }]} />{tab === 'todo' && <><div className="inbox-toolbar"><Segmented value={todoFilter} onChange={(value) => setTodoFilter(String(value))} options={['全部', '待处理', '进行中', '已完成']} /></div><List loading={loading} dataSource={visibleTodos} locale={{ emptyText: <Empty description="暂无待办" /> }} renderItem={(item) => <List.Item actions={item.status !== '已完成' ? [<Button key="complete" type="primary" ghost icon={<CheckOutlined />} onClick={() => void complete(item.id)}>完成</Button>] : [<Tag color="green">已完成</Tag>]}><List.Item.Meta title={<span>{item.title} <Tag color={item.priority === '高' ? 'red' : 'blue'}>{item.priority}优先级</Tag></span>} description={`${item.source} · 更新于 ${item.due}`} /></List.Item>} /></>}{tab === 'message' && <List loading={loading} dataSource={messages} locale={{ emptyText: <Empty description="暂无站内信" /> }} renderItem={(item) => <List.Item className={item.unread ? 'inbox-message unread' : 'inbox-message'} onClick={() => void openMessage(item)}><List.Item.Meta avatar={<span className="message-icon"><MailOutlined /></span>} title={<span>{item.title} {item.unread && <Badge status="processing" text="未读" />}</span>} description={<>{item.source} · {item.time}<p>{item.text}</p></>} /></List.Item>} />}</Card><Drawer title={activeMessage?.title} open={Boolean(activeMessage)} onClose={() => setActiveMessage(null)} width={440}>{activeMessage && <div className="message-detail"><Tag color="blue">{activeMessage.source}</Tag><p>{activeMessage.text}</p><small>{activeMessage.time}</small></div>}</Drawer></div>
}
export default Inbox
