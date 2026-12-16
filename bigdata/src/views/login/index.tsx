import React, { useState, useContext, useEffect } from "react";
import {
  Button,
  Form,
  Input,
  message,
  Typography,
  Card,
} from "antd";
import { LockOutlined, UserOutlined, IdcardOutlined } from "@ant-design/icons";
import { useNavigate } from 'react-router-dom'
import './index.less'
import { GlobalContext } from '@/global/context';
import { getUserInfoApi, initializeDefaultAssetsApi, loginApi, registerApi } from '@/api'
import { getAuthToken, setAuthToken } from '../../../../shared/auth-runtime'
 
const { Title } = Typography;
 
interface LoginFormData {
  username: string;
  password: string;
  displayName?: string;
  confirmPassword?: string;
}

const LoginPage: React.FC = () => {
  const [loading, setLoading] = useState<boolean>(false);
  const [authForm] = Form.useForm()
  const [isRegister, setIsRegister] = useState(false);
  const [messageApi, contextHolder] = message.useMessage();
  const navigate = useNavigate()

  const globalText = useContext(GlobalContext)
  const isSubAppFlag = globalText.isSubAppFlag

  const onFinish = async (values: LoginFormData) => {
    if (loading) return
    setLoading(true);
    try {
      const response = isRegister
        ? await registerApi({
            account: values.username,
            password: values.password,
            displayName: values.displayName,
          })
        : await loginApi({ account: values.username, password: values.password })
      const result = response

      if (result?.code !== 200 || !result.data?.token) {
        messageApi.error(result?.msg || '认证失败，请检查账号信息')
        return
      }
      if (!result.data.appRuleList?.includes('bigdata')) {
        messageApi.error('当前账号没有大数据系统访问权限')
        return
      }

      setAuthToken(result.data.token)
      if (isRegister) {
        try {
          const initialized = await initializeDefaultAssetsApi()
          if (initialized?.code !== 200) messageApi.warning('账号已创建，但默认资产初始化未完成')
        } catch {
          messageApi.warning('账号已创建，但默认资产初始化失败，可稍后重试')
        }
      }
      messageApi.success(isRegister ? '注册成功，已为你登录' : '登录成功')
      navigate('/dashBoard')
    } catch {
      messageApi.error('认证服务暂不可用，请稍后重试')
    } finally {
      setLoading(false)
    }
  };

  useEffect(()=>{
    if (isSubAppFlag) return
    if (!getAuthToken()) return
    getUserInfoApi().then((response) => {
      if (response?.code === 200 && response.data?.appRuleList?.includes('bigdata')) {
        navigate('/dashBoard')
      }
    }).catch(() => undefined)
  }, [isSubAppFlag, navigate])

  return (
  <>
      {contextHolder}
      {
      !isSubAppFlag && (
            <main className="loginPage">
      <Card className="mainCard">
        <div className="loginBrand">
          <div className="brandMark">BD</div>
          <span>INTEGRATION WORKSPACE</span>
        </div>
        <div className="header">
          <Title level={2} className="title">
            {isRegister ? '创建大数据系统账号' : '欢迎使用大数据系统'}
          </Title>
          <p className="subtitle">
            {isRegister ? '注册一次，即可访问已开放的业务应用。' : '使用集成平台账号安全登录，继续你的工作。'}
          </p>
        </div>
 
        <Form
          form={authForm}
          disabled={loading}
          aria-busy={loading}
          name="normal_login"
          className="loginForm"
          layout="vertical"
          scrollToFirstError
          onFinish={onFinish}
          preserve={false}
        >
          {isRegister && (
            <Form.Item
              name="displayName"
              label="显示名称"
              rules={[{ required: true, message: '请输入显示名称' }, { max: 64, message: '显示名称不能超过 64 个字符' }]}
            >
              <Input
                prefix={<IdcardOutlined />}
                placeholder="请输入显示名称"
                className="formItem"
                autoComplete="name"
                size="large"
              />
            </Form.Item>
          )}
          <Form.Item
            name="username"
            label="账号"
            rules={[
              { required: true, message: "请输入账号" },
              { min: 3, max: 64, message: '账号长度为 3 至 64 位' },
              { pattern: /^[A-Za-z0-9][A-Za-z0-9._-]*$/, message: '账号仅支持字母、数字、点、横线和下划线' },
            ]}
          >
            <Input
              prefix={<UserOutlined />}
              placeholder="请输入账号"
              className="formItem"
              autoComplete="username"
              size="large"
            />
          </Form.Item>
 
          <Form.Item
            name="password"
            label="密码"
            rules={[
              { required: true, message: "请输入密码" },
              ...(isRegister ? [{ min: 8, max: 128, message: '密码长度为 8 至 128 位' }] : []),
            ]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder={isRegister ? '至少 8 位密码' : '请输入密码'}
              className="formItem"
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              size="large"
            />
          </Form.Item>
          {isRegister && (
            <Form.Item
              name="confirmPassword"
              label="确认密码"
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
              <Input.Password
                prefix={<LockOutlined />}
                placeholder="请再次输入密码"
                className="formItem"
                autoComplete="new-password"
                size="large"
              />
            </Form.Item>
          )}
 
          <Form.Item className="submitItem">
            <Button
              type="primary"
              htmlType="submit"
              className="formItem"
              loading={loading}
            >
              {isRegister ? '注册并登录' : '登录'}
            </Button>
          </Form.Item>
        </Form>
        <Button className="modeSwitch" type="link" disabled={loading} onClick={() => {
          authForm.resetFields(['password', 'confirmPassword'])
          setIsRegister(value => !value)
        }}>
          {isRegister ? '已有账号？返回登录' : '还没有账号？立即注册'}
        </Button>
        <p className="securityNote">登录凭证与集成平台及其他业务系统共用。</p>
      </Card>
    </main>
      )
    }
    {
      isSubAppFlag && <></>
    }
  </>


  );
};
 
export default LoginPage;

