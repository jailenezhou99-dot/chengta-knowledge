# 成塔智库部署运行手册

## 1. 部署定位

仓库可直接部署为受控 UAT。对公网生产开放前，必须完成企业 SSO、真实资料 UAT、HTTPS、监控、备份恢复演练和安全审批。

## 2. 服务器要求

- Linux x86_64 或 arm64；
- Docker Engine 与 Docker Compose v2；
- 建议至少 4 核 CPU、8 GB 内存、80 GB 可用磁盘；
- 80/443 端口或由企业负载均衡转发；
- 可访问镜像源、企业知识库 SaaS（如启用）和外部 S3（如启用）。

## 3. 初始化 UAT

```bash
git clone <repository-url> chengta-knowledge
cd chengta-knowledge
cp deploy/.env.production.example deploy/.env.production
```

编辑 `deploy/.env.production`：

1. 使用 URL 安全的随机长字符串（字母、数字、连字符）替换 `POSTGRES_PASSWORD`；
2. 使用至少 32 字符随机值替换 `AUTH_SESSION_SECRET`；
3. UAT 可保留 `AUTH_ALLOW_DEV_LOGIN=true` 和 `AUTH_COOKIE_SECURE=false`；
4. 正式 HTTPS 必须设 `AUTH_ALLOW_DEV_LOGIN=false`、`AUTH_COOKIE_SECURE=true`；
5. 如使用企业 S3，设 `OBJECT_STORAGE=s3` 并填写 S3 参数；
6. 如使用知识库 SaaS，设 `KNOWLEDGE_PROVIDER=saas` 并填写三项 SaaS 参数。

启动：

```bash
docker compose --env-file deploy/.env.production -f deploy/docker-compose.yml up -d --build
docker compose --env-file deploy/.env.production -f deploy/docker-compose.yml ps
deploy/scripts/smoke-test.sh
```

迁移和种子是独立一次性容器，任何一个失败都会阻止 API 启动。种子可重复执行，不覆盖业务资料。

## 4. 域名和 HTTPS

把 `deploy/nginx/nginx.conf` 中的三个 `server_name` 替换为正式域名，例如：

```text
kb.company.com
admin-kb.company.com
api-kb.company.com
```

推荐由企业负载均衡、云证书服务或 Caddy 终止 TLS，再转发到本项目 Nginx。启用 HTTPS 后必须设置安全 Cookie，并确认 `/api` 在员工端和后台域名上同源代理成功。

若使用中国大陆服务器并通过互联网提供服务，域名解析和开放前需按公司主体完成 ICP 备案及适用的公安备案评估。

## 5. 发布升级

发布前：

```bash
pnpm install --frozen-lockfile
pnpm db:validate
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:e2e
deploy/scripts/backup.sh deploy/.env.production
```

以新版本号构建：

```bash
RELEASE_TAG=v0.1.1 docker compose --env-file deploy/.env.production \
  -f deploy/docker-compose.yml build
RELEASE_TAG=v0.1.1 docker compose --env-file deploy/.env.production \
  -f deploy/docker-compose.yml up -d
deploy/scripts/smoke-test.sh
```

数据库迁移只向前执行。应用回滚不自动回退数据库：

```bash
deploy/scripts/rollback.sh deploy/.env.production v0.1.0
```

## 6. 备份与恢复

每日执行数据库备份，并同时备份 `source-files` Docker 卷或外部 S3 桶：

```bash
deploy/scripts/backup.sh deploy/.env.production /secure-backups/chengta
```

恢复会覆盖当前数据库，必须先停止入口流量、保存当前备份并显式确认：

```bash
RESTORE_CONFIRM=restore-chengta deploy/scripts/restore.sh \
  deploy/.env.production /secure-backups/chengta/chengta-YYYYMMDD.dump
deploy/scripts/smoke-test.sh
```

首次上线前必须在非生产环境完成一次恢复演练并记录耗时和责任人。

## 7. 监控和告警

至少采集：

- API 5xx、401/403 异常增长和响应时间；
- PostgreSQL 容量、连接数、备份结果；
- 文件卷或 S3 容量、上传失败率；
- SaaS 超时和 `provider_error`；
- Nginx 4xx/5xx、证书到期时间；
- 容器重启次数和磁盘剩余空间。

不得在日志中写入会话 Cookie、API 密钥、原始敏感资料或完整用户问题正文。

## 8. 企业 SSO 交接

`AuthProvider` 已隔离身份来源，但 `v0.1.0` 只随仓库提供受控 UAT 模拟账号。正式使用前由公司 IT 接入企微/统一身份平台，并保持 API 返回相同的 `UserContext`：用户 ID、姓名、主部门和各部门最高权限。完成 SSO 后关闭模拟登录。
