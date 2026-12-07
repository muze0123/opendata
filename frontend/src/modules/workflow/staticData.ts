import type { WorkflowPlatform } from "./data/model";

/** 静态演示用的平台/表单目录，与后端 registry.mjs 保持一致。 */
export const platforms: WorkflowPlatform[] = [
  {
    code: "hmg",
    name: "HMG",
    forms: [
      {
        code: "approval",
        name: "审批表单",
        fields: [
          { code: "title", name: "标题", type: "text", required: true },
          { code: "amount", name: "金额", type: "number" },
        ],
      },
    ],
  },
  {
    code: "ecoc",
    name: "ECOC",
    forms: [
      {
        code: "approval",
        name: "审批表单",
        fields: [{ code: "title", name: "标题", type: "text", required: true }],
      },
    ],
  },
  {
    code: "bdd",
    name: "BDD",
    forms: [
      {
        code: "approval",
        name: "审批表单",
        fields: [{ code: "title", name: "标题", type: "text", required: true }],
      },
    ],
  },
];

/** 静态演示用的条件字典，与后端 engine.mjs 的 dictionaries 保持一致。 */
export const dictionaries: Record<string, string[]> = {
  projectStatus: ["planned", "active", "suspended", "completed", "cancelled"],
  projectStage: [
    "concept",
    "development",
    "prototype",
    "validation",
    "production",
    "maintenance",
  ],
  activityStatus: ["pending", "active", "overdue", "completed", "cancelled"],
  approvalResult: ["approved", "rejected"],
};
