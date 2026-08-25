# 成塔智库

面向多部门扩展的企业 AI 知识平台。`v0.1.0` 首期启用财务制度与流程问答 MVP，包含员工 H5、四级权限、资料上传与双审核、可替换 AI/知识库适配器、非强制反馈和运营数据后台。

## 已实现

- 员工端：财务六类导航、结构化回答、引用、授权原文、非强制“已解决／未解决”；
- 权限：部门隔离与 L1–L4 累进权限，检索前过滤和引用后二次校验；
- 知识治理：PDF/DOCX/TXT/Markdown 私密上传、正文提取、草稿、内容审核、权限审核、发布、版本和作废；
- AI：数据库发布资料检索、企业知识库 SaaS HTTP 适配器、超时与安全拒答；
- 数据后台：访问人数、访问次数、问题数、评价率、两种解决率、平均/中位确认解决时间和问题下钻；
- 交付：PostgreSQL 迁移与种子、私有文件卷或 S3、Docker Compose、Nginx、CI、备份、恢复、回滚和冒烟脚本。

## 工作区

```text
apps/employee-web   员工端 H5
apps/admin-web      管理与运营后台
apps/api            统一 NestJS API
packages/shared     公共契约
packages/database   Prisma 模型、迁移和种子
packages/auth       登录、会话和四级权限
packages/ai         AI 与知识库适配器
packages/analytics  事件与指标复算
packages/ui         公共 UI
deploy              容器、网关和运维脚本
```

## 无 Docker 本地开发

本地默认使用内存仓库和模拟知识提供方，不依赖 PostgreSQL 或对象存储：

```bash
cp .env.example .env
pnpm install --frozen-lockfile
pnpm db:generate
pnpm dev
```

访问：

- 员工端：`http://localhost:3000`
- 管理后台：`http://localhost:3001`
- API：`http://localhost:4000`

## Docker UAT 部署

```bash
cp deploy/.env.production.example deploy/.env.production
# 必须先替换数据库密码和 AUTH_SESSION_SECRET
docker compose --env-file deploy/.env.production -f deploy/docker-compose.yml up -d --build
deploy/scripts/smoke-test.sh
```

默认 Host：

```text
kb.localhost:8080
admin-kb.localhost:8080
api-kb.localhost:8080
```

容器启动顺序为 PostgreSQL 健康检查 → 迁移 → 幂等种子 → API → 两个 Web → Nginx。正式环境必须先阅读 [部署运行手册](./docs/operations/deployment-runbook.md)。

## 质量门

```bash
pnpm db:validate
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:e2e
```

## 资料输入

- 支持 PDF、DOCX、TXT、Markdown，单文件最大 10 MB；
- 扫描 PDF 必须先 OCR；
- 上传后提取正文可编辑，但只有内容审核和权限审核均通过的版本才能发布和被检索；
- 正式资料不得含员工个人信息、客户原始数据或未经批准的经营机密。

## 分支与交付

开发从 `develop` 建功能分支，经验证后合并。公共契约基线为 `v1-contract`，首个可部署版本为 `v0.1.0`。

详细规则见 [CONTRIBUTING.md](./CONTRIBUTING.md)、[OpenAPI](./docs/contracts/openapi.yaml)、[验收清单](./docs/operations/acceptance-checklist.md) 和 [已知限制](./docs/operations/known-limitations.md)。
