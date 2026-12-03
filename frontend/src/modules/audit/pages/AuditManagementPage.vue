<script setup lang="ts">
import AppListToolbar from '../../../design/components/AppListToolbar.vue';
import { computed, onMounted, reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { Message, type TableColumnData } from '@arco-design/web-vue';
import { IconDownload, IconFilter, IconLeft, IconRefresh, IconRight, IconSearch, IconSettings } from '@arco-design/web-vue/es/icon';
import ColumnSettingsPopover, { type ColumnSettingsItem } from '../../../shared/components/ColumnSettingsPopover.vue';
import { freezeEdgeColumns } from '../../../shared/tableColumns';
import ConfirmDialog from '../../../shared/components/ConfirmDialog.vue';
import { useTaskCenterStore } from '../../task-center/stores/taskCenter';
import { auditActors, auditModules, auditRecords, type AuditRecord } from '../data/audit';
import { auditActionColor, useAuditLabels } from '../labels';
import { makeAuditExport } from '../data/export';

/**
 * 审计管理（M6 审计查询 + P7 审计记录合并口径）。
 *
 * 全链路留痕只读：检索（操作人/时间段/动作类型/来源模块/应用平台/结果/关键字）
 * + 单条详情 + 按当前筛选导出审计报告。写留痕由各业务模块产生，本页不写。
 */
interface Filters {
  timeRange: string[];
  actor: string;
  actionType: string;
  module: string;
  platform: string;
  result: string;
  keyword: string;
}

const { t, locale } = useI18n({ useScope: 'global' });
const { actionLabel, changeFieldLabel, moduleLabel, platformLabel, roleLabel, resultLabel } = useAuditLabels();

const emptyFilters = (): Filters => ({ timeRange: [], actor: '', actionType: '', module: '', platform: '', result: '', keyword: '' });
const draft = reactive<Filters>(emptyFilters());
const applied = reactive<Filters>(emptyFilters());

const loading = ref(true);
const exporting = ref(false);
const exportOpen = ref(false);
const drawerOpen = ref(false);
const detail = ref<AuditRecord | null>(null);

const actionTypeOptions = ['login', 'view', 'create', 'update', 'delete', 'import', 'export', 'review', 'grant', 'config'] as const;
/** 操作模块选项 = 系统真实功能模块，顺序与导航一致（见 data/audit.ts · auditModules） */
const moduleOptions = auditModules;
const platformOptions = ['opendata', 'hmg', 'ecoc'] as const;

/* ---------------------------------------------- 筛选条件设置（DESIGN.md · List settings popover） */

const FILTER_KEYS = ['time', 'actor', 'actionType', 'platform', 'module', 'result', 'keyword'] as const;
type FilterKey = (typeof FILTER_KEYS)[number];
/** 筛选行不锁定任何字段（DESIGN.md：No filter row is locked） */
const defaultFilterSettings: { key: FilterKey; visible: boolean }[] = FILTER_KEYS.map((key) => ({ key, visible: true }));
const filterSettings = ref(defaultFilterSettings.map((setting) => ({ ...setting })));
const filterSettingsOpen = ref(false);
/** 弹层序即筛选行序（live apply：勾选/拖拽/恢复默认立即生效，无草稿层） */
const visibleFilterKeys = computed(() => filterSettings.value.filter((setting) => setting.visible).map((setting) => setting.key));
const filterSettingsItems = computed<ColumnSettingsItem[]>(() => filterSettings.value.map((setting) => ({ ...setting, label: t(`audit.filters.${setting.key}`) })));
const defaultFilterItems = computed<ColumnSettingsItem[]>(() => defaultFilterSettings.map((setting) => ({ ...setting, label: t(`audit.filters.${setting.key}`) })));

function onFilterSettingsChanged(next: ColumnSettingsItem[]) {
  filterSettings.value = next.map((item) => ({ key: item.key as FilterKey, visible: item.visible }));
}

/* ---------------------------------------------- 列设置（DESIGN.md · List settings popover） */

/** 列序即业务口径（2026-12-03 用户裁决）：时间 → 人 → 平台 → 模块 → 类型 → 摘要 → 变更明细 → 结果；操作列恒最后 */
const COLUMN_KEYS = ['time', 'actor', 'platform', 'module', 'actionType', 'summary', 'changes', 'result'] as const;
type ColumnKey = (typeof COLUMN_KEYS)[number];
/** summary/changes 不设固定宽：吸收剩余空间并单行省略；其余列按内容最小可读宽收紧 */
const COLUMN_WIDTHS: Record<ColumnKey, number | undefined> = { time: 165, actor: 104, module: 110, actionType: 124, platform: 130, summary: undefined, changes: 108, result: 88 };
/** 无固定宽列参与横向最小宽计算时的取值（窄屏保可读，宁可横向滚动也不压成碎字） */
const MIN_WIDTHS: Partial<Record<ColumnKey, number>> = { summary: 240, changes: 100 };
/** 首列（操作时间，记录标识列）锁定可见；操作列不进列设置、恒为最后一列（DESIGN.md） */
const defaultColumnSettings: { key: ColumnKey; visible: boolean; disabled: boolean }[] = COLUMN_KEYS.map((key) => ({ key, visible: true, disabled: key === 'time' }));
const columnSettings = ref(defaultColumnSettings.map((setting) => ({ ...setting })));
const columnSettingsOpen = ref(false);
const columnSettingsItems = computed<ColumnSettingsItem[]>(() => columnSettings.value.map((setting) => ({ ...setting, label: t(`audit.columns.${setting.key}`) })));
const defaultColumnItems = computed<ColumnSettingsItem[]>(() => defaultColumnSettings.map((setting) => ({ ...setting, label: t(`audit.columns.${setting.key}`) })));

/** 全列排序（2026-12-03 用户裁决）：9 个业务列均带升序/降序图标，操作列不参与 */
const sortField = ref<ColumnKey>('time');
const sortDirection = ref<'ascend' | 'descend'>('descend');

function onColumnSettingsChanged(next: ColumnSettingsItem[]) {
  columnSettings.value = next.map((item) => ({
    key: item.key as ColumnKey,
    visible: item.visible,
    disabled: item.key === 'time',
  }));
  // 隐藏当前排序列时清除排序，避免不可见列继续影响列表顺序（DESIGN.md · Table sorting）
  if (!columnSettings.value.some((setting) => setting.key === sortField.value && setting.visible)) {
    sortField.value = 'time';
    sortDirection.value = 'descend';
  }
}

const tableColumns = computed<TableColumnData[]>(() => {
  const dataColumns = columnSettings.value.filter((setting) => setting.visible).map((setting): TableColumnData => ({
    title: t(`audit.columns.${setting.key}`),
    dataIndex: setting.key,
    slotName: ['actionType', 'module', 'platform', 'summary', 'changes', 'result'].includes(setting.key) ? setting.key : undefined,
    width: COLUMN_WIDTHS[setting.key],
    // sorter: true = 只提供表头升降序图标与方向，顺序由数据层统一计算，Arco 不再自行重排
    sortable: {
      sortDirections: ['ascend', 'descend'],
      sorter: true,
      sortOrder: sortField.value === setting.key ? sortDirection.value : undefined,
    },
  }));
  return freezeEdgeColumns([...dataColumns, { title: t('audit.columns.actions'), dataIndex: 'actions', slotName: 'actions', width: 80 }]);
});

const horizontalWidth = computed(() => tableColumns.value.reduce(
  (total, column) => total + Number(column.width ?? MIN_WIDTHS[column.dataIndex as ColumnKey] ?? 140),
  0,
));

const filteredRows = computed<AuditRecord[]>(() => {
  const keyword = applied.keyword.trim().toLowerCase();
  const [start, end] = applied.timeRange;
  return auditRecords.filter((record) => {
    if (applied.actor && record.actor !== applied.actor) return false;
    if (applied.actionType && record.actionType !== applied.actionType) return false;
    if (applied.module && record.module !== applied.module) return false;
    if (applied.platform && record.platform !== applied.platform) return false;
    if (applied.result && record.result !== applied.result) return false;
    if (start && record.time.slice(0, 10) < start) return false;
    if (end && record.time.slice(0, 10) > end) return false;
    if (keyword) {
      const haystack = `${record.id} ${record.actor} ${record.summary}`.toLowerCase();
      if (!haystack.includes(keyword)) return false;
    }
    return true;
  });
});

/** 排序取展示文本（枚举走当前语言文案），变更明细按条数；相同值时用时间倒序兜底，保证翻页稳定 */
function sortText(record: AuditRecord, key: ColumnKey): string {
  switch (key) {
    case 'time': return record.time;
    case 'actor': return record.actor;
    case 'platform': return platformLabel(record.platform);
    case 'module': return moduleLabel(record.module);
    case 'actionType': return actionLabel(record.actionType);
    case 'summary': return record.summary;
    case 'changes': return String(record.changes.length);
    case 'result': return resultLabel(record.result);
  }
}

/** 排序在「过滤后、分页前」完成，Arco 只负责图标与方向（DESIGN.md · Table sorting） */
const sortedRows = computed<AuditRecord[]>(() => {
  const collator = new Intl.Collator(locale.value, { numeric: true, sensitivity: 'base' });
  const factor = sortDirection.value === 'ascend' ? 1 : -1;
  return [...filteredRows.value].sort((a, b) => {
    const delta = collator.compare(sortText(a, sortField.value), sortText(b, sortField.value));
    return delta !== 0 ? delta * factor : b.time.localeCompare(a.time);
  });
});

/** DESIGN.md · Empty：区分「暂无数据」与「搜索不到相关内容」两种空态 */
const hasApplied = computed(() => Boolean(
  applied.timeRange.length || applied.actor || applied.actionType || applied.module || applied.platform || applied.result || applied.keyword.trim(),
));

/** 变更明细徽标与悬浮（PRD §5.5）：行级只显示数量，字段名走 tooltip，明细走详情抽屉 */
function changeTooltip(record: AuditRecord): string {
  return t('audit.table.changeTooltip', { fields: record.changes.map((change) => changeFieldLabel(change.field)).join('、') });
}

/* ---------------------------------------------- 分页（DESIGN.md · Pagination） */

const page = ref(1);
const pageSize = ref(10);
const jumpPage = ref(1);

const totalPages = computed(() => Math.max(1, Math.ceil(filteredRows.value.length / pageSize.value)));
/** 当前页数据：全量排序结果切片，翻页间保持筛选与排序 */
const pagedRows = computed(() => sortedRows.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value));
/** 5 页滑动窗口页码（DESIGN.md · Pagination） */
const pageNumbers = computed(() => {
  const windowSize = Math.min(totalPages.value, 5);
  const start = Math.min(Math.max(page.value - Math.floor(windowSize / 2), 1), totalPages.value - windowSize + 1);
  return Array.from({ length: windowSize }, (_, index) => start + index);
});

function setPage(value: number) {
  page.value = Math.min(Math.max(value, 1), totalPages.value);
  jumpPage.value = page.value;
}
function goToJumpPage() { setPage(Number(jumpPage.value)); }
function handlePageSizeChange(value: unknown) {
  const nextSize = Number(value);
  if (!Number.isFinite(nextSize) || nextSize <= 0) return;
  pageSize.value = nextSize;
  setPage(1);
}

/** 表头排序 → 数据层重排（全部业务列支持；第三次点击清空方向时回到默认时间倒序） */
function handleSort(dataIndex: unknown, direction: unknown) {
  const key = dataIndex as ColumnKey;
  if (!COLUMN_KEYS.includes(key)) return;
  if (direction === 'ascend' || direction === 'descend') {
    sortField.value = key;
    sortDirection.value = direction;
  } else {
    sortField.value = 'time';
    sortDirection.value = 'descend';
  }
  setPage(1);
}

/** mock 初始加载：接入服务端后替换为真实请求 */
onMounted(() => {
  window.setTimeout(() => { loading.value = false; }, 320);
});

/* 变更明细展示（PRD §5.5）：默认只展开前 5 项，字段多时折叠，避免抽屉被长列表淹没 */
const CHANGES_PREVIEW_LIMIT = 5;
const changesExpanded = ref(false);
const visibleChanges = computed(() => {
  const changes = detail.value?.changes ?? [];
  return changesExpanded.value ? changes : changes.slice(0, CHANGES_PREVIEW_LIMIT);
});
const hiddenChangeCount = computed(() => Math.max(0, (detail.value?.changes.length ?? 0) - CHANGES_PREVIEW_LIMIT));

function openDetail(record: AuditRecord) {
  detail.value = record;
  changesExpanded.value = false;
  drawerOpen.value = true;
}

/** 查询：模拟请求反馈，草稿筛选 → 应用筛选 */
function applyFilters() {
  loading.value = true;
  window.setTimeout(() => {
    Object.assign(applied, { ...draft, timeRange: draft.timeRange.length === 2 ? [...draft.timeRange] : [] });
    setPage(1);
    loading.value = false;
  }, 260);
}

function resetFilters() {
  Object.assign(draft, emptyFilters());
  applyFilters();
}

function stamp(): string {
  const now = new Date();
  const part = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}${part(now.getMonth() + 1)}${part(now.getDate())}${part(now.getHours())}${part(now.getMinutes())}${part(now.getSeconds())}`;
}

/** 任务中心记录使用固定 YYYY-MM-DD HH:mm:ss 文本（PRD §16），与导入导出面板同一口径 */
function clockText(date: Date): string {
  const part = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${part(date.getMonth() + 1)}-${part(date.getDate())} ${part(date.getHours())}:${part(date.getMinutes())}:${part(date.getSeconds())}`;
}

/* 导出走统一链路：确认弹窗 → 导入导出「下载任务」（DESIGN.md · Batch export baseline） */
function requestExport() {
  if (exporting.value) return;
  if (!filteredRows.value.length) { Message.info(t('audit.export.empty')); return; }
  exportOpen.value = true;
}
async function confirmExport() {
  if (exporting.value || !filteredRows.value.length) return;
  exporting.value = true;
  try {
    const blob = await makeAuditExport({
      records: sortedRows.value,
      text: (record) => ({
        role: roleLabel(record.role),
        actionType: actionLabel(record.actionType),
        module: moduleLabel(record.module),
        platform: platformLabel(record.platform),
        result: resultLabel(record.result),
      }),
      changesText: {
        sheetName: t('audit.columns.changes'),
        headers: [t('audit.detail.id'), t('audit.detail.changesField'), t('audit.detail.changesBefore'), t('audit.detail.changesAfter')],
        emptyCell: t('audit.detail.changesCellPlaceholder'),
        fieldText: (change) => changeFieldLabel(change.field),
      },
      meta: [
        `导出时间：${new Date().toLocaleString()}`,
        '筛选条件：' + [
          applied.timeRange.length === 2 ? `${t('audit.filters.time')} ${applied.timeRange[0]} ~ ${applied.timeRange[1]}` : '',
          applied.actor ? `${t('audit.filters.actor')} ${applied.actor}` : '',
          applied.actionType ? `${t('audit.filters.actionType')} ${actionLabel(applied.actionType as AuditRecord['actionType'])}` : '',
          applied.module ? `${t('audit.filters.module')} ${moduleLabel(applied.module as AuditRecord['module'])}` : '',
          applied.platform ? `${t('audit.filters.platform')} ${platformLabel(applied.platform as AuditRecord['platform'])}` : '',
          applied.result ? `${t('audit.filters.result')} ${resultLabel(applied.result as AuditRecord['result'])}` : '',
          applied.keyword ? `${t('audit.filters.keyword')} ${applied.keyword}` : '',
        ].filter(Boolean).join('；') || '全部',
      ],
    });
    const now = new Date();
    const taskCenter = useTaskCenterStore();
    taskCenter.addDownloadTask({
      id: `dl-${now.getTime()}`, module: 'audit',
      fileStamp: stamp(),
      operator: t('audit.currentUser'), time: clockText(now),
      status: 'processing', progress: 92,
      fileUrl: URL.createObjectURL(blob),
      fileName: `审计报告_${now.toISOString().slice(0, 10)}.xlsx`,
    });
    exportOpen.value = false;
    Message.success(t('audit.exportNotice.created'));
    taskCenter.open('download');
  } catch {
    Message.error(t('audit.export.fail'));
  } finally {
    exporting.value = false;
  }
}
</script>

<template>
  <main class="audit-page">
    <!-- 筛选面板（2026-11-09 用户裁决）：字段名在上、控件在下，查询/重置/筛选设置紧跟最后一个条件 -->
    <form class="audit-filter-panel" @submit.prevent="applyFilters">
        <!-- 字段顺序与显隐由筛选条件设置驱动；单元统一 12px / 4px / 200px / 16px 栅栏 -->
        <div v-for="key in visibleFilterKeys" :key="key" class="audit-filter-field">
          <label class="app-field-label" :for="`audit-filter-${key}`">{{ t(`audit.filters.${key}`) }}</label>
          <a-range-picker
            v-if="key === 'time'"
            :id="`audit-filter-time`"
            v-model="draft.timeRange"
            value-format="YYYY-MM-DD"
            class="audit-filter app-filter-control"
            :aria-label="t('audit.filters.time')"
          />
          <a-select
            v-else-if="key === 'actor'"
            :id="`audit-filter-actor`"
            v-model="draft.actor"
            class="audit-filter app-filter-control"
            :placeholder="t('audit.filters.actor')"
            :aria-label="t('audit.filters.actor')"
            allow-clear
          >
            <a-option value="">{{ t('audit.filters.all') }}</a-option>
            <a-option v-for="actor in auditActors" :key="actor" :value="actor">{{ actor }}</a-option>
          </a-select>
          <a-select
            v-else-if="key === 'actionType'"
            :id="`audit-filter-actionType`"
            v-model="draft.actionType"
            class="audit-filter app-filter-control"
            :placeholder="t('audit.filters.actionType')"
            :aria-label="t('audit.filters.actionType')"
            allow-clear
          >
            <a-option value="">{{ t('audit.filters.all') }}</a-option>
            <a-option v-for="code in actionTypeOptions" :key="code" :value="code">{{ actionLabel(code) }}</a-option>
          </a-select>
          <a-select
            v-else-if="key === 'module'"
            :id="`audit-filter-module`"
            v-model="draft.module"
            class="audit-filter app-filter-control"
            :placeholder="t('audit.filters.module')"
            :aria-label="t('audit.filters.module')"
            allow-clear
          >
            <a-option value="">{{ t('audit.filters.all') }}</a-option>
            <a-option v-for="code in moduleOptions" :key="code" :value="code">{{ moduleLabel(code) }}</a-option>
          </a-select>
          <a-select
            v-else-if="key === 'platform'"
            :id="`audit-filter-platform`"
            v-model="draft.platform"
            class="audit-filter app-filter-control"
            :placeholder="t('audit.filters.platform')"
            :aria-label="t('audit.filters.platform')"
            allow-clear
          >
            <a-option value="">{{ t('audit.filters.all') }}</a-option>
            <a-option v-for="code in platformOptions" :key="code" :value="code">{{ platformLabel(code) }}</a-option>
          </a-select>
          <a-select
            v-else-if="key === 'result'"
            :id="`audit-filter-result`"
            v-model="draft.result"
            class="audit-filter app-filter-control"
            :placeholder="t('audit.filters.result')"
            :aria-label="t('audit.filters.result')"
            allow-clear
          >
            <a-option value="">{{ t('audit.filters.all') }}</a-option>
            <a-option value="success">{{ t('audit.results.success') }}</a-option>
            <a-option value="failure">{{ t('audit.results.failure') }}</a-option>
          </a-select>
          <a-input-search
            v-else
            :id="`audit-filter-keyword`"
            v-model="draft.keyword"
            class="audit-filter app-filter-control"
            :placeholder="t('audit.filters.keywordPlaceholder')"
            :aria-label="t('audit.filters.keyword')"
            allow-clear
            @search="applyFilters"
            @clear="applyFilters"
            @press-enter="applyFilters"
          />
        </div>
      <div class="audit-filter-actions">
        <a-button type="primary" html-type="submit" :loading="loading">
          <template #icon><IconSearch /></template>
          {{ t('audit.filters.search') }}
        </a-button>
        <a-button class="app-btn-neutral" @click="resetFilters">
          <template #icon><IconRefresh /></template>
          {{ t('audit.filters.reset') }}
        </a-button>
        <ColumnSettingsPopover
          v-model:visible="filterSettingsOpen"
          :items="filterSettingsItems"
          :default-items="defaultFilterItems"
          :title="t('audit.filters.settings')"
          :list-aria-label="t('audit.filters.settings')"
          :show-label="t('audit.filters.show')"
          :restore-label="t('audit.filters.restore')"
          @change="onFilterSettingsChanged"
        >
          <a-tooltip :content="t('audit.filters.settings')">
            <a-button class="app-btn-neutral audit-icon-button" :aria-label="t('audit.filters.settings')">
              <IconFilter />
            </a-button>
          </a-tooltip>
        </ColumnSettingsPopover>
      </div>
    </form>

    <!-- 数据列表：无标题与计数（总数只在分页器出现一次），导出占标题位、列设置靠右 -->
    <section class="audit-list" role="region" :aria-label="t('audit.listTitle')">
      <AppListToolbar>
        <template #start>
          <a-button class="app-btn-neutral" @click="requestExport">
            <template #icon><IconDownload /></template>
            {{ t('audit.actions.export') }}
          </a-button>
        </template>
        <template #actions>
          <ColumnSettingsPopover
            v-model:visible="columnSettingsOpen"
            :items="columnSettingsItems"
            :default-items="defaultColumnItems"
            :title="t('audit.columns.settings')"
            :list-aria-label="t('audit.columns.settings')"
            :show-label="t('audit.filters.show')"
            :restore-label="t('audit.filters.restore')"
            @change="onColumnSettingsChanged"
          >
            <a-tooltip :content="t('audit.columns.settings')">
              <a-button class="app-btn-neutral audit-icon-button" :aria-label="t('audit.columns.settings')">
                <IconSettings />
              </a-button>
            </a-tooltip>
          </ColumnSettingsPopover>
        </template>
      </AppListToolbar>

      <a-table
        class="audit-table"
        row-key="id"
        :columns="tableColumns"
        :data="pagedRows"
        :loading="loading"
        :bordered="false"
        :stripe="false"
        :pagination="false"
        :scroll="{ x: horizontalWidth }"
        @sorter-change="handleSort"
      >
      <template #actionType="{ record }">
        <a-tag :color="auditActionColor(record.actionType)">{{ actionLabel(record.actionType) }}</a-tag>
      </template>
      <template #module="{ record }">{{ moduleLabel(record.module) }}</template>
      <template #platform="{ record }">
        <span class="audit-platform"><span class="audit-platform-dot" :class="`is-${record.platform}`" aria-hidden="true" />{{ platformLabel(record.platform) }}</span>
      </template>
      <template #summary="{ record }">
        <a-tooltip :content="record.summary" position="top" :disabled="!record.summary">
          <span class="audit-summary">{{ record.summary }}</span>
        </a-tooltip>
      </template>
      <template #changes="{ record }">
        <a-tooltip v-if="record.changes.length" :content="changeTooltip(record)" position="top">
          <a-tag class="audit-changes-badge" size="small">{{ t('audit.table.changeBadge', { count: record.changes.length }) }}</a-tag>
        </a-tooltip>
        <span v-else class="audit-changes-none">—</span>
      </template>
      <template #result="{ record }">
        <span class="audit-result" :class="`is-${record.result}`">
          <span class="audit-result-dot" aria-hidden="true" />{{ resultLabel(record.result) }}
        </span>
      </template>
      <template #actions="{ record }">
        <a-button type="text" size="mini" @click="openDetail(record)">{{ t('audit.actions.detail') }}</a-button>
      </template>
      <template #empty>
        <a-empty :description="hasApplied ? t('audit.table.noMatch') : t('audit.table.empty')" />
      </template>
      </a-table>

      <!-- DESIGN.md · Pagination：右对齐「共 N 条 → 每页条数 → 页码 → 跳至」，32px 白底控件 -->
      <nav class="audit-pagination app-pagination" :aria-label="t('audit.table.navigation')">
        <span class="pagination-total">{{ t('audit.pagination.total', { count: filteredRows.length }) }}</span>
        <div class="pagination-pages">
          <a-select class="app-page-size" :model-value="pageSize" :aria-label="t('audit.table.pageSize')" @update:model-value="handlePageSizeChange">
            <a-option v-for="size in [10, 20, 50, 100, 200]" :key="size" :value="size">{{ t('audit.pagination.perPage', { count: size }) }}</a-option>
          </a-select>
          <button class="pagination-arrow" type="button" :disabled="page === 1" :aria-label="t('audit.pagination.previous')" @click="setPage(page - 1)"><IconLeft /></button>
          <button
            v-for="number in pageNumbers"
            :key="number"
            class="pagination-number"
            :class="{ active: page === number }"
            type="button"
            :aria-current="page === number ? 'page' : undefined"
            @click="setPage(number)"
          >{{ number }}</button>
          <button class="pagination-arrow" type="button" :disabled="page === totalPages" :aria-label="t('audit.pagination.next')" @click="setPage(page + 1)"><IconRight /></button>
        </div>
        <span class="pagination-jump-label">{{ t('audit.pagination.jumpTo') }}</span>
        <a-input-number v-model="jumpPage" class="app-page-jump" :min="1" :max="totalPages" hide-button @press-enter="goToJumpPage" />
        <span class="pagination-total-pages">{{ t('audit.pagination.totalPages', { count: totalPages }) }}</span>
      </nav>
    </section>

    <!-- 审计详情抽屉：只读（点遮罩关闭），灰画布 + 白色分组卡片，底部操作栏仅「关闭」（DESIGN.md · Drawer） -->
    <a-drawer
      v-model:visible="drawerOpen"
      class="audit-drawer"
      :title="t('audit.detail.title')"
      :width="460"
      unmount-on-close
    >
      <div class="audit-drawer-group">
        <!-- 2026-10-26 裁决：详情字段按「标签列 + 值列」行式布局，弃带边框描述表格 -->
        <div v-if="detail" class="app-detail-list">
          <div class="app-detail-row"><span class="app-detail-label">{{ t('audit.detail.id') }}</span><span class="app-detail-value">{{ detail.id }}</span></div>
          <div class="app-detail-row"><span class="app-detail-label">{{ t('audit.detail.time') }}</span><span class="app-detail-value">{{ detail.time }}</span></div>
          <div class="app-detail-row">
            <span class="app-detail-label">{{ t('audit.detail.actor') }}</span>
            <span class="app-detail-value">{{ detail.actor }}<a-tag class="audit-detail-role" size="small">{{ roleLabel(detail.role) }}</a-tag></span>
          </div>
          <div class="app-detail-row">
            <span class="app-detail-label">{{ t('audit.detail.platform') }}</span>
            <span class="app-detail-value">
              <span class="audit-platform"><span class="audit-platform-dot" :class="`is-${detail.platform}`" aria-hidden="true" />{{ platformLabel(detail.platform) }}</span>
            </span>
          </div>
          <div class="app-detail-row"><span class="app-detail-label">{{ t('audit.detail.module') }}</span><span class="app-detail-value">{{ moduleLabel(detail.module) }}</span></div>
          <div class="app-detail-row">
            <span class="app-detail-label">{{ t('audit.detail.actionType') }}</span>
            <span class="app-detail-value"><a-tag :color="auditActionColor(detail.actionType)">{{ actionLabel(detail.actionType) }}</a-tag></span>
          </div>
          <div class="app-detail-row"><span class="app-detail-label">{{ t('audit.detail.summary') }}</span><span class="app-detail-value">{{ detail.summary }}</span></div>
          <div class="app-detail-row">
            <span class="app-detail-label">{{ t('audit.detail.result') }}</span>
            <span class="app-detail-value">
              <span class="audit-result" :class="`is-${detail.result}`">
                <span class="audit-result-dot" aria-hidden="true" />{{ resultLabel(detail.result) }}
              </span>
            </span>
          </div>
        </div>
      </div>
      <!-- 变更明细（PRD §5.5）：每个字段一行「字段名 + 修改前 → 修改后」，
           多字段逐行排列、长值换行展示；超过 5 项默认折叠，可展开全部 -->
      <div v-if="detail" class="audit-drawer-group audit-changes-group">
        <div class="audit-changes-header">
          <h4 class="audit-changes-title">{{ t('audit.detail.changesTitle', { count: detail.changes.length }) }}</h4>
          <a-button
            v-if="hiddenChangeCount > 0"
            class="audit-changes-toggle"
            type="text"
            size="mini"
            @click="changesExpanded = !changesExpanded"
          >
            {{ changesExpanded ? t('audit.detail.changesCollapse') : t('audit.detail.changesExpand', { count: detail.changes.length }) }}
          </a-button>
        </div>
        <template v-if="detail.changes.length">
          <p class="audit-changes-legend">{{ t('audit.detail.changesLegend') }}</p>
          <ul class="audit-change-list" :aria-label="t('audit.columns.changes')">
            <li v-for="(change, index) in visibleChanges" :key="`${detail.id}-${index}`" class="audit-change-row">
              <span class="audit-change-field">{{ changeFieldLabel(change.field) }}</span>
              <span class="audit-change-values">
                <span class="audit-change-value is-before">{{ change.before ?? t('audit.detail.changesCellPlaceholder') }}</span>
                <span class="audit-change-arrow" aria-hidden="true">→</span>
                <span class="audit-change-value is-after">{{ change.after ?? t('audit.detail.changesCellPlaceholder') }}</span>
              </span>
            </li>
          </ul>
        </template>
        <p v-else class="audit-changes-empty">{{ t('audit.detail.changesEmpty') }}</p>
      </div>
      <template #footer>
        <a-button class="app-btn-neutral" @click="drawerOpen = false">{{ t('audit.actions.close') }}</a-button>
      </template>
    </a-drawer>

    <!-- 导出确认弹窗（DESIGN.md · Batch export baseline）：确认后进入导入导出「下载任务」 -->
    <ConfirmDialog
      :visible="exportOpen"
      icon="info"
      :title="t('audit.exportNotice.title')"
      :description="[t('audit.exportNotice.line1'), t('audit.exportNotice.line2')]"
      :cancel-text="t('audit.exportNotice.cancel')"
      :ok-text="t('audit.exportNotice.confirm')"
      :ok-loading="exporting"
      :cancel-disabled="exporting"
      :dismissible="!exporting"
      @update:visible="exportOpen = $event"
      @confirm="confirmExport"
    />
  </main>
</template>

<style scoped>
/* 与标准列表页同构（DESIGN.md · Pattern 2 模块拆分）：页根为 Fill-1 画布，
   筛选面板与数据列表为两个独立白色业务面板（--app-surface），模块间距 16px */
.audit-page { display: flex; flex-direction: column; gap: 16px; min-width: 0; min-height: calc(100dvh - 88px); font-size: 14px; }

/* 筛选面板（2026-11-09 用户裁决）：字段名在上、控件在下，12px / 4px / 左对齐 / 200px；
   单元与操作组统一 16px 栅栏换行分布，查询/重置/筛选设置紧跟最后一个条件右侧且左对齐 */
.audit-filter-panel { display: flex; flex-wrap: wrap; align-items: flex-end; gap: var(--mt-ds-space-4); min-width: 0; padding: var(--mt-ds-space-4); border-radius: var(--mt-ds-control-radius); background: var(--app-surface); }
.audit-filter-field { display: grid; grid-template-columns: minmax(0, var(--mt-ds-filter-width)); align-items: start; justify-items: start; gap: var(--mt-ds-space-1); min-width: 0; }
.audit-filter-field .app-field-label { font-size: var(--mt-ds-font-caption); font-weight: var(--mt-ds-weight-body); line-height: var(--mt-ds-line-caption); text-align: left; padding: 0; white-space: nowrap; }
/* :deep() 穿透——Arco a-select/a-range-picker 根元素不携带父组件 scoped 属性，普通 scoped 宽度规则不命中 */
.audit-filter-panel :deep(.audit-filter) { width: var(--mt-ds-filter-width); max-width: 100%; }
.audit-filter-actions { display: flex; align-items: center; gap: var(--mt-ds-space-4); }
.audit-icon-button { display: inline-grid; width: 32px; height: 32px; padding: 0; place-items: center; }

/* 数据列表 */
.audit-list { flex: 1; min-width: 0; padding: 16px; border-radius: 2px; background: var(--app-surface); }

/* DESIGN.md · Pagination：右对齐「共 N 条 → 每页条数 → 页码 → 跳至」，控件表面走 global.css 共享 app-pagination 规则 */
.audit-pagination { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 8px; margin-top: 16px; color: var(--color-text-2); }
.pagination-total { margin-right: 8px; color: var(--color-text-3); font-size: 14px; line-height: 22px; }
.pagination-pages { display: flex; align-items: center; gap: 8px; margin-right: 8px; }
.pagination-jump-label, .pagination-total-pages { color: var(--color-text-3); font-size: 14px; line-height: 22px; }

/* DESIGN.md · Table：白底、无外框、无斑马纹、行间单线分隔（全局统一处理） */
.audit-page :deep(.arco-table) { border: 0; }
.audit-page :deep(.arco-table-container) { border: 0; }
.audit-page :deep(.arco-table-th) { height: 44px; padding: 0 12px; border-bottom: 1px solid var(--app-divider); color: var(--color-text-1); background: var(--app-table-header); font-size: var(--mt-ds-font-body); font-weight: var(--mt-ds-weight-body); line-height: var(--mt-ds-line-body); white-space: nowrap; text-align: left; }
.audit-page :deep(.arco-table-td) { height: 52px; padding: 8px 12px; border-bottom: 1px solid var(--app-divider); background: var(--app-surface); font-size: var(--mt-ds-font-body); font-weight: var(--mt-ds-weight-body); line-height: var(--mt-ds-line-body); white-space: nowrap; text-align: left; }
/* 单元格内层由 th/td 统一给 12px 内边距；Arco 内层 .arco-table-cell 默认再加 16px，叠加后把表头插入符挤出列宽（证书列表同一处理） */
.audit-page :deep(.arco-table-cell) { padding: 0; }
/* 列名过长时先省略列名，插入符不换行、不溢出到相邻列，保证 8 列的升降序图标位置一致 */
.audit-page :deep(.arco-table-th-title) { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.audit-page :deep(.arco-table-sorter) { flex: 0 0 auto; margin-left: 6px; }
.audit-page :deep(.arco-table-tr:hover .arco-table-td) { background: var(--color-fill-1); }

/* 操作摘要：单行省略，完整内容走悬浮提示与详情抽屉（列宽无固定值，吸收剩余空间） */
.audit-page :deep(.arco-table-td) .audit-summary { display: block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.audit-result { display: inline-flex; align-items: center; gap: 6px; }
.audit-result-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--color-text-4); }
.audit-result.is-success .audit-result-dot { background: rgb(var(--success-6)); }
.audit-result.is-failure { color: rgb(var(--danger-6)); }
.audit-result.is-failure .audit-result-dot { background: rgb(var(--danger-6)); }

/* 应用平台：语义色圆点 + 文案（颜色非唯一表达，圆点仅作辅助区分） */
.audit-platform { display: inline-flex; align-items: center; gap: 6px; }
.audit-platform-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--color-text-4); flex: none; }
.audit-platform-dot.is-opendata { background: rgb(var(--primary-6)); }
.audit-platform-dot.is-hmg { background: rgb(var(--arcoblue-6)); }
.audit-platform-dot.is-ecoc { background: rgb(var(--gold-6)); }

/* 变更明细徽标：行级只给数量，明细走详情抽屉 */
.audit-changes-badge { flex: none; }
.audit-changes-none { color: var(--color-text-4); }

.audit-detail-role { margin-left: 8px; }

/* 详情抽屉内容分组：白色卡片（灰画布由 global.css 的 .audit-drawer 规则提供） */
.audit-drawer-group { display: flex; flex-direction: column; gap: 12px; padding: 16px; border-radius: 2px; background: var(--app-surface); }

/* 变更明细（PRD §5.5）：每字段一行「字段名 + 修改前 → 修改后」；
   字段名置灰、新值主色，长值换行不截断，避免用户看不懂或读不全 */
.audit-changes-group { gap: 8px; }
.audit-changes-header { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 24px; }
.audit-changes-title { margin: 0; font-size: var(--mt-ds-font-body); font-weight: var(--mt-ds-weight-body); color: var(--color-text-1); }
/* 展开/收起：让 6～50 项的变更不把抽屉撑成流水账，默认只展示前 5 项 */
.audit-changes-toggle { flex: none; height: 24px; padding: 0 4px; }
.audit-changes-legend { margin: 0; font-size: var(--mt-ds-font-caption); line-height: var(--mt-ds-line-caption); color: var(--color-text-3); }
.audit-change-list { display: flex; flex-direction: column; margin: 0; padding: 0; border-top: 1px solid var(--app-divider); list-style: none; }
.audit-change-row { display: flex; gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--app-divider); font-size: var(--mt-ds-font-body); line-height: var(--mt-ds-line-body); }
.audit-change-field { flex: 0 0 104px; color: var(--color-text-3); }
/* 一行内先旧值后新值，允许换行：长邮箱 / 长备注不会被省略号吃掉 */
.audit-change-values { display: flex; flex: 1; flex-wrap: wrap; align-items: baseline; gap: 6px; min-width: 0; }
.audit-change-value { min-width: 0; overflow-wrap: anywhere; }
.audit-change-value.is-before { color: var(--color-text-3); }
.audit-change-value.is-after { color: var(--color-text-1); }
.audit-change-arrow { color: var(--color-text-4); }
.audit-changes-empty { margin: 0; font-size: var(--mt-ds-font-body); color: var(--color-text-3); }

@media (max-width: 900px) {
  .audit-pagination { justify-content: flex-start; }
  .pagination-total { width: 100%; margin-right: 0; }
}
/* 窄屏：每个筛选单元独占一行、控件占满可用宽度（DESIGN.md · Filter geometry）。 */
@media (max-width: 760px) {
  .audit-filter-panel { align-items: stretch; }
  .audit-filter-field { grid-template-columns: minmax(0, 1fr); width: 100%; }
  .audit-filter-panel :deep(.audit-filter) { width: 100%; }
}
</style>
