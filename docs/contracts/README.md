# v1 公共契约

第一阶段冻结以下内容：

- `openapi.yaml`：公共 HTTP API；
- `packages/shared`：TypeScript 公共类型和错误码；
- `packages/database/prisma/schema.prisma`：数据库模型；
- `module-ownership.md`：模块目录所有权；
- L1–L4 四级权限；
- solved、unsolved、unrated 三种反馈状态。

任何变更都必须说明影响模块、兼容性、迁移、测试和回滚方式。
