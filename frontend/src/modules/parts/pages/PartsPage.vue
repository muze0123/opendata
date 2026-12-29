<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue';
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import { Message, type FormInstance, type TableColumnData } from '@arco-design/web-vue';
import { IconClose, IconFile, IconFilePdf, IconEye, IconHistory, IconLeft, IconUpload, IconDownload, IconFolder, IconFilter, IconMore, IconPlus, IconRefresh, IconSearch, IconSettings } from '@arco-design/web-vue/es/icon';
import AttachmentPreview from '../components/AttachmentPreview.vue';
import BrandItemsEditor from '../components/BrandItemsEditor.vue';
import ConfirmDialog from '../../../shared/components/ConfirmDialog.vue';
import ColumnSettingsPopover, { type ColumnSettingsItem } from '../../../shared/components/ColumnSettingsPopover.vue';
import { freezeEdgeColumns } from '../../../shared/tableColumns';
import { sanitizeVersionInput, isValidVersionValue } from '../../../shared/versionInput';
import AppPagination from '../../../design/components/AppPagination.vue';
import AppDetailHeader from '../../../design/components/AppDetailHeader.vue';
import AppStatusTag from '../../../design/components/AppStatusTag.vue';
import { statusRole, type StatusRole } from '../../../shared/status';
import emptyDot from '../../../assets/parts-empty-dot.svg';
import { usePartsStore } from '../stores/parts';
import { exportParts, importParts, partsTemplateBlob, PART_SHEET_FIELDS } from '../data/spreadsheet';
import { cachePartDetail, readPartDetail } from '../data/detailSnapshot';
import { useTaskCenterStore } from '../../task-center/stores/taskCenter';
import { regulationRows } from '../../regulations/data/regulations';
import {
  CURRENT_USER, MAX_CERTIFICATE_FILES, PART_STATUSES, brandHasContent, brandText, emptyBrandItem, partTimeline, seedPart, taskTime,
  emptyPart, toBrandItems, type BrandItem, type Part, type PartAttachment, type Segment, type PartStatus,
} from '../data/parts';

const { t, locale } = useI18n();
const taskCenter = useTaskCenterStore();
const route = useRoute();
const router = useRouter();
const { rows, initialized, custom, lockedSegments, lockedSeparator, lockedDigits, serial } = storeToRefs(usePartsStore());

/* ---------------------------------------- 导出 */
const exportOpen = ref(false);
const transferBusy = ref(false);
function requestExport() {
  if (!filtered.value.length) { Message.info(t('parts.exportEmpty')); return; }
  exportOpen.value = true;
}
async function exportData() {
  if (transferBusy.value) return;
  transferBusy.value = true;
  try {
    const blob = await exportParts(filtered.value, PART_SHEET_FIELDS.map(key => t(`parts.${key}`)));
    const time = taskTime();
    taskCenter.addDownloadTask({ id: crypto.randomUUID(), module: 'part', fileStamp: time.replace(/\D/g, ''), operator: '—', time, status: 'success', fileUrl: URL.createObjectURL(blob), fileName: `零部件_${time.slice(0, 10)}.xlsx` });
    exportOpen.value = false;
    Message.success(t('parts.exportSuccess'));
    taskCenter.open('download');
  } catch { Message.error(t('parts.transferFailed')); }
  finally { transferBusy.value = false; }
}

/* ---------------------------------------- 批量导入（DESIGN.md · Batch import baseline） */
const importOpen = ref(false);
const importFile = ref<File>();
const importError = ref('');
const importDragging = ref(false);
const importFileInput = ref<HTMLInputElement>();
const partTemplateUrl = ref('');
const partTemplatePreparing = ref(false);
onBeforeUnmount(() => { if (partTemplateUrl.value) URL.revokeObjectURL(partTemplateUrl.value); });
async function preparePartTemplate() {
  partTemplatePreparing.value = true;
  try {
    const blob = await partsTemplateBlob(PART_SHEET_FIELDS.map(key => t(`parts.${key}`)));
    if (partTemplateUrl.value) URL.revokeObjectURL(partTemplateUrl.value);
    partTemplateUrl.value = URL.createObjectURL(blob);
  } catch { importError.value = t('parts.transferFailed'); }
  finally { partTemplatePreparing.value = false; }
}
function openImport() {
  importOpen.value = true; importFile.value = undefined; importError.value = ''; importDragging.value = false;
  if (importFileInput.value) importFileInput.value.value = '';
  void preparePartTemplate();
}
function downloadPartTemplate() {
  if (!partTemplateUrl.value || partTemplatePreparing.value) return;
  const link = document.createElement('a');
  link.href = partTemplateUrl.value; link.download = '零部件导入模版.xlsx'; link.click();
}
function chooseImportFile() { if (!transferBusy.value) { if (importFileInput.value) importFileInput.value.value = ''; importFileInput.value?.click(); } }
function selectImportFile(file?: File) {
  if (!file) return;
  importFile.value = file; importError.value = ''; importDragging.value = false;
  if (!file.name.toLowerCase().endsWith('.xlsx')) importError.value = t('parts.importFailed');
}
async function submitImport() {
  if (!importFile.value || transferBusy.value) return;
  transferBusy.value = true; importError.value = '';
  try {
    const labels = ['zh-CN', 'en-US'].map(locale => PART_SHEET_FIELDS.map(key => t(`parts.${key}`, {}, { locale })));
    const records = await importParts(importFile.value, rows.value, labels);
    rows.value.push(...records);
    initialized.value = true;
    Message.success(t('parts.imported', { count: records.length }));
    importOpen.value = false; importFile.value = undefined;
  } catch { importError.value = t('parts.importFailed'); }
  finally { transferBusy.value = false; }
}

/* ---------------------------------------- 筛选 / 列设置 */
/** 筛选字段与默认显隐（2026-11-20 用户确认）：搜索/名称/法规编号/证书状态/签发日期/创建时间默认显示。 */
interface PartFilterState {
  keyword: string; name: string; regulationCode: string; regulationName: string;
  status: PartStatus | ''; certificateNo: string; certificateVersion: string;
  issueDates: string[]; model: string; brand: string; manufacturer: string;
  creator: string; createdDates: string[]; updater: string; updatedDates: string[]; disabledDates: string[];
}
const query: PartFilterState = reactive({
  keyword: '', name: '', regulationCode: '', regulationName: '', status: '', certificateNo: '',
  certificateVersion: '', issueDates: [], model: '', brand: '', manufacturer: '',
  creator: '', createdDates: [], updater: '', updatedDates: [], disabledDates: [],
});
const applied = ref<PartFilterState>(JSON.parse(JSON.stringify(query)));
const FILTER_KEYS = [
  'keyword', 'name', 'regulationCode', 'regulationName', 'status', 'certificateNo', 'certificateVersion',
  'issueDates', 'model', 'brand', 'manufacturer', 'creator', 'createdDates', 'updater', 'updatedDates', 'disabledDates',
] as const;
type FilterKey = (typeof FILTER_KEYS)[number];
/** 制造商筛选默认隐藏（2026-12-25 用户裁决，2026-12-26 更名），可手动显示后按包含匹配过滤。 */
const HIDDEN_FILTERS: readonly FilterKey[] = ['regulationName', 'certificateNo', 'certificateVersion', 'model', 'brand', 'manufacturer', 'creator', 'updater', 'updatedDates', 'disabledDates'];
const defaultFilterSettings: { key: FilterKey; visible: boolean }[] = FILTER_KEYS.map(key => ({ key, visible: !HIDDEN_FILTERS.includes(key) }));
const filterSettings = ref(defaultFilterSettings.map(item => ({ ...item })));
const filterSettingsOpen = ref(false);
const visibleFilterKeys = computed(() => filterSettings.value.filter(item => item.visible).map(item => item.key));
/** 筛选 key → i18n 词条映射：日期区间键（issueDates→issueDate、createdDates→createdAt、updatedDates→updatedAt）。 */
const FILTER_LABEL_KEYS: Record<FilterKey, string> = {
  keyword: 'search', name: 'name', regulationCode: 'regulationCode', regulationName: 'regulationName',
  status: 'status', certificateNo: 'certificateNo', certificateVersion: 'certificateVersion',
  issueDates: 'issueDate', model: 'model', brand: 'brand', manufacturer: 'manufacturer',
  creator: 'creator', createdDates: 'createdAt', updater: 'updater', updatedDates: 'updatedAt',
  disabledDates: 'disabledAt',
};
function filterLabel(key: FilterKey) {
  return t(`parts.${FILTER_LABEL_KEYS[key]}`);
}
const filterSettingsItems = computed<ColumnSettingsItem[]>(() => filterSettings.value.map(item => ({ ...item, label: filterLabel(item.key) })));
const defaultFilterItems = computed<ColumnSettingsItem[]>(() => defaultFilterSettings.map(item => ({ ...item, label: filterLabel(item.key) })));
function onFilterSettingsChanged(next: ColumnSettingsItem[]) {
  const hidden = next.filter(item => !item.visible).map(item => item.key as FilterKey);
  filterSettings.value = next.map(item => ({ key: item.key as FilterKey, visible: item.visible }));
  for (const key of hidden) {
    if (key.endsWith('Dates')) { (query[key] as string[]) = []; (applied.value[key] as string[]) = []; }
    else { (query[key] as string) = ''; (applied.value[key] as string) = ''; }
  }
  if (hidden.length) page.value = 1;
}
function within(dates: string[], value: string) {
  if (!dates?.length) return true;
  return (!dates[0] || value >= dates[0]) && (!dates[1] || value <= dates[1]);
}
const creatorOptions = computed(() => [...new Set(rows.value.map(row => row.creator))].filter(Boolean));
const statusOptions = computed(() => PART_STATUSES.map(code => ({ value: code, label: t(`parts.statuses.${code}`) })));

const COLUMN_KEYS = [
  'code', 'name', 'regulationCode', 'certificateNo', 'certificateVersion',
  'issueDate', 'issuer', 'agency', 'validUntil', 'model', 'brand', 'manufacturer',
  'creator', 'createdAt', 'updater', 'updatedAt', 'disabledAt', 'status',
] as const;
type ColumnKey = (typeof COLUMN_KEYS)[number];
/** 制造商列与停用时间列默认隐藏（2026-12-25 用户裁决）：制造商在商标列后，可手动显示。 */
const HIDDEN_COLUMNS: readonly ColumnKey[] = ['issuer', 'agency', 'validUntil', 'model', 'brand', 'manufacturer', 'creator', 'updater', 'updatedAt', 'disabledAt'];
const defaultColumnSettings = COLUMN_KEYS.map(key => ({
  key,
  visible: !HIDDEN_COLUMNS.includes(key),
  disabled: key === 'code',
}));
const columnSettings = ref(defaultColumnSettings.map(item => ({ ...item })));
const columnSettingsOpen = ref(false);
const columnSettingsItems = computed<ColumnSettingsItem[]>(() => columnSettings.value.map(item => ({ ...item, label: t(item.key === 'status' ? 'parts.status' : `parts.${item.key}`) })));
const defaultColumnItems = computed<ColumnSettingsItem[]>(() => defaultColumnSettings.map(item => ({ ...item, label: t(item.key === 'status' ? 'parts.status' : `parts.${item.key}`) })));
function onColumnSettingsChanged(next: ColumnSettingsItem[]) {
  columnSettings.value = next.map(item => ({ key: item.key as ColumnKey, visible: item.visible, disabled: item.key === 'code' }));
}

/** 法规编号选项：左侧编号 + 名称，版本号紧随名称右侧（2026-12-03 用户裁决，不再推至整行右缘）。 */
const regulationOptions = computed(() => regulationRows.value.map(row => ({
  value: row.code,
  label: `${row.code} ${row.name}`,
  version: row.version,
})));
const regulationNameOptions = computed(() => [...new Set(regulationRows.value.map(row => row.name))].map(name => ({ value: name, label: name })));
const filtered = computed(() => rows.value.filter(row =>
  (!applied.value.keyword || row.code.toLowerCase().includes(applied.value.keyword.toLowerCase()) || row.name.toLowerCase().includes(applied.value.keyword.toLowerCase())) &&
  (!applied.value.name || row.name.toLowerCase().includes(applied.value.name.toLowerCase())) &&
  (!applied.value.regulationCode || row.regulationCode === applied.value.regulationCode) &&
  (!applied.value.regulationName || regulationRows.value.find(item => item.code === row.regulationCode)?.name === applied.value.regulationName) &&
  (!applied.value.status || row.status === applied.value.status) &&
  (!applied.value.certificateNo || row.certificateNo.toLowerCase().includes(applied.value.certificateNo.toLowerCase())) &&
  (!applied.value.certificateVersion || row.certificateVersion.toLowerCase().includes(applied.value.certificateVersion.toLowerCase())) &&
  within(applied.value.issueDates, row.issueDate) &&
  (!applied.value.model || row.model.toLowerCase().includes(applied.value.model.toLowerCase())) &&
  (!applied.value.brand || brandText(row.brand).toLowerCase().includes(applied.value.brand.toLowerCase())) &&
  (!applied.value.manufacturer || row.manufacturer.toLowerCase().includes(applied.value.manufacturer.toLowerCase())) &&
  (!applied.value.creator || row.creator === applied.value.creator) &&
  within(applied.value.createdDates, row.createdAt.slice(0, 10)) &&
  (!applied.value.updater || row.updater === applied.value.updater) &&
  within(applied.value.updatedDates, row.updatedAt.slice(0, 10)) &&
  within(applied.value.disabledDates, row.disabledAt?.slice(0, 10) ?? ''),
));
const page = ref(1);
const pageSize = ref(20);
/* ---------------------------------------- 列排序（所有字段升/降序，2026-12-03 用户裁决） */
/** 排序在过滤后、分页前的数据层完成；Arco 列 sorter:true 只负责图标与方向（DESIGN.md · Table 排序条款）。 */
const sortField = ref<ColumnKey>();
const sortDirection = ref<'ascend' | 'descend' | ''>('');
/** 各列的排序取值：商标用 brandText 摘要，状态用本地化标签，停用时间未停用排最后，日期时间保持字符串序（YYYY-MM-DD 与 sv-SE 格式天然可比较）。 */
function sortValue(row: Part, key: ColumnKey): string {
  if (key === 'brand') return brandText(row.brand);
  if (key === 'status') return statusLabel(row.status);
  if (key === 'disabledAt') return row.disabledAt ?? '';
  return String(row[key] ?? '');
}
const sorted = computed(() => {
  const key = sortField.value;
  if (!key || !sortDirection.value) return filtered.value;
  const collator = new Intl.Collator(locale.value, { numeric: true, sensitivity: 'base' });
  return [...filtered.value].sort((a, b) => collator.compare(sortValue(a, key), sortValue(b, key)) * (sortDirection.value === 'ascend' ? 1 : -1));
});
function changeSort(field: string, direction: string) {
  sortField.value = field as ColumnKey;
  sortDirection.value = direction === 'ascend' || direction === 'descend' ? direction : '';
  page.value = 1;
}
const totalPages = computed(() => Math.max(1, Math.ceil(filtered.value.length / pageSize.value)));
const pagedRows = computed(() => sorted.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value));
watch([filtered, pageSize], () => { if (page.value > totalPages.value) page.value = totalPages.value; });
function applyFilters() { applied.value = JSON.parse(JSON.stringify(query)); page.value = 1; }
function resetFilters() {
  Object.assign(query, {
    keyword: '', name: '', regulationCode: '', regulationName: '', status: '', certificateNo: '',
    certificateVersion: '', issueDates: [], model: '', brand: '', manufacturer: '', creator: '', createdDates: [], updater: '', updatedDates: [], disabledDates: [],
  });
  applyFilters();
}

const detail = computed(() => rows.value.find(row => row.id === route.params.id) ?? readPartDetail(String(route.params.id)));
const detailBrandItems = computed(() => toBrandItems(detail.value?.brand).filter(item =>
  item.type === 'name' ? !!item.value.trim() : item.type === 'image' && !!item.image?.name,
));
const approvalMode = computed(() => route.query.mode === 'approval');
const timeline = computed(() => detail.value ? partTimeline(detail.value) : []);
function statusLabel(status: PartStatus | '') { return status ? t(`parts.statuses.${status}`) : t('parts.draft'); }
function statusTag(status: PartStatus | '') { return statusRole(status || 'draft', 'certificates'); }
function eventLabel(action: string) { return t(`parts.events.${action}`); }
/** 关联任务摘要使用任务域自身四/五态（与零部件状态解耦，2026-12-25 裁决）：词条走 businessTasks.statuses.*，
    角色映射与业务任务模块一致（pending=neutral / in-progress=info / completed=success / recalled、cancelled=neutral）。
    statusRole 的 COMMON 表用驼峰 inProgress 键，'in-progress' 连字符键不命中，故此处自带映射，不依赖域回退。 */
function taskStatusLabel(status: string) { return t(`businessTasks.statuses.${status}`) || status; }
function taskStatusTag(status: string) {
  const roles: Record<string, StatusRole> = { pending: 'neutral', 'in-progress': 'info', completed: 'success', recalled: 'neutral', cancelled: 'neutral' };
  return roles[status] ?? 'neutral';
}

const columns = computed(() => freezeEdgeColumns([
  ...columnSettings.value.filter(item => item.visible).map(item => ({
    title: t(item.key === 'status' ? 'parts.status' : `parts.${item.key}`),
    dataIndex: item.key,
    slotName: item.key === 'status' ? 'status' : item.key === 'brand' ? 'brand' : item.key === 'disabledAt' ? 'disabledAt' : undefined,
    width: item.key === 'code' ? 170 : 150,
    sortable: { sortDirections: ['ascend', 'descend'] as ('ascend' | 'descend')[], sorter: true, sortOrder: sortField.value === item.key ? sortDirection.value : undefined },
    ellipsis: true,
    tooltip: true,
  })),
  { title: t('parts.actions'), dataIndex: 'actions', slotName: 'actions', width: 180 },
]));
/** 列设置隐藏当前排序列时同步清除排序状态，避免「看不见的列仍在排序」（与法规页同规则）。 */
watch(columnSettings, next => {
  if (sortField.value && !next.some(item => item.key === sortField.value && item.visible)) {
    sortField.value = undefined;
    sortDirection.value = '';
  }
});
const horizontalWidth = computed(() => columns.value.reduce((total, column) => total + Number(column.width ?? 0), 0));

/* ---------------------------------------- 新增 / 编辑抽屉 */
const drawer = ref(false);
const formRef = ref<FormInstance>();
const form = reactive<Part>(emptyPart());
const variable = ref('');
const snapshot = ref('');
function formState() {
  return JSON.stringify({
    form: {
      ...form,
      certificateFiles: form.certificateFiles.map(item => item.name),
      brand: form.brand.map(item => ({ ...item, image: item.image?.name })),
    },
    variable: variable.value,
  });
}
const dirty = computed(() => drawer.value && snapshot.value !== formState());
const discard = ref(false);
const pendingLeave = ref<((allow: boolean) => void)>();
function closeDrawer() { if (dirty.value) { discard.value = true; return; } drawer.value = false; }
function open(row?: Part) {
  const source = row ?? emptyPart();
  Object.assign(form, JSON.parse(JSON.stringify(source)));
  // 附件必须显式赋值：Object.assign 不覆盖 absent 键（新增会带出旧文件）；
  // 且 JSON 克隆会把 File 变成 {}，编辑时需从源行浅拷贝恢复。
  form.certificateFiles = (source.certificateFiles ?? []).map(item => ({ ...item }));
  // 商标行同样需从源记录恢复文件引用，并兼容旧富文本字符串。
  form.brand = toBrandItems(source.brand);
  variable.value = '';
  snapshot.value = formState();
  drawer.value = true;
  formRef.value?.clearValidate();
}
/**
 * 抽屉字段顺序（2026-11-23 用户裁决；2026-12-25 商标后新增制造商）：
 * 编号（独立逻辑）→ 法规编号 → 名称 → 商标(结构化表格) → 制造商 → 型号 → 证书编号 → 版本号 →
 * 签发日期 → 签发机构 → 认证机构 → 有效期至 → 零部件证书(纯上传) → 版本说明。
 */
const DETAIL_FIELDS = ['regulationCode', 'name', 'brand', 'manufacturer', 'model', 'certificateNo', 'certificateVersion', 'issueDate', 'issuer', 'agency', 'validUntil'] as const;
const requiredFields = ['regulationCode', 'name', 'manufacturer', 'model', 'certificateNo', 'certificateVersion', 'issueDate', 'issuer', 'agency', 'validUntil'] as const;
/** 字段级必填提示（2026-12-25 全局优化）：每条规则给出具体「请输入/请选择+字段名」，在控件下方红字展示 */
const DATE_FIELDS = ['issueDate', 'validUntil'] as const;
function requiredMessage(field: string): string {
  return (DATE_FIELDS as readonly string[]).includes(field) || field === 'regulationCode'
    ? t('common.requiredSelect', { field: t(`parts.${field}`) })
    : t('common.requiredInput', { field: t(`parts.${field}`) });
}
const fieldRules = computed(() => Object.fromEntries(requiredFields.map(field => [field, [
  { required: true, message: requiredMessage(field) },
  { validator: (value: string, callback: (error?: string) => void) => callback(String(value ?? '').trim() ? undefined : requiredMessage(field)) },
]])));
const rules = computed(() => ({
  ...fieldRules.value,
  // 零部件证书版本号：仅英文、数字及特殊符号（不支持中文），输入实时过滤，此处校验兜底历史/程序化中文值。
  certificateVersion: [
    ...fieldRules.value.certificateVersion,
    { validator: (value: string, callback: (error?: string) => void) => callback(isValidVersionValue(String(value ?? '')) ? undefined : t('common.versionCharsOnly')) },
  ],
  // 商标必填：至少一行有名称文本或已上传图片；required:true 仅负责渲染 Arco 必填星号。
  brand: [
    { required: true, message: t('parts.brandRequired') },
    { validator: (value: BrandItem[], callback: (error?: string) => void) => callback(brandHasContent(value) ? undefined : t('parts.brandRequired')) },
  ],
  // 证书文档必传（至少 1 份、最多 5 份）：required:true 让 Arco 渲染必填星号，validator 兜住数量边界。
  certificateFiles: [
    { required: true, message: t('parts.attachmentRequired') },
    { validator: (_value: PartAttachment[] | undefined, callback: (error?: string) => void) => callback(form.certificateFiles.length ? undefined : t('parts.attachmentRequired')) },
  ],
}));

/** 附件文件类型图标：PDF 用专用图标，png 用通用文件图标，与法规附件行一致。 */
function attachmentIcon(fileName: string) {
  return fileName.toLowerCase().endsWith('.pdf') ? IconFilePdf : IconFile;
}
const certificateInput = ref<HTMLInputElement>();
function chooseAttachment() {
  if (form.certificateFiles.length >= MAX_CERTIFICATE_FILES) return;
  if (certificateInput.value) { certificateInput.value.value = ''; certificateInput.value.click(); }
}
/** 支持一次选择多份证书文档：格式 png/pdf（2026-12-26 用户裁决收窄，word 不再支持）、单份 ≤20MB、总数不超过 5 份。 */
function selectAttachments(event: Event) {
  const input = event.target as HTMLInputElement;
  const files = Array.from(input.files ?? []);
  input.value = '';
  if (!files.length) return;
  let invalid = false;
  const accepted: PartAttachment[] = [];
  for (const file of files) {
    if (!/\.(png|pdf)$/i.test(file.name) || file.size > 20 * 1024 * 1024) { invalid = true; continue; }
    accepted.push({ name: file.name, file });
  }
  if (invalid) Message.error(t('parts.fileError'));
  const remaining = Math.max(0, MAX_CERTIFICATE_FILES - form.certificateFiles.length);
  if (accepted.length > remaining) Message.error(t('parts.fileCountError', { count: MAX_CERTIFICATE_FILES }));
  if (remaining > 0 && accepted.length) {
    form.certificateFiles.push(...accepted.slice(0, remaining));
    formRef.value?.clearValidate('certificateFiles');
  }
}
function removeAttachment(index: number) {
  form.certificateFiles.splice(index, 1);
}
function previewUrl(attachment?: PartAttachment) {
  // 刷新后 localStorage 只留文件名（File 不可序列化），此时不给 URL 而是由调用方提示。
  if (!attachment?.file || typeof attachment.file !== 'object' || !(attachment.file instanceof Blob)) return '';
  return URL.createObjectURL(attachment.file);
}
const brandUrlCache = new WeakMap<Blob, string>();
const brandUrls: string[] = [];
function brandImageUrl(item: BrandItem): string {
  const file = item.image?.file;
  if (!(file instanceof Blob)) return '';
  const cached = brandUrlCache.get(file);
  if (cached) return cached;
  const url = URL.createObjectURL(file);
  brandUrlCache.set(file, url);
  brandUrls.push(url);
  return url;
}
const previewedAttachment = ref<PartAttachment>();
function previewAttachment(attachment?: PartAttachment) {
  // 刷新/跨标签页后仅剩文件名（File 不可序列化），直接提示而非打开空预览。
  if (!attachment?.file || !(attachment.file instanceof Blob)) { Message.info(t('parts.fileUnavailable')); return; }
  previewedAttachment.value = attachment;
}
function downloadAttachment(attachment?: PartAttachment) {
  if (!attachment?.file || !(attachment.file instanceof Blob)) { Message.info(t('parts.fileUnavailable')); return; }
  const time = taskTime();
  taskCenter.addDownloadTask({ id: crypto.randomUUID(), module: 'part', fileStamp: time.replace(/\D/g, ''), operator: CURRENT_USER, time, status: 'success', fileUrl: previewUrl(attachment), fileName: attachment.name });
  taskCenter.open('download');
}

/* ---------------------------------------- 编号规则（沿用分段编号条） */
const ruleVisible = ref(false);
const ruleSnapshot = ref('');
const ruleDiscard = ref(false);
function ruleState() { return JSON.stringify({ separator: separator.value, digits: digits.value, segments: segments.value }); }
function openRule() { ruleSnapshot.value = ruleState(); ruleVisible.value = true; }
function closeRule() { if (ruleState() !== ruleSnapshot.value) ruleDiscard.value = true; else ruleVisible.value = false; }
function discardRule() {
  const initial = JSON.parse(ruleSnapshot.value);
  separator.value = initial.separator; digits.value = initial.digits; segments.value = initial.segments;
  ruleVisible.value = false; ruleDiscard.value = false;
}
const separator = ref('-');
const digits = ref(4);
const segments = ref<Segment[]>([
  { id: 'fixed', kind: 'fixed', value: 'DDY' },
  { id: 'variable', kind: 'variable', value: 'ABCD' },
  { id: 'year', kind: 'year', value: '2026' },
]);
const preview = computed(() => [...segments.value.map(s => s.value), '1'.padStart(digits.value, '0')].join(separator.value));
const digitOptions = computed(() => [4, 6, 8].map(value => ({ value, label: t('parts.digitOption', { count: value }) })));
const generatedCode = computed(() => custom.value
  ? [...lockedSegments.value.map(s => s.kind === 'variable' ? variable.value.trim() : s.value), String(serial.value).padStart(lockedDigits.value, '0')].join(lockedSeparator.value)
  : `PART-${String(serial.value).padStart(4, '0')}`);
const firstVariableIndex = computed(() => lockedSegments.value.findIndex(segment => segment.kind === 'variable'));
function addSegment(kind: Segment['kind']) { segments.value.push({ id: crypto.randomUUID(), kind, value: kind === 'year' ? String(new Date().getFullYear()) : '' }); }
function configure() {
  if (!segments.value.length || segments.value.some(s => !/^[A-Za-z0-9]+$/.test(s.value))) { Message.error(t('parts.invalidRule')); return false; }
  lockedSegments.value = JSON.parse(JSON.stringify(segments.value));
  lockedSeparator.value = separator.value;
  lockedDigits.value = digits.value;
  custom.value = true;
  initialized.value = true;
  ruleVisible.value = false;
  open();
  return true;
}

/* ---------------------------------------- 保存草稿 / 提交 / 删除 / 复制 / 撤回 */
async function save(draft = false) {
  if (!draft) {
    // 必填/附件错误均由 a-form-item 行内红字呈现，聚焦首个错误字段（2026-12-25 全局优化）
    const validationErrors = await formRef.value?.validate();
    if (validationErrors) {
      const first = Object.keys(validationErrors)[0];
      if (first) formRef.value?.scrollToField(first);
      return;
    }
    if (custom.value && lockedSegments.value.some(s => s.kind === 'variable') && !form.id && !/^[A-Za-z0-9]+$/.test(variable.value.trim())) {
      Message.error(t('parts.invalidVariable')); return;
    }
  }
  const now = taskTime();
  const base = JSON.parse(JSON.stringify(form)) as Part;
  // JSON 克隆会把 File 变成 {}，附件必须从 form 按浅拷贝恢复，
  // 否则详情页预览/下载拿到的 file 不是 Blob，createObjectURL 直接抛错。
  base.certificateFiles = form.certificateFiles.map(item => ({ ...item }));
  // 商标图片文件同样不能经 JSON 克隆，按行索引从活动表单恢复引用。
  base.brand = form.brand.map((item, index) => {
    const live = form.brand[index]?.image;
    return { ...item, image: live ? { ...live } : undefined };
  });
  // 状态流转：保存草稿 → 待提交；提交 → 审批中（进入审批阶段）。
  const record = seedPart({
    ...base,
    name: form.name.trim(),
    code: form.id ? form.code : generatedCode.value,
    status: draft ? 'submitting' : 'reviewing',
    creator: base.creator || CURRENT_USER,
    createdAt: base.createdAt || now,
    updater: CURRENT_USER,
    updatedAt: now,
    events: [...base.events, { id: crypto.randomUUID(), action: draft ? 'draft' : 'submit', actor: CURRENT_USER, time: now }],
  });
  if (rows.value.some(row => row.id !== record.id && (row.code === record.code || row.name === record.name))) { Message.error(t('parts.duplicate')); return; }
  if (record.id) rows.value.splice(rows.value.findIndex(row => row.id === record.id), 1, record);
  else { record.id = crypto.randomUUID(); rows.value.push({ ...record }); serial.value++; }
  cachePartDetail(record);
  initialized.value = true;
  drawer.value = false;
  Message.success(t(draft ? 'parts.draftSaved' : 'parts.submitted'));
}
const deleting = ref<Part>();
function remove() {
  const index = rows.value.findIndex(row => row.id === deleting.value?.id);
  if (index >= 0) rows.value.splice(index, 1);
  deleting.value = undefined;
}
/** 撤回二次确认目标（2026-12-03 用户裁决，同法规页逻辑）：点击行操作只打开确认弹窗，确认后才写状态。 */
const withdrawTarget = ref<Part>();
function withdraw(row: Part) {
  withdrawTarget.value = row;
}
function confirmWithdraw() {
  const row = withdrawTarget.value;
  if (!row) return;
  row.status = 'withdrawn';
  row.events.push({ id: crypto.randomUUID(), action: 'withdraw', actor: CURRENT_USER, time: taskTime() });
  cachePartDetail(row);
  withdrawTarget.value = undefined;
  Message.success(t('parts.withdrawn'));
}

/** 停用/启用二次确认目标（2026-12-25 用户裁决，与撤回同弹窗形态）：仅确认后原子写状态、时间与停用记录。 */
const disableTarget = ref<Part>();
const enableTarget = ref<Part>();
function disablePart(row: Part) {
  if (row.status !== 'completed') return;
  disableTarget.value = row;
}
function enablePart(row: Part) {
  if (row.status !== 'disabled') return;
  enableTarget.value = row;
}
function confirmDisable() {
  const row = disableTarget.value;
  if (!row) return;
  const now = taskTime();
  row.status = 'disabled';
  row.disabledAt = now;
  row.updater = CURRENT_USER;
  row.updatedAt = now;
  row.events.push({ id: crypto.randomUUID(), action: 'disable', actor: CURRENT_USER, time: now });
  row.disableRecords = [{ id: crypto.randomUUID(), partId: row.id, partCode: row.code, partName: row.name, operator: CURRENT_USER, disabledAt: now }, ...(row.disableRecords ?? [])];
  cachePartDetail(row);
  disableTarget.value = undefined;
  Message.success(t('parts.disabled'));
}
function confirmEnable() {
  const row = enableTarget.value;
  if (!row) return;
  const now = taskTime();
  row.status = 'completed';
  row.updater = CURRENT_USER;
  row.updatedAt = now;
  row.events.push({ id: crypto.randomUUID(), action: 'enable', actor: CURRENT_USER, time: now });
  const record = (row.disableRecords ?? []).find(item => !item.enabledAt);
  if (record) record.enabledAt = now;
  cachePartDetail(row);
  enableTarget.value = undefined;
  Message.success(t('parts.enabled'));
}

/** 状态-操作矩阵（2026-11-20 用户确认）。视角：submitter=提交人 / approver=审批人；本地演示默认提交人视角。 */
type RowAction = 'detail' | 'edit' | 'delete' | 'withdraw' | 'approve' | 'disable' | 'enable';
const perspective = ref<'submitter' | 'approver'>('submitter');
/**
 * 状态-操作矩阵（2026-11-23 用户裁决去掉复制；2026-12-25 用户裁决新增停用/启用）：
 * 已启用=详情+停用+删除；已停用=详情+启用+删除；停用/启用均弹共享确认弹窗二次确认。
 */
const ROW_ACTIONS: Record<PartStatus | '', RowAction[]> = {
  submitting: ['detail', 'edit', 'delete'],
  reviewing: ['detail', 'withdraw', 'delete'],
  completed: ['detail', 'disable', 'delete'],
  rejected: ['detail', 'edit', 'delete'],
  withdrawn: ['detail', 'edit', 'delete'],
  disabled: ['detail', 'enable', 'delete'],
  '': ['detail', 'edit', 'delete'],
};
function rowActions(status: PartStatus | ''): RowAction[] {
  const base = ROW_ACTIONS[status] ?? ROW_ACTIONS.submitting!;
  if (status === 'reviewing' && perspective.value === 'approver') {
    return ['detail', 'approve', 'delete'];
  }
  return base;
}
/** 操作列分流（DESIGN.md · Row action overflow）：前 2 个直显，其余进「···」下拉。 */
function inlineRowActions(status: PartStatus | ''): RowAction[] { const actions = rowActions(status); return actions.length <= 3 ? actions : actions.slice(0, 2); }
function overflowRowActions(status: PartStatus | ''): RowAction[] { const actions = rowActions(status); return actions.length > 3 ? actions.slice(2) : []; }
const ROW_ACTION_LABEL: Record<RowAction, () => string> = {
  detail: () => t('parts.detail'),
  edit: () => t('parts.edit'),
  delete: () => t('parts.delete'),
  withdraw: () => t('parts.withdraw'),
  approve: () => t('parts.approve'),
  disable: () => t('parts.disable'),
  enable: () => t('parts.enable'),
};
const ROW_ACTION_HANDLER: Record<RowAction, (row: Part) => void> = {
  detail: row => void router.push(`/data/parts/${row.id}`),
  edit: row => open(row),
  delete: row => { deleting.value = row; },
  withdraw: row => withdraw(row),
  disable: row => disablePart(row),
  enable: row => enablePart(row),
  approve: row => void router.push({ path: `/data/parts/${row.id}`, query: { mode: 'approval' } }),
};

/* ---------------------------------------- 审批：顶部操作栏 + 弹窗录入意见/理由 */
const reviewOpen = ref(false);
const reviewingApprove = ref(true);
const reviewText = ref('');
const reviewError = ref(false);
function openReview(approve: boolean) {
  reviewingApprove.value = approve;
  reviewText.value = '';
  reviewError.value = false;
  reviewOpen.value = true;
}
function confirmReview() {
  if (!reviewText.value.trim()) {
    reviewError.value = true;
    requestAnimationFrame(() => document.querySelector<HTMLTextAreaElement>('#part-review-text textarea')?.focus());
    return;
  }
  const record = detail.value;
  if (!record) return;
  const now = taskTime();
  record.status = reviewingApprove.value ? 'completed' : 'rejected';
  record.history.push({ reviewer: CURRENT_USER, approved: reviewingApprove.value, opinion: reviewText.value.trim(), time: now });
  record.events.push({ id: crypto.randomUUID(), action: reviewingApprove.value ? 'approve' : 'reject', actor: CURRENT_USER, time: now, comment: reviewText.value.trim() });
  const index = rows.value.findIndex(row => row.id === record.id);
  if (index >= 0) rows.value.splice(index, 1, record);
  else rows.value.push(record);
  initialized.value = true;
  cachePartDetail(record);
  reviewOpen.value = false;
  Message.success(t('parts.reviewed'));
  void router.push('/data/parts');
}

/* ---------------------------------------- 停用记录抽屉（2026-12-25 用户裁决） */
const disableRecordsOpen = ref(false);
/** 全库停用记录：跨零部件汇总，按停用时间倒序；行内含当前状态列（实时取行状态）。 */
const disableRecords = computed(() => rows.value
  .flatMap(row => (row.disableRecords ?? []).map(record => ({ ...record, status: row.status })))
  .sort((a, b) => b.disabledAt.localeCompare(a.disabledAt)));
const disableRecordColumns = computed<TableColumnData[]>(() => [
  { title: t('parts.disableRecordsCol.code'), dataIndex: 'partCode', width: 140, ellipsis: true, tooltip: true },
  { title: t('parts.disableRecordsCol.name'), dataIndex: 'partName', width: 200, ellipsis: true, tooltip: true },
  { title: t('parts.disableRecordsCol.operator'), dataIndex: 'operator', width: 110 },
  { title: t('parts.disableRecordsCol.disabledAt'), dataIndex: 'disabledAt', width: 170 },
  { title: t('parts.disableRecordsCol.enabledAt'), slotName: 'enabledAt', width: 170 },
  { title: t('parts.disableRecordsCol.status'), slotName: 'status', width: 110 },
]);

/* ---------------------------------------- 关联任务 */
const taskColumns = computed(() => [
  ...(['taskCode', 'taskName', 'brand', 'series', 'model', 'taskPriority', 'status'] as const).map((key, index) => ({
    title: t(`parts.${key === 'taskPriority' ? 'priority' : key === 'taskCode' ? 'taskCode' : key === 'taskName' ? 'taskName' : key === 'status' ? 'status' : key}`),
    dataIndex: ['code', 'name', 'brand', 'series', 'model', 'priority', 'status'][index],
    slotName: key === 'taskPriority' ? 'priority' : key === 'status' ? 'status' : undefined,
    width: 150,
  })),
  { title: t('parts.actions'), slotName: 'actions', width: 100 },
]);
function priorityLabel(code: string) { return t(`parts.projectPriorities.${code}`); }

/* ---------------------------------------- 离开确认 */
function beforeUnload(event: BeforeUnloadEvent) { if (dirty.value) event.preventDefault(); }
window.addEventListener('beforeunload', beforeUnload);
onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', beforeUnload);
  brandUrls.forEach(url => URL.revokeObjectURL(url));
});
onBeforeRouteLeave((_to, _from, next) => { if (!dirty.value) next(); else { pendingLeave.value = allow => next(allow); discard.value = true; } });
watch(discard, value => { if (!value) { pendingLeave.value?.(false); pendingLeave.value = undefined; } });
function confirmDiscard() { drawer.value = false; pendingLeave.value?.(true); pendingLeave.value = undefined; discard.value = false; }
</script>

<template>
  <AttachmentPreview v-if="previewedAttachment" :attachment="previewedAttachment" @close="previewedAttachment = undefined" @download="downloadAttachment" />
  <main class="parts-page" :class="{ 'parts-detail-page': !!route.params.id, 'parts-list-page': !route.params.id && (initialized || rows.length) }">
    <!-- 详情子页面：顶部操作栏统一 AppDetailHeader（DESIGN.md · 详情子页面顶部操作栏） -->
    <template v-if="route.params.id">
      <AppDetailHeader :ancestor-to="'/data/parts'" :ancestor-label="t('parts.title')" :current-label="t('parts.partDetailTitle')" :nav-aria-label="t('parts.partDetailTitle')">
        <template v-if="approvalMode" #actions>
          <a-button class="app-btn-neutral" @click="router.push('/data/parts')">{{ t('parts.cancel') }}</a-button>
          <a-button status="danger" @click="openReview(false)">{{ t('parts.reject') }}</a-button>
          <a-button type="primary" @click="openReview(true)">{{ t('parts.pass') }}</a-button>
        </template>
      </AppDetailHeader>
      <template v-if="detail">
        <!-- 基本信息三个分块拆为独立区块（2026-12-26 用户裁决）：基础信息 / 证书信息 / 其他信息
             各自独立 section.region（白色业务面板），区块间 12px 模块间距（DESIGN.md · Content-region module gap）；
             每块带统一 block-header 分隔线契约，与关联任务 / 处理时间线区块同构。 -->
        <section class="region" :aria-label="t('parts.basicBlock')">
          <header class="block-header">
            <h3>{{ t('parts.basicBlock') }}</h3>
          </header>
          <dl class="app-detail-list part-basic-fields">
            <div v-for="field in ['code', 'name', 'brand', 'model', 'regulationCode', 'manufacturer'] as const" :key="field" class="app-detail-row">
              <dt class="app-detail-label">{{ t(`parts.${field}`) }}</dt>
              <dd class="app-detail-value">
                <div v-if="field === 'brand' && detailBrandItems.length" class="part-brand-preview">
                  <template v-for="(item, index) in detailBrandItems" :key="item.id">
                    <span v-if="index" class="part-brand-separator" aria-hidden="true">、</span>
                    <span v-if="item.type === 'image'" class="part-brand-preview-value">
                      <a-image v-if="brandImageUrl(item)" :src="brandImageUrl(item)" :alt="item.image?.name || t('parts.brandType.image')" :width="40" :height="40" fit="contain" class="part-brand-preview-img" />
                      <span v-else class="part-brand-missing" :title="t('parts.fileUnavailable')">{{ item.image?.name }}</span>
                    </span>
                    <span v-else class="part-brand-preview-value">{{ item.value.trim() }}</span>
                  </template>
                </div>
                <template v-else>{{ field === 'brand' ? '—' : (detail[field] || '—') }}</template>
              </dd>
            </div>
          </dl>
        </section>

        <section class="region" :aria-label="t('parts.certificateBlock')">
          <header class="block-header">
            <h3>{{ t('parts.certificateBlock') }}</h3>
          </header>
          <dl class="app-detail-list part-basic-fields">
            <div v-for="field in ['issueDate', 'issuer', 'agency', 'validUntil', 'certificateNo', 'certificateVersion'] as const" :key="field" class="app-detail-row">
              <dt class="app-detail-label">{{ t(`parts.${field}`) }}</dt>
              <dd class="app-detail-value">{{ detail[field] || '—' }}</dd>
            </div>
            <!-- 证书文档：0–5 份，逐份提供预览/下载 -->
            <div class="app-detail-row">
              <dt class="app-detail-label">{{ t('parts.certificate') }}</dt>
              <dd class="app-detail-value">
                <div v-if="(detail.certificateFiles ?? []).length" class="part-file-cell">
                  <div v-for="(file, index) in detail.certificateFiles" :key="`${file.name}-${index}`" class="part-file-actions">
                    <component :is="attachmentIcon(file.name)" :size="16" class="part-file-type" />
                    <span class="part-file-name">{{ file.name }}</span>
                    <a-button type="text" :aria-label="t('parts.filePreview')" :title="t('parts.filePreview')" @click="previewAttachment(file)"><template #icon><IconEye :size="16" /></template></a-button>
                    <a-button type="text" :aria-label="t('parts.downloadFile')" :title="t('parts.downloadFile')" @click="downloadAttachment(file)"><template #icon><IconDownload :size="16" /></template></a-button>
                  </div>
                </div>
                <span v-else>—</span>
              </dd>
            </div>
          </dl>
        </section>

        <section class="region" :aria-label="t('parts.otherBlock')">
          <header class="block-header">
            <h3>{{ t('parts.otherBlock') }}</h3>
          </header>
          <dl class="app-detail-list part-basic-fields">
            <div v-for="field in ['status', 'creator', 'createdAt', 'updater', 'updatedAt', 'disabledAt'] as const" :key="field" class="app-detail-row">
              <dt class="app-detail-label">{{ t(field === 'status' ? 'parts.status' : `parts.${field}`) }}</dt>
              <dd class="app-detail-value"><AppStatusTag v-if="field === 'status'" :role="statusTag(detail.status)" :label="statusLabel(detail.status)" /><template v-else-if="field === 'disabledAt'">{{ detail.disabledAt || '—' }}</template><template v-else>{{ detail[field] || '—' }}</template></dd>
            </div>
          </dl>
        </section>

        <!-- 版本信息区块按用户要求隐藏，保留代码以便后续恢复 -->
        <!--
        <section class="region"><h3>{{ t('parts.versions') }}</h3><div class="version-layout"> ... </div></section>
        -->

        <section class="region">
          <header class="block-header"><h3>{{ t('parts.relatedTasks') }}</h3></header>
          <a-table :columns="taskColumns" :data="detail.relatedTasks ?? []" :pagination="false" :bordered="false" :scroll="{ x: 1150 }" row-key="id">
            <template #priority="{ record }">{{ priorityLabel(record.priority) }}</template>
            <template #status="{ record }"><AppStatusTag :role="taskStatusTag(record.status)" :label="taskStatusLabel(record.status)" /></template>
            <template #actions="{ record }"><router-link :to="`/data/parts/${detail.id}/relations/tasks/${record.id}`">{{ t('parts.detail') }}</router-link></template>
            <template #empty><a-empty :description="t('parts.noTasks')" /></template>
          </a-table>
        </section>

        <section class="region" :aria-label="t('parts.timeline')">
          <header class="block-header"><h3>{{ t('parts.timeline') }}</h3></header>
          <a-empty v-if="!timeline.length" :description="t('parts.noTimeline')" />
          <a-timeline v-else class="processing-timeline">
            <a-timeline-item v-for="event in timeline" :key="event.id">
              <div class="timeline-heading"><strong>{{ eventLabel(event.action) }}</strong><time>{{ event.time }}</time></div>
              <p>{{ t('parts.eventDescription', { actor: event.actor, action: eventLabel(event.action), name: detail.name }) }}</p>
              <p v-if="event.comment" class="event-comment">{{ t(`parts.${event.action === 'reject' ? 'eventRejectOpinion' : event.action === 'approve' ? 'eventApproveOpinion' : event.action === 'withdraw' ? 'eventWithdrawOpinion' : 'eventOpinion'}`, { comment: event.comment }) }}</p>
            </a-timeline-item>
          </a-timeline>
        </section>
      </template>
      <a-empty v-else :description="t('parts.missing')" />
    </template>

    <section v-else-if="!initialized && !rows.length" class="initial region">
      <div class="empty-illustration" aria-hidden="true"><div class="empty-sheet"><div class="empty-top"/><div v-for="n in 3" :key="n" class="empty-line"><img :src="emptyDot" alt="" /><span /></div></div></div>
      <p>{{ t('parts.initialHelp') }}</p>
      <a-space wrap><a-button type="primary" @click="custom = false; open()">{{ t('parts.direct') }}</a-button><a-button @click="openRule">{{ t('parts.customRule') }}</a-button></a-space>
    </section>

    <template v-else>
      <!-- 筛选条件：字段名在上、控件在下（12px / 4px / 左对齐 / 200px），16px 栅栏左对齐 -->
      <form class="region filters" @submit.prevent="applyFilters">
        <div v-for="key in visibleFilterKeys" :key="key" class="parts-filter-field">
          <label class="app-field-label" :for="`parts-${key}-filter`">{{ filterLabel(key) }}</label>
          <a-input v-if="key === 'keyword'" id="parts-keyword-filter" v-model="query.keyword" class="parts-filter-control app-filter-control" :max-length="200" allow-clear :placeholder="t('parts.searchPlaceholder')" />
          <a-input v-else-if="key === 'name'" id="parts-name-filter" v-model="query.name" class="parts-filter-control app-filter-control" :max-length="200" allow-clear :placeholder="t('parts.inputPlaceholder.name')" />
          <a-select v-else-if="key === 'regulationCode'" id="parts-regulation-filter" v-model="query.regulationCode" class="parts-filter-control app-filter-control" :options="regulationOptions" allow-clear show-search :placeholder="t('parts.inputPlaceholder.regulationCode')" :aria-label="t('parts.regulationCode')" />
          <a-select v-else-if="key === 'regulationName'" id="parts-regulationName-filter" v-model="query.regulationName" class="parts-filter-control app-filter-control" :options="regulationNameOptions" allow-clear show-search :placeholder="t('parts.filterPlaceholder.regulationName')" :aria-label="t('parts.regulationName')" />
          <a-select v-else-if="key === 'status'" id="parts-status-filter" v-model="query.status" class="parts-filter-control app-filter-control" :options="statusOptions" allow-clear :placeholder="t('parts.filterPlaceholder.status')" :aria-label="t('parts.status')" />
          <a-input v-else-if="key === 'certificateNo'" id="parts-certificateNo-filter" v-model="query.certificateNo" class="parts-filter-control app-filter-control" :max-length="200" allow-clear :placeholder="t('parts.filterPlaceholder.certificateNo')" />
          <a-input v-else-if="key === 'certificateVersion'" id="parts-certificateVersion-filter" v-model="query.certificateVersion" class="parts-filter-control app-filter-control" :max-length="200" allow-clear :placeholder="t('parts.filterPlaceholder.certificateVersion')" />
          <a-range-picker v-else-if="key === 'issueDates'" v-model="query.issueDates" class="parts-filter-control app-filter-control" :aria-label="t('parts.issueDate')" :placeholder="[t('vehicles.startDate'), t('vehicles.endDate')]" />
          <a-input v-else-if="key === 'model'" id="parts-model-filter" v-model="query.model" class="parts-filter-control app-filter-control" :max-length="200" allow-clear :placeholder="t('parts.filterPlaceholder.model')" />
          <a-input v-else-if="key === 'brand'" id="parts-brand-filter" v-model="query.brand" class="parts-filter-control app-filter-control" :max-length="200" allow-clear :placeholder="t('parts.filterPlaceholder.brand')" />
          <a-input v-else-if="key === 'manufacturer'" id="parts-manufacturer-filter" v-model="query.manufacturer" class="parts-filter-control app-filter-control" allow-clear :max-length="200" :placeholder="t('parts.filterPlaceholder.manufacturer')" />
          <a-select v-else-if="key === 'creator'" id="parts-creator-filter" v-model="query.creator" class="parts-filter-control app-filter-control" :options="creatorOptions.map(value => ({ value, label: value }))" allow-clear show-search :placeholder="t('parts.filterPlaceholder.creator')" :aria-label="t('parts.creator')" />
          <a-range-picker v-else-if="key === 'createdDates'" v-model="query.createdDates" class="parts-filter-control app-filter-control" :aria-label="t('parts.createdAt')" :placeholder="[t('vehicles.startDate'), t('vehicles.endDate')]" />
          <a-select v-else-if="key === 'updater'" id="parts-updater-filter" v-model="query.updater" class="parts-filter-control app-filter-control" :options="creatorOptions.map(value => ({ value, label: value }))" allow-clear show-search :placeholder="t('parts.filterPlaceholder.updater')" :aria-label="t('parts.updater')" />
          <a-range-picker v-else-if="key === 'updatedDates'" v-model="query.updatedDates" class="parts-filter-control app-filter-control" :aria-label="t('parts.updatedAt')" :placeholder="[t('vehicles.startDate'), t('vehicles.endDate')]" />
          <a-range-picker v-else v-model="query.disabledDates" class="parts-filter-control app-filter-control" :aria-label="t('parts.disabledAt')" :placeholder="[t('vehicles.startDate'), t('vehicles.endDate')]" />
        </div>
        <a-button type="primary" html-type="submit"><template #icon><IconSearch :size="16" /></template>{{ t('parts.searchBtn') }}</a-button>
        <a-button class="app-btn-neutral" html-type="button" @click="resetFilters"><template #icon><IconRefresh :size="16" /></template>{{ t('parts.reset') }}</a-button>
        <ColumnSettingsPopover v-model:visible="filterSettingsOpen" :items="filterSettingsItems" :default-items="defaultFilterItems" :title="t('parts.filterSettings')" :list-aria-label="t('parts.filterSettings')" :show-label="t('parts.show')" :restore-label="t('parts.restore')" @change="onFilterSettingsChanged">
          <a-tooltip :content="t('parts.filterSettings')"><a-button class="app-btn-neutral parts-icon-button" html-type="button" :aria-label="t('parts.filterSettings')"><IconFilter :size="16" /></a-button></a-tooltip>
        </ColumnSettingsPopover>
      </form>

      <section class="region parts-list" role="region" :aria-label="t('parts.listTitle')">
        <div class="parts-list-actions"><a-space wrap>
            <a-button type="primary" @click="open()"><template #icon><IconPlus :size="16" /></template>{{ t('parts.create') }}</a-button><a-button class="app-btn-neutral" :disabled="transferBusy" @click="openImport"><template #icon><IconUpload :size="16" /></template>{{ t('parts.import') }}</a-button><a-button class="app-btn-neutral" @click="requestExport"><template #icon><IconDownload :size="16" /></template>{{ t('parts.export') }}</a-button></a-space>
            <!-- 右侧图标组（2026-12-25 用户裁决）：停用记录在前、列设置在后，组内 8px、组与左侧动作区 12px。 -->
            <div class="parts-toolbar-icons">
              <a-tooltip :content="t('parts.disableRecords')"><a-button class="app-btn-neutral parts-icon-button" :aria-label="t('parts.disableRecords')" @click="disableRecordsOpen = true"><IconHistory :size="16" /></a-button></a-tooltip>
              <ColumnSettingsPopover v-model:visible="columnSettingsOpen" :items="columnSettingsItems" :default-items="defaultColumnItems" :title="t('parts.columnSettings')" :list-aria-label="t('parts.columnSettings')" :show-label="t('parts.show')" :restore-label="t('parts.restore')" @change="onColumnSettingsChanged">
                <a-tooltip :content="t('parts.columnSettings')"><a-button class="app-btn-neutral parts-icon-button" :aria-label="t('parts.columnSettings')"><IconSettings :size="16" /></a-button></a-tooltip>
              </ColumnSettingsPopover>
            </div>
        </div>
        <a-table class="parts-table" @sorter-change="changeSort" :columns="columns" :data="pagedRows" row-key="id" :bordered="false" :stripe="false" :pagination="false" :scroll="{ x: horizontalWidth }">
          <template #status="{ record }"><AppStatusTag :role="statusTag(record.status)" :label="statusLabel(record.status)" /></template>
          <template #brand="{ record }">{{ brandText(record.brand) || '—' }}</template>
          <template #disabledAt="{ record }">{{ record.disabledAt || '—' }}</template>
          <template #actions="{ record }">
            <!-- 状态-操作矩阵 + 操作列分流：前 2 个直显（按操作频率排序），其余进「···」（DESIGN.md · Row action overflow） -->
            <div class="parts-row-actions">
              <a-link v-for="action in inlineRowActions(record.status)" :key="action" @click="ROW_ACTION_HANDLER[action](record)">{{ ROW_ACTION_LABEL[action]() }}</a-link>
              <a-dropdown v-if="overflowRowActions(record.status).length" :trigger="['hover', 'click']" position="br" popup-container="body" content-class="row-more-dropdown" arrow-class="row-more-arrow" show-arrow>
                <button type="button" class="parts-row-more" :aria-label="t('parts.more')" :title="t('parts.more')"><IconMore :size="16" /></button>
                <template #content>
                  <a-doption v-for="action in overflowRowActions(record.status)" :key="action" :class="{ 'row-more-danger': action === 'delete' }" @click="ROW_ACTION_HANDLER[action](record)">{{ ROW_ACTION_LABEL[action]() }}</a-doption>
                </template>
              </a-dropdown>
            </div>
          </template>
          <template #empty><a-empty :description="t('parts.noMatch')" /></template>
        </a-table>
        <AppPagination v-model:current="page" v-model:page-size="pageSize" :total="filtered.length" />
      </section>
    </template>

    <!-- 新增 / 编辑零部件抽屉 -->
    <a-drawer :visible="drawer" :width="'min(500px, 100vw)'" :title="t(form.id ? 'parts.editTitle' : 'parts.create')" class="parts-form-drawer" :mask-closable="false" :esc-to-close="true" @cancel="closeDrawer">
      <a-form ref="formRef" :model="form" :rules="rules" layout="vertical" class="part-form" scroll-to-first-error>
        <a-form-item v-if="custom && !form.id && lockedSegments.some(segment => segment.kind === 'variable')">
          <!-- 编号条字段不在 rules 中，星号必须手动渲染（仅有这一个，不会重复）。 -->
          <template #label><span class="part-required" aria-hidden="true">*</span><span class="app-field-label">{{ t('parts.code') }}</span></template>
          <div class="part-code-editor" role="group" :aria-label="t('parts.code')">
            <template v-for="(segment, index) in lockedSegments" :key="segment.id">
              <span v-if="index > 0" class="part-code-separator" aria-hidden="true">{{ lockedSeparator }}</span>
              <a-input v-if="segment.kind === 'variable' && index === firstVariableIndex" v-model="variable" class="part-code-segment part-code-variable" :placeholder="t('parts.variablePlaceholder')" :max-length="20" :input-attrs="{ 'aria-label': t('parts.variable'), 'aria-required': 'true' }" />
              <span v-else-if="segment.kind === 'variable'" class="part-code-segment part-code-fixed">{{ variable.trim() || t('parts.variable') }}</span>
              <span v-else class="part-code-segment part-code-fixed">{{ segment.value }}</span>
            </template>
            <span class="part-code-separator" aria-hidden="true">{{ lockedSeparator }}</span>
            <span class="part-code-segment part-code-fixed">{{ String(serial).padStart(lockedDigits, '0') }}</span>
          </div>
        </a-form-item>

        <a-form-item v-for="field in DETAIL_FIELDS" :key="field" :field="field" :validate-trigger="field === 'brand' ? [] : ['change']">
          <!-- 必填星号由 Arco rules 的 required 自动渲染，此处不再手动加星号（避免双星号）。 -->
          <template #label>
            <span class="app-field-label">{{ t(`parts.${field}`) }}</span>
            <span v-if="field === 'brand'" class="part-brand-hint">{{ t('parts.brandHint') }}</span>
          </template>
          <a-select v-if="field === 'regulationCode'" v-model="form.regulationCode" :options="regulationOptions" allow-search :placeholder="t('parts.inputPlaceholder.regulationCode')">
            <template #option="{ data }">
              <div class="part-regulation-option">
                <span class="part-regulation-option-name">{{ data.label }}</span>
                <span class="part-regulation-option-version">{{ data.version }}</span>
              </div>
            </template>
          </a-select>
          <!-- 商标：结构化表格（2026-12-03 用户裁决，替代富文本） -->
          <BrandItemsEditor v-else-if="field === 'brand'" v-model="form.brand" :label="t('parts.brand')" @update:model-value="formRef?.clearValidate('brand')" />
          <a-date-picker v-else-if="field === 'issueDate'" v-model="form.issueDate" :placeholder="t('parts.inputPlaceholder.issueDate')" class="part-full-control" />
          <a-date-picker v-else-if="field === 'validUntil'" v-model="form.validUntil" :placeholder="t('parts.inputPlaceholder.validUntil')" class="part-full-control" />
          <!-- 版本号输入（全局规范）：仅英文、数字及特殊符号，中文实时剥除；带字数计数与占位文案。 -->
          <a-input v-else-if="field === 'certificateVersion'" v-model="form.certificateVersion" :max-length="200" show-word-limit :placeholder="t('parts.inputPlaceholder.certificateVersion')" @input="form.certificateVersion = sanitizeVersionInput(String($event ?? ''))" />
          <a-input v-else v-model="form[field]" :max-length="200" show-word-limit :placeholder="t(`parts.inputPlaceholder.${field}`)" />
        </a-form-item>

        <!-- 证书文档：纯附件上传，最多 5 份（2026-12-25 用户裁决）；png/pdf（2026-12-26 收窄，word 不再支持）、单份 ≤20MB。位于有效期至之后、版本说明之前。 -->
        <a-form-item field="certificateFiles">
          <template #label><span class="app-field-label">{{ t('parts.certificate') }}</span></template>
          <div class="part-upload">
            <input ref="certificateInput" type="file" accept=".png,.pdf" multiple hidden @change="selectAttachments($event)" />
            <div v-if="form.certificateFiles.length < MAX_CERTIFICATE_FILES" class="part-upload-row">
              <a-button class="app-btn-neutral" @click="chooseAttachment()"><template #icon><IconUpload :size="16" /></template>{{ t('parts.uploadFile') }}</a-button>
              <span class="part-upload-hint">{{ t('parts.fileHint') }}</span>
            </div>
            <!-- 已上传：文件类型图标 + 文件名 + × 移除，逐份展示，最多 5 份 -->
            <div v-if="form.certificateFiles.length" class="part-file-list">
              <div v-for="(file, index) in form.certificateFiles" :key="`${file.name}-${index}`" class="part-file-item">
                <component :is="attachmentIcon(file.name)" :size="16" class="part-file-type" />
                <span class="part-file-item-name">{{ file.name }}</span>
                <a-button type="text" size="mini" class="part-file-remove" :aria-label="t('parts.removeFile')" :title="t('parts.removeFile')" @click="removeAttachment(index)"><template #icon><IconClose :size="14" /></template></a-button>
              </div>
            </div>
          </div>
        </a-form-item>

        <a-form-item field="versionNote">
          <template #label><span class="app-field-label">{{ t('parts.versionNote') }}</span></template>
          <a-textarea v-model="form.versionNote" :max-length="200" show-word-limit :placeholder="t('parts.inputPlaceholder.versionNote')" />
        </a-form-item>
      </a-form>

      <template #footer>
        <div class="parts-drawer-footer">
          <a-button class="app-btn-neutral" @click="closeDrawer">{{ t('parts.cancel') }}</a-button>
          <a-button class="app-btn-neutral" @click="save(true)">{{ t('parts.saveDraft') }}</a-button>
          <a-button type="primary" @click="save(false)">{{ t('parts.submit') }}</a-button>
        </div>
      </template>
    </a-drawer>

    <!-- 自定义编号规则抽屉（沿用分段编号条） -->
    <a-drawer :visible="ruleVisible" :title="t('parts.customRule')" :width="500" class="parts-rule-drawer" :mask-closable="true" :esc-to-close="true" @cancel="closeRule">
      <section class="rule-section">
        <h4 class="rule-section-title">{{ t('parts.basicConfig') }}</h4>
        <div class="rule-row"><span class="rule-row-label"><span class="rule-required" aria-hidden="true">*</span><span class="app-field-label">{{ t('parts.separator') }}</span></span><a-radio-group v-model="separator" class="rule-radios" :options="['-', '_', '/']" :aria-label="t('parts.separator')" /></div>
        <div class="rule-row"><span class="rule-row-label"><span class="rule-required" aria-hidden="true">*</span><span class="app-field-label">{{ t('parts.digits') }}</span></span><a-radio-group v-model="digits" class="rule-radios" :options="digitOptions" :aria-label="t('parts.digits')" /></div>
      </section>
      <section class="rule-section">
        <h4 class="rule-section-title">{{ t('parts.ruleSection') }}</h4>
        <div class="rule-actions"><a-button v-for="kind in ['fixed', 'variable', 'year'] as const" :key="kind" class="rule-add" @click="addSegment(kind)"><IconPlus />{{ t(`parts.${kind}`) }}</a-button></div>
        <div class="segments">
          <div v-for="segment in segments" :key="segment.id" class="segment">
            <div class="segment-head"><span class="segment-title">{{ t(`parts.${segment.kind}`) }}</span><button type="button" class="segment-remove" :aria-label="t('parts.removeSegment')" @click="segments = segments.filter(item => item.id !== segment.id)">×</button></div>
            <a-input v-model="segment.value" :max-length="20" :disabled="segment.kind === 'year'" :aria-label="t(`parts.${segment.kind}`)" />
          </div>
          <div class="segment"><div class="segment-head"><span class="segment-title">{{ t('parts.sequence') }}</span></div><a-input :model-value="'1'.padStart(digits, '0')" disabled :aria-label="t('parts.sequence')" /></div>
        </div>
        <p class="rule-preview"><span class="app-field-label">{{ t('parts.preview') }}</span>{{ preview }}</p>
      </section>
      <template #footer><a-space><a-button class="app-btn-neutral" @click="closeRule">{{ t('parts.cancel') }}</a-button><a-button type="primary" @click="configure">{{ t('parts.confirm') }}</a-button></a-space></template>
    </a-drawer>

    <!-- 审批弹窗：通过录入审批意见，驳回录入驳回理由 -->
    <a-modal v-model:visible="reviewOpen" :title="t(reviewingApprove ? 'parts.approveTitle' : 'parts.rejectTitle')" :width="480" :ok-text="t(reviewingApprove ? 'parts.pass' : 'parts.reject')" :cancel-text="t('parts.cancel')" @ok="confirmReview">
      <a-textarea id="part-review-text" v-model="reviewText" :max-length="500" show-word-limit :placeholder="t(reviewingApprove ? 'parts.opinionPlaceholder' : 'parts.reasonPlaceholder')" :aria-label="t(reviewingApprove ? 'parts.approveTitle' : 'parts.rejectTitle')" />
      <p v-if="reviewError" class="part-review-error">{{ t(reviewingApprove ? 'parts.opinionRequired' : 'parts.reasonRequired') }}</p>
    </a-modal>

    <ConfirmDialog v-model:visible="ruleDiscard" :title="t('designSystem.unsavedChanges')" @confirm="discardRule" />
    <ConfirmDialog v-model:visible="discard" :title="t('designSystem.unsavedChanges')" @confirm="confirmDiscard" />
    <ConfirmDialog :visible="!!deleting" :title="t('parts.confirmDeleteNamed', { name: deleting?.name ?? '' })" :description="t('parts.deleteCaution')" @update:visible="deleting = undefined" @confirm="remove" />
    <!-- 撤回二次确认（同法规页：question 图标 + 点名记录，取消/X/Esc/遮罩不写状态） -->
    <ConfirmDialog :visible="Boolean(withdrawTarget)" icon="question" :title="t('parts.withdrawTitle', { name: withdrawTarget?.name ?? '' })" :description="t('parts.withdrawDescription')" :ok-text="t('parts.withdraw')" @update:visible="withdrawTarget = $event ? withdrawTarget : undefined" @confirm="confirmWithdraw" />
    <!-- 停用 / 启用二次确认（2026-12-25 用户裁决，与撤回同弹窗形态） -->
    <ConfirmDialog :visible="Boolean(disableTarget)" icon="question" :title="t('parts.disableTitle', { name: disableTarget?.name ?? '' })" :description="t('parts.disableDescription')" :ok-text="t('parts.disable')" @update:visible="disableTarget = $event ? disableTarget : undefined" @confirm="confirmDisable" />
    <ConfirmDialog :visible="Boolean(enableTarget)" icon="question" :title="t('parts.enableTitle', { name: enableTarget?.name ?? '' })" :description="t('parts.enableDescription')" :ok-text="t('parts.enable')" @update:visible="enableTarget = $event ? enableTarget : undefined" @confirm="confirmEnable" />

    <!-- 停用记录抽屉：全库历史停用记录，六列只读（编号/名称/操作人/停用时间/启用时间/当前状态）。
         骨架（DESIGN.md · Drawer / Business-drawer surface）：Large 1000px、56px 白头、Fill-1 灰画布，
         表格置于 16px 内边距 / 2px 圆角的白色内容卡；只读抽屉无操作 → 不渲染底栏（:footer="false"，
         关闭靠右上角 × / Esc / 遮罩，DESIGN.md · Dismissal and motion）。 -->
    <a-drawer :visible="disableRecordsOpen" :width="'min(1000px, 100vw)'" :title="t('parts.disableRecordsTitle')" class="parts-disable-records-drawer" :footer="false" :mask-closable="true" :esc-to-close="true" @cancel="disableRecordsOpen = false">
      <div class="parts-disable-records-group">
        <a-table class="parts-disable-records-table" :columns="disableRecordColumns" :data="disableRecords" row-key="id" :bordered="false" :stripe="false" :pagination="false" :scroll="{ x: 900 }">
          <template #enabledAt="{ record }">{{ record.enabledAt || t('parts.notReenabled') }}</template>
          <template #status="{ record }"><AppStatusTag :role="statusTag(record.status)" :label="statusLabel(record.status)" /></template>
          <template #empty><a-empty :description="t('parts.disableRecordsEmpty')" /></template>
        </a-table>
      </div>
    </a-drawer>

    <!-- 批量导入抽屉 -->
    <a-drawer class="app-import-drawer" :visible="importOpen" :width="'min(560px, 100vw)'" :title="t('batchImport.title')" :mask-closable="!transferBusy" :esc-to-close="!transferBusy" :closable="!transferBusy" @cancel="!transferBusy && (importOpen = false)">
      <div class="app-import-block">
        <input ref="importFileInput" type="file" accept=".xlsx" hidden @change="selectImportFile(($event.target as HTMLInputElement).files?.[0])" />
        <div class="app-import-target" :class="{ 'is-dragging': importDragging }" role="button" tabindex="0" :aria-label="t('batchImport.upload')" @click="chooseImportFile" @keydown.enter.prevent="chooseImportFile" @keydown.space.prevent="chooseImportFile" @dragover.prevent="!transferBusy && (importDragging = true)" @dragleave="importDragging = false" @drop.prevent="selectImportFile($event.dataTransfer?.files[0])">
          <IconFolder :size="32" />
          <p class="app-import-target-name">{{ importFile?.name || t('batchImport.hint') }}</p>
          <a-button type="primary" :disabled="transferBusy" @click.stop="chooseImportFile">{{ t(importFile ? 'batchImport.reupload' : 'batchImport.upload') }}</a-button>
        </div>
        <a-alert v-if="importError" type="error" role="alert">{{ importError }}</a-alert>
        <div class="app-import-notes"><p class="app-import-notes-title">{{ t('batchImport.notesTitle') }}</p><p class="app-import-notes-lines">{{ t('parts.importHelp') }}</p></div>
        <a-button type="text" class="app-import-template" :loading="partTemplatePreparing" :disabled="partTemplatePreparing || transferBusy" @click="partTemplateUrl ? downloadPartTemplate() : preparePartTemplate()">
          <template #icon><IconDownload :size="16" /></template>{{ t(partTemplatePreparing ? 'batchImport.templatePreparing' : partTemplateUrl ? 'batchImport.template' : 'batchImport.templateRetry') }}
        </a-button>
      </div>
      <template #footer><a-space :size="12"><a-button class="app-btn-neutral" :disabled="transferBusy" @click="importOpen = false">{{ t('batchImport.cancel') }}</a-button><a-button type="primary" :loading="transferBusy" :disabled="!importFile || !importFile.name.toLowerCase().endsWith('.xlsx')" @click="submitImport">{{ t('batchImport.confirm') }}</a-button></a-space></template>
    </a-drawer>
    <ConfirmDialog v-model:visible="exportOpen" icon="info" :title="t('parts.exportTitle')" :description="[t('parts.exportScope'), t('parts.exportDestination')]" :ok-text="t('parts.exportConfirm')" :ok-loading="transferBusy" :dismissible="!transferBusy" @confirm="exportData" />
  </main>
</template>

<style scoped>
/* 页面容器：详情子页面区块间 12px 模块间距（DESIGN.md · Content-region module gap / Full-site spacing
   implementation——相邻白色业务面板一律 12px）；列表页筛选区与列表区同为相邻内容区块，同口径。 */
.parts-page { display: grid; gap: var(--mt-ds-space-3); min-width: 0; }
.parts-page.parts-list-page { grid-template-rows: auto minmax(0, 1fr); }
.region { padding: 16px; background: var(--app-surface); min-width: 0; }
.initial { min-height: calc(100dvh - 88px); display: flex; align-items: center; flex-direction: column; padding-top: clamp(80px, 20vh, 204px); box-sizing: border-box; }
.initial > p { max-width: 520px; text-align: center; color: var(--color-text-3); line-height: 22px; margin: 28px 0 40px; }
.empty-illustration { width: 160px; height: 120px; background: rgb(var(--primary-2)); border-radius: 12px; padding: 10px; box-sizing: border-box; }
.empty-sheet { background: var(--app-surface); height: 100px; border-radius: 8px; overflow: hidden; }
.empty-top { height: 18px; background: rgb(var(--primary-3)); margin-bottom: 14px; }
.empty-line { display: flex; align-items: center; gap: 4px; padding: 0 8px; margin-bottom: 10px; }
.empty-line img { width: 8px; height: 8px; }
.empty-line span { width: 100px; height: 8px; background: var(--color-fill-2); border-radius: 4px; }
.toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; }
h3 { margin: 0 0 16px; font-size: 16px; }
.part-form { display: flex; flex-direction: column; gap: 16px; width: 100%; max-width: 100%; padding: 16px; background: var(--app-surface); border-radius: 2px; }
.part-form :deep(.arco-form-item) { margin-bottom: 0; }
.part-form :deep(.arco-form-item-label) { margin-bottom: 4px; padding: 0; }
.part-form :deep(.arco-input-wrapper), .part-form :deep(.arco-select-view), .part-form :deep(.arco-picker), .part-form :deep(.arco-textarea-wrapper) { width: 100%; }
.part-full-control { width: 100%; }
/* 法规编号下拉项：编号 + 名称居左，版本号贴近所在内容区右缘（2026-12-03 用户裁决）。 */
.part-regulation-option { display: flex; align-items: center; gap: 8px; width: 100%; min-width: 0; }
/* 名称撑满剩余空间、过长省略；版本号 flex:none 固定在内容区最右侧。 */
.part-regulation-option-name { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.part-regulation-option-version { flex: none; color: var(--color-text-3); white-space: nowrap; }
/* 下拉渲染在 body 弹层中，scoped 样式够不到 .arco-select-option-content；全局兜底让插槽内容撑满选项行。 */
:global(.arco-select-dropdown .arco-select-option-content) { width: 100%; }
.part-required { margin-right: 4px; color: rgb(var(--danger-6)); font-size: 14px; line-height: 22px; }
.parts-drawer-footer { display: flex; justify-content: flex-end; gap: 12px; }
.part-code-editor { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; width: 100%; min-width: 0; }
.part-form .part-code-editor :deep(.part-code-separator) { flex: none; color: var(--color-text-3); font-size: 14px; line-height: 32px; }
.part-form .part-code-editor :deep(.part-code-segment) { flex: none; box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; height: 32px; min-width: 56px; padding: 0 12px; border: 1px solid var(--app-control-border); border-radius: var(--app-radius-control); background: var(--app-fill-2); color: var(--color-text-3); font-size: 14px; line-height: 22px; white-space: nowrap; }
.part-form .part-code-editor :deep(.part-code-variable) { flex: 1 1 140px; width: auto; min-width: 140px; justify-content: flex-start; padding: 0 12px; border-color: var(--app-control-border); background: var(--app-surface); box-shadow: none; }
.part-form .part-code-editor :deep(.part-code-variable:focus-within) { border-color: var(--app-accent); box-shadow: inset 0 0 0 1px var(--app-accent); }
.part-form .part-code-editor :deep(.part-code-variable .arco-input) { color: var(--color-text-1); font-size: 14px; }
.part-form .part-code-editor :deep(.part-code-variable .arco-input::placeholder) { color: var(--color-text-3); }
.part-attach-item :deep(.arco-form-item-content) { flex-direction: column; align-items: stretch; }
.part-upload { display: flex; flex-direction: column; align-items: flex-start; gap: 0; margin-top: 8px; width: 100%; }
/* 上传按钮与格式提示同行（2026-12-26 用户裁决）：提示固定在上传按钮右侧占满剩余宽度并自行换行，
   不再因缺口 6px 被 flex-wrap 挤到按钮下方。 */
.part-upload-row { display: flex; align-items: center; flex-wrap: nowrap; gap: 12px; width: 100%; min-width: 0; }
.part-upload-row > .arco-btn { flex: none; }
.part-upload-hint { flex: 1 1 0; min-width: 0; margin: 0; color: var(--color-text-3); font-size: 12px; line-height: 20px; overflow-wrap: anywhere; }
.part-uploaded { display: inline-flex; align-items: center; gap: 8px; max-width: 100%; }
.part-uploaded-name { color: var(--color-text-1); font-size: 14px; overflow-wrap: anywhere; }
/* 已上传文件行（2026-11-23 对齐法规 .reg-file-*）：图标+文件名占满+× mini 按钮居右 */
.part-file-list { display: flex; flex-direction: column; gap: 8px; width: 100%; }
.part-file-item { display: flex; align-items: center; gap: 8px; min-height: 32px; color: var(--color-text-1); }
.part-file-type { flex: none; color: var(--color-text-3); }
.part-file-item-name { flex: 1; min-width: 0; font-size: 14px; line-height: 22px; overflow-wrap: anywhere; text-align: left; }
.part-file-remove { flex: none; }
.part-file-remove :deep(svg) { display: block; }
.part-file-cell { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.part-file-input { width: 100%; max-width: 320px; background: var(--app-surface); }
.part-file-actions { display: flex; flex-wrap: wrap; gap: 12px; font-size: 14px; overflow-wrap: anywhere; }
.part-file-name { overflow-wrap: anywhere; min-width: 0; }
.part-brand-hint { margin-left: 8px; color: var(--color-text-3); font-size: 12px; line-height: 20px; }
.part-brand-preview { display: flex; align-items: center; flex-wrap: wrap; gap: 4px; min-width: 0; line-height: 24px; }
.part-brand-separator { flex: none; color: var(--color-text-3); }
.part-brand-missing { color: var(--color-text-3); overflow-wrap: anywhere; }
.part-brand-preview-row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; min-width: 0; }
.part-brand-preview-type { flex: none; color: var(--color-text-3); }
.part-brand-preview-value { display: inline-flex; align-items: center; gap: 8px; min-width: 0; overflow-wrap: anywhere; }
.part-brand-preview-img { flex: none; overflow: hidden; border: 1px solid var(--app-control-border); border-radius: var(--mt-ds-control-radius); }
/* 基本信息：与证书详情一致的三列栅栏（16px gap），行内标签值 baseline 对齐 */
.part-basic-fields { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--mt-ds-space-4); margin: 0; text-align: left; }
.part-basic-fields .app-detail-row { display: flex; align-items: baseline; flex-wrap: wrap; gap: var(--mt-ds-space-2); min-width: 0; }
.part-basic-fields dt { flex-shrink: 0; }
.part-basic-fields dt, .part-basic-fields dd { margin: 0; font-size: var(--mt-ds-font-body); font-weight: var(--mt-ds-weight-body); }
@media (max-width: 900px) { .part-basic-fields { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 600px) { .part-basic-fields { grid-template-columns: minmax(0, 1fr); } }
.part-file-actions { align-items: center; }
.part-file-actions :deep(.arco-btn) { flex: none; width: 32px; height: 32px; padding: 0; }
.part-review-error { margin: 8px 0 0; color: rgb(var(--danger-6)); font-size: 12px; line-height: 20px; }
.parts-detail-page :deep(.arco-table) { max-width: 100%; min-width: 0; }
.parts-detail-page .region { border-radius: var(--mt-ds-control-radius); }
.parts-detail-page h3 { font-size: var(--mt-ds-font-title); line-height: var(--mt-ds-line-title); font-weight: var(--mt-ds-weight-title); }
.parts-detail-page :deep(.arco-descriptions-item-label), .parts-detail-page :deep(.arco-descriptions-item-value), .parts-detail-page :deep(.arco-table-th), .parts-detail-page :deep(.arco-table-td) { font-weight: var(--mt-ds-weight-body); }
.parts-detail-page :deep(.arco-descriptions-item-label) { padding-bottom: var(--mt-ds-space-1); color: var(--color-text-3); }
.parts-detail-page a { color: var(--app-accent); }
/* 关联任务表内【详情】等链接（2026-11-20 用户裁决）：保持主色但不加下划线，hover 也不加。 */
.parts-detail-page .region a { text-decoration: none; }
.parts-detail-page .region a:hover { text-decoration: none; }
/* 区块头（同证书/法规详情契约，2026-12-03 用户裁决）：标题下 1px 分隔线，
   标题底→线 8px（吸收行高余量）、线→内容 12px；右侧可放区块级内容（状态 Tag 等）。 */
.parts-detail-page .block-header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: var(--mt-ds-space-3); margin-bottom: var(--mt-ds-space-3); padding-bottom: var(--mt-ds-space-2); border-bottom: 1px solid var(--app-divider); }
.parts-detail-page .block-header h3 { margin: 0; }
.timeline-heading { display: flex; align-items: center; flex-wrap: wrap; gap: var(--mt-ds-space-4); }
.timeline-heading time { color: var(--color-text-3); }
.processing-timeline p { margin: var(--mt-ds-space-2) 0 0; line-height: var(--mt-ds-line-body); overflow-wrap: anywhere; }
.event-comment { color: var(--color-text-2); white-space: pre-wrap; }
.processing-timeline :deep(.arco-timeline-item:not(.arco-timeline-item-last)) { padding-bottom: var(--mt-ds-space-6); }
@media (max-width: 760px) { .initial { padding-top: 80px; } }
</style>

<style scoped>
.filters, .parts-list { border-radius: var(--mt-ds-control-radius); }
.filters { display: flex; flex-wrap: wrap; align-items: flex-end; gap: var(--mt-ds-space-4); }
.filters :deep(input::placeholder), .filters :deep(.arco-select-view-placeholder) { color: var(--color-text-3); opacity: 1; }
.parts-filter-field { display: grid; grid-template-columns: minmax(0, var(--mt-ds-filter-width)); align-items: start; justify-items: start; gap: var(--mt-ds-space-1); min-width: 0; }
.parts-filter-field .app-field-label { font-size: var(--mt-ds-font-caption); font-weight: var(--mt-ds-weight-body); line-height: var(--mt-ds-line-caption); text-align: left; padding: 0; white-space: nowrap; }
.filters :deep(.parts-filter-control) { width: var(--mt-ds-filter-width); max-width: 100%; }
.filters > :deep(.arco-btn) { flex: 0 0 auto; }
.parts-icon-button { display: inline-grid; width: 32px; height: 32px; padding: 0; place-items: center; }
.parts-toolbar-icons { display: flex; align-items: center; gap: var(--mt-ds-space-2); }
.parts-list-actions { justify-content: space-between; display: flex; align-items: center; gap: var(--mt-ds-space-3); margin-bottom: var(--mt-ds-space-3); flex-wrap: wrap; }
.parts-list :deep(.arco-table), .parts-list :deep(.arco-table-container) { border: 0; }
.parts-list :deep(thead) { background: var(--app-table-header); }
.parts-list :deep(.arco-table-th) { height: 44px; padding: 0 12px; border-bottom: 1px solid var(--app-divider); color: var(--color-text-1); background: var(--app-table-header); font-size: var(--mt-ds-font-body); font-weight: var(--mt-ds-weight-body); line-height: var(--mt-ds-line-body); text-align: left; white-space: nowrap; }
.parts-list :deep(.arco-table-td) { height: 52px; padding: 8px 12px; border-bottom: 1px solid var(--app-divider); color: var(--color-text-1); background: var(--app-surface); font-size: var(--mt-ds-font-body); font-weight: var(--mt-ds-weight-body); line-height: var(--mt-ds-line-body); text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.parts-list :deep(.arco-table-tr:hover .arco-table-td) { background: var(--color-fill-1); }
.parts-list :deep(.arco-link), .parts-list :deep(.arco-tag) { font-weight: var(--mt-ds-weight-body); }
.parts-row-actions { display: inline-flex; align-items: center; gap: var(--mt-ds-space-3); }
.parts-row-actions > a { color: var(--app-accent); font-weight: var(--mt-ds-weight-body); text-decoration: none; }
/* hover 不加下划线（DESIGN.md · Enterprise list presentation，2026-12-03 用户裁决） */
.parts-row-actions > a:hover { text-decoration: none; }
.parts-row-more { display: inline-grid; width: 24px; height: 24px; padding: 0; place-items: center; border: 0; border-radius: var(--mt-ds-control-radius); background: transparent; color: var(--color-text-3); cursor: pointer; }
.parts-row-more:hover { background: var(--color-fill-1); color: var(--color-text-2); }
.parts-row-more:focus-visible { outline: 2px solid var(--app-accent); outline-offset: 2px; }
/* 停用记录抽屉内容卡：灰画布由 global.css 的 .parts-disable-records-drawer 规则提供，
   载体是 16px 内边距 / 2px 圆角的白色内容块（DESIGN.md · Business-drawer surface）。 */
.parts-disable-records-group { min-width: 0; padding: 16px; border-radius: 2px; background: var(--app-surface); }
@media (max-width: 760px) {
  .filters { align-items: stretch; }
  .parts-filter-field { grid-template-columns: minmax(0, 1fr); width: 100%; }
  .filters :deep(.parts-filter-control) { width: 100%; max-width: 100%; }
}
</style>

<!-- a-modal / a-drawer teleport 到 body，scoped 规则覆盖不到弹层外壳。 -->
<style>
.parts-rule-drawer { max-width: 100vw; }
.parts-rule-drawer .arco-drawer-body { background: var(--mt-fill-1); padding: var(--mt-ds-space-4); }
.parts-rule-drawer .rule-section { padding: var(--mt-ds-space-4); background: var(--app-surface); border-radius: var(--mt-ds-control-radius); }
.parts-rule-drawer .arco-drawer-header { padding: 0 20px; border-bottom: 1px solid var(--app-divider); }
.parts-rule-drawer .arco-drawer-footer { padding: 16px 20px 20px; border-top: 1px solid var(--app-divider); }
.parts-rule-drawer .arco-drawer-footer .arco-btn { height: 32px; min-width: 64px; border-radius: var(--app-radius-control); font-size: 14px; }
.parts-rule-drawer .arco-drawer-footer .arco-btn:not(.arco-btn-primary) { border: 1px solid var(--color-border-2); background: var(--app-surface); color: var(--color-text-1); }
.parts-rule-drawer .rule-section + .rule-section { margin-top: var(--mt-ds-space-4); }
.parts-rule-drawer .rule-section-title { margin: 0 0 12px; font-size: 16px; font-weight: 600; line-height: 24px; }
.parts-rule-drawer .rule-row { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; margin-bottom: 16px; }
.parts-rule-drawer .rule-row:last-child { margin-bottom: 0; }
.parts-rule-drawer .rule-row-label { display: inline-flex; flex: none; align-items: center; gap: 4px; font-size: 14px; }
.parts-rule-drawer .rule-required { color: rgb(var(--danger-6)); }
.parts-rule-drawer .rule-radios { display: inline-flex; flex-wrap: wrap; gap: 16px; }
.parts-rule-drawer .rule-radios .arco-radio { margin-right: 0; font-size: 14px; }
.parts-rule-drawer .rule-actions { display: flex; flex-wrap: wrap; gap: 16px; }
.parts-rule-drawer .rule-add { display: inline-flex; align-items: center; justify-content: center; gap: 8px; width: auto; padding: 0 12px; height: 32px; border: 1px solid var(--app-accent); border-radius: var(--app-radius-control); background: var(--app-surface); color: var(--app-accent); font-size: 14px; }
.parts-rule-drawer .segments { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin-top: 16px; }
.parts-rule-drawer .segment { min-width: 0; padding: 12px; border: 1px solid var(--color-border-2); border-radius: var(--app-radius-control); background: var(--app-surface); }
.parts-rule-drawer .segment-head { display: flex; align-items: center; justify-content: space-between; min-height: 24px; margin-bottom: 12px; }
.parts-rule-drawer .segment-title { color: var(--color-text-3); font-size: 14px; }
.parts-rule-drawer .segment-remove { padding: 0 4px; border: 0; background: transparent; color: rgb(var(--danger-6)); font-size: 18px; line-height: 24px; cursor: pointer; }
.parts-rule-drawer .segment .arco-input-wrapper { height: 32px; border-radius: var(--app-radius-control); }
.parts-rule-drawer .segment .arco-input-wrapper.arco-input-disabled { background: var(--color-fill-1); }
.parts-rule-drawer .rule-preview { margin: 24px 0 0; padding: 12px 16px; border-radius: var(--app-radius-control); background: var(--color-fill-1); font-size: 14px; line-height: 24px; overflow-wrap: anywhere; }
@media (max-width: 900px) {
  .parts-rule-drawer .arco-drawer-header, .parts-rule-drawer .arco-drawer-body, .parts-rule-drawer .arco-drawer-footer { padding-left: 20px; padding-right: 20px; }
}
@media (max-width: 560px) {
  .parts-rule-drawer .segments { grid-template-columns: minmax(0, 1fr); }
  .parts-rule-drawer .rule-add { width: 100%; }
  .parts-rule-drawer .rule-row { align-items: flex-start; flex-direction: column; gap: 8px; }
}
</style>
