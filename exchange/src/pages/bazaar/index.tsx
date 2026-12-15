import React,{useEffect} from 'react'
import {useLocation,useNavigate,Outlet} from 'react-router-dom'
import {Tabs} from 'antd'
import './index.less'

const items = [
  {
    key: 'currency',
    label: '币种',
  },
  {
    key: 'tradingData',
    label: '交易数据',
  },
];
const Index:React.FC = ()=>{

  
    const location = useLocation()
    const navigate = useNavigate()


    const activeKey = location.pathname.includes('/tradingData') ? 'tradingData' : 'currency'
    const showTabs = !location.pathname.includes('/tradingView')
    const onChange = (key: string) => navigate('/home/bazaar/' + key)
    useEffect(() => {
      if (location.pathname === '/home/bazaar') navigate('/home/bazaar/currency', { replace: true })
    }, [location.pathname, navigate])

    return (
        <div className='bazaarDom'>
          {
            showTabs && (
              <Tabs activeKey={activeKey} items={items} onChange={onChange} className='bazaarTabs'/>
            )
          }
           <Outlet/>
        </div>
    )
}

export default Index
