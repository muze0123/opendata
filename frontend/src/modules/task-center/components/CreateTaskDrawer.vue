<script setup lang="ts">
/**
 * 新建任务填写业务字段，提交时自动解析当前平台/表单绑定。
 * 无生效流程则直接完成；流程解析失败保留输入并允许重试。
 */
import { computed, reactive, ref, watch } from 'vue';
import { Message, type FileItem } from '@arco-design/web-vue';
import { useI18n } from 'vue-i18n';
import { WorkflowError } from '../../workflow/api';
import { APP_CODES, createTaskFromDrawer, currentTaskUser, taskRecords, type TaskAppCode, type TaskPriority, type TaskRecord } from '../data/tasks';
import { useTaskLabels } from '../labels';
import ConfirmDialog from '../../../shared/components/ConfirmDialog.vue';

/** 任务名称按 Unicode 码点计，最长 200 字符（与后端 @Size(max=200)、DB varchar(200) 一致） */
const TASK_NAME_MAX = 200;
const COPY_SUFFIX = '（副本）';
function truncateByCodePoints(value: string, max: number) {
  return Array.from(value).slice(0, max).join('');
}

const visible = defineModel<boolean>('visible', { required: true });
const emit = defineEmits<{ created: [] }>();
const props = withDefaults(defineProps<{ copySource?: TaskRecord | null }>(), { copySource: null });
const { t, te } = useI18n({ useScope: 'global' });
const { appLabel } = useTaskLabels();

const targetAppOptions = computed(() => APP_CODES.map((code) => ({ value: code, label: appLabel(code) })));
const saving = ref(false);
const formRef = ref<{ validate: () => Promise<unknown>; scrollToField: (field: string) => void } | null>(null);
const form = reactive({
  taskName: '', targetApp: '' as TaskAppCode | '', taskDescription: '', priority: 'medium' as TaskPriority, deadline: '',
});
const initial = ref('');
const requestId = ref('');
const lastSubmission = ref('');
const dirty = computed(() => JSON.stringify({ ...form }) !== initial.value);
/** 脏表单关闭抽屉时的放弃确认（全站统一文案 designSystem.unsavedChanges）。 */
const discardVisible = ref(false);
function confirmDiscard() { discardVisible.value = false; visible.value = false; }

/** 附件：仅保留文件名与大小（mock 不落真实文件），上限 5 个、单文件 20MB */
const MAX_FILES = 5;
const MAX_FILE_SIZE = 20 * 1024 * 1024;
const ACCEPTED_EXTENSIONS = ['.doc', '.docx', '.xls', '.xlsx', '.pdf', '.png', '.jpg', '.jpeg'];
const fileItems = ref<FileItem[]>([]);

const rules = computed(() => ({
  taskName: [
    { required: true, message: t('taskCreate.nameRequired') },
    {
      validator: (value: unknown, callback: (error?: string) => void) => {
        if (Array.from(String(value ?? '').trim()).length > TASK_NAME_MAX) callback(t('taskCreate.nameTooLong'));
        else callback();
      },
    },
  ],
  targetApp: [
    { required: true, message: t('taskCreate.targetAppRequired') },
  ],
}));

/** 复制源的附件尺寸：FileItem 不携带 size，旁路记录供落库时回填 */
const copiedSizes = ref<Map<string, number>>(new Map());

function resetForm() {
  requestId.value = crypto.randomUUID();
  lastSubmission.value = '';
  const src = props.copySource;
  form.taskName = src
    ? `${truncateByCodePoints(src.name, TASK_NAME_MAX - Array.from(COPY_SUFFIX).length)}${COPY_SUFFIX}`
    : '';
  form.targetApp = src?.targetApp ?? '';
  form.taskDescription = src?.description ?? '';
  form.priority = src?.priority ?? 'medium';
  form.deadline = src?.deadline ?? '';
  copiedSizes.value = new Map();
  fileItems.value = (src?.attachments ?? []).map((item, index) => {
    const uid = `copy-${index}`;
    copiedSizes.value.set(uid, item.size);
    return { uid, name: item.name } as FileItem;
  });
  initial.value = JSON.stringify({ ...form });
}

watch(visible, (open) => { if (open) resetForm(); });

function onFilesChange(fileList: FileItem[]) {
  if (fileList.length > MAX_FILES) {
    Message.warning(t('taskCreate.tooManyFiles', { count: MAX_FILES }));
    return;
  }
  const accepted: FileItem[] = [];
  for (const file of fileList) {
    const name = file.file?.name ?? file.name ?? '';
    const size = file.file?.size ?? 0;
    const extension = name.slice(name.lastIndexOf('.')).toLowerCase();
    if (extension && !ACCEPTED_EXTENSIONS.includes(extension)) {
      Message.error(t('taskCreate.fileTypeUnsupported', { name }));
      continue;
    }
    if (size > MAX_FILE_SIZE) {
      Message.error(t('taskCreate.fileTooLarge', { name }));
      continue;
    }
    accepted.push(file);
  }
  fileItems.value = accepted;
}

function removeFile(uid: string | number) {
  fileItems.value = fileItems.value.filter((item) => item.uid !== uid);
}

async function confirmCreate() {
  if (saving.value) return;
  let errors: unknown = null;
  try {
    errors = await formRef.value?.validate();
  } catch (validationError) {
    errors = validationError;
  }
  const errorFields = errors && typeof errors === 'object' ? Object.keys(errors as Record<string, unknown>) : [];
  if (errorFields.length) {
    const firstField = errorFields[0];
    if (firstField) formRef.value?.scrollToField?.(firstField);
    return;
  }
  saving.value = true;
  try {
    const input = {
      taskName: form.taskName.trim(),
      targetApp: form.targetApp as TaskAppCode,
      ...(form.taskDescription.trim() ? { taskDescription: form.taskDescription.trim() } : {}),
      priority: form.priority,
      ...(form.deadline ? { deadline: form.deadline } : {}),
      ...(fileItems.value.length ? {
        attachments: fileItems.value.map((item) => ({
          name: item.file?.name ?? item.name ?? '',
          size: item.file?.size ?? copiedSizes.value.get(String(item.uid)) ?? 0,
        })),
      } : {}),
    };
    const fingerprint = JSON.stringify(input);
    if (lastSubmission.value !== fingerprint) requestId.value = crypto.randomUUID();
    lastSubmission.value = fingerprint;
    await createTaskFromDrawer({ ...input, requestId: requestId.value });
    Message.success(t('taskCreate.success', { user: currentTaskUser }));
    emit('created');
    visible.value = false;
  } catch (error) {
    const key = error instanceof WorkflowError ? `workflow.errors.${error.code}` : '';
    Message.error(key && te(key) ? t(key) : t('taskCreateResolve'));
  } finally {
    saving.value = false;
  }
}

function cancelCreate() {
  if (saving.value) return;
  if (dirty.value) { discardVisible.value = true; return; }
  visible.value = false;
}
</script>

<template>
  <a-drawer
    v-model:visible="visible"
    width="min(500px, 100vw)"
    unmount-on-close
    :mask-closable="!saving && !dirty"
    :header="true"
    :footer="true"
    class="task-create-drawer ledger-drawer"
  >
    <template #title>{{ t('taskCreate.title') }}</template>

    <a-form ref="formRef" :model="form" :rules="rules" layout="vertical" class="task-create-form">
      <!-- 区块A 基本信息（DESIGN.md · Drawer：业务抽屉按白卡分区块，画布 --mt-fill-1） -->
      <div class="task-drawer-group">
        <h2 class="task-section-heading">{{ t('taskCreate.sectionBasics') }}</h2>
        <a-form-item field="taskName" required>
          <template #label><span class="task-field-label app-field-label">{{ t('taskCreate.name') }}</span></template>
          <a-input
            v-model="form.taskName"
            :max-length="TASK_NAME_MAX"
            :placeholder="t('taskCreate.namePlaceholder')"
            :show-word-limit="true"
          />
        </a-form-item>

        <a-form-item field="targetApp" required>
          <template #label><span class="task-field-label app-field-label">{{ t('taskCreate.targetApp') }}</span></template>
          <a-select
            v-model="form.targetApp"
            class="task-target-app-select"
            :options="targetAppOptions"
            :placeholder="t('taskCreate.targetAppPlaceholder')"
          />
        </a-form-item>

        <a-form-item field="taskDescription">
          <template #label><span class="task-field-label app-field-label">{{ t('taskCreate.description') }}</span></template>
          <a-textarea
            v-model="form.taskDescription"
            :max-length="200"
            :placeholder="t('taskCreate.namePlaceholder')"
            :auto-size="{ minRows: 3, maxRows: 6 }"
            :show-word-limit="true"
          />
        </a-form-item>

        <a-form-item field="priority" required>
          <template #label><span class="task-field-label app-field-label">{{ t('taskCreate.priority') }}</span></template>
          <a-radio-group v-model="form.priority">
            <a-radio value="low">{{ t('tasks.priorities.low') }}</a-radio>
            <a-radio value="medium">{{ t('tasks.priorities.medium') }}</a-radio>
            <a-radio value="high">{{ t('tasks.priorities.high') }}</a-radio>
            <a-radio value="urgent">{{ t('tasks.priorities.urgent') }}</a-radio>
          </a-radio-group>
        </a-form-item>

        <a-form-item field="deadline">
          <template #label><span class="task-field-label app-field-label">{{ t('taskCreate.deadline') }}</span></template>
          <a-date-picker
            v-model="form.deadline"
            value-format="YYYY-MM-DD"
            :placeholder="t('taskCreate.deadlinePlaceholder')"
            class="task-deadline-picker"
          />
        </a-form-item>

        <a-form-item field="attachments">
          <template #label><span class="task-field-label app-field-label">{{ t('taskCreate.attachments') }}</span></template>
          <div class="task-upload">
            <a-upload
              draggable
              :auto-upload="false"
              :limit="MAX_FILES"
              :file-list="fileItems"
              :show-file-list="false"
              :show-upload-button="true"
              accept=".doc,.docx,.xls,.xlsx,.pdf,.png,.jpg,.jpeg"
              @change="onFilesChange"
            >
              <template #upload-button>
                <div class="task-upload-area">
                  <span class="task-upload-plus" aria-hidden="true">+</span>
                  <p class="task-upload-hint">{{ t('taskCreate.uploadHint') }}</p>
                  <p class="task-upload-meta">{{ t('taskCreate.uploadMeta') }}</p>
                </div>
              </template>
            </a-upload>
            <!-- 已传文件行：名称 + 删除（mock 不保存真实文件） -->
            <ul v-if="fileItems.length" class="task-file-list">
              <li v-for="file in fileItems" :key="file.uid" class="task-file-row">
                <span class="task-file-name" :title="file.file?.name ?? file.name">{{ file.file?.name ?? file.name }}</span>
                <button class="task-file-remove" type="button" :aria-label="t('taskCreate.removeFile')" @click="removeFile(file.uid)">×</button>
              </li>
            </ul>
          </div>
        </a-form-item>
      </div>

    </a-form>

    <template #footer>
      <div class="task-create-footer">
        <a-button class="app-btn-neutral" :disabled="saving" @click="cancelCreate">{{ t('taskCreate.cancel') }}</a-button>
        <a-button type="primary" :loading="saving" @click="confirmCreate">{{ t('taskCreate.confirm') }}</a-button>
      </div>
    </template>
    <ConfirmDialog
      :visible="discardVisible"
      :title="t('designSystem.unsavedChanges')"
      @update:visible="discardVisible = $event"
      @confirm="confirmDiscard"
    />
  </a-drawer>
</template>

<style scoped>
/* 抽屉画布统一灰底、头尾白底（DESIGN.md · Drawer，表面样式复用 global.css .ledger-drawer） */
.task-field-label { color: var(--color-text-1); }

/* 业务抽屉分区块：白卡 + 2px 圆角，区块间 16px（由 ledger-drawer body 的 gap 提供） */
.task-create-form { display: flex; flex-direction: column; gap: 16px; }
.task-create-form :deep(.arco-form-item) { margin-bottom: 0; }
.task-drawer-group { display: flex; flex-direction: column; gap: 16px; padding: 16px; border-radius: 2px; background: var(--app-surface); }
.task-section-heading { margin: 0; color: var(--color-text-1); font-size: 16px; font-weight: 600; line-height: 24px; }
/* 截止时间日期选择器、目标应用下拉：随表单拉伸整宽，与名称/描述等控件对齐 */
.task-drawer-group :deep(.task-deadline-picker),
.task-drawer-group :deep(.task-target-app-select) { width: 100%; }

/* 上传虚线区 + 已传文件行 */
.task-upload { display: flex; flex-direction: column; gap: 8px; width: 100%; }
.task-upload :deep(.arco-upload) { width: 100%; }
.task-upload-area { display: flex; flex-direction: column; align-items: center; gap: 4px; width: 100%; padding: 20px 16px; border: 1px dashed var(--app-control-border); border-radius: 4px; background: var(--app-surface); color: var(--color-text-3); cursor: pointer; }
.task-upload-area:hover { border-color: var(--app-accent); color: var(--app-accent); }
.task-upload-plus { font-size: 20px; line-height: 24px; }
.task-upload-hint { margin: 0; color: var(--color-text-2); font-size: 14px; line-height: 22px; }
.task-upload-meta { margin: 0; color: var(--color-text-3); font-size: 12px; line-height: 20px; }
.task-upload :deep(.arco-upload-tip) { display: none; }

.task-file-list { display: flex; flex-direction: column; gap: 4px; margin: 0; padding: 0; list-style: none; }
.task-file-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 36px; padding: 0 12px; border-radius: 2px; background: var(--color-fill-1); }
.task-file-name { overflow: hidden; color: var(--color-text-1); font-size: 14px; line-height: 22px; text-overflow: ellipsis; white-space: nowrap; }
.task-file-remove { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 24px; height: 24px; padding: 0; border: 0; border-radius: 2px; color: var(--color-text-3); background: transparent; cursor: pointer; font-size: 16px; }
.task-file-remove:hover { color: rgb(var(--danger-6)); background: var(--color-fill-2); }

/* 缩略流程预览：节点卡片（头部=节点名浅蓝底，主体=审批人说明白底），
   审核节点橙色头部 + 橙色描边强调；节点间竖向连接线；底部「编辑流程配置」整宽入口 */
.task-flow { display: flex; flex-direction: column; gap: 12px; width: 100%; margin-top: 4px; }
.task-flow-nodes { display: flex; flex-direction: column; width: 100%; max-width: 440px; margin: 0 auto; }
.task-flow-node { overflow: hidden; border: 1px solid var(--color-primary-light-2); border-radius: 4px; background: var(--app-surface); }
.task-flow-node.is-review { border: 2px solid rgb(var(--warning-6)); }
.task-flow-header { margin: 0; padding: 6px 12px; background: var(--color-primary-light-1); color: var(--color-text-1); font-size: 14px; font-weight: 600; line-height: 22px; }
.task-flow-node.is-review .task-flow-header { background: rgb(var(--warning-6)); color: var(--app-on-accent); }
.task-flow-detail { margin: 0; padding: 8px 12px; background: var(--app-surface); color: var(--color-text-1); font-size: 14px; line-height: 22px; }
.task-flow-connector { flex: none; width: 2px; height: 16px; margin: 0 auto; background: var(--color-primary-light-2); }
.task-flow-edit { display: flex; align-items: center; justify-content: center; gap: 6px; width: 100%; min-height: 40px; margin-top: 4px; padding: 0 12px; border: 0; border-radius: 2px; color: var(--color-text-2); background: var(--color-fill-1); cursor: pointer; font: inherit; font-size: 14px; line-height: 22px; }
.task-flow-edit:hover { color: var(--app-accent); background: var(--color-fill-2); }

.task-create-footer { display: flex; align-items: center; justify-content: flex-end; gap: 8px; }
.task-orchestration-item :deep(.arco-form-item-content) { flex-direction: column; align-items: stretch; }
</style>
