# 模块目录所有权

| 模块 | 分支 | 主要目录 |
|---|---|---|
| 平台基础与集成 | `feature/foundation` | 根配置、`packages/shared`、`packages/database`、`packages/ui`、`deploy`、`docs/contracts` |
| 登录与权限 | `feature/auth-rbac` | `packages/auth`、API 的 auth/users/departments 模块 |
| 员工端 H5 | `feature/employee-h5` | `apps/employee-web` |
| 知识管理后台 | `feature/knowledge-admin` | 后台 knowledge 模块和对应 API |
| AI 问答服务 | `feature/ai-service` | `packages/ai` 和 API 的 ai/chat 模块 |
| 数据运营后台 | `feature/analytics` | `packages/analytics`、后台 analytics 模块和对应 API |
| 测试与交付 | `feature/qa-delivery` | `tests`、`fixtures`、用户和测试文档 |

公共契约的任何变化都由平台基础与集成模块审查并实施。
