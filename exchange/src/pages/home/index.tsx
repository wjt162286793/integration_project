import React, { useEffect, useState } from 'react'
import Header from '@/component/Header'
import { Modal, Button, Form, Input , message} from 'antd'
import { useNavigate, Outlet } from 'react-router-dom'
import type { FormProps } from 'antd';
import './index.less'


import { useAppDispatch, useAppSelector } from '../../store/hooks'


import { getInfoApi, initializeDefaultAssetsApi, loginApi, registerApi } from '@/api'
import { getAuthToken, setAuthToken } from '../../../../shared/auth-runtime'

type FieldType = {
    account?: string;
    password?: string;
    displayName?: string;
    confirmPassword?: string;
};
const Index: React.FC = () => {

    const [messageApi, contextHolder] = message.useMessage();

    const reduxData = useAppSelector(state => state)
    const disPatch = useAppDispatch()


    const navigate = useNavigate();
    const [loadChild, setLoadChild] = useState(false)
    const [authForm] = Form.useForm()
  const [isRegister, setIsRegister] = useState(false)
    const [authLoading, setAuthLoading] = useState(false)



    const jumpRoute = (item: { path: string }) => {
        navigate(item.path)

    }

    const isSubAppFlag = window.__POWERED_BY_WUJIE__

    useEffect(() => {
        setLoadChild(true)

      
      const token = getAuthToken()
      if(token){
        getInfoApi().then((res)=>{
          if (res?.code === 200 && res.data?.appRuleList?.includes('exchange')) {
            disPatch({ type: 'setUserInfo', data: res.data })
          }
        }).catch(() => undefined)
      }

    }, [disPatch])

    const showModal = () => {
        disPatch({type:'setLoginModalFlag',data:true})
    };

    const handleOk = () => {
       disPatch({type:'setLoginModalFlag',data:false})
    };

    const handleCancel = () => {
       disPatch({type:'setLoginModalFlag',data:false})
    };


const onFinish: FormProps<FieldType>['onFinish'] = async (values) => {
        if (authLoading) return
        setAuthLoading(true)
        try {
            const response = isRegister
                ? await registerApi({
                    account: values.account || '',
                    password: values.password || '',
                    displayName: values.displayName,
                  })
                : await loginApi({
                    account: values.account || '',
                    password: values.password || '',
                  })
            if (response?.code !== 200 || !response.data?.token) {
                messageApi.error(response?.msg || '认证失败，请检查账号信息')
                return
            }
            if (!response.data.appRuleList?.includes('exchange')) {
                messageApi.error('当前账号没有交易所访问权限')
                return
            }
            setAuthToken(response.data.token)
            disPatch({ type: 'setUserInfo', data: response.data })
            if (isRegister) {
                try {
                    const initialized = await initializeDefaultAssetsApi()
                    if (initialized?.code !== 200) messageApi.warning('账号已创建，但默认资产初始化未完成')
                } catch {
                    messageApi.warning('账号已创建，但默认资产初始化失败，可稍后重试')
                }
            }
            messageApi.success(isRegister ? '注册成功，已为你登录' : '登录成功')
            handleCancel()
        } catch {
            messageApi.error('认证服务暂不可用，请稍后重试')
        } finally {
            setAuthLoading(false)
        }
    };

    return (
        <div className={isSubAppFlag ? 'exchangeHome exchangeHome-subApp' : 'exchangeHome'}>
            {contextHolder}
            <Header jumpRoute={jumpRoute} showModal={showModal}></Header>
            {
                loadChild && (
                    <Outlet></Outlet>
                )

            }
            <Modal
                title={
                    <div className="exchange-auth-heading">
                        <span>EXCHANGE WORKSPACE</span>
                        <h2>{isRegister ? '创建交易所账号' : '欢迎登录交易所'}</h2>
                        <p>{isRegister ? '注册后即可使用已开放的业务应用。' : '使用集成平台账号安全登录。'}</p>
                    </div>
                }
                closable={!authLoading}
                maskClosable={!authLoading}
                keyboard={!authLoading}
                afterClose={() => authForm.resetFields()}
                open={reduxData.loginModalFlagHandler}
                onOk={handleOk}
                onCancel={handleCancel}
                width={460}
                footer={false}
                className="exchange-auth-modal"
            >
                <Form
          form={authForm}
          disabled={authLoading}
          aria-busy={authLoading}
                    name="basic"
                    className="exchange-auth-form"
                    layout="vertical"
                    initialValues={{}}
                    onFinish={onFinish}
                    scrollToFirstError
                >
                    {isRegister && (
                      <Form.Item<FieldType>
                        label="显示名称"
                        name="displayName"
                        rules={[
                          { required: true, message: '请输入显示名称' },
                          { max: 64, message: '显示名称不能超过 64 个字符' },
                        ]}
                      >
                        <Input autoComplete="name" placeholder="请输入显示名称" size="large" />
                      </Form.Item>
                    )}
                    <Form.Item<FieldType>
                        label="账号"
                        name="account"
                        rules={[
                          { required: true, message: '请输入账号!' },
                          { min: 3, max: 64, message: '账号长度为 3 至 64 位' },
                          { pattern: /^[A-Za-z0-9][A-Za-z0-9._-]*$/, message: '账号仅支持字母、数字、点、横线和下划线' },
                        ]}
                    >
                        <Input autoComplete="username" placeholder="请输入账号" size="large" />
                    </Form.Item>

                    <Form.Item<FieldType>
                        label="密码"
                        name="password"
                        rules={[
                          { required: true, message: '请输入密码!' },
                          ...(isRegister ? [{ min: 8, max: 128, message: '密码长度为 8 至 128 位' }] : []),
                        ]}
                    >
                        <Input.Password
                            autoComplete={isRegister ? 'new-password' : 'current-password'}
                            placeholder={isRegister ? '至少 8 位密码' : '请输入密码'}
                            size="large"
                        />
                    </Form.Item>

                    {isRegister && (
                      <Form.Item<FieldType>
                        label="确认密码"
                        name="confirmPassword"
                        dependencies={['password']}
                        rules={[
                          { required: true, message: '请再次输入密码' },
                          ({ getFieldValue }) => ({
                            validator(_, value) {
                              return !value || getFieldValue('password') === value
                                ? Promise.resolve()
                                : Promise.reject(new Error('两次输入的密码不一致'))
                            },
                          }),
                        ]}
                      >
                        <Input.Password autoComplete="new-password" placeholder="请再次输入密码" size="large" />
                      </Form.Item>
                    )}

                    <Form.Item className="exchange-auth-submit" label={null}>
                        <Button type="primary" htmlType="submit" loading={authLoading} block>
                            {isRegister ? '注册并登录' : '登录'}
                        </Button>
                    </Form.Item>
                </Form>
                <Button className="exchange-auth-switch" type="link" disabled={authLoading} onClick={() => {
          authForm.resetFields(['password', 'confirmPassword'])
          setIsRegister(value => !value)
        }}>
                    {isRegister ? '已有账号？返回登录' : '还没有账号？立即注册'}
                </Button>
                <p className="auth-security-note">登录凭证与集成平台及其他业务系统共用。</p>
            </Modal>

        </div>
    )
}

export default Index
