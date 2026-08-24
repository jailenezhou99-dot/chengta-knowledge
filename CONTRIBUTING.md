# 贡献指南

## 开发前

1. 阅读根目录 `AGENTS.md`。
2. 从最新 `develop` 或指定的 `v1-contract` 创建模块分支。
3. 确认当前任务允许修改的目录。
4. 阅读 `docs/contracts/openapi.yaml` 和公共类型。
5. 若任务要求改变公共契约，先提交变更申请并等待批准。

## 分支

```text
feature/foundation
feature/auth-rbac
feature/employee-h5
feature/knowledge-admin
feature/ai-service
feature/analytics
feature/qa-delivery
```

禁止直接向 `main` 和 `develop` 提交。

## 提交前

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

用户流程变化还要运行：

```bash
pnpm test:e2e
```

## PR 必须说明

- 目标和范围；
- 修改文件；
- 接口和数据库变化；
- 环境变量变化；
- 自动化测试结果；
- 手工验证步骤；
- 已知限制；
- 是否涉及公共契约。
