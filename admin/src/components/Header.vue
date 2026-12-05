<template>
  <header class="header">
    <h1>
        Devops平台
    </h1>
    <el-button class="logout-button" text @click="logout">退出登录</el-button>
  </header>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import { clearAuthToken } from '../../../shared/auth-runtime'

const router = useRouter()
const logout = () => {
  clearAuthToken()
  router.replace('/login')
}
</script>

<style lang="less" scoped>
.header{
    display: flex;
    align-items: center;
    width: 100%;
    height: 60px;
    background: var(--app-primary);
    color: #fff;
    h1{
        width: 160px;
        height: 60px;
        line-height: 60px;
        font-size: 20px;
        margin-left: 20px;
        font-weight: 700;
    }
    .logout-button {
        margin: 0 20px 0 auto;
        color: #fff;
    }
}
</style>
