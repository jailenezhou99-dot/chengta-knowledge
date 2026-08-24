# 成塔智库

面向多部门扩展的企业 AI 知识平台。首期实现财务制度与流程问答 MVP。

## 工作区

```text
apps/employee-web   员工端 H5
apps/admin-web      管理后台
apps/api            统一 API
packages/shared     公共契约
packages/database   Prisma 数据库模型
packages/auth       登录与四级权限
packages/ai         AI 与知识库适配器
packages/analytics  事件与指标
packages/ui         公共 UI
```

## 本地开发

```bash
cp .env.example .env
pnpm install
pnpm db:generate
pnpm dev
```

默认端口：员工端 3000、管理后台 3001、API 4000。

## 质量检查

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

## 分支

功能开发从 `v1-contract` 或最新 `develop` 创建独立分支。禁止直接提交到 `main` 和 `develop`。

详细规则见 [CONTRIBUTING.md](./CONTRIBUTING.md) 和 [模块所有权](./docs/contracts/module-ownership.md)。

## 本地容器

安装 Docker 后可执行：

```bash
docker compose -f deploy/docker-compose.yml up --build
```

默认通过以下 Host 访问：

```text
kb.localhost:8080
admin-kb.localhost:8080
api-kb.localhost:8080
```

当前开发机未安装 Docker，因此仓库只完成了 Compose YAML 结构验证；首次在具备 Docker 的环境运行时还需完成镜像构建验收。
