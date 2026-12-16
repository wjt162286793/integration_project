<template>
  <main class="auth-page">
    <section class="auth-card">
      <div class="auth-brand">
        <div class="brand-mark">AI</div>
        <div>
          <p class="eyebrow">INTEGRATION WORKSPACE</p>
          <h1>{{ isRegister ? '创建 AI 系统账号' : '欢迎使用 AI 系统' }}</h1>
        </div>
      </div>
      <p class="subtitle">
        {{ isRegister ? '注册一次，即可访问已开放的业务应用。' : '使用集成平台账号安全登录，继续你的工作。' }}
      </p>

      <el-form ref="formRef" :model="form" :rules="rules" class="auth-form" :disabled="loading" :aria-busy="loading" @submit.prevent="submit">
        <el-form-item v-if="isRegister" prop="displayName">
          <label class="field-label" for="ai-display-name">显示名称</label>
          <el-input id="ai-display-name" v-model="form.displayName" placeholder="请输入显示名称" autocomplete="name" size="large" />
        </el-form-item>
        <el-form-item prop="account">
          <label class="field-label" for="ai-account">账号</label>
          <el-input
            id="ai-account"
            v-model="form.account"
            placeholder="请输入账号"
            autocomplete="username"
            size="large"
          />
        </el-form-item>
        <el-form-item prop="password">
          <label class="field-label" for="ai-password">密码</label>
          <el-input
            id="ai-password"
            v-model="form.password"
            type="password"
            show-password
            :placeholder="isRegister ? '至少 8 位密码' : '请输入密码'"
            :autocomplete="isRegister ? 'new-password' : 'current-password'"
            size="large"
          />
        </el-form-item>
        <el-form-item v-if="isRegister" prop="confirmPassword">
          <label class="field-label" for="ai-confirm-password">确认密码</label>
          <el-input
            id="ai-confirm-password"
            v-model="form.confirmPassword"
            type="password"
            show-password
            placeholder="请再次输入密码"
            autocomplete="new-password"
            size="large"
          />
        </el-form-item>
        <el-button class="submit-button" type="primary" native-type="submit" :loading="loading">
          {{ isRegister ? '注册并登录' : '登录' }}
        </el-button>
      </el-form>

      <el-button class="mode-switch" link :disabled="loading" @click="toggleMode">
        {{ isRegister ? '已有账号？返回登录' : '还没有账号？立即注册' }}
      </el-button>
      <p class="security-note">密码采用安全哈希存储，所有业务系统共用统一登录凭证。</p>
    </section>
  </main>
</template>

<script setup lang="ts">
import { ElButton, ElForm, ElFormItem, ElInput } from 'element-plus'
import 'element-plus/es/components/button/style/css'
import 'element-plus/es/components/form/style/css'
import 'element-plus/es/components/form-item/style/css'
import 'element-plus/es/components/input/style/css'
import { computed, reactive, ref } from 'vue'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { initializeDefaultAssetsApi, loginApi, registerApi } from '@/api/auth'
import { setAuthToken } from '../../../shared/auth-runtime'

const emit = defineEmits<{ authenticated: [] }>()
const formRef = ref<FormInstance>()
const loading = ref(false)
const isRegister = ref(false)
const form = reactive({
  account: '',
  password: '',
  confirmPassword: '',
  displayName: '',
})

const rules = computed<FormRules>(() => ({
  displayName: isRegister.value
    ? [
        { required: true, message: '请输入显示名称', trigger: 'blur' },
        { max: 64, message: '显示名称不能超过 64 个字符', trigger: 'blur' },
      ]
    : [],
  account: [
    { required: true, message: '请输入账号', trigger: 'blur' },
    { min: 3, max: 64, message: '账号长度为 3 至 64 位', trigger: 'blur' },
    { pattern: /^[A-Za-z0-9][A-Za-z0-9._-]*$/, message: '账号仅支持字母、数字、点、横线和下划线', trigger: 'blur' },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    ...(isRegister.value ? [{ min: 8, max: 128, message: '密码长度为 8 至 128 位', trigger: 'blur' }] : []),
  ],
  confirmPassword: isRegister.value
    ? [
        { required: true, message: '请再次输入密码', trigger: 'blur' },
        {
          validator: (_rule, value, callback) => {
            if (value !== form.password) callback(new Error('两次输入的密码不一致'))
            else callback()
          },
          trigger: 'blur',
        },
      ]
    : [],
}))

const toggleMode = () => {
  if (loading.value) return
  form.password = ''
  form.confirmPassword = ''
  isRegister.value = !isRegister.value
  formRef.value?.clearValidate()
}

const submit = async () => {
  if (!formRef.value || loading.value) return
  loading.value = true
  try {
    if (!await formRef.value.validate().catch(() => false)) return
    const response = isRegister.value
      ? await registerApi({
          account: form.account,
          password: form.password,
          displayName: form.displayName,
        })
      : await loginApi({ account: form.account, password: form.password })

    if (response.code !== 200 || !response.data?.token) {
      ElMessage.error(response.msg || '认证失败，请检查账号信息')
      return
    }
    if (!response.data.appRuleList?.includes('aisystem')) {
      ElMessage.error('当前账号没有 AI 系统访问权限')
      return
    }
    setAuthToken(response.data.token)
    if (isRegister.value) {
      try {
        const initialized = await initializeDefaultAssetsApi()
        if (initialized.code !== 200) ElMessage.warning('账号已创建，但默认资产初始化未完成')
      } catch {
        ElMessage.warning('账号已创建，但默认资产初始化失败，可稍后重试')
      }
    }
    ElMessage.success(isRegister.value ? '注册成功，已为你登录' : '登录成功')
    emit('authenticated')
  } catch (error) {
    if (error instanceof Error) ElMessage.error('认证服务暂不可用，请稍后重试')
  } finally {
    loading.value = false
  }
}
</script>

<style lang="less" scoped>
.auth-page {
  position: relative;
  box-sizing: border-box;
  display: grid;
  min-height: 100vh;
  place-items: center;
  padding: 40px 24px;
  background:
    radial-gradient(circle at 16% 18%, rgba(109, 92, 231, 0.18), transparent 30%),
    radial-gradient(circle at 85% 84%, rgba(72, 132, 221, 0.18), transparent 32%),
    linear-gradient(145deg, #101827, #17243a 62%, #22334f);
}

.auth-card {
  width: min(100%, 448px);
  padding: 38px 40px 32px;
  border: 1px solid rgba(255, 255, 255, 0.6);
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.98);
  box-shadow: 0 30px 90px rgba(4, 12, 28, 0.3);
}

.auth-brand {
  display: flex;
  align-items: center;
  gap: 15px;
}

.brand-mark {
  display: grid;
  width: 52px;
  height: 52px;
  flex: 0 0 52px;
  place-items: center;
  border-radius: 16px;
  background: linear-gradient(140deg, #586eea, #9873e8);
  color: #fff;
  font-size: 17px;
  font-weight: 750;
  box-shadow: 0 8px 18px rgba(93, 105, 220, 0.22);
}

.eyebrow {
  margin-bottom: 7px;
  color: #7067cc;
  font-size: 10px;
  font-weight: 750;
  letter-spacing: 0.14em;
}

h1 {
  margin: 0;
  color: #1d2940;
  font-size: 25px;
  font-weight: 680;
  line-height: 1.35;
}

.subtitle {
  margin: 22px 0 27px;
  color: #7c879a;
  font-size: 14px;
  line-height: 1.7;
}

.auth-form :deep(.el-form-item) {
  display: block;
  margin-bottom: 19px;
}

.field-label {
  display: block;
  margin-bottom: 8px;
  color: #344158;
  font-size: 13px;
  font-weight: 600;
}

.auth-form :deep(.el-input__wrapper) {
  min-height: 48px;
  padding: 0 14px;
  border-radius: 10px;
  background: #fff;
  box-shadow: 0 0 0 1px #dfe5ef inset;
}

.auth-form :deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 1px #6673df inset, 0 0 0 3px rgba(102, 115, 223, 0.1);
}

.submit-button {
  width: 100%;
  height: 48px;
  margin-top: 5px;
  border: 0;
  border-radius: 10px;
  background: linear-gradient(100deg, #536fe9, #8768d9);
  font-weight: 650;
}

.mode-switch {
  display: flex;
  margin: 16px auto 0;
  font-weight: 600;
}

.security-note {
  margin-top: 23px;
  color: #a2aaba;
  font-size: 11px;
  line-height: 1.7;
  text-align: center;
}

@media (max-width: 520px) {
  .auth-page {
    padding: 20px 16px;
  }

  .auth-card {
    padding: 30px 22px 24px;
    border-radius: 16px;
  }

  h1 {
    font-size: 22px;
  }
}
</style>
