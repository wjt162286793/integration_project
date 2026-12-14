# 集成 DevOps 工作台

基于 Vue 3、TypeScript、Vite 和 Element Plus 的 DevOps 子应用。当前已接入 FastAPI `/devops/*` 演示接口；业务数据由静态 seed 初始化并保存在服务进程内存中，服务重启后会恢复初始状态，尚不属于持久化或可执行的生产 DevOps 平台。

## 本地运行

```sh
npm install
npm run dev
```

默认开发端口为 `9002`。生产构建使用 `npm run build`。

## 模块导航

- 工作台概览
- 资源中心：系统管理、应用管理、仓库管理、机器管理
- 研发交付：流水线管理、迭代管理、测试管理、编排管理、任务管理
- 组织与治理：部门管理、日志管理、权限管理、配置管理

模块导航元数据维护在 `src/data/moduleRegistry.ts`。资源中心、研发交付、组织治理和动态表单配置器通过 `/devops/*` 接口读取和更新演示数据；关键词搜索、记录详情、表单版本等交互用于展示接口与产品流程。

## 认证

独立运行时通过 `/api/devops/login` 登录并校验令牌；嵌入主应用（Wujie）时跳过子应用登录页，直接使用主应用共享的登录态和令牌。当前后端 DevOps API 只要求有效 token，不单独校验 `devops` scope，因此不能将演示权限页面视为生产 RBAC。开发环境中，admin 子应用将 `/api` 和 `/mainapi` 两个前缀代理到后端。
