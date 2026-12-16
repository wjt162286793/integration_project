<template>
  <main class="login-page">
    <section class="login-visual">
      <div class="visual-grid" />
      <div class="visual-glow glow-one" />
      <div class="visual-glow glow-two" />
      <div class="visual-brand">
        <div class="visual-logo"><el-icon><Connection /></el-icon></div>
        <span>集成 DevOps</span>
        <i />
        <small>DELIVERY PLATFORM</small>
      </div>

      <div class="visual-content">
        <div class="visual-kicker"><span /> ENGINEERING WORKSPACE</div>
        <h1>让交付更有序，<br />让协作持续发生。</h1>
        <p>连接系统、应用与团队，把每一次构建、测试和发布<br class="desktop-break" />汇聚到一个可靠的工程工作台。</p>

        <div class="flow-visual" aria-label="从代码到稳定交付的流程示意">
          <div class="flow-line line-one" /><div class="flow-line line-two" /><div class="flow-line line-three" />
          <div class="flow-node node-code"><el-icon><Files /></el-icon><span>代码提交</span><small>Git Repository</small></div>
          <div class="flow-node node-build"><el-icon><Promotion /></el-icon><span>持续集成</span><small>Build & Test</small></div>
          <div class="flow-node node-release"><el-icon><Connection /></el-icon><span>稳定交付</span><small>Deploy & Observe</small></div>
          <div class="flow-pulse pulse-one" /><div class="flow-pulse pulse-two" />
          <div class="flow-caption"><span class="caption-dot" /> DELIVERY PIPELINE <span class="caption-state">ALL SYSTEMS NOMINAL</span></div>
        </div>
      </div>

      <div class="visual-footer">
        <span>统一研发流程 · 可视化交付 · 持续稳定运行</span>
        <span>© 2026 Integration DevOps</span>
      </div>
    </section>

    <section class="login-panel">
      <div class="login-panel-top"><span>DEVOPS CONSOLE</span><span class="secure-label"><el-icon><Lock /></el-icon> 安全访问</span></div>
      <div class="login-form-wrap">
        <div class="mobile-brand"><div class="visual-logo"><el-icon><Connection /></el-icon></div><span>集成 DevOps</span></div>
        <div class="login-heading">
          <span class="welcome-label">欢迎回来</span>
          <h2>登录你的工作空间</h2>
          <p>使用集成平台已注册的账号登录</p>
        </div>
        <el-form
          ref="loginFormRef"
          :model="loginForm"
          :rules="loginRules"
          label-position="top"
          class="login-form"
          :disabled="loading" :aria-busy="loading" @submit.prevent="handleLogin"
        >
          <el-form-item label="账号" prop="username">
            <el-input v-model="loginForm.username" placeholder="请输入账号" :prefix-icon="User" autocomplete="username" size="large" />
          </el-form-item>
          <el-form-item label="密码" prop="password">
            <el-input
              v-model="loginForm.password"
              type="password"
              placeholder="请输入密码"
              :prefix-icon="Lock"
              show-password
              autocomplete="current-password"
              size="large"
            />
          </el-form-item>
          <div class="form-meta"><span><i /> 注册账号可访问 DevOps 工作台</span><span>需要帮助？联系管理员</span></div>
          <el-form-item class="submit-item">
            <el-button type="primary" class="login-btn" native-type="submit" :loading="loading">
              {{ loading ? '正在验证' : '安全登录' }}<el-icon v-if="!loading"><ArrowRight /></el-icon>
            </el-button>
          </el-form-item>
        </el-form>
        <div class="auth-note"><el-icon><Lock /></el-icon><span>登录信息加密提交，演示工作台由登录用户共享</span></div>
      </div>
      <div class="login-panel-footer">访问遇到问题？<span class="contact-label">联系平台管理员</span><span>版本 0.1.0</span></div>
    </section>
  </main>
</template>

<script setup lang="ts">
import { ElButton, ElForm, ElFormItem, ElIcon, ElInput } from 'element-plus'
import 'element-plus/es/components/button/style/css'
import 'element-plus/es/components/form/style/css'
import 'element-plus/es/components/form-item/style/css'
import 'element-plus/es/components/icon/style/css'
import 'element-plus/es/components/input/style/css'
import { ref, reactive } from 'vue'
import { useRouter, isNavigationFailure } from 'vue-router'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { ArrowRight, Connection, Files, Lock, Promotion, User } from '@element-plus/icons-vue'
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
    if (!await loginFormRef.value.validate().catch(() => false)) return
    const response = await loginDevopsApi(loginForm.username, loginForm.password)
    if (response.code !== 200 || !response.data?.token) {
      ElMessage.error(response.msg || '账号或密码错误')
      return
    }
    setAuthToken(response.data.token)
    ElMessage.success('登录成功')
    try {
      await router.replace('/dashboard')
    } catch (error) {
      // 路由守卫重定向或已在目标页时 router.push 会抛 NavigationFailure，不属于错误
      if (!isNavigationFailure(error)) {
        ElMessage.error('登录服务暂不可用，请检查网络后重试')
      }
    }
  } catch {
    ElMessage.error('登录服务暂不可用，请检查网络后重试')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-page { display: grid; min-height: 100vh; grid-template-columns: minmax(0, 1.18fr) minmax(420px, .82fr); background: #fff; }
.login-visual { position: relative; display: flex; min-height: 100vh; overflow: hidden; flex-direction: column; padding: 34px clamp(35px, 6vw, 90px) 25px; background: linear-gradient(145deg, #111b2e 2%, #14243e 56%, #1c3452); color: #fff; }
.visual-grid { position: absolute; inset: 0; opacity: .24; background-image: linear-gradient(rgb(139 167 217 / 12%) 1px, transparent 1px), linear-gradient(90deg, rgb(139 167 217 / 12%) 1px, transparent 1px); background-size: 44px 44px; mask-image: linear-gradient(120deg, #000 0%, transparent 82%); }
.visual-glow { position: absolute; width: 460px; height: 460px; border-radius: 50%; filter: blur(1px); pointer-events: none; }
.glow-one { top: 17%; right: -17%; background: radial-gradient(circle, rgb(55 104 214 / 20%), transparent 69%); }
.glow-two { bottom: -27%; left: -22%; background: radial-gradient(circle, rgb(32 164 156 / 13%), transparent 69%); }
.visual-brand { position: relative; z-index: 1; display: flex; align-items: center; gap: 10px; color: #f6f8fc; font-size: 14px; font-weight: 650; }
.visual-logo { display: grid; width: 36px; height: 36px; place-items: center; border: 1px solid rgb(152 183 255 / 24%); border-radius: 10px; background: linear-gradient(145deg, #4c78e4, #3458b9); color: #fff; font-size: 18px; box-shadow: 0 6px 18px rgb(30 63 139 / 30%); }
.visual-brand > i { width: 1px; height: 15px; margin: 0 3px; background: rgb(255 255 255 / 22%); }
.visual-brand small { color: #8b9bb5; font-size: 8px; font-weight: 500; letter-spacing: .15em; }
.visual-content { position: relative; z-index: 1; width: min(100%, 660px); margin: auto 0; padding: 50px 0 25px; }
.visual-kicker { display: flex; align-items: center; gap: 8px; color: #95abd0; font-size: 9px; font-weight: 650; letter-spacing: .16em; }
.visual-kicker span { width: 6px; height: 6px; border-radius: 50%; background: #5bd2ae; box-shadow: 0 0 0 4px rgb(91 210 174 / 12%); }
.visual-content h1 { margin: 20px 0 13px; color: #f4f7fc; font-size: clamp(30px, 3.3vw, 46px); font-weight: 680; letter-spacing: -.045em; line-height: 1.42; }
.visual-content > p { color: #9aabc3; font-size: 12px; line-height: 1.9; }
.flow-visual { position: relative; height: 190px; margin-top: 46px; border: 1px solid rgb(174 196 234 / 12%); border-radius: 13px; background: linear-gradient(130deg, rgb(255 255 255 / 4%), rgb(255 255 255 / 1%)); box-shadow: 0 16px 46px rgb(4 12 28 / 14%); }
.flow-line { position: absolute; top: 67px; height: 1px; background: linear-gradient(90deg, rgb(111 151 241 / 8%), rgb(111 151 241 / 55%), rgb(111 151 241 / 8%)); }
.line-one { left: 23%; width: 22%; }.line-two { left: 53%; width: 20%; }.line-three { top: 68px; left: 45%; width: 11%; transform: rotate(25deg); opacity: .45; }
.flow-node { position: absolute; top: 37px; display: flex; width: 116px; height: 70px; flex-direction: column; align-items: center; justify-content: center; gap: 2px; border: 1px solid rgb(153 177 225 / 19%); border-radius: 9px; background: rgb(23 39 64 / 90%); box-shadow: 0 8px 20px rgb(2 9 24 / 20%); }
.node-code { left: 7%; }.node-build { left: calc(50% - 58px); border-color: rgb(93 139 245 / 48%); background: linear-gradient(145deg, rgb(48 81 143 / 74%), rgb(27 46 77 / 90%)); }.node-release { right: 7%; }
.flow-node .el-icon { margin-bottom: 3px; color: #91afff; font-size: 15px; }
.node-build .el-icon { color: #6ecdb1; }
.flow-node > span { color: #e3eaf6; font-size: 10px; font-weight: 600; }
.flow-node small { color: #8191ab; font-size: 7px; letter-spacing: .03em; }
.flow-pulse { position: absolute; top: 64px; width: 6px; height: 6px; border-radius: 50%; background: #81a1ff; box-shadow: 0 0 0 4px rgb(129 161 255 / 12%), 0 0 13px #81a1ff; }
.pulse-one { left: 31%; }.pulse-two { left: 69%; background: #54ceb0; box-shadow: 0 0 0 4px rgb(84 206 176 / 12%), 0 0 13px #54ceb0; }
.flow-caption { position: absolute; right: 15px; bottom: 13px; left: 15px; display: flex; align-items: center; gap: 7px; color: #8696b0; font-size: 7px; font-weight: 650; letter-spacing: .12em; }
.caption-dot { width: 5px; height: 5px; border-radius: 50%; background: #4cc49e; }.caption-state { margin-left: auto; color: #6fa98f; font-size: 6px; }
.visual-footer { position: relative; z-index: 1; display: flex; justify-content: space-between; gap: 15px; color: #73839e; font-size: 9px; }
.login-panel { display: flex; min-height: 100vh; flex-direction: column; padding: 29px clamp(28px, 5vw, 72px) 21px; background: #fff; }
.login-panel-top { display: flex; align-items: center; justify-content: space-between; color: #a0a9b7; font-size: 8px; font-weight: 650; letter-spacing: .13em; }
.secure-label { display: flex; align-items: center; gap: 5px; color: #8693a5; font-size: 9px; font-weight: 500; letter-spacing: 0; }
.secure-label .el-icon { color: #42ab84; font-size: 11px; }
.login-form-wrap { width: min(100%, 370px); margin: auto; padding: 38px 0 50px; }
.mobile-brand { display: none; align-items: center; gap: 10px; margin-bottom: 45px; color: #28364d; font-size: 14px; font-weight: 650; }
.welcome-label { display: inline-block; margin-bottom: 10px; color: #5279d5; font-size: 10px; font-weight: 650; letter-spacing: .06em; }
.login-heading h2 { margin: 0; color: #202d43; font-size: 25px; font-weight: 680; letter-spacing: -.04em; }
.login-heading p { margin: 9px 0 0; color: #929dad; font-size: 12px; }
.login-form { margin-top: 34px; }
.login-form :deep(.el-form-item) { margin-bottom: 21px; }
.login-form :deep(.el-form-item__label) { margin-bottom: 7px; color: #3b4960; font-size: 11px; font-weight: 600; }
.login-form :deep(.el-input__wrapper) { min-height: 45px; padding: 0 12px; border-radius: 8px; background: #fff; box-shadow: 0 0 0 1px #e5e9f0 inset; }
.login-form :deep(.el-input__wrapper.is-focus) { box-shadow: 0 0 0 1px #5279d5 inset, 0 0 0 3px rgb(82 121 213 / 10%); }
.login-form :deep(.el-input__inner) { color: #344259; font-size: 12px; }
.login-form :deep(.el-input__prefix-inner) { color: #9ca8b8; }
.form-meta { display: flex; align-items: center; justify-content: space-between; margin: -2px 0 23px; color: #9aa4b2; font-size: 9px; }
.form-meta > span:first-child { display: flex; align-items: center; gap: 6px; }
.form-meta i { width: 6px; height: 6px; border-radius: 50%; background: #4bb38c; }
.submit-item { margin: 0 !important; }
.login-btn { display: flex; width: 100%; height: 45px; align-items: center; justify-content: center; gap: 8px; border: 0; border-radius: 8px; background: linear-gradient(100deg, #4e76d9, #466bd0); font-size: 12px; font-weight: 600; box-shadow: 0 7px 15px rgb(71 107 202 / 18%); }
.login-btn:hover { background: linear-gradient(100deg, #426cce, #3f61bf); }
.auth-note { display: flex; align-items: center; justify-content: center; gap: 6px; margin-top: 23px; color: #a2acba; font-size: 9px; }
.auth-note .el-icon { color: #87a08e; font-size: 11px; }
.login-panel-footer { display: flex; align-items: center; gap: 5px; color: #a0a9b6; font-size: 9px; }
.login-panel-footer .contact-label { color: #6884c2; }.login-panel-footer > span:last-child { margin-left: auto; color: #b1b8c3; }
@media (max-width: 900px) {
  .login-page { grid-template-columns: minmax(0, .95fr) minmax(390px, 1.05fr); }
  .login-visual { padding-right: 36px; padding-left: 36px; }
  .flow-node { width: 98px; }.node-build { left: calc(50% - 49px); }
  .login-panel { padding-right: 35px; padding-left: 35px; }
}
@media (max-width: 700px) {
  .login-page { display: block; }
  .login-visual { display: none; }
  .login-panel { min-height: 100vh; padding: 24px 25px 19px; }
  .mobile-brand { display: flex; }
  .login-form-wrap { width: min(100%, 390px); padding: 20px 0 45px; }
  .login-panel-top { font-size: 8px; }
}
@media (max-width: 420px) {
  .login-panel { padding-right: 20px; padding-left: 20px; }
  .login-heading h2 { font-size: 22px; }
}
</style>
