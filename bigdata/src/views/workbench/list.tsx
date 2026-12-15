import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Button, Col, Drawer, List, Row, Tag, message } from 'antd'
import { CheckOutlined, ClockCircleOutlined, MailOutlined, RightOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { finishTodoApi, readSystemMessageApi, systemMessageListApi, todoListApi } from '@/api'

type Todo = { id: string; title: string; source: string; status: string; priority: string; due: string }
type InboxMessage = { id: string; title: string; source: string; time: string; text: string; unread: boolean }

const ListCom: React.FC = () => {
  const navigate = useNavigate()
  const [todos, setTodos] = useState<Todo[]>([])
  const [messages, setMessages] = useState<InboxMessage[]>([])
  const [activeMessage, setActiveMessage] = useState<InboxMessage | null>(null)
  const [messageApi, contextHolder] = message.useMessage()
  const pendingCount = useMemo(() => todos.filter((item) => item.status !== '已完成').length, [todos])
  const unreadCount = useMemo(() => messages.filter((item) => item.unread).length, [messages])

  const refresh = useCallback(async () => {
    try {
      const [todoResponse, messageResponse] = await Promise.all([todoListApi(), systemMessageListApi()])
      if (todoResponse?.code !== 200 || messageResponse?.code !== 200) throw new Error(todoResponse?.msg || messageResponse?.msg || '工作台数据加载失败')
      setTodos((todoResponse.data || []).map((item) => ({
        id: String(item.id), title: item.title, source: item.detail || '工作台任务',
        status: ['done', '已完成'].includes(item.status) ? '已完成' : item.status === '进行中' || item.status === 'running' ? '进行中' : '待处理',
        priority: Number(item.level) === 1 ? '高' : Number(item.level) === 2 ? '中' : '低',
        due: item.update_at || '未设置',
      })))
      setMessages((messageResponse.data || []).map((item) => ({
        id: String(item.id), title: item.title, source: '系统通知',
        time: item.create_at || '', text: item.content || '', unread: Number(item.msg_status) === 0,
      })))
    } catch (error) {
      messageApi.error((error instanceof Error && error.message) || '工作台数据加载失败')
    }
  }, [messageApi])

  useEffect(() => { void refresh() }, [refresh])

  const completeTodo = async (todo: Todo) => {
    try {
      const response = await finishTodoApi({ id: todo.id, status: '已完成' })
      if (response?.code !== 200) throw new Error(response?.msg || '待办更新失败')
      messageApi.success('待办已完成')
      await refresh()
    } catch (error) {
      messageApi.error((error instanceof Error && error.message) || '待办更新失败')
    }
  }
  const openMessage = async (item: InboxMessage) => {
    setActiveMessage(item)
    if (item.unread) {
      const response = await readSystemMessageApi({ id: item.id })
      if (response?.code === 200) await refresh()
      else messageApi.error(response?.msg || '消息状态更新失败')
    }
  }

  return <div className="listBox">
    {contextHolder}
    <Row gutter={20}>
      <Col xs={24} lg={12}><div className="panel-heading"><Badge count={pendingCount} offset={[10, 8]}><h5>待办事项</h5></Badge><Button type="link" onClick={() => navigate('/dashBoard/inbox?tab=todo')}>查看全部 <RightOutlined /></Button></div><div className="todoListBox"><List bordered dataSource={todos.slice(0, 4)} renderItem={(item) => <List.Item actions={[item.status !== '已完成' && <Button key="done" type="link" icon={<CheckOutlined />} onClick={() => completeTodo(item)}>完成</Button>] }><div className="todoItem"><div><p>{item.title}</p><small><ClockCircleOutlined /> {item.due} · {item.source}</small></div><Tag color={item.status === '已完成' ? 'green' : item.priority === '高' ? 'red' : 'blue'}>{item.status}</Tag></div></List.Item>} /></div></Col>
      <Col xs={24} lg={12}><div className="panel-heading"><Badge count={unreadCount} offset={[10, 8]}><h5><MailOutlined /> 系统消息</h5></Badge><Button type="link" onClick={() => navigate('/dashBoard/inbox?tab=message')}>查看全部 <RightOutlined /></Button></div><div className="msgListBox"><List bordered dataSource={messages.slice(0, 4)} renderItem={(item) => <List.Item onClick={() => openMessage(item)} className={item.unread ? 'message-unread' : ''}><div className="msgItem"><div><p>{item.title}</p><small>{item.source} · {item.time}</small></div>{item.unread && <Badge status="processing" text="未读" />}</div></List.Item>} /></div></Col>
    </Row>
    <Drawer title={activeMessage?.title} open={Boolean(activeMessage)} onClose={() => setActiveMessage(null)} width={440}>{activeMessage && <div className="message-detail"><Tag color="blue">{activeMessage.source}</Tag><p>{activeMessage.text}</p><small>{activeMessage.time}</small></div>}</Drawer>
  </div>
}
export default ListCom
