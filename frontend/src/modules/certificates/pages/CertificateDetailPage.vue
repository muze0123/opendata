<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Message } from '@arco-design/web-vue';
import { IconEye, IconDownload, IconFile, IconFilePdf } from '@arco-design/web-vue/es/icon';
import AppDetailHeader from '../../../design/components/AppDetailHeader.vue';
import AppStatusTag from '../../../design/components/AppStatusTag.vue';
import AttachmentPreview from '../../parts/components/AttachmentPreview.vue';
import { useTaskCenterStore } from '../../task-center/stores/taskCenter';
import { statusRole } from '../../../shared/status';
import { libraryRecords, libraryProjects, libraryTimeline, type LibraryEntry } from '../data/library';

const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const taskCenter = useTaskCenterStore();
const label = (key: string) => t(`certificateLibrary.${key}`);
const statusLabel = (code: string) => t(`certificateLibrary.statuses.${code}`);
const priorityRole = { urgent: 'danger', high: 'warning', medium: 'info', low: 'neutral' } as const;
type TagRole = 'neutral' | 'info' | 'success' | 'warning' | 'danger';
interface DetailField { key: string; label: string; value: string; role?: TagRole }

const current = computed(() => libraryRecords.value.find(row => row.id === route.params.id));
const selectedProject = computed(() => libraryProjects.find(project => project.id === current.value?.project));

const basicFields = computed<DetailField[]>(() => {
  const row = current.value;
  if (!row) return [];
  const fields: DetailField[] = [
    { key: 'project', label: label('taskNumber'), value: row.project || '—' },
  ];
  const project = selectedProject.value;
  if (project) {
    /* 2026-12-26 用户裁决：基础信息不含「截止时间」字段 */
    for (const key of ['name', 'brand', 'series', 'model', 'priority', 'owner', 'createdAt'] as const) {
      fields.push({
        key: `project-${key}`,
        label: t(`certificateLibrary.taskInfo.${key}`),
        value: key === 'priority' ? t(`certificateLibrary.priorities.${project.priority}`) : project[key] || '—',
        role: key === 'priority' ? priorityRole[project.priority] : undefined,
      });
    }
  }
  return fields;
});

/* HMG 证书详情参考（2026-12-03 截图裁决）：「基础信息」区块头右侧提供「查看任务详情」链接，
   跳转任务中心对应任务；台账仅持有任务编号，无真实任务映射时跳任务列表。 */
function goTaskDetail() {
  const project = selectedProject.value;
  if (project) void router.push({ name: 'task-detail', params: { taskId: project.id } });
  else void router.push({ name: 'tasks' });
}

/* ---------------------------------------- 证书文件预览 / 下载（与法规详情页一致） */
const previewedFile = ref<{ name: string; file?: File }>();
function previewFile(file: { name: string; file?: File }) {
  // 台账默认只有文件名（File 不可序列化），刷新后仅提示，不打开空预览
  if (!file.file || !(file.file instanceof Blob)) { Message.info(label('fileUnavailable')); return; }
  previewedFile.value = file;
}
function downloadFile(file: { name: string; file?: File }) {
  if (!file.file || !(file.file instanceof Blob)) { Message.info(label('fileUnavailable')); return; }
  const time = new Date().toLocaleString('sv-SE');
  taskCenter.addDownloadTask({ id: crypto.randomUUID(), module: 'certificate', fileStamp: time.replace(/\D/g, ''), operator: '—', time, status: 'success', fileUrl: URL.createObjectURL(file.file), fileName: file.name });
  taskCenter.open('download');
}
/** 标准文件图标：PDF 用 IconFilePdf，其余用通用 IconFile（与法规详情一致） */
function fileIconOf(name: string) { return name.toLowerCase().endsWith('.pdf') ? IconFilePdf : IconFile; }

/** 法规与证书：与基础信息一致的只读字段网格；每条法规一组，证书名称右侧补状态、有效期至右侧补证书文件。 */
const regulationGroups = computed(() => {
  const row = current.value;
  if (!row) return [];
  return row.entries.map((entry: LibraryEntry, index): DetailField[] => [
    { key: `regulation-${index}`, label: label('regulation'), value: entry.regulation || '—' },
    { key: `regulationName-${index}`, label: label('regulationName'), value: entry.regulationName || '—' },
    { key: `number-${index}`, label: label('number'), value: entry.number || '—' },
    { key: `name-${index}`, label: label('name'), value: entry.name || row.name || '—' },
    { key: `status-${index}`, label: label('certificateStatus'), value: statusLabel(row.status), role: statusRole(row.status, 'certificates') },
    { key: `issuer-${index}`, label: label('issuer'), value: entry.issuer || '—' },
    { key: `agency-${index}`, label: label('agency'), value: entry.agency || '—' },
    { key: `issued-${index}`, label: label('issued'), value: entry.issued || '—' },
    { key: `expires-${index}`, label: label('expires'), value: entry.expires || '—' },
    /* HMG 参考追加：关联技术资料 / 关联测试记录 / 关联报告（只读占位「—」） */
    { key: `technical-${index}`, label: label('technical'), value: entry.technical || '—' },
    { key: `testing-${index}`, label: label('testing'), value: entry.testing || '—' },
    { key: `report-${index}`, label: label('report'), value: entry.report || '—' },
  ]);
});

const timeline = computed(() => current.value ? libraryTimeline(current.value) : []);
function eventLabel(action: string) { return t(`certificateLibrary.events.${action}`); }
</script>

<template>
  <AttachmentPreview v-if="previewedFile" :attachment="previewedFile" @close="previewedFile = undefined" @download="downloadFile" />
  <main class="library-page">
    <AppDetailHeader :ancestor-to="'/data/certificates'" :ancestor-label="label('title')" :current-label="label('detailTitle')" />
    <template v-if="current">
      <section class="detail-block" :aria-label="label('base')">
        <header class="block-header">
          <h2>{{ label('base') }}</h2>
          <!-- HMG 参考：区块头右侧「查看任务详情」链接，跳任务中心对应任务 -->
          <a-button type="text" class="task-link" @click="goTaskDetail">{{ label('projectDetail') }}</a-button>
        </header>
        <dl class="app-detail-list certificate-facts">
          <div v-for="field in basicFields" :key="field.key" class="app-detail-row">
            <dt class="app-detail-label">{{ field.label }}</dt>
            <dd class="app-detail-value">
              <AppStatusTag v-if="field.role" :label="field.value" :role="field.role" />
              <template v-else>{{ field.value }}</template>
            </dd>
          </div>
        </dl>
      </section>

      <section class="detail-block" :aria-label="label('regulations')">
        <header class="block-header"><h2>{{ label('regulations') }}</h2></header>
        <a-empty v-if="!regulationGroups.length" :description="label('emptyRegulations')" />
        <template v-for="(group, groupIndex) in regulationGroups" :key="group[0]?.key ?? String(groupIndex)">
          <dl class="app-detail-list certificate-facts" :class="{ 'regulation-group': groupIndex > 0 }">
            <div v-for="field in group" :key="field.key" class="app-detail-row">
              <dt class="app-detail-label">{{ field.label }}</dt>
              <dd class="app-detail-value">
                <AppStatusTag v-if="field.role" :label="field.value" :role="field.role" />
                <template v-else>{{ field.value }}</template>
              </dd>
            </div>
            <div class="app-detail-row cert-file-row">
              <dt class="app-detail-label">{{ label('certificateFile') }}</dt>
              <dd class="app-detail-value">
                <span v-if="current.entries[groupIndex]?.file" class="file-actions">
                  <span class="file-name-unit">
                    <component :is="fileIconOf(current.entries[groupIndex]!.file!.name)" class="file-type-icon" aria-hidden="true" />
                    <span class="file-name-text">{{ current.entries[groupIndex]!.file!.name }}</span>
                  </span>
                  <a-tooltip :content="label('preview')"><button type="button" class="file-action-btn" :aria-label="`${label('preview')} ${current.entries[groupIndex]!.file!.name}`" @click="previewFile(current.entries[groupIndex]!.file!)"><IconEye /></button></a-tooltip>
                  <a-tooltip :content="label('download')"><button type="button" class="file-action-btn" :aria-label="`${label('download')} ${current.entries[groupIndex]!.file!.name}`" @click="downloadFile(current.entries[groupIndex]!.file!)"><IconDownload /></button></a-tooltip>
                </span>
                <template v-else>—</template>
              </dd>
            </div>
          </dl>
        </template>
      </section>

      <section class="detail-block" :aria-label="label('timeline')">
        <header class="block-header"><h2>{{ label('timeline') }}</h2></header>
        <a-empty v-if="!timeline.length" :description="label('noTimeline')" />
        <a-timeline v-else class="processing-timeline">
          <a-timeline-item v-for="event in timeline" :key="event.id">
            <div class="timeline-heading"><strong>{{ eventLabel(event.action) }}</strong><time>{{ event.time }}</time></div>
            <p>{{ t('certificateLibrary.eventDescription', { actor: event.actor, action: eventLabel(event.action), name: current.name }) }}</p>
            <p v-if="event.comment" class="event-comment">{{ t(`certificateLibrary.${event.action === 'reject' ? 'eventRejectOpinion' : event.action === 'withdraw' ? 'eventWithdrawOpinion' : 'eventOpinion'}`, { comment: event.comment }) }}</p>
          </a-timeline-item>
        </a-timeline>
      </section>
    </template>
    <a-empty v-else :description="label('notFound')" />
  </main>
</template>

<style scoped>
.library-page { display: grid; align-content: start; gap: var(--mt-ds-space-3); min-width: 0; }
.detail-block { min-width: 0; padding: var(--mt-ds-space-4); background: var(--app-surface); border-radius: var(--mt-ds-control-radius); }
/* 区块头（HMG 证书详情参考，2026-12-03 截图像素实测）：标题底 1px 分隔线（#E6E7EC），
   标题底→线 ≈ 12px（用 padding-bottom 8px 吸收文字行高余量）、线→内容 12px（margin-bottom）。
   与截图逻辑值 13/14px 对齐（此前 12/16px 偏松导致「没有分割线」的视觉误判）。 */
.block-header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: var(--mt-ds-space-3); margin-bottom: var(--mt-ds-space-3); padding-bottom: var(--mt-ds-space-2); border-bottom: 1px solid var(--app-divider); }
/* HMG 参考：右侧「查看任务详情」为主色文字按钮（仅基础信息区块） */
.task-link { color: var(--app-color-primary); font-size: var(--mt-ds-font-body); }
/* DESIGN.md · Title roles：区块标题 16px/600/24 */
h2 { margin: 0; font-size: var(--mt-ds-font-title); line-height: var(--mt-ds-line-title); font-weight: var(--mt-ds-weight-title); color: var(--color-text-1); }
.certificate-facts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--mt-ds-space-4); margin: 0; text-align: left; }
.certificate-facts .app-detail-row { display: flex; align-items: baseline; flex-wrap: wrap; gap: var(--mt-ds-space-2); min-width: 0; }
/* flex-wrap 与法规/零部件详情基准一致：长英文值在行内换行，不把标签挤变形 */
.certificate-facts dt { flex-shrink: 0; }
.certificate-facts dt, .certificate-facts dd { margin: 0; font-size: var(--mt-ds-font-body); font-weight: var(--mt-ds-weight-body); }
/* 多条法规时组间用细分隔线区分，与 12px 模块节奏一致 */
.certificate-facts.regulation-group { border-top: 1px solid var(--app-divider); padding-top: var(--mt-ds-space-4); }
/* 证书文件字段行：[主色类型图标] 文件名 [24px 预览/下载按钮]（HMG 证书详情参考，2026-12-03 用户裁决）。
   按钮为主色原生 button、hover Fill-2 底、tooltip + aria-label 带文件名；单元间距 8px、图标与文件名 4px */
.certificate-facts .cert-file-row { display: flex; align-items: center; gap: var(--mt-ds-space-2); }
.cert-file-row .app-detail-label { flex: none; }
.cert-file-row .app-detail-value { flex: 1; min-width: 0; white-space: normal; }
.file-actions { display: inline-flex; align-items: center; flex-wrap: wrap; min-width: 0; gap: var(--mt-ds-space-2); }
.file-name-unit { display: inline-flex; align-items: center; min-width: 0; gap: var(--mt-ds-space-1); color: var(--color-text-1); }
.file-type-icon { flex-shrink: 0; font-size: 16px; color: var(--app-color-primary); }
.file-name-text { overflow-wrap: anywhere; }
.file-action-btn { display: inline-grid; width: 24px; height: 24px; padding: 0; place-items: center; border: 0; border-radius: var(--mt-ds-control-radius); background: transparent; color: var(--app-color-primary); font-size: 14px; cursor: pointer; }
.file-action-btn:hover { background: var(--color-fill-2); }
.file-action-btn:focus-visible { outline: 2px solid var(--app-accent); outline-offset: 2px; }
.timeline-heading { display: flex; align-items: center; flex-wrap: wrap; gap: var(--mt-ds-space-4); }
.timeline-heading time { color: var(--color-text-3); }
.processing-timeline p { margin: var(--mt-ds-space-2) 0 0; line-height: var(--mt-ds-line-body); overflow-wrap: anywhere; }
.event-comment { color: var(--color-text-2); white-space: pre-wrap; }
.processing-timeline :deep(.arco-timeline-item:not(.arco-timeline-item-last)) { padding-bottom: var(--mt-ds-space-6); }
@media (max-width: 900px) { .certificate-facts { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 600px) { .certificate-facts { grid-template-columns: minmax(0, 1fr); } }
</style>
