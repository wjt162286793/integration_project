import React, { useEffect, useState } from 'react'
import { Tabs } from 'antd';
import { Outlet, useNavigate, useLocation } from 'react-router-dom'; // 导入useNavigate hook
import './index.less'

const Index: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();


  const [activeKey, setActiveKey] = useState('')
  const [loadChild, setLoadChild] = useState(false)





  useEffect(() => {
    setLoadChild(true)
    if (location.pathname === '/home/buyCoin') navigate('/home/buyCoin/fast' + location.search, { replace: true })
    setActiveKey(location.pathname.includes('/blockTrade') ? 'blockTrade' : 'fast')
  }, [location.pathname, location.search, navigate])

  const onChange = (key: string) => {
    setActiveKey(key)
    // 保留Query参数
    navigate(`/home/buyCoin/${key}${location.search}`)
  };





  return (
    <div className='buyCoinBox'>
      <div className='banner'>
        <div className='header'>
          <Tabs
            activeKey={activeKey}
            onChange={onChange}
            items={[
              {
                label: `快捷交易`,
                key: 'fast',
              },
              {
                label: `大宗交易`,
                key: 'blockTrade',
              }
            ]}
          />
        </div>
         {
          loadChild && (<Outlet></Outlet>)
         }
        
      </div>

    </div>
  )
}

export default Index