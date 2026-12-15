import { useEffect } from 'react'
import './index.less';
import { Menu,Button } from 'antd';

import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { clearAuthToken, getAuthToken } from '../../../../shared/auth-runtime'
import { getUserInfoApi, logoutApi } from '@/api'

export default function Dashboard() {
  const navigate = useNavigate();
  const Location = useLocation()

  const menuList = [
    {
      key: 'workbench',
      label: '工作台',
    },
    {
      key: 'inbox',
      label: '待办中心',
    },
    {
      key: 'property',
      label: '数字资产',
    },
    {
      key: 'chart',
      label: '数据看板',
    },
    {
      key: 'modeBuild',
      label: '模型构建',
    },
    {
      key: 'fileMode',
      label: '大文件上传',
    },
    {
      key: 'dataQuality',
      label: '数据质量',
    },
    {
      key: 'alertCenter',
      label: '告警中心',
    },
    // {
    //   key: 'readMe',
    //   label: '说明文档',
    // },
  ];

  const selectedKeys = [Location.pathname.split('/').pop() || 'workbench']
  const menuItemHandler = (item: { key: string }) => navigate('/dashBoard/' + item.key)

  useEffect(() => {
    if (Location.pathname.toLowerCase() === '/dashboard') navigate('/dashBoard/workbench', { replace: true })
  }, [Location.pathname, navigate])

  const isSubAppFlag = window.__POWERED_BY_WUJIE__

  const logoutHandler = async () => {
    try {
      await logoutApi()
    } catch {
      // Clear the local shared session even when the API is unavailable.
    } finally {
      clearAuthToken()
      navigate('/login')
    }
  }
  // 
  useEffect(() => {
    let active = true
    const validateSession = async () => {
      const token = getAuthToken()
      if (!token && !isSubAppFlag) {
        navigate('/login')
        return
      }

      if (token) {
        try {
          const response = await getUserInfoApi()
          if (response?.code !== 200 || !response.data?.appRuleList?.includes('bigdata')) {
            if ([7001, 7002].includes(response?.code)) clearAuthToken()
            if (active && !isSubAppFlag) navigate('/login')
            return
          }
        } catch {
          if (active && !isSubAppFlag) navigate('/login')
          return
        }
      }

    }
    void validateSession()
    return () => { active = false }
  }, [isSubAppFlag, navigate])

  return (
    <div className='appBox'>
      {
        !isSubAppFlag && (
          <div>
            <header className="headerDom">
              <h1 className="legoWord">WJT数字平台</h1>
              <Menu
                theme="dark"
                mode="horizontal"
                selectedKeys={selectedKeys}
                items={menuList}
                style={{ flex: 1, minWidth: 0 }}
                onClick={menuItemHandler}
              />
              <Button style={{color:'#fff',marginTop:'16px',marginRight:'16px'}} type='text' onClick={logoutHandler}>退出登录</Button>
            </header>
            <div className="contentDom">
              <Outlet />
            </div>
          </div>

        )
      }
      {
        isSubAppFlag && (
          <div className='subAppBox'>
            <div className='menu_subApp'>
              <Menu
            theme="dark"
            onClick={menuItemHandler}
            style={{ width: 200 }}
            selectedKeys={selectedKeys}
            mode="inline"
            items={menuList}
          />
            </div>
            <div className="contentDom">
              <Outlet />
            </div>
          </div>

        )
      }


    </div>
  );
}
