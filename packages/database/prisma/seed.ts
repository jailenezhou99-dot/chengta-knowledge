import {
  createPrismaClient,
  DocumentStatus,
  KnowledgeSpaceStatus,
  ReviewDecision,
  ReviewType,
  UserStatus,
  VisibilityLevel,
} from "../src/index.js";

const prisma = createPrismaClient();

const users = [
  ["user-general", "general@example.invalid", "普通员工（模拟）"],
  ["user-finance", "finance@example.invalid", "财务员工（模拟）"],
  ["user-finance-manager", "finance-manager@example.invalid", "财务管理（模拟）"],
  ["user-finance-restricted", "finance-restricted@example.invalid", "财务受限账号（模拟）"],
  ["user-hr-manager", "hr-manager@example.invalid", "其他部门管理（模拟）"],
] as const;

const access = [
  ["user-general", "finance", VisibilityLevel.L1],
  ["user-finance", "finance", VisibilityLevel.L2],
  ["user-finance-manager", "finance", VisibilityLevel.L3],
  ["user-finance-restricted", "finance", VisibilityLevel.L4],
  ["user-hr-manager", "finance", VisibilityLevel.L1],
  ["user-hr-manager", "hr", VisibilityLevel.L3],
] as const;

const documents = [
  {
    id: "finance-l1-policy",
    spaceId: "finance-l1",
    level: VisibilityLevel.L1,
    title: "模拟合同付款材料制度",
    content:
      "适用场景：已签署合同的对公付款。操作步骤：提交付款申请，经业务负责人审批后由财务复核。所需材料：已审批合同、付款申请单、合规发票或收据、验收或结算依据。判断标准：收款主体、合同主体、发票主体和金额应一致。异常处理：资料不完整或主体不一致时退回补充。协助对象：财务付款岗。",
  },
  {
    id: "finance-l2-guide",
    spaceId: "finance-l2",
    level: VisibilityLevel.L2,
    title: "模拟财务内部复核细则",
    content:
      "适用场景：财务内部付款复核。复核合同、预算、审批链、收款信息和票据一致性；异常记录交由财务负责人复核。仅用于开发与权限测试。",
  },
  {
    id: "finance-l3-rule",
    spaceId: "finance-l3",
    level: VisibilityLevel.L3,
    title: "模拟财务管理规则",
    content:
      "适用场景：财务管理层制度复查。管理者按月抽查付款、报销、借款核销和预算执行记录。仅用于开发与权限测试。",
  },
  {
    id: "finance-l4-restricted",
    spaceId: "finance-l4",
    level: VisibilityLevel.L4,
    title: "模拟受限资金规则",
    content: "受限资金资料示例，不包含任何真实敏感信息，仅用于验证L4隔离。",
  },
] as const;

async function seed() {
  for (const [id, name] of [
    ["finance", "财务部"],
    ["sales", "销售部"],
    ["hr", "人力资源部"],
  ] as const) {
    await prisma.department.upsert({
      where: { id },
      update: { code: id, name, enabled: true },
      create: { id, code: id, name, enabled: true, createdBy: "seed" },
    });
  }

  for (const [id, email, name] of users) {
    await prisma.user.upsert({
      where: { id },
      update: { email, name, status: UserStatus.ACTIVE },
      create: { id, email, name, status: UserStatus.ACTIVE, createdBy: "seed" },
    });
  }

  for (const [userId, departmentId, maxLevel] of access) {
    await prisma.userDepartmentAccess.upsert({
      where: { userId_departmentId: { userId, departmentId } },
      update: { maxLevel },
      create: {
        id: `access-${userId}-${departmentId}`,
        userId,
        departmentId,
        maxLevel,
        createdBy: "seed",
      },
    });
  }

  for (const level of Object.values(VisibilityLevel)) {
    const id = `finance-${level.toLowerCase()}`;
    await prisma.knowledgeSpace.upsert({
      where: { id },
      update: {
        name: `财务－${level} ${level === "L1" ? "公司通用" : level === "L2" ? "部门内部" : level === "L3" ? "管理层" : "受限"}`,
        visibilityLevel: level,
        status: KnowledgeSpaceStatus.ACTIVE,
      },
      create: {
        id,
        departmentId: "finance",
        code: id,
        name: `财务－${level}`,
        visibilityLevel: level,
        status: KnowledgeSpaceStatus.ACTIVE,
        createdBy: "seed",
      },
    });
  }

  for (const document of documents) {
    await prisma.document.upsert({
      where: { id: document.id },
      update: {
        title: document.title,
        knowledgeSpaceId: document.spaceId,
        status: DocumentStatus.PUBLISHED,
      },
      create: {
        id: document.id,
        departmentId: "finance",
        knowledgeSpaceId: document.spaceId,
        title: document.title,
        documentType: "POLICY",
        ownerId: "user-finance-manager",
        status: DocumentStatus.PUBLISHED,
        createdBy: "seed",
      },
    });
    const versionId = `${document.id}-v1`;
    await prisma.documentVersion.upsert({
      where: { documentId_version: { documentId: document.id, version: "V1.0" } },
      update: {
        content: document.content,
        visibilityLevel: document.level,
        status: DocumentStatus.PUBLISHED,
      },
      create: {
        id: versionId,
        documentId: document.id,
        version: "V1.0",
        content: document.content,
        visibilityLevel: document.level,
        status: DocumentStatus.PUBLISHED,
        effectiveDate: new Date("2026-08-01T00:00:00.000Z"),
        createdBy: "seed",
      },
    });
    for (const reviewType of [ReviewType.CONTENT, ReviewType.PERMISSION]) {
      await prisma.documentReview.upsert({
        where: { id: `${versionId}-${reviewType.toLowerCase()}` },
        update: { decision: ReviewDecision.APPROVED },
        create: {
          id: `${versionId}-${reviewType.toLowerCase()}`,
          documentVersionId: versionId,
          reviewType,
          decision: ReviewDecision.APPROVED,
          reviewerId: "user-finance-manager",
          createdBy: "seed",
        },
      });
    }
  }
}

seed()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error("Database seed failed", error instanceof Error ? error.message : "unknown error");
    await prisma.$disconnect();
    process.exitCode = 1;
  });
