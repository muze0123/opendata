import { ref } from 'vue';
export const REGION_CODES = ['asia', 'europe', 'northAmerica', 'southAmerica', 'africa', 'oceania'] as const;
export type RegionCode = typeof REGION_CODES[number];
/** 状态五态，与零部件/证书模块一致（2026-11-20 用户裁决）；文案由 regulations.statuses.* 提供，颜色由共享状态角色映射。 */
export const STATUS_CODES = ['submitting', 'reviewing', 'completed', 'rejected', 'withdrawn'] as const;
/**
 * 区域→国家/地区配对（2026-12-25 用户裁决，国家名称基线取天枢 PRD 附录 6.11 的 ISO 3166-1 清单，
 * 在截图区域清单基础上补充常见国家并额外添加区域组织）：
 * - 欧洲：德国、欧盟、法国、英国、意大利、西班牙、荷兰、瑞典、瑞士、波兰、比利时、奥地利，额外添加欧盟（eu）、EAEU（eaeu）。
 * - 亚洲：中国、日本、韩国、印度、新加坡、阿联酋、土耳其，额外添加 GSO（gso，海湾标准化组织）。
 * - 北美：美国、加拿大、墨西哥；南美：巴西、阿根廷、智利、哥伦比亚。
 * - 非洲：埃及、南非、尼日利亚、肯尼亚、摩洛哥；大洋洲：澳大利亚、新西兰。
 * 代码即 i18n 键 regulations.<code>，列表筛选/抽屉级联/导入校验/量产车辆资产区域共用此表。
 */
export const REGION_COUNTRIES: Record<RegionCode, string[]> = {
  asia: ['china', 'japan', 'korea', 'india', 'singapore', 'unitedArabEmirates', 'turkey', 'gso'],
  europe: ['germany', 'eu', 'france', 'uk', 'italy', 'spain', 'netherlands', 'sweden', 'switzerland', 'poland', 'belgium', 'austria', 'eaeu'],
  northAmerica: ['usa', 'canada', 'mexico'],
  southAmerica: ['brazil', 'argentina', 'chile', 'colombia'],
  africa: ['egypt', 'southAfrica', 'nigeria', 'kenya', 'morocco'],
  oceania: ['australia', 'newZealand'],
};
/** 量产车辆资产区域可选项：全部适用国家/地区（含欧盟、EAEU、GSO 等区域组织）。 */
export const ASSET_REGION_CODES: string[] = REGION_CODES.flatMap(region => REGION_COUNTRIES[region]);
/** 法规附件：name 为文件名，file 为本会话上传的原始 File（刷新后仅剩文件名，预览/下载时提示重传） */
export interface RegulationAttachment { name: string; file?: File }
export interface Regulation {
  id: string; code: string; name: string; region: typeof REGION_CODES[number]; country: string;
  date: string; creator: string; updater: string; updatedAt: string;
  version: string; status: typeof STATUS_CODES[number]; note: string;
  attachments: RegulationAttachment[]; opinion: string;
}
export const initialRegulations: Regulation[] = [
  { id: 'LAW-0001', code: 'GB-2024-001', name: '车辆排放标准', region: 'asia', country: 'china', date: '2024-01-01', creator: '张三', updater: '张三', updatedAt: '2024-01-08', version: 'V1.0.0', status: 'completed', note: '', attachments: [{ name: '车辆排放标准V1.0.0.pdf' }], opinion: '' },
  { id: 'LAW-0002', code: 'EU-2023-011', name: '整车安全要求', region: 'europe', country: 'germany', date: '2025-12-31', creator: '李四', updater: '王五', updatedAt: '2026-01-12', version: 'V1.2.0', status: 'reviewing', note: '', attachments: [{ name: '整车安全要求V1.2.0.docx' }], opinion: '' },
  { id: 'LAW-0003', code: 'EU-2024-002', name: '电磁兼容要求', region: 'europe', country: 'germany', date: '2025-12-31', creator: '李四', updater: '李四', updatedAt: '2026-02-03', version: 'V1.2.1', status: 'submitting', note: '', attachments: [{ name: '电磁兼容要求V1.2.1.pdf' }], opinion: '' },
];

// Session-scoped records shared by list and child routes.
export const regulationRows = ref<Regulation[]>(structuredClone(initialRegulations));
