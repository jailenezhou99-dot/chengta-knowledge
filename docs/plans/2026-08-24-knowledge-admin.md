# 知识管理后台 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 实现可替换仓储层的知识空间、资料、版本、双审核、发布与作废闭环，并提供可操作的管理后台。

**Architecture:** API使用`KnowledgeRepository`接口和`MemoryKnowledgeRepository`完成无数据库环境测试；后续用Prisma实现替换。管理后台通过带Cookie的统一API完成所有操作，只有财务L3及以上账号可进入。

**Tech Stack:** NestJS、Next.js、TypeScript、Vitest、Playwright。

## Global Constraints

- 只修改知识管理API、管理后台knowledge模块、对应测试和契约文档。
- 不修改Prisma Schema、公共类型、员工端、AI和分析模块。
- 资料发布前必须同时通过内容审核和权限审核。
- 已发布版本可以作废，但历史记录不得删除。
- 内存仓库只用于开发与测试，接口必须支持以后替换Prisma。

---

### Task 1: 知识仓库与生命周期

- [ ] 定义KnowledgeRepository、空间、资料、版本和审核类型。
- [ ] 实现L1–L4模拟空间。
- [ ] 实现创建资料、创建版本、提交审核、双审核、发布和作废。
- [ ] 编写非法状态转换测试。

### Task 2: 知识管理API

- [ ] 实现空间和资料查询。
- [ ] 实现资料与版本创建。
- [ ] 实现提交、内容审核、权限审核、发布和作废。
- [ ] 使用SessionGuard并限制财务L3及以上账号。
- [ ] 补充OpenAPI和API测试。

### Task 3: 管理后台

- [ ] 实现开发账号登录和当前权限显示。
- [ ] 实现四级空间卡片和资料列表。
- [ ] 实现资料创建与初始版本。
- [ ] 实现提交、双审核、发布和作废按钮。
- [ ] 显示错误和操作结果。

### Task 4: 端到端验收

- [ ] 使用财务管理账号登录后台。
- [ ] 创建资料和版本。
- [ ] 完成双审核并发布。
- [ ] 运行全仓检查、提交分支并合回develop。
