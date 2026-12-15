import React,{useEffect, useState} from 'react';

import { Button, Table, Tag, message } from 'antd';
import type { TableProps } from 'antd';
import { useNavigate } from 'react-router-dom';

import {historyApi} from '@/api'
interface DataType {
   id:string;
   get_type:string;
   get_value:string;
   to_type:string;
   to_value:string;
   pay_type:string;
   status:string;
   create_time:string;
   source?:string;
}




const Index:React.FC = () => {

const navigate = useNavigate()

const [data,setData] = useState<DataType[]>([])
const [loading,setLoading] = useState(false)
const [messageApi,contextHolder] = message.useMessage()
const columns: TableProps<DataType>['columns'] = [
    {
    title: '交易单号',
    dataIndex: 'id',
    key: 'id',
  },
  {
    title: '支出',
    key: 'to',
    render: (_text,{to_type,to_value}) => <a style={{color:'#d93a2c'}}>{`${to_value} ${to_type}`}</a>,
  },
  {
    title: '获取',
    key: 'get',
    render: (_text,{get_type,get_value}) => <a style={{color:'#4fb850'}}>{`${get_value} ${get_type}`}</a>,
  },
  {
    title: 'Tags',
    key: 'tags',
    dataIndex: 'status',
    render: (status: string, row: DataType) => <><Tag color={row.source === 'sample' ? 'gold' : status === 'success' ? 'green' : status === 'cancel' ? 'default' : 'blue'}>{row.source === 'sample' ? '演示样例' : status === 'success' ? '已完成' : status === 'cancel' ? '已取消' : status === 'pending' ? '待支付' : '待下单'}</Tag>{row.source === 'sample' ? <Tag>仅展示</Tag> : <Button type='primary' onClick={()=>getDetail(row)}>详情</Button>}</>
  },
];

const getDetail = (row:DataType)=>{
   navigate(`/home/buyCoin/fast/payMethod?pay_id=${row.id}`)
}

useEffect(() => {
  setLoading(true)
  historyApi<DataType>().then(res => {
    if(res.code === 200) setData(res.data || [])
    else messageApi.error(res.msg || '交易历史加载失败')
  }).catch(() => messageApi.error('交易历史加载失败')).finally(() => setLoading(false))
},[messageApi])

    return (
            <div className='historyDom'>
               {contextHolder}<h4>交易历史</h4>
               <Table<DataType> 
                 loading={loading}
                 columns={columns} 
                 dataSource={data} 
                 pagination={{ pageSize: 8 }}
                 rowKey="id" // 使用数据项的id作为行唯一标识
                 locale={{ emptyText: '暂无交易历史，创建快捷买卖订单后会显示在这里' }}
               />
            </div>
    )
}

export default Index
