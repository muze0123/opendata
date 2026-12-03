/**
 * 审计管理 — 领域类型与模块级静态 mock 数据。
 *
 * 模块口径（2026-12-03 用户裁决）：操作模块直接取 OpenData 系统中的真实功能模块名，
 * 不自造「账号与角色 / 功能授权」这类抽象归类；系统导航叫什么，审计就显示什么。
 * 当前无后端：全部记录为前端 mock，接入服务端后本文件替换为 API 适配层。
 *
 * 变更明细契约（PRD §5.5）：一次操作只写一条审计记录；
 * 涉及字段级修改时在 changes[] 中逐字段记录 before/after，
 * 未涉及字段修改的操作（登录/查看/导出等）changes 为空数组。
 * 字段存字典码（渲染时按语言翻译），不把中文文案写进数据。
 */

export type AuditActionType =
  | 'login'
  | 'view'
  | 'create'
  | 'update'
  | 'delete'
  | 'import'
  | 'export'
  | 'review'
  | 'grant'
  | 'config';

/** 操作模块 = OpenData 真实功能模块（与导航、路由、角色权限模块同源） */
export type AuditModuleKey =
  | 'home'
  | 'tasks'
  | 'vehicles'
  | 'parts'
  | 'certificates'
  | 'regulations'
  | 'users'
  | 'departments'
  | 'roles'
  | 'workflow'
  | 'messageSettings'
  | 'thirdParty'
  | 'numbering'
  | 'audit'
  | 'versionHistory'
  | 'account';

/** 操作发生时所在的应用平台（与工作流 platformCode 注册表同源：opendata / hmg / ecoc） */
export type AuditPlatformKey = 'opendata' | 'hmg' | 'ecoc';

export type AuditRole = 'admin' | 'officer' | 'owner';

export type AuditResult = 'success' | 'failure';

/**
 * 变更字段字典：取业务表单里的真实字段名（姓名 / 手机号 / 部门 / 证书状态 / 流水号位数…）。
 * 产生方写入码值，展示层按语言翻译。
 */
export type AuditChangeFieldKey =
  | 'userName'
  | 'account'
  | 'phone'
  | 'email'
  | 'department'
  | 'role'
  | 'dataScope'
  | 'note'
  | 'roleName'
  | 'permissions'
  | 'deptOwner'
  | 'certStatus'
  | 'certificateNo'
  | 'validUntil'
  | 'rulePrefix'
  | 'ruleDigits'
  | 'ruleReset'
  | 'ruleSeparator'
  | 'noticeMethod'
  | 'noticeRoles'
  | 'smsSignature'
  | 'configStatus';

/** 单个字段的一次取值变化；值为 null 表示该侧为空（未设置） */
export interface AuditFieldChange {
  /** 字段字典码（渲染时翻译，不写展示文案） */
  field: AuditChangeFieldKey;
  /** 修改前取值；null = 空 */
  before: string | null;
  /** 修改后取值；null = 空 */
  after: string | null;
}

export interface AuditRecord {
  /** 审计编号，形如 AUD-2026-0001 */
  id: string;
  /** 操作时间，固定 `YYYY-MM-DD HH:mm:ss`，字符串比较即时间比较 */
  time: string;
  actor: string;
  role: AuditRole;
  actionType: AuditActionType;
  module: AuditModuleKey;
  /** 操作发生时所在应用平台 */
  platform: AuditPlatformKey;
  /** 变更摘要：做了什么、影响什么（对象信息由模块 + 摘要表达） */
  summary: string;
  /** 字段级变更明细：仅 update/config 等含字段修改的操作有值；空数组 = 无字段级修改 */
  changes: AuditFieldChange[];
  result: AuditResult;
}

/** [time, actor, role, actionType, module, platform, summary, changes, result] */
type AuditRow = readonly [
  string, string, AuditRole, AuditActionType, AuditModuleKey, AuditPlatformKey, string, AuditFieldChange[], AuditResult,
];

const ROWS: readonly AuditRow[] = [
  ['2026-10-24 09:32:15', '李佳', 'admin', 'login', 'account', 'opendata', '登录成功，会话有效期 8 小时。', [], 'success'],
  ['2026-10-24 09:35:02', '李佳', 'admin', 'view', 'audit', 'opendata', '查看审计记录详情与变更明细。', [], 'success'],
  ['2026-10-24 09:41:47', '陈凯', 'officer', 'review', 'certificates', 'opendata', '审核通过，证书状态更新为已完成。', [
    { field: 'certStatus', before: '审核中', after: '已完成' },
  ], 'success'],
  ['2026-10-24 10:02:33', '周文', 'owner', 'update', 'users', 'opendata', '修改用户资料：姓名、登录账号、手机号、邮箱、部门、角色、数据范围、备注共 8 项。', [
    { field: 'userName', before: '林方', after: '林芳' },
    { field: 'account', before: '13800002210', after: 'linfang@example.com' },
    { field: 'phone', before: '138****2210', after: '139****8802' },
    { field: 'email', before: 'lin.fang@old.example', after: 'linfang@example.com' },
    { field: 'department', before: '数据管理部', after: '基础数据库运营部' },
    { field: 'role', before: '专员', after: '业务负责人' },
    { field: 'dataScope', before: '本部门', after: '全部部门' },
    { field: 'note', before: null, after: '借调至基础数据库运营部，2027-01 归还。' },
  ], 'success'],
  ['2026-10-24 10:15:20', '王磊', 'admin', 'config', 'numbering', 'opendata', '编号规则由 4 位流水改为 5 位，并改为按年重置。', [
    { field: 'ruleDigits', before: '4', after: '5' },
    { field: 'ruleReset', before: '不重置', after: '按年重置' },
  ], 'success'],
  ['2026-10-23 18:26:09', '孙悦', 'owner', 'export', 'audit', 'opendata', '按当前筛选导出审计记录 32 条。', [], 'success'],
  ['2026-10-23 17:48:55', '李佳', 'admin', 'import', 'users', 'opendata', '导入 120 条用户，覆盖更新 6 条重复账号。', [], 'success'],
  ['2026-10-23 16:30:41', '陈凯', 'officer', 'view', 'tasks', 'hmg', '查看任务详情与处理记录。', [], 'success'],
  ['2026-10-23 15:12:08', '王磊', 'admin', 'create', 'roles', 'opendata', '新建角色并勾选证书查看、证书审批权限。', [
    { field: 'roleName', before: null, after: '外部审核员' },
    { field: 'permissions', before: null, after: '证书-查看、证书-审批' },
  ], 'success'],
  ['2026-10-23 14:05:37', '郑楠', 'owner', 'update', 'messageSettings', 'hmg', '导出完成通知由站内信改为站内信 + 邮件。', [
    { field: 'noticeMethod', before: '站内信', after: '站内信、邮件' },
  ], 'success'],
  ['2026-10-23 11:20:14', '林芳', 'officer', 'review', 'certificates', 'opendata', '驳回证书审核：缺少认证机构信息。', [
    { field: 'certStatus', before: '审核中', after: '驳回' },
  ], 'success'],
  ['2026-10-23 09:58:02', '周文', 'owner', 'login', 'account', 'ecoc', '登录成功。', [], 'success'],
  ['2026-10-22 19:40:27', '王磊', 'admin', 'update', 'thirdParty', 'opendata', '更新短信签名，修改后立即生效。', [
    { field: 'smsSignature', before: '【开放数据】', after: '【OpenData】' },
  ], 'success'],
  ['2026-10-22 17:22:46', '孙悦', 'owner', 'import', 'roles', 'hmg', '导入失败：缺少「角色名称」列，未写入任何行。', [], 'failure'],
  ['2026-10-22 16:05:19', '陈凯', 'officer', 'export', 'certificates', 'opendata', '导出失败：文件生成超时，可重试。', [], 'failure'],
  ['2026-10-22 15:31:52', '李佳', 'admin', 'view', 'users', 'opendata', '查看全部用户与启用状态。', [], 'success'],
  ['2026-10-22 14:18:33', '王磊', 'admin', 'create', 'users', 'opendata', '新建用户并分配部门与角色，首次登录需改密。', [
    { field: 'userName', before: null, after: '林芳' },
    { field: 'account', before: null, after: '13800002210' },
    { field: 'department', before: null, after: '基础数据库运营部' },
    { field: 'role', before: null, after: '专员' },
  ], 'success'],
  ['2026-10-21 18:44:09', '郑楠', 'owner', 'view', 'messageSettings', 'ecoc', '查看消息通知配置。', [], 'success'],
  ['2026-10-21 17:03:25', '陈凯', 'officer', 'update', 'certificates', 'opendata', '证书有效期延长至 2026-12-31。', [
    { field: 'validUntil', before: '2026-10-31', after: '2026-12-31' },
  ], 'success'],
  ['2026-10-21 15:47:10', '周文', 'owner', 'update', 'messageSettings', 'opendata', '审核待处理通知对象增加系统管理员。', [
    { field: 'noticeRoles', before: '审核人员', after: '审核人员、系统管理员' },
  ], 'success'],
  ['2026-10-21 14:29:57', '李佳', 'admin', 'import', 'users', 'hmg', '批量导入用户 20 条：成功 17 条，失败 3 条。', [], 'failure'],
  ['2026-10-20 19:12:44', '林芳', 'officer', 'view', 'audit', 'opendata', '按操作人筛选审计记录并核对时间范围。', [], 'success'],
  ['2026-10-20 17:55:31', '孙悦', 'owner', 'delete', 'messageSettings', 'opendata', '删除已停用的消息提醒配置。', [
    { field: 'configStatus', before: '已停用', after: null },
  ], 'success'],
  ['2026-10-20 16:38:18', '王磊', 'admin', 'update', 'users', 'hmg', '修正登录账号录入错误，历史留痕不变。', [
    { field: 'account', before: 'zhangming', after: 'zhangming@metritag.com' },
  ], 'success'],
  ['2026-10-20 15:21:06', '陈凯', 'officer', 'export', 'audit', 'opendata', '导出全量审计记录 216 条。', [], 'success'],
  ['2026-10-19 18:09:53', '郑楠', 'owner', 'update', 'numbering', 'hmg', '证书编号连接符由「-」改为「/」。', [
    { field: 'ruleSeparator', before: '-', after: '/' },
  ], 'success'],
  ['2026-10-19 16:52:40', '李佳', 'admin', 'delete', 'roles', 'opendata', '删除未关联用户的测试角色。', [], 'success'],
  ['2026-10-19 15:35:27', '周文', 'owner', 'view', 'audit', 'ecoc', '查看登录失败记录的失败原因。', [], 'success'],
  ['2026-10-18 17:47:14', '王磊', 'admin', 'update', 'departments', 'opendata', '调整部门负责人。', [
    { field: 'deptOwner', before: '周文', after: '孙悦' },
  ], 'success'],
  ['2026-10-18 16:00:01', '孙悦', 'owner', 'import', 'parts', 'opendata', '导入 86 条零部件，覆盖更新 12 条既有编号。', [], 'success'],
  ['2026-10-17 18:33:35', '林芳', 'officer', 'review', 'certificates', 'hmg', '复核通过，证书状态更新为已完成。', [
    { field: 'certStatus', before: '审核中', after: '已完成' },
  ], 'success'],
  ['2026-10-17 15:19:09', '李佳', 'admin', 'login', 'account', 'opendata', '登录成功。', [], 'success'],
  ['2026-10-16 19:25:52', '孙悦', 'owner', 'view', 'messageSettings', 'opendata', '查看消息通知配置。', [], 'success'],
  ['2026-10-16 17:08:45', '王磊', 'admin', 'update', 'roles', 'opendata', '调整角色操作权限。', [
    { field: 'permissions', before: '审计管理-查看', after: '审计管理-查看、审计管理-导出' },
  ], 'success'],
  ['2026-10-13 18:37:26', '孙悦', 'owner', 'login', 'account', 'opendata', '登录失败：密码连续错误 5 次，账号临时锁定 15 分钟。', [], 'failure'],
  ['2026-10-12 14:02:58', '王磊', 'admin', 'create', 'numbering', 'opendata', '新建采购件编号规则：前缀 CGJ、4 位流水、按年重置。', [
    { field: 'rulePrefix', before: null, after: 'CGJ' },
    { field: 'ruleDigits', before: null, after: '4' },
    { field: 'ruleReset', before: null, after: '按年重置' },
  ], 'success'],
];

export const auditRecords: AuditRecord[] = ROWS.map((row, index) => ({
  id: `AUD-2026-${String(index + 1).padStart(4, '0')}`,
  time: row[0],
  actor: row[1],
  role: row[2],
  actionType: row[3],
  module: row[4],
  platform: row[5],
  summary: row[6],
  changes: row[7],
  result: row[8],
}));

/** 筛选下拉里的操作人（按姓名去重） */
export const auditActors: string[] = [...new Set(auditRecords.map((record) => record.actor))];

/** 筛选下拉里的操作模块：与系统导航同序，避免前端再手写一份顺序 */
export const auditModules: AuditModuleKey[] = [
  'home', 'tasks', 'vehicles', 'parts', 'certificates', 'regulations',
  'users', 'departments', 'roles', 'workflow', 'messageSettings',
  'thirdParty', 'numbering', 'audit', 'versionHistory', 'account',
];
