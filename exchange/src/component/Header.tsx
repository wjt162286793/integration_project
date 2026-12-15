import React, { useCallback, useEffect, useState } from 'react'
import './header.less'
import { Button, message } from 'antd'
import { useLocation } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks'
import type { UiSubAppNavigationItem } from '../../../shared/ui-runtime'
import { clearAuthToken } from '../../../shared/auth-runtime'
import { logoutApi } from '@/api'

const menuList: UiSubAppNavigationItem[] = [
    { name: '买币', path: 'buyCoin', key: 'buyCoin' },
    { name: '市场', path: 'bazaar', key: 'bazaar' },
    { name: '交易', path: 'trade/spot', key: 'spotTrade' },
    { name: '资产', path: 'assets', key: 'assets' },
    ...(import.meta.env.DEV ? [{ name: 'web3(dev)', path: 'webThree', key: 'webThree' }] : []),
]

// 修改组件定义，添加props类型
const Index: React.FC<{
    jumpRoute: (item: UiSubAppNavigationItem) => void
    showModal: () => void
}> = ({ jumpRoute, showModal }) => {
    const isSubAppFlag = window.__POWERED_BY_WUJIE__

    const userToken = useAppSelector(state => state.userInfoHandler.token)

    const location = useLocation()
    const disPatch = useAppDispatch()

    const [messageApi, contextHolder] = message.useMessage();
    const [activeKey, setActiveKey] = useState('')
    const jumpItem = useCallback((item: UiSubAppNavigationItem) => {
        setActiveKey(item.key)
        jumpRoute(item)
    }, [jumpRoute])

    useEffect(() => {
        const list = location.pathname.split('/')
        if (list.includes('buyCoin')) {
            setActiveKey('buyCoin')
        } else if (list.includes('bazaar')) {
            setActiveKey('bazaar')
        } else if (list.includes('webThree')) {
            setActiveKey('webThree')
        } else if (list.includes('trade')) {
            setActiveKey('spotTrade')
        } else if (list.includes('assets')) {
            setActiveKey('assets')
        } else {
            setActiveKey('buyCoin')
        }

    }, [location.pathname])

    useEffect(() => {
        if (!isSubAppFlag) return

        window.$wujie?.props?.registerSubAppNavigation?.(
            menuList,
            activeKey,
            (item: UiSubAppNavigationItem) => jumpItem(item),
        )
    }, [activeKey, isSubAppFlag, jumpItem])


    const toLogin = () => {
        showModal()
    }

    const toOutLogin = async () => {
        try {
            const response = await logoutApi()
            if (response?.code !== 200) messageApi.warning('服务端未能确认会话撤销')
        } catch {
            messageApi.warning('已退出当前页面，但服务端未能确认会话撤销')
        } finally {
            disPatch({
                type: 'setUserInfo', data: {
                    name: '',
                    token: '',
                    user_id: ''
                }
            })
            clearAuthToken()
            messageApi.success('退出登录')
        }
    }

    return (

        <>
            {contextHolder}
            {
                !isSubAppFlag && <div className='headerBox'>
                    <h1 className='exLogo'>wjt交易所</h1>
                    <ul className='menuList'>
                        {
                            menuList.map((item) => {
                                return (
                                    <li className={item.key === activeKey ? 'activeMenuItem' : 'menuItem'} key={item.key} onClick={() => jumpItem(item)}>{item.name}</li>
                                )
                            })
                        }

                    </ul>
                    {
                        userToken && <Button className='loginBtn' type='primary' onClick={toOutLogin}>退出</Button>
                    }
                    {
                        !userToken && <Button className='loginBtn' type='primary' onClick={toLogin}>登录</Button>
                    }
                </div>
            }
        </>


    )
}

export default Index
