import { computed, ref } from 'vue';
import { defineStore } from 'pinia';

/**
 * 消息分类码。记录只存 code；分类名、标题与正文由 labels.ts 按当前语言解析。
 * 下方为本地样例数据，接入消息服务后由接口数据替换。
 */
export const MESSAGE_TYPES = ['platform_update', 'security_alert', 'data_sync'] as const;
export type MessageCode = typeof MESSAGE_TYPES[number];

/** 系统公告的两类形态：发版公告带版本号与发布内容，系统通知只有简短内容。 */
export type AnnouncementKind = 'release' | 'notice';

export interface PlatformMessage {
  id: string;
  type: MessageCode;
  announcement: boolean;
  read: boolean;
  /** 'YYYY-MM-DD HH:mm:ss'：日期片段供时间范围筛选比较，展示层格式化为 'YYYY/MM/DD HH:mm:ss'。 */
  time: string;
  /** 公告专属：应用平台名与版本号为标识符，逐字展示；contentKey 指向公告内容字典。 */
  kind?: AnnouncementKind;
  platform?: string;
  version?: string;
  contentKey?: string;
}

/**
 * 消息通知样例文案（中英双份见 mc.titles / mc.details）：
 * 1) CSMS网络安全平台 有可用更新。/ 更新后可获取最新漏洞情报能力。/ 2026/03/29 18:20:00
 * 2) 网关 GW-03 检测到异常诊断会话。/ 建议立即隔离该诊断会话并复核日志。/ 2026/03/29 16:04:11
 * 3) 基础数据库组件库已同步至最新版本。/ 同步完成后可在车型项目中引用新组件。/ 2026/03/28 11:30:00
 *
 * 系统公告样例覆盖 5 个应用平台的发版公告与 2 条系统通知，内容见 mc.bulletins。
 */
const INITIAL_RECORDS: PlatformMessage[] = [
  { id: 'MSG-1', type: 'platform_update', announcement: false, read: false, time: '2026-03-29 18:20:00' },
  { id: 'MSG-2', type: 'security_alert', announcement: false, read: false, time: '2026-03-29 16:04:11' },
  { id: 'MSG-3', type: 'data_sync', announcement: false, read: true, time: '2026-03-28 11:30:00' },
  { id: 'ANN-1', type: 'platform_update', announcement: true, kind: 'release', platform: '天枢', version: 'v1.1.3', contentKey: 'tianshu_113', read: false, time: '2026-03-27 09:15:00' },
  { id: 'ANN-2', type: 'platform_update', announcement: true, kind: 'release', platform: 'LIMS', version: 'v2.4.0', contentKey: 'lims_240', read: true, time: '2026-03-26 15:40:20' },
  { id: 'ANN-3', type: 'platform_update', announcement: true, kind: 'release', platform: 'TARA', version: 'v3.1.2', contentKey: 'tara_312', read: false, time: '2026-03-25 11:20:00' },
  { id: 'ANN-4', type: 'platform_update', announcement: true, kind: 'release', platform: 'VSOC', version: 'v2.0.8', contentKey: 'vsoc_208', read: true, time: '2026-03-24 16:08:30' },
  { id: 'ANN-5', type: 'platform_update', announcement: true, kind: 'release', platform: 'CSMS', version: 'v4.1.5', contentKey: 'csms_415', read: true, time: '2026-03-23 10:05:00' },
  { id: 'ANN-6', type: 'data_sync', announcement: true, kind: 'notice', platform: 'OpenData', contentKey: 'notice_maintenance', read: false, time: '2026-03-22 09:00:00' },
  { id: 'ANN-7', type: 'data_sync', announcement: true, kind: 'notice', platform: 'OpenData', contentKey: 'notice_security', read: true, time: '2026-03-20 14:30:00' },
];

export const useMessagesStore = defineStore('platform-messages', () => {
  const records = ref<PlatformMessage[]>(INITIAL_RECORDS.map(item => ({ ...item })));
  const unread = computed(() => records.value.filter(x => !x.read).length);
  const arrival = ref<PlatformMessage | null>(null);
  function simulate() {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const item: PlatformMessage = {
      id: `MSG-${Date.now()}`,
      type: 'security_alert',
      announcement: false,
      read: false,
      time: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`,
    };
    records.value.unshift(item);
    arrival.value = item;
  }
  return { records, unread, arrival, simulate };
});
