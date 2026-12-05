<template>
  <main class="login-container">
    <el-card class="login-card" shadow="never">
      <div class="login-brand">
        <div class="brand-mark">D</div>
        <p class="brand-caption">INTEGRATION WORKSPACE</p>
      </div>
      <header class="login-heading">
        <h1>DevOps 运维管理</h1>
        <p class="login-subtitle">使用已授权的运维账号登录</p>
      </header>
      <el-form
        ref="loginFormRef"
        :model="loginForm"
        :rules="loginRules"
        label-position="top"
        class="login-form"
        @submit.prevent="handleLogin"
      >
        <el-form-item label="账号" prop="username">
          <el-input
            v-model="loginForm.username"
            placeholder="请输入账号"
            prefix-icon="User"
            autocomplete="username"
            size="large"
          />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input
            v-model="loginForm.password"
            type="password"
            placeholder="请输入密码"
            prefix-icon="Lock"
            show-password
            autocomplete="current-password"
            size="large"
          />
        </el-form-item>
        <el-form-item>
          <el-button
            type="primary"
            class="login-btn"
            native-type="submit"
            :loading="loading"
          >
            {{ loading ? '正在验证' : '登录' }}
          </el-button>
        </el-form-item>
      </el-form>
      <p class="register-note">DevOps 权限由平台管理员单独授予，不开放自助注册。</p>
    </el-card>
    <p class="login-copyright">SECURE OPERATIONS ACCESS</p>
  </main>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { loginDevopsApi } from '@/api/auth'
import { setAuthToken } from '../../../../shared/auth-runtime'

const router = useRouter()
const loginFormRef = ref<FormInstance>()
const loading = ref(false)

const loginForm = reactive({
  username: '',
  password: ''
})

const loginRules: FormRules = {
  username: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
}

const handleLogin = async () => {
  if (!loginFormRef.value || loading.value) return
  loading.value = true
  try {
    await loginFormRef.value.validate()
    const response = await loginDevopsApi(loginForm.username, loginForm.password)
    if (response.code !== 200 || !response.data?.token) {
      ElMessage.error(response.msg || '账号或密码错误，或当前账号未获 DevOps 权限')
      return
    }
    if (!response.data.appRuleList?.includes('devops')) {
      ElMessage.error('当前账号没有 DevOps 管理权限')
      return
    }
    setAuthToken(response.data.token)
    ElMessage.success('登录成功')
    await router.push('/dashboard')
  } catch {
    ElMessage.error('登录服务暂不可用，请检查网络后重试')
  } finally {
    loading.value = false
  }
}
</script>

<style lang="less" scoped>
.login-container {
  position: relative;
  box-sizing: border-box;
  display: grid;
  min-height: 100vh;
  place-items: center;
  padding: 40px 20px 64px;
  background:
    radial-gradient(circle at 18% 15%, rgba(89, 134, 236, 0.22), transparent 30%),
    radial-gradient(circle at 86% 84%, rgba(82, 184, 187, 0.14), transparent 28%),
    linear-gradient(145deg, #101827, #17243a 62%, #22334f);
}

.login-card {
  width: min(100%, 430px);
  padding: 34px 36px 29px;
  border: 1px solid rgba(255, 255, 255, 0.65);
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.98);
  box-shadow: 0 28px 80px rgba(4, 12, 28, 0.3);
}

.login-card :deep(.el-card__body) {
  padding: 0;
}

.login-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 29px;
}

.brand-mark {
  display: grid;
  width: 42px;
  height: 42px;
  flex: 0 0 42px;
  place-items: center;
  border-radius: 13px;
  background: linear-gradient(140deg, #4f79e8, #41a5ac);
  box-shadow: 0 7px 16px rgba(70, 123, 193, 0.22);
  color: #fff;
  font-size: 17px;
  font-weight: 750;
}

.brand-caption {
  margin: 0;
  color: #8793a6;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.15em;
}

.login-heading h1 {
  margin: 0;
  color: #1d2940;
  font-size: 25px;
  font-weight: 680;
  line-height: 1.35;
}

.login-subtitle {
  margin: 9px 0 0;
  color: #7c879a;
  font-size: 13px;
  line-height: 1.6;
}

.login-form {
  margin-top: 27px;
}

.login-form :deep(.el-form-item) {
  margin-bottom: 20px;
}

.login-form :deep(.el-form-item__label) {
  margin-bottom: 7px;
  color: #344158;
  font-size: 13px;
  font-weight: 600;
}

.login-form :deep(.el-input__wrapper) {
  min-height: 48px;
  padding: 0 13px;
  border-radius: 9px;
  box-shadow: 0 0 0 1px #dfe5ef inset;
}

.login-form :deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 1px var(--app-primary) inset, 0 0 0 3px color-mix(in srgb, var(--app-primary) 12%, transparent);
}

.login-form :deep(.el-form-item:last-child) {
  margin: 25px 0 0;
}

.login-btn {
  width: 100%;
  height: 48px;
  border: 0;
  border-radius: 9px;
  font-size: 14px;
  font-weight: 650;
}

.register-note {
  margin: 21px 0 0;
  color: #8792a3;
  font-size: 11px;
  line-height: 1.7;
  text-align: center;
}

.login-copyright {
  position: absolute;
  right: 16px;
  bottom: 21px;
  left: 16px;
  margin: 0;
  color: rgba(219, 228, 242, 0.58);
  font-size: 10px;
  letter-spacing: 0.15em;
  text-align: center;
}

@media (max-width: 480px) {
  .login-card {
    padding: 30px 24px 25px;
  }
}
</style>
