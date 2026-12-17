# DevOps Workspace
> 集成 DevOps 工作台

A DevOps sub-application built with Vue 3, TypeScript, Vite, and Element Plus. It currently uses FastAPI `/devops/*` demo endpoints. Business data is initialized from static seed data and kept in the service process's memory; it returns to the initial state when the service restarts. This is not a persistent or executable production DevOps platform.
> 这是一个基于 Vue 3、TypeScript、Vite 和 Element Plus 构建的 DevOps 子应用，目前已接入 FastAPI `/devops/*` 演示接口。业务数据由静态种子数据初始化，并保存在服务进程内存中；服务重启后会恢复到初始状态。这不是一个具备持久化能力或可在生产环境执行操作的 DevOps 平台。

## Run Locally
> 本地运行

```sh
npm install
npm run dev
```

The default development port is `9002`. Create a production build with `npm run build`.
> 默认开发端口为 `9002`。运行 `npm run build` 可创建生产构建。

## Module Navigation
> 模块导航

- Workspace overview<br>工作台概览
- Resource Center: system, application, repository, and machine management<br>资源中心：系统管理、应用管理、仓库管理和机器管理
- Engineering Delivery: pipeline, iteration, test, orchestration, and task management<br>研发交付：流水线管理、迭代管理、测试管理、编排管理和任务管理
- Organization and Governance: department, log, permission, and configuration management<br>组织与治理：部门管理、日志管理、权限管理和配置管理

Module navigation metadata is maintained in `src/data/moduleRegistry.ts`. The Resource Center, Engineering Delivery, Organization and Governance, and dynamic form designer read and update demo data through `/devops/*` endpoints. Keyword search, record details, form versions, and related interactions demonstrate API and product workflows.
> 模块导航元数据维护在 `src/data/moduleRegistry.ts`。资源中心、研发交付、组织与治理模块以及动态表单配置器通过 `/devops/*` 接口读取和更新演示数据。关键词搜索、记录详情、表单版本等交互用于展示接口和产品流程。

## Authentication
> 认证

When run independently, the application signs in through `/api/devops/login` and validates the token. When embedded in the host application through Wujie, it skips the child-app login page and uses the host's shared session and token. The DevOps API currently requires only a valid token and does not check a separate `devops` scope. The demo permission pages must not be treated as production RBAC.
> 独立运行时，应用通过 `/api/devops/login` 登录并校验令牌。通过 Wujie 嵌入宿主应用时，会跳过子应用登录页，直接使用宿主共享的登录状态和令牌。当前 DevOps API 只要求有效令牌，不会单独校验 `devops` scope，因此不能将演示权限页面视为生产级 RBAC。

In development, the `admin` sub-application proxies both `/api` and `/mainapi` prefixes to the backend.
> 在开发环境中，`admin` 子应用会将 `/api` 和 `/mainapi` 两个前缀都代理到后端。
