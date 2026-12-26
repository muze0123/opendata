<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from 'vue';
import { useRouter, onBeforeRouteLeave } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Message, type TableColumnData } from '@arco-design/web-vue';
import { IconDownload, IconPlus, IconSearch, IconRefresh, IconMore, IconFilter, IconSettings, IconFile, IconFilePdf, IconClose } from '@arco-design/web-vue/es/icon';
import ExcelJS from 'exceljs';
import ConfirmDialog from '../../../shared/components/ConfirmDialog.vue';
import { useTaskCenterStore } from '../../task-center/stores/taskCenter';
import ColumnSettingsPopover, { type ColumnSettingsItem } from '../../../shared/components/ColumnSettingsPopover.vue';
import { freezeEdgeColumns } from '../../../shared/tableColumns';
import AppPagination from '../../../design/components/AppPagination.vue';
import { regulationRows, initialRegulations, REGION_CODES, REGION_COUNTRIES, STATUS_CODES, type Regulation, type RegionCode } from '../data/regulations';
import { regulationLabel } from '../labels';
const { t, locale } = useI18n();
const taskCenter = useTaskCenterStore();
const rows = regulationRows;
const router = useRouter();
const filters = reactive({ keyword: '', region: '', country: '', status: '', creator: '', dates: [] as string[], updater: '', updatedDates: [] as string[] });
const applied = ref({ keyword: '', region: '', country: '', status: '', creator: '', dates: [] as string[], updater: '', updatedDates: [] as string[] });
const page = ref(1);
const pageSize = ref(20);
const records = computed(() => rows.value.filter(row => {
  const keyword = applied.value.keyword.trim().toLowerCase();
  return (!keyword || row.code.toLowerCase().includes(keyword) || row.name.toLowerCase().includes(keyword))
    && (!applied.value.region || row.region === applied.value.region)
    && (!applied.value.country || row.country === applied.value.country)
    && (!applied.value.status || row.status === applied.value.status)
    && (!applied.value.creator || row.creator === applied.value.creator)
    && (!applied.value.dates.length || row.date >= applied.value.dates[0]! && row.date <= applied.value.dates[1]!)
    && (!applied.value.updater || row.updater === applied.value.updater)
    && (!applied.value.updatedDates.length || row.updatedAt >= applied.value.updatedDates[0]! && row.updatedAt <= applied.value.updatedDates[1]!);
}));
const totalPages = computed(() => Math.max(1, Math.ceil(records.value.length / pageSize.value)));
const sortField = ref<ColumnKey>();
const sortDirection = ref<'ascend' | 'descend' | ''>('');
const sortedRecords = computed(() => {
  const key = sortField.value;
  if (!key || !sortDirection.value) return records.value;
  const collator = new Intl.Collator(locale.value, { numeric: true, sensitivity: 'base' });
  const label = (row: Regulation) => ['region', 'country', 'status'].includes(key) ? regulationLabel(t, row[key]) : row[key];
  return [...records.value].sort((a, b) => collator.compare(label(a), label(b)) * (sortDirection.value === 'ascend' ? 1 : -1));
});
function changeSort(field: string, direction: string) {
  sortField.value = field as ColumnKey;
  sortDirection.value = direction === 'ascend' || direction === 'descend' ? direction : '';
  page.value = 1;
}
const pagedRecords = computed(() => sortedRecords.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value));
watch([records, pageSize], () => { if (page.value > totalPages.value) page.value = totalPages.value; });
function search(reset = false) {
  if (reset) Object.assign(filters, { keyword: '', region: '', country: '', status: '', creator: '', dates: [], updater: '', updatedDates: [] });
  applied.value = { ...filters, dates: [...filters.dates], updatedDates: [...filters.updatedDates] }; page.value = 1;
}
/** 国家下拉始终可编辑（DESIGN.md · Filter control surface 不支持用禁用态占位级联）；
   未选区域时列出全部国家，选定区域后只列该区域国家。 */
const countryOptions = computed(() => {
  if (filters.region) return REGION_COUNTRIES[filters.region as RegionCode];
  return REGION_CODES.flatMap(r => REGION_COUNTRIES[r]);
});
/* ---------------------------------------- 筛选条件设置（DESIGN.md · List settings popover） */
const FILTER_KEYS = ['keyword', 'region', 'country', 'status', 'creator', 'date', 'updater', 'updatedAt'] as const;
type FilterKey = (typeof FILTER_KEYS)[number];
/** 创建人 / 更新人 / 更新时间默认不显示，可在筛选条件设置里开启 */
const HIDDEN_FILTER_KEYS: FilterKey[] = ['creator', 'updater', 'updatedAt'];
const defaultFilterSettings: { key: FilterKey; visible: boolean }[] = FILTER_KEYS.map(key => ({ key, visible: !HIDDEN_FILTER_KEYS.includes(key) }));
const filterSettings = ref(defaultFilterSettings.map(item => ({ ...item })));
const filterSettingsOpen = ref(false);
/** 弹层顺序即筛选条顺序；勾选、拖拽、恢复默认都即时生效，无草稿层 */
const visibleFilterKeys = computed(() => filterSettings.value.filter(item => item.visible).map(item => item.key));
const filterSettingsItems = computed<ColumnSettingsItem[]>(() => filterSettings.value.map(item => ({ ...item, label: t(`regulations.${item.key}`), disabled: item.key === 'keyword' })));
const defaultFilterItems = computed<ColumnSettingsItem[]>(() => defaultFilterSettings.map(item => ({ ...item, label: t(`regulations.${item.key}`), disabled: item.key === 'keyword' })));
/** 创建人 / 更新人候选项来自当前法规数据，与列表列取值同源 */
const creatorOptions = computed(() => [...new Set(rows.value.map(row => row.creator))].filter(Boolean));
const updaterOptions = computed(() => [...new Set(rows.value.map(row => row.updater))].filter(Boolean));
/** 状态候选项取五态枚举，文案与列表列/详情标签同源 t('regulations.statuses.*') */
const statusOptions = computed(() => STATUS_CODES.map(code => ({ value: code, label: t(`regulations.statuses.${code}`) })));
function clearFilter(key: FilterKey) {
  if (key === 'date') { filters.dates = []; applied.value.dates = []; }
  else if (key === 'updatedAt') { filters.updatedDates = []; applied.value.updatedDates = []; }
  else { filters[key] = ''; applied.value = { ...applied.value, [key]: '' }; }
  if (key === 'region') { filters.country = ''; applied.value = { ...applied.value, country: '' }; }
}
function onFilterSettingsChanged(next: ColumnSettingsItem[]) {
  const hidden = next.filter(item => !item.visible).map(item => item.key as FilterKey);
  filterSettings.value = next.map(item => ({ key: item.key as FilterKey, visible: item.visible }));
  // 隐藏条件时清空草稿值与生效值，避免「看不见却仍在生效」的隐式过滤
  hidden.forEach(clearFilter);
  if (hidden.length) page.value = 1;
}

/* ---------------------------------------- 列设置（操作列固定最后、编号列锁定可见） */
const COLUMN_KEYS = ['code', 'name', 'region', 'country', 'creator', 'date', 'version', 'status', 'updater', 'updatedAt'] as const;
type ColumnKey = (typeof COLUMN_KEYS)[number];
const COLUMN_WIDTHS: Record<ColumnKey, number> = { code: 150, name: 220, region: 150, country: 150, creator: 150, date: 150, version: 150, status: 150, updater: 150, updatedAt: 150 };
/** 更新人 / 更新时间默认隐藏，保留在列设置中可开启 */
const HIDDEN_COLUMN_KEYS: ColumnKey[] = ['updater', 'updatedAt'];
const defaultColumnSettings: { key: ColumnKey; visible: boolean; disabled: boolean }[] = COLUMN_KEYS.map(key => ({ key, visible: !HIDDEN_COLUMN_KEYS.includes(key), disabled: key === 'code' }));
const columnSettings = ref(defaultColumnSettings.map(item => ({ ...item })));
const columnSettingsOpen = ref(false);
const columnSettingsItems = computed<ColumnSettingsItem[]>(() => columnSettings.value.map(item => ({ ...item, label: t(`regulations.${item.key}`) })));
const defaultColumnItems = computed<ColumnSettingsItem[]>(() => defaultColumnSettings.map(item => ({ ...item, label: t(`regulations.${item.key}`) })));
function onColumnSettingsChanged(next: ColumnSettingsItem[]) {
  columnSettings.value = next.map(item => ({ key: item.key as ColumnKey, visible: item.visible, disabled: item.key === 'code' }));
}
/** 只有需要自定义渲染的列声明 slotName；纯文本列交给 Arco 的 ellipsis/tooltip 处理单行截断（DESIGN.md · Table） */
const SLOT_KEYS = new Set(['region', 'country', 'status']);
const columns = computed<TableColumnData[]>(() => freezeEdgeColumns([
  ...columnSettings.value.filter(item => item.visible).map(item => ({
    title: t(`regulations.${item.key}`),
    dataIndex: item.key,
    ...(SLOT_KEYS.has(item.key) ? { slotName: item.key } : {}),
    width: COLUMN_WIDTHS[item.key],
    sortable: { sortDirections: ['ascend', 'descend'] as ('ascend' | 'descend')[], sorter: true, sortOrder: sortField.value === item.key ? sortDirection.value : undefined },
    ellipsis: true,
    tooltip: true,
  })),
  { title: t('regulations.operations'), dataIndex: 'operations', slotName: 'operations', width: 280, ellipsis: false, tooltip: false },
]));
/** 横向滚动宽度由实际列宽汇总，避免列设置隐藏列后留下空白轨道 */
const horizontalWidth = computed(() => columns.value.reduce((total, column) => total + Number(column.width ?? 0), 0));
const visible = ref(false);
const mode = ref<'create'|'edit'|'copy'|'detail'|'review'>('detail');
/** 抽屉表单：区域/国家初始为空（2026-11-23 用户裁决），故放宽 region 类型允许空串 */
type RegulationForm = Omit<Regulation, 'region'> & { region: RegionCode | '' };
const form = reactive<RegulationForm>({ ...initialRegulations[0]!, region: '', attachments: [] });
const baseline = ref('');
/** 字段级行内校验（2026-12-25 全局优化）：键为字段名，值为控件下方红色提示；取代顶部通用「请完整填写必填字段」告警 */
const fieldErrors = ref<Record<string, string>>({});
function clearFieldError(field: string) { if (fieldErrors.value[field]) delete fieldErrors.value[field]; }
function focusFirstError() {
  void nextTick(() => {
    const item = document.querySelector<HTMLElement>('.arco-drawer .arco-form-item-status-error');
    item?.scrollIntoView({ block: 'nearest' });
    item?.querySelector<HTMLElement>('input,textarea,button')?.focus();
  });
}
const decision = ref('approve');
const discard = ref(false);
const attachmentInput = ref<HTMLInputElement>();
function chooseAttachment() {
  if (!attachmentInput.value) return;
  attachmentInput.value.value = '';
  attachmentInput.value.click();
}
/* ---------------------------------------- 状态-操作矩阵（2026-11-20 用户裁决，与零部件模块一致） */
/** 2026-12-25 用户裁决：新增「复制」，所有状态可用，位置在「删除」之前；点击后打开「复制法规」抽屉 */
type RowAction = 'detail' | 'edit' | 'delete' | 'withdraw' | 'approve' | 'copy';
/** 状态五态标签颜色：待提交/已撤回 灰、审批中 橙、已完成 绿、已驳回 红 */
const STATUS_TAG_COLOR: Record<Regulation['status'], string> = { submitting: 'gray', reviewing: 'orange', completed: 'green', rejected: 'red', withdrawn: 'gray' };
/** 视角：submitter=提交人 / approver=审批人；本地演示默认提交人视角 */
const perspective = ref<'submitter' | 'approver'>('submitter');
const ROW_ACTIONS: Record<Regulation['status'], RowAction[]> = {
  submitting: ['detail', 'edit', 'copy', 'delete'],
  reviewing: ['detail', 'withdraw', 'copy', 'delete'],
  completed: ['detail', 'copy', 'delete'],
  rejected: ['detail', 'edit', 'copy', 'delete'],
  withdrawn: ['detail', 'edit', 'copy', 'delete'],
};
function rowActions(status: Regulation['status']): RowAction[] {
  if (status === 'reviewing' && perspective.value === 'approver') return ['detail', 'approve', 'copy', 'delete'];
  return ROW_ACTIONS[status];
}
/** 撤回二次确认目标（DESIGN.md · Confirmation dialogs）：点击行操作只打开确认弹窗，确认后才写状态 */
const withdrawTarget = ref<Regulation>();
function withdrawRow(row: Regulation) {
  withdrawTarget.value = row;
}
function confirmWithdraw() {
  const row = withdrawTarget.value;
  if (!row) return;
  row.status = 'withdrawn';
  withdrawTarget.value = undefined;
  Message.success(t('regulations.withdrawn'));
}
let exit: (() => void) | undefined;
let cancelExit: (() => void) | undefined;
const editable = computed(() => mode.value === 'create' || mode.value === 'edit' || mode.value === 'copy');
/** 附件文件类型图标：PDF 用专用图标，.doc/.docx 用通用文件图标（Arco 图标库无 Word 专用图标） */
function attachmentIcon(fileName: string) {
  return fileName.toLowerCase().endsWith('.pdf') ? IconFilePdf : IconFile;
}
/** 操作列收纳（DESIGN.md · Row action overflow）：按矩阵取有序动作，前 2 个直显，其余进「…」下拉。
    复制位于删除之前（2026-12-25 用户裁决），4 个动作时前 2 直显 + 「…」收 2。 */
function inlineActions(status: Regulation['status']): RowAction[] { const actions = rowActions(status); return actions.length <= 3 ? actions : actions.slice(0, 2); }
function overflowActions(status: Regulation['status']): RowAction[] { const actions = rowActions(status); return actions.length > 3 ? actions.slice(2) : []; }
const ACTION_LABEL: Record<RowAction, () => string> = {
  detail: () => t('regulations.detail'),
  edit: () => t('regulations.edit'),
  delete: () => t('regulations.delete'),
  withdraw: () => t('regulations.withdraw'),
  approve: () => t('regulations.review'),
  copy: () => t('regulations.copy'),
};
const ACTION_HANDLER: Record<RowAction, (row: Regulation) => void> = {
  detail: row => open('detail', row),
  edit: row => open('edit', row),
  delete: row => { deleteTarget.value = row; },
  withdraw: row => withdrawRow(row),
  approve: row => open('review', row),
  copy: row => open('copy', row),
};
/** 区域→国家级联：切换/清空区域时清空国家（DESIGN.md · 级联字段），国家选项只取当前区域的国家 */
function countryOptionsOf(region: RegionCode | '') { return region ? REGION_COUNTRIES[region] : []; }
function onRegionChange() { form.country = ''; clearFieldError('region'); clearFieldError('country'); }
/** 国家下拉在未选区域时禁用；禁用态点击由外层 wrapper 触发此提示（Arco disabled select 吞掉自身事件） */
function onCountryDisabledClick() { if (!form.region) Message.info(t('regulations.regionFirst')); }
function open(value: typeof mode.value, row?: Regulation) {
  if (row && (value === 'detail' || value === 'review')) { void router.push({ name: 'regulation-detail', params: { id: row.id }, query: value === 'review' ? { review: '1' } : {} }); return; }
  mode.value = value; fieldErrors.value = {}; decision.value = 'approve';
  // 编辑回填不能使用 structuredClone：行对象是响应式代理，且附件带有 File，
  // structuredClone 会抛 DataCloneError（点击「编辑」无反应的根因）。
  // 改为浅拷贝字段 + 逐项复制附件对象；File 保持引用共享（File 不可变，与上传路径一致）。
  if (row && value === 'copy') {
    // 复制（2026-12-25 用户裁决）：法规编号允许重复、版本号必须唯一，故保留原法规编号并清空版本号，
    // 由用户填写新版本号后提交；系统编号重新发号，状态置待提交，审核意见清空，附件按对象浅复制。
    const today = new Date().toISOString().slice(0, 10);
    Object.assign(form, {
      ...row,
      id: `LAW-${String(rows.value.length + 1).padStart(4, '0')}`,
      version: '',
      status: 'submitting' as const,
      date: today,
      updatedAt: today,
      opinion: '',
      attachments: row.attachments.map(item => ({ ...item })),
    });
  } else {
    Object.assign(form, row ? { ...row, attachments: row.attachments.map(item => ({ ...item })) } : { id: `LAW-${String(rows.value.length + 1).padStart(4,'0')}`, code: '', name: '', region: '', country: '', date: new Date().toISOString().slice(0,10), creator: '张三', updater: '张三', updatedAt: new Date().toISOString().slice(0,10), version: '', status: 'submitting', note: '', attachments: [], opinion: '' });
  }
  baseline.value = JSON.stringify(form); visible.value = true;
}
function close() {
  if (mode.value !== 'detail' && JSON.stringify(form) !== baseline.value) { cancelExit = undefined; exit = () => { visible.value = false; }; discard.value = true; }
  else visible.value = false;
}
onBeforeRouteLeave(() => {
  if (!visible.value || mode.value === 'detail' || JSON.stringify(form) === baseline.value) return true;
  discard.value = true;
  return new Promise<boolean>(resolve => { exit = () => resolve(true); cancelExit = () => resolve(false); });
});
/** 字段级错误文案：输入框「请输入+字段名」、选择器「请选择+字段名」、上传「请上传+字段名」 */
function requiredError(field: 'code' | 'name' | 'version' | 'region' | 'country' | 'opinion'): string {
  return field === 'region' || field === 'country'
    ? t('common.requiredSelect', { field: t(`regulations.${field}`) })
    : field === 'opinion'
      ? t('regulations.opinionRequired')
      : t('common.requiredInput', { field: t(`regulations.${field}`) });
}
/** 保存草稿：必填字段可留空，但附件必须已上传（2026-11-20 用户裁决），状态保持待提交 */
function saveDraft() {
  const errors: Record<string, string> = {};
  if (!form.attachments.length) errors.attachments = t('common.requiredUpload', { field: t('regulations.regulationFile') });
  fieldErrors.value = errors;
  if (Object.keys(errors).length) { focusFirstError(); return; }
  persist({ draft: true });
}
/** 提交：按字段逐项校验必填、附件必传与「法规编号+版本号」组合唯一性，错误落在对应控件下方并聚焦首个错误
 *  （2026-12-25 裁决：法规编号允许重复，但相同法规编号下版本号必须唯一） */
function submit() {
  const errors: Record<string, string> = {};
  if (editable.value) {
    for (const field of ['code', 'name', 'version', 'region', 'country'] as const) {
      const empty = field === 'region' || field === 'country' ? !form[field] : !form[field].trim();
      if (empty) errors[field] = requiredError(field);
    }
    if (!form.attachments.length) errors.attachments = t('common.requiredUpload', { field: t('regulations.regulationFile') });
    if (!Object.keys(errors).length && rows.value.some(row => row.id !== form.id && row.code.trim().toLowerCase() === form.code.trim().toLowerCase() && row.version.trim().toLowerCase() === form.version.trim().toLowerCase())) {
      errors.version = t('regulations.duplicate');
    }
  } else if (mode.value === 'review' && !form.opinion.trim()) {
    errors.opinion = requiredError('opinion');
  }
  fieldErrors.value = errors;
  if (Object.keys(errors).length) { focusFirstError(); return; }
  persist({ draft: false });
}
function persist({ draft }: { draft: boolean }) {
  // 草稿允许区域留空，但存储模型 Regulation.region 必须是合法枚举；空值回退到首个区域作内部占位。
  const record: Regulation = { ...form, region: form.region || REGION_CODES[0], code: form.code.trim(), name: form.name.trim(), attachments: [...form.attachments] };
  if (mode.value === 'review') record.status = decision.value === 'approve' ? 'completed' : 'rejected';
  else if (editable.value) record.status = draft ? 'submitting' : 'reviewing';
  const index = rows.value.findIndex(row => row.id === record.id);
  if (index < 0) rows.value.push(record); else rows.value[index] = record;
  visible.value = false;
  // 复制模式（2026-12-25）：保存即新增，草稿提示沿用 draftSaved、提交提示沿用 submitted，与新增/编辑一致。
  Message.success(t(draft ? 'regulations.draftSaved' : mode.value === 'review' ? 'regulations.saved' : 'regulations.submitted'));
  if (mode.value === 'copy') search(true);
}
function upload(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (file) {
    if (!/\.(docx?|pdf)$/i.test(file.name) || file.size > 20 * 1024 * 1024) Message.error(t('regulations.fileError'));
    else form.attachments = [{ name: file.name, file }];
  }
  input.value = '';
  // 上传成功后清除附件必传错误提示（2026-11-20 用户裁决：错误状态需随满足条件即时消解）
  if (form.attachments.length) clearFieldError('attachments');
}
// 法规导入功能已按 2026-12-25 裁决取消；仅保留导出。
const deleteTarget = ref<Regulation>();
function removeRegulation() {
  rows.value = rows.value.filter(row => row.id !== deleteTarget.value?.id);
  deleteTarget.value = undefined;
  Message.success(t('regulations.deleted'));
}
const transferKeys = ['code', 'name', 'region', 'country', 'version', 'note'] as const;
const exportOpen = ref(false);
const exporting = ref(false);
function taskTime() { return new Date().toLocaleString('sv-SE'); }
function requestExport() {
  if (!records.value.length) { Message.info(t('regulations.exportEmpty')); return; }
  exportOpen.value = true;
}
async function exportData() {
  if (exporting.value) return;
  exporting.value = true;
  try {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Regulations');
    sheet.addRow([...transferKeys]);
    records.value.forEach(row => sheet.addRow(transferKeys.map(key => row[key])));
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const time = taskTime();
    taskCenter.addDownloadTask({ id: crypto.randomUUID(), module: 'regulation', fileStamp: time.replace(/\D/g, ''), operator: '—', time, status: 'success', fileUrl: URL.createObjectURL(blob), fileName: `法规_${time.slice(0, 10)}.xlsx` });
    exportOpen.value = false;
    Message.success(t('regulations.exportSuccess'));
    taskCenter.open('download');
  } catch { Message.error(t('regulations.transferError')); }
  finally { exporting.value = false; }
}
</script>

<template>
  <div class="regulations-page regulations-list-page">
    <div class="filters">

      <form class="filter-fields" @submit.prevent="search()">
        <label v-for="key in visibleFilterKeys" :key="key">
          <span class="app-field-label">{{ t(`regulations.${key}`) }}</span>
          <a-input v-if="key === 'keyword'" v-model="filters.keyword" :max-length="200" class="app-filter-control" allow-clear :aria-label="t('regulations.keyword')" :placeholder="t('regulations.placeholderKeyword')" />
          <a-select v-else-if="key === 'region'" :model-value="filters.region || undefined" @update:model-value="filters.region = String($event ?? '')" class="app-filter-control" allow-clear :aria-label="t('regulations.region')" :placeholder="t('regulations.placeholderRegion')" @change="filters.country = ''"><a-option v-for="code in REGION_CODES" :key="code" :value="code">{{ regulationLabel(t,code) }}</a-option></a-select>
          <a-select v-else-if="key === 'country'" :model-value="filters.country || undefined" @update:model-value="filters.country = String($event ?? '')" class="app-filter-control" allow-clear :aria-label="t('regulations.country')" :placeholder="t('regulations.placeholderCountry')"><a-option v-for="c in countryOptions" :key="c" :value="c">{{ regulationLabel(t,c) }}</a-option></a-select>
          <a-select v-else-if="key === 'status'" :model-value="filters.status || undefined" @update:model-value="filters.status = String($event ?? '')" class="app-filter-control" allow-clear :aria-label="t('regulations.status')" :placeholder="t('regulations.select')"><a-option v-for="option in statusOptions" :key="option.value" :value="option.value">{{ option.label }}</a-option></a-select>
          <a-select v-else-if="key === 'creator'" :model-value="filters.creator || undefined" @update:model-value="filters.creator = String($event ?? '')" class="app-filter-control" allow-clear :aria-label="t('regulations.creator')" :placeholder="t('regulations.select')"><a-option v-for="name in creatorOptions" :key="name" :value="name">{{ name }}</a-option></a-select>
          <a-select v-else-if="key === 'updater'" :model-value="filters.updater || undefined" @update:model-value="filters.updater = String($event ?? '')" class="app-filter-control" allow-clear :aria-label="t('regulations.updater')" :placeholder="t('regulations.select')"><a-option v-for="name in updaterOptions" :key="name" :value="name">{{ name }}</a-option></a-select>
          <a-range-picker v-else-if="key === 'date'" v-model="filters.dates" class="app-filter-control" :aria-label="t('regulations.date')" :placeholder="[t('regulations.startDate'), t('regulations.endDate')]" />
          <a-range-picker v-else v-model="filters.updatedDates" class="app-filter-control" :aria-label="t('regulations.updatedAt')" :placeholder="[t('regulations.startDate'), t('regulations.endDate')]" />
        </label>
        <a-button type="primary" html-type="submit"><template #icon><IconSearch /></template>{{ t('regulations.search') }}</a-button>
        <a-button class="app-btn-neutral" html-type="button" @click="search(true)"><template #icon><IconRefresh /></template>{{ t('regulations.reset') }}</a-button>
        <ColumnSettingsPopover v-model:visible="filterSettingsOpen" :items="filterSettingsItems" :default-items="defaultFilterItems" :title="t('regulations.filterSettings')" :list-aria-label="t('regulations.filterListAria')" :show-label="t('regulations.show')" :restore-label="t('regulations.restore')" @change="onFilterSettingsChanged">
          <a-tooltip :content="t('regulations.filterSettings')"><a-button class="app-btn-neutral filter-icon-button" html-type="button" :aria-label="t('regulations.filterSettings')"><IconFilter :size="16" /></a-button></a-tooltip>
        </ColumnSettingsPopover>
      </form>
    </div>
    <section class="list-panel" :aria-label="t('regulations.list')">
        <div class="toolbar"><a-space>
          <a-button type="primary" @click="open('create')"><template #icon><IconPlus /></template>{{ t('regulations.create') }}</a-button><a-button class="app-btn-neutral" @click="requestExport"><template #icon><IconDownload /></template>{{ t('regulations.export') }}</a-button></a-space>
          <ColumnSettingsPopover v-model:visible="columnSettingsOpen" :items="columnSettingsItems" :default-items="defaultColumnItems" :title="t('regulations.columnSettings')" :list-aria-label="t('regulations.columnListAria')" :show-label="t('regulations.show')" :restore-label="t('regulations.restore')" @change="onColumnSettingsChanged">
            <a-tooltip :content="t('regulations.columnSettings')"><a-button class="app-btn-neutral column-icon-button" :aria-label="t('regulations.columnSettings')"><IconSettings :size="16" /></a-button></a-tooltip>
          </ColumnSettingsPopover>
        </div>
        <a-table @sorter-change="changeSort" :columns="columns" :data="pagedRecords" row-key="id" :bordered="false" :pagination="false" :scroll="{ x: horizontalWidth }">
          <template #region="{ record }">{{ regulationLabel(t,record.region) }}</template><template #country="{ record }">{{ regulationLabel(t,record.country) }}</template>
          <!-- 状态五态（2026-11-20 用户裁决）：待提交/已撤回 灰、审批中 橙、已完成 绿、已驳回 红 -->
          <template #status="{ record }"><a-tag :color="STATUS_TAG_COLOR[record.status as Regulation['status']]">{{ t(`regulations.statuses.${record.status}`) }}</a-tag></template>
          <!-- 操作列收纳（DESIGN.md · Row action overflow）：前 2 个直显，其余进「…」下拉 -->
          <template #operations="{ record }"><div class="row-actions"><a-link v-for="action in inlineActions(record.status as Regulation['status'])" :key="action" @click="ACTION_HANDLER[action](record)">{{ ACTION_LABEL[action]() }}</a-link><a-dropdown v-if="overflowActions(record.status as Regulation['status']).length" :trigger="['hover', 'click']" position="br" popup-container="body" content-class="row-more-dropdown" arrow-class="row-more-arrow" show-arrow><button type="button" class="row-more" :aria-label="t('regulations.more')" :title="t('regulations.more')"><IconMore :size="16" /></button><template #content><a-doption v-for="action in overflowActions(record.status as Regulation['status'])" :key="action" :class="{ 'row-more-danger': action === 'delete' }" @click="ACTION_HANDLER[action](record)">{{ ACTION_LABEL[action]() }}</a-doption></template></a-dropdown></div></template>
          <template #empty><a-empty :description="t('regulations.empty')" /></template>
        </a-table>
        <AppPagination v-model:current="page" v-model:page-size="pageSize" :total="records.length" :page-sizes="[10, 20, 50, 100]" />
    </section>
    <a-drawer class="regulation-editor" :visible="visible" :width="500" :title="mode === 'edit' ? t('regulations.editTitle') : mode === 'copy' ? t('regulations.copyTitle') : t(`regulations.${mode}`)" :mask-closable="mode === 'detail'" @cancel="close">
      <template v-if="mode === 'detail'">
        <div class="reg-detail">
          <div class="app-detail-list">
            <div class="app-detail-row"><span class="app-detail-label">{{ t('regulations.id') }}</span><span class="app-detail-value">{{ form.id }}</span></div>
            <div class="app-detail-row"><span class="app-detail-label">{{ t('regulations.code') }}</span><span class="app-detail-value">{{ form.code }}</span></div>
            <div class="app-detail-row"><span class="app-detail-label">{{ t('regulations.name') }}</span><span class="app-detail-value">{{ form.name }}</span></div>
            <div class="app-detail-row"><span class="app-detail-label">{{ t('regulations.region') }}</span><span class="app-detail-value">{{ regulationLabel(t, form.region) }}</span></div>
            <div class="app-detail-row"><span class="app-detail-label">{{ t('regulations.country') }}</span><span class="app-detail-value">{{ regulationLabel(t, form.country) }}</span></div>
            <div class="app-detail-row"><span class="app-detail-label">{{ t('regulations.date') }}</span><span class="app-detail-value">{{ form.date }}</span></div>
            <div class="app-detail-row"><span class="app-detail-label">{{ t('regulations.creator') }}</span><span class="app-detail-value">{{ form.creator }}</span></div>
            <div class="app-detail-row"><span class="app-detail-label">{{ t('regulations.version') }}</span><span class="app-detail-value">{{ form.version }}</span></div>
            <div class="app-detail-row"><span class="app-detail-label">{{ t('regulations.status') }}</span><span class="app-detail-value"><a-tag :color="STATUS_TAG_COLOR[form.status]">{{ t(`regulations.statuses.${form.status}`) }}</a-tag></span></div>
            <div class="app-detail-row"><span class="app-detail-label">{{ t('regulations.note') }}</span><span class="app-detail-value">{{ form.note || '—' }}</span></div>
          </div>
          <section class="reg-attach"><h3>{{ t('regulations.attachments') }}</h3>
            <div v-if="form.attachments.length" class="reg-attach-list">
              <div v-for="attachment in form.attachments" :key="attachment.name" class="reg-attach-item"><component :is="attachmentIcon(attachment.name)" :size="16" class="reg-attach-type" /><span class="reg-attach-name">{{ attachment.name }}</span></div>
            </div>
            <p v-else class="reg-empty">{{ t('regulations.noProjects') }}</p>
          </section>
        </div>
      </template>
      <template v-else>
        <section class="editor-block"><a-form :model="form" layout="vertical" class="reg-form" :disabled="mode === 'review'">
          <!-- 2026-12-25 裁决：新增/编辑抽屉不展示只读系统编号；法规编号允许重复，版本号在相同编号下唯一；长度统一 200 -->
          <a-form-item :validate-status="fieldErrors.code ? 'error' : undefined" :help="fieldErrors.code || undefined"><template #label><span class="required">*</span><span class="app-field-label">{{ t('regulations.code') }}</span></template><a-input v-model="form.code" :max-length="200" show-word-limit :placeholder="t('regulations.placeholderCode')" @input="clearFieldError('code'); clearFieldError('version')" /></a-form-item>
          <a-form-item :validate-status="fieldErrors.name ? 'error' : undefined" :help="fieldErrors.name || undefined"><template #label><span class="required">*</span><span class="app-field-label">{{ t('regulations.name') }}</span></template><a-input v-model="form.name" :max-length="200" show-word-limit :placeholder="t('regulations.placeholderName')" @input="clearFieldError('name')" /></a-form-item>
          <a-form-item :validate-status="fieldErrors.version ? 'error' : undefined" :help="fieldErrors.version || undefined"><template #label><span class="required">*</span><span class="app-field-label">{{ t('regulations.version') }}</span></template><a-input v-model="form.version" :max-length="200" show-word-limit :placeholder="t('regulations.placeholderVersion')" @input="clearFieldError('version')" /></a-form-item>
          <a-form-item :validate-status="fieldErrors.region ? 'error' : undefined" :help="fieldErrors.region || undefined"><template #label><span class="required">*</span><span class="app-field-label">{{ t('regulations.region') }}</span></template><a-select v-model="form.region" allow-search allow-clear :placeholder="t('regulations.placeholderRegion')" :aria-label="t('regulations.region')" @change="onRegionChange"><a-option v-for="code in REGION_CODES" :key="code" :value="code">{{ regulationLabel(t,code) }}</a-option></a-select></a-form-item>
          <a-form-item :validate-status="fieldErrors.country ? 'error' : undefined" :help="fieldErrors.country || undefined"><template #label><span class="required">*</span><span class="app-field-label">{{ t('regulations.country') }}</span></template><div class="reg-country-cell" :class="{ 'is-disabled-gate': !form.region }" @click="onCountryDisabledClick"><a-select v-model="form.country" :disabled="!form.region" allow-search allow-clear :placeholder="t('regulations.placeholderCountry')" :aria-label="t('regulations.country')" @change="clearFieldError('country')"><a-option v-for="code in countryOptionsOf(form.region)" :key="code" :value="code">{{ regulationLabel(t,code) }}</a-option></a-select></div></a-form-item>
          <a-form-item><template #label><span class="app-field-label">{{ t('regulations.note') }}</span></template><a-textarea v-model="form.note" :max-length="200" show-word-limit :placeholder="t('regulations.placeholderNote')" /></a-form-item>
          <a-form-item :validate-status="fieldErrors.attachments ? 'error' : undefined" :help="fieldErrors.attachments || undefined"><template #label><span class="required">*</span><span class="app-field-label">{{ t('regulations.regulationFile') }}</span></template>
            <div class="reg-file-field"><template v-if="editable"><input ref="attachmentInput" type="file" accept=".doc,.docx,.pdf" hidden @change="upload"><div v-if="!form.attachments.length" class="reg-file-upload"><a-button class="app-btn-neutral" @click="chooseAttachment">{{ t('regulations.upload') }}</a-button><span class="reg-file-help">{{ t('regulations.fileHelp') }}</span></div></template>
              <div v-if="form.attachments.length" class="reg-file-list"><div v-for="(attachment,index) in form.attachments" :key="attachment.name" class="reg-file-item"><component :is="attachmentIcon(attachment.name)" :size="16" class="reg-file-type" /><span class="reg-file-name">{{ attachment.name }}</span><a-button v-if="editable" type="text" size="mini" class="reg-file-remove" :aria-label="t('regulations.remove')" @click="form.attachments.splice(index,1)"><template #icon><IconClose :size="14" /></template></a-button></div></div>
            </div>
          </a-form-item>
        </a-form></section>
        <section v-if="mode === 'review'" class="reg-review"><h3>{{ t('regulations.review') }}</h3>
          <div class="reg-review-field"><span class="app-field-label">{{ t('regulations.decision') }}</span><a-radio-group v-model="decision"><a-radio value="approve">{{ t('regulations.approve') }}</a-radio><a-radio value="reject">{{ t('regulations.reject') }}</a-radio></a-radio-group></div>
          <div class="reg-review-field"><span class="required">*</span><span class="app-field-label">{{ t('regulations.opinion') }}</span><a-textarea v-model="form.opinion" :max-length="2000" show-word-limit :placeholder="t('regulations.placeholderOpinion')" @input="clearFieldError('opinion')" /><p v-if="fieldErrors.opinion" class="reg-field-error">{{ fieldErrors.opinion }}</p></div>
        </section>
      </template>
      <template #footer><a-space><a-button class="app-btn-neutral" @click="close">{{ t('regulations.cancel') }}</a-button><a-button v-if="editable" class="app-btn-neutral" @click="saveDraft">{{ t('regulations.saveDraft') }}</a-button><a-button v-if="mode !== 'detail'" type="primary" @click="submit">{{ t(editable ? 'regulations.submit' : 'regulations.save') }}</a-button></a-space></template>
    </a-drawer>
    <ConfirmDialog :visible="Boolean(deleteTarget)" :title="t('regulations.deleteTitle', { name: deleteTarget?.name ?? '' })" :description="t('regulations.deleteDescription')" @update:visible="deleteTarget = $event ? deleteTarget : undefined" @confirm="removeRegulation" />
    <ConfirmDialog :visible="Boolean(withdrawTarget)" icon="question" :title="t('regulations.withdrawTitle', { name: withdrawTarget?.name ?? '' })" :description="t('regulations.withdrawDescription')" :ok-text="t('regulations.withdraw')" @update:visible="withdrawTarget = $event ? withdrawTarget : undefined" @confirm="confirmWithdraw" />
    <ConfirmDialog :visible="discard" @update:visible="discard = $event; if (!$event) cancelExit?.()" :title="t('designSystem.unsavedChanges')" @confirm="discard = false; exit?.()" />
    <ConfirmDialog v-model:visible="exportOpen" icon="info" :title="t('regulations.exportTitle')" :description="[t('regulations.exportScope'), t('regulations.exportDestination')]" :ok-text="t('regulations.exportConfirm')" :ok-loading="exporting" :dismissible="!exporting" @confirm="exportData" />
  </div>
</template>

<style scoped>
.regulations-page { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
/* DESIGN.md · Single content block height：筛选区与列表区是两行，不能让筛选卡片跟着拉伸填满；
   只有列表区吸收剩余视口高度，筛选卡片保持内容自然高度。 */
.regulations-page.regulations-list-page { grid-template-rows: auto minmax(0, 1fr); }
.filters,.list-panel { min-width: 0; padding:16px; background:var(--app-surface); border-radius:2px; }
.filters :deep(.arco-tabs-nav) { margin-bottom: 0; }
.filters :deep(.arco-tabs-content) { padding-top: 0; }
/* 2026-11-09 用户裁决：字段名 12px 带冒号、左对齐，控件在字段下方、间距 4px；
   单元与查询/重置按 16px 栅栏分布，按钮组紧跟最后一个组件右侧且左对齐。 */
.filter-fields { display:flex; flex-wrap:wrap; gap:16px; align-items:flex-end; padding-top:0; }
.filter-fields :deep(input::placeholder) { color:var(--color-text-3); opacity:1; }
.filter-fields label { display:grid; grid-template-columns:minmax(0,200px); align-items:start; justify-items:start; gap:4px; min-width:0; white-space:nowrap; }
.filter-fields :deep(.app-field-label) { font-size:12px; font-weight:400; line-height:20px; text-align:left; padding:0; }
.filter-fields :deep(.app-filter-control) { width:200px; max-width:100%; }
@media (max-width:760px) {
  /* 窄屏每个筛选单元独占一行；控件可收缩，但上限仍是 DESIGN.md 规定的 200px */
  .filter-fields label { grid-template-columns:minmax(0,1fr); width:100%; }
  .filter-fields :deep(.app-filter-control) { width:100%; max-width:200px; }
}
.toolbar { display:flex; flex-wrap:wrap; gap:16px; align-items:center; justify-content:space-between; margin-bottom:16px; }
/* DESIGN.md · Icon-only toolbar controls：筛选条件设置 / 列设置共用 32×32 白色非强调表面，名称由 Tooltip + aria-label 承载 */
.filter-icon-button, .column-icon-button { display:inline-grid; width:32px; height:32px; padding:0; place-items:center; }
/* DESIGN.md · Enterprise list presentation：白底、无外框、无斑马纹、每行细分隔线，列表文字统一 400 字重。
   表头区块单独用 --app-table-header（亮色 #F6F7F9 / 暗色 Fill-2），即规范允许的 measured header variant。
   52px 是数据行最小高度；状态标签与 24px「更多」按钮在 8px cell inset 下会把行撑到 55px，属规范允许的内容高度 */
.list-panel :deep(.arco-table),
.list-panel :deep(.arco-table-container) { border: 0; }
.list-panel :deep(thead) { background:var(--app-table-header); }
.list-panel :deep(.arco-table-th) { height:44px; padding:0 12px; border-bottom:1px solid var(--app-divider); color:var(--color-text-1); background:var(--app-table-header); font-size:14px; font-weight:400; line-height:22px; text-align:left; white-space:nowrap; }
.list-panel :deep(.arco-table-td) { height:52px; padding:8px 12px; border-bottom:1px solid var(--app-divider); color:var(--color-text-1); background:var(--app-surface); font-size:14px; font-weight:400; line-height:22px; text-align:left; white-space:nowrap; }
.list-panel :deep(.arco-table-tr:hover .arco-table-td) { background:var(--color-fill-1); }
.row-actions { display:inline-flex; align-items:center; gap:12px; }
.row-more { display:inline-grid; width:24px; height:24px; padding:0; place-items:center; border:0; border-radius:2px; background:transparent; color:var(--color-text-3); cursor:pointer; }
.row-more:hover { background:var(--color-fill-1); color:var(--color-text-2); }
.row-more:focus-visible { outline:2px solid var(--app-accent); outline-offset:2px; }
h3 { font-size:16px; font-weight:600; line-height:24px; }
section label { display:block; margin-bottom:16px; }
/* DESIGN.md · Form field layout：编辑表单 label 在控件上方、控件占满 500px 抽屉内容区；
   必填星号在标签左侧（danger 色、4px 间距），字段名右侧冒号由 .app-field-label 统一渲染 */
.reg-form :deep(.arco-form-item) { margin-bottom: 16px; }
/* DESIGN.md · Business-drawer grouping：白卡底部只保留 16px 内边距；末字段不叠加 16px 行间距，
   否则「最后一个字段 → 卡片下边缘」会变成 32px */
.reg-form :deep(.arco-form-item:last-child) { margin-bottom: 0; }
.reg-form :deep(.arco-input-wrapper),
.reg-form :deep(.arco-select-view),
.reg-form :deep(.arco-textarea-wrapper) { width: 100%; }
/* 国家级联禁用态：Arco disabled select 吞掉自身 click，wrapper 透传点击以提示「请先选择区域」；
   禁用视觉（Fill-2 灰底）仍由 Arco select 自身渲染，wrapper 不改背景。 */
.reg-country-cell { width: 100%; }
.reg-country-cell.is-disabled-gate { cursor: not-allowed; }
.reg-country-cell.is-disabled-gate :deep(.arco-select-view) { pointer-events: none; }
.required { color: var(--app-color-danger); margin-right: 4px; }
.reg-detail .app-detail-list { margin-bottom: 16px; }
.reg-attach, .editor-block { padding:var(--mt-ds-space-4); background:var(--app-surface); border-radius:var(--mt-ds-control-radius); margin-bottom:var(--mt-ds-space-4); }
/* 三个区块标题统一：去掉浏览器默认 h3 的 16px 上下外边距（原来只有附件/审核生效） */
.editor-block h3, .reg-attach h3, .reg-review h3 { margin: 0 0 12px; }
.reg-attach-list { display: flex; flex-direction: column; gap: 8px; margin-top: 12px; }
.reg-attach-upload { display: flex; align-items: center; gap: 12px; }
.reg-attach-help { color: var(--color-text-3); font-size: 14px; line-height: 22px; }
/* 附件行：类型图标 + 文件名 + 移除按钮同排（2026-11-20 用户裁决），图标与文件名 8px 间距，行高 32px */
.reg-attach-item { display: flex; align-items: center; gap: 8px; min-height: 32px; color: var(--color-text-1); }
.reg-attach-type { flex: none; color: var(--color-text-3); }
.reg-attach-name { flex: 1; min-width: 0; font-size: 14px; line-height: 22px; overflow-wrap: anywhere; }
.reg-attach-remove { flex: none; }
.reg-attach-remove :deep(svg) { display: block; }
/* 表单内「法规文件」必填字段：上传按钮 + 格式提示同排，文件行类型图标 + 文件名 + 移除同排，几何与原附件一致 */
.reg-file-field { width: 100%; }
.reg-file-upload { display: flex; align-items: center; flex-wrap: wrap; gap: 12px; }
.reg-file-help { color: var(--color-text-3); font-size: 14px; line-height: 22px; }
.reg-file-list { display: flex; flex-direction: column; gap: 8px; margin-top: 12px; }
.reg-file-item { display: flex; align-items: center; gap: 8px; min-height: 32px; color: var(--color-text-1); }
.reg-file-type { flex: none; color: var(--color-text-3); }
.reg-file-name { flex: 1; min-width: 0; font-size: 14px; line-height: 22px; overflow-wrap: anywhere; }
.reg-file-remove { flex: none; }
.reg-file-remove :deep(svg) { display: block; }
.reg-empty { color: var(--color-text-3); margin: 0; }
.reg-review-field { margin-bottom: 16px; }
.reg-review-field .app-field-label { display: block; margin-bottom: 4px; }
.reg-field-error { margin: 4px 0 0; color: var(--app-color-danger); font-size: 12px; line-height: 20px; }
</style>

<style>
.regulation-editor .arco-drawer-body { background:var(--color-fill-1); padding:var(--mt-ds-space-4); }
.regulation-editor .arco-drawer-header { height:56px; background:var(--app-surface); }
.regulation-editor .arco-drawer-footer { background:var(--app-surface); }
</style>
