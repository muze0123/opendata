<script setup lang="ts">
import { computed, ref, reactive, watch, onBeforeUnmount } from "vue";
import { useI18n } from "vue-i18n";
import {
  useRoute,
  useRouter,
  onBeforeRouteLeave,
  onBeforeRouteUpdate,
} from "vue-router";
import { Message } from "@arco-design/web-vue";
import AppDetailHeader from "../../../design/components/AppDetailHeader.vue";
import ConfirmDialog from "../../../shared/components/ConfirmDialog.vue";
import {
  IconPlus,
  IconUndo,
  IconRedo,
  IconSettings,
  IconSearch,
  IconRefresh,
  IconFilter,
  IconLeft,
  IconRight,
} from "@arco-design/web-vue/es/icon";
import FlowCanvas from "../components/FlowCanvas.vue";
import BusinessBindingFields from "../components/BusinessBindingFields.vue";
import NodeConfig from "../components/NodeConfig.vue";
import ConditionEditor from "../components/ConditionEditor.vue";
import ColumnSettingsPopover from "../../../shared/components/ColumnSettingsPopover.vue";
import { freezeEdgeColumns } from "../../../shared/tableColumns";
import { api, WorkflowError } from "../api";
import {
  newNode,
  type Bootstrap,
  type Definition,
  type WorkflowNode,
  type NodeKind,
  type Branch,
} from "../data/model";
import { nodeLabel, typeLabel } from "../labels";
import { useUserStore } from "../../user-management/stores/users";
import { roles } from "../../user-management/data/users";
const { t, locale } = useI18n();
const route = useRoute(),
  router = useRouter(),
  users = useUserStore();
const base = "/settings/workflow";
const data = ref<Bootstrap>({
  definitions: [],
  platforms: [],
  dictionaries: {},
});
const loading = ref(false),
  busy = ref(false),
  loadError = ref("");
const mode = computed(() => String(route.params.mode ?? "list"));
const readOnly = computed(
  () => mode.value === "detail" || (!!draft.value?.enabled && !draft.value?.builtin),
);
const draft = ref<Definition>();
const conditionFields = computed(() => {
  const registered = data.value.platforms.find(platform => platform.code === draft.value?.platformCode)?.forms.find(form => form.code === draft.value?.formCode)?.fields;
  return mode.value === 'detail' ? draft.value?.formFields ?? registered ?? [] : registered ?? draft.value?.formFields ?? [];
});
const baseline = ref("");
const dirty = computed(
  () => !!draft.value && JSON.stringify(draft.value) !== baseline.value,
);
const missing = computed(() => !!route.params.id && !draft.value);
const history = ref<string[]>([]),
  historyIndex = ref(-1);
const filters = reactive({
  platformCode: String(route.query.platformCode ?? ""),
  formCode: String(route.query.formCode ?? ""),
  name: String(route.query.name ?? ""),
  type: String(route.query.type ?? ""),
  status: String(route.query.status ?? ""),
});
const current = ref(1),
  size = ref(20),
  settings = ref(false);
const columnState = ref<
  { key: string; visible: boolean; disabled?: boolean }[]
>(
  ["name", "type", "platformCode", "formCode", "description", "enabled"].map((key) => ({
    key,
    visible: true,
    disabled: key === "name",
  })),
);
const columnItems = computed(() =>
  columnState.value.map((c) => ({ ...c, label: t(`workflow.${c.key}`) })),
);
const columns = computed(() => freezeEdgeColumns([
  ...columnItems.value
    .filter((c) => c.visible)
    .map((c) => ({
      title: c.label,
      dataIndex: c.key,
      slotName: c.key,
      width:
        c.key === "name"
          ? 240
          : c.key === "enabled"
            ? 120
            : ["platformCode", "formCode"].includes(c.key)
              ? 180
              : c.key === "type"
              ? 160
              : undefined,
      ellipsis: true,
      tooltip: true,
    })),
  {
    title: t("workflow.operations"),
    dataIndex: "operations",
    slotName: "operations",
    width: 200,
  },
]));
const filterSettings = ref(false);
const filterState = ref(
  ["name", "platformCode", "formCode", "type", "status"].map((key) => ({ key, visible: key !== "formCode" })),
);
const filterItems = computed(() =>
  filterState.value.map((item) => ({
    ...item,
    label: t(`workflow.${item.key === "status" ? "enabled" : item.key}`),
  })),
);
const totalPages = computed(() =>
  Math.max(1, Math.ceil(records.value.length / size.value)),
);
const jumpPage = ref(1);
const pageNumbers = computed(() => {
  const first = Math.max(1, Math.min(current.value - 2, totalPages.value - 4));
  return Array.from(
    { length: Math.min(5, totalPages.value) },
    (_, i) => first + i,
  );
});
function setPage(page: number) {
  current.value = Math.max(1, Math.min(totalPages.value, page));
  jumpPage.value = current.value;
  void router.replace({ query: { ...route.query, page: current.value } });
}
watch(size, () => setPage(1));

const records = computed(() =>
  data.value.definitions.filter(
    (d) =>
      d.name
        .toLowerCase()
        .includes(String(route.query.name ?? "").toLowerCase()) &&
      (!route.query.platformCode || d.platformCode === route.query.platformCode) &&
      (!route.query.formCode || d.formCode === route.query.formCode) &&
      (!route.query.type || d.type === route.query.type) &&
      (!route.query.status || String(d.enabled) === route.query.status),
  ),
);
const visible = computed(() =>
  records.value.slice(
    (current.value - 1) * size.value,
    current.value * size.value,
  ),
);
watch(totalPages, () => {
  if (current.value > totalPages.value) setPage(totalPages.value);
});
const createOpen = ref(false),
  createForm = reactive({
    name: "",
    type: "" as "" | "normal" | "project",
    description: "",
    platformCode: "",
    formCode: "",
  }),
  submitted = ref(false);
const nameInput = ref<{ focus: () => void }>();
const selected = ref<WorkflowNode>(),
  selectedOriginal = ref<WorkflowNode>(),
  selectedBranch = ref<Branch>(),
  branchOriginal = ref<Branch>(),
  branchParent = ref<WorkflowNode>();
const overlayDirty = computed(() =>
  selected.value
    ? JSON.stringify(selected.value) !== JSON.stringify(selectedOriginal.value)
    : selectedBranch.value
      ? JSON.stringify(selectedBranch.value) !==
        JSON.stringify(branchOriginal.value)
      : false,
);
function report(e: unknown) {
  const code = e instanceof WorkflowError ? e.code : "server";
  Message.error(t(`workflow.errors.${code}`));
}
async function load() {
  loading.value = true;
  loadError.value = "";
  try {
    data.value = await api<Bootstrap>("bootstrap");
  } catch (e) {
    loadError.value = e instanceof WorkflowError ? e.code : "server";
    report(e);
  } finally {
    loading.value = false;
  }
}
function init() {
  const item = data.value.definitions.find((v) => v.id === route.params.id);
  draft.value = item ? clone(item) : undefined;
  baseline.value = JSON.stringify(draft.value);
  history.value = draft.value ? [baseline.value] : [];
  historyIndex.value = history.value.length - 1;
}
watch(
  () => route.fullPath,
  () => {
    filters.platformCode = String(route.query.platformCode ?? "");
    filters.formCode = String(route.query.formCode ?? "");
    filters.name = String(route.query.name ?? "");
    filters.type = String(route.query.type ?? "");
    filters.status = String(route.query.status ?? "");
    current.value = Number(route.query.page ?? 1);
    init();
  },
);
void load().then(init);
function checkpoint() {
  if (!draft.value) return;
  const snapshot = JSON.stringify(draft.value);
  if (history.value[historyIndex.value] === snapshot) return;
  history.value = history.value.slice(0, historyIndex.value + 1);
  history.value.push(snapshot);
  historyIndex.value++;
}
function undo(delta: number) {
  const i = historyIndex.value + delta;
  if (i < 0 || i >= history.value.length) return;
  historyIndex.value = i;
  draft.value = JSON.parse(history.value[i]);
}
function search(reset = false) {
  if (reset) Object.assign(filters, { name: "", platformCode: "", formCode: "", type: "", status: "" });
  void router.replace({ path: base, query: { ...filters, page: 1 } });
}
async function create() {
  submitted.value = true;
  if (!createForm.name.trim() || !createForm.type || !createForm.platformCode || !createForm.formCode) {
    nameInput.value?.focus();
    return;
  }
  busy.value = true;
  try {
    const d = await api<Definition>("definitions", "POST", createForm);
    data.value.definitions.push(d);
    createOpen.value = false;
    void router.push(`${base}/${d.id}/edit`);
  } catch (e) {
    report(e);
  } finally {
    busy.value = false;
  }
}
async function save() {
  if (!draft.value) return;
  busy.value = true;
  try {
    const d = await api<Definition>(
      `definitions/${draft.value.id}`,
      "PUT",
      draft.value,
    );
    data.value.definitions = data.value.definitions.map((v) =>
      v.id === d.id ? d : v,
    );
    draft.value = clone(d);
    baseline.value = JSON.stringify(d);
    checkpoint();
    Message.success(t("workflow.saved"));
  } catch (e) {
    report(e);
  } finally {
    busy.value = false;
  }
}
async function toggle(d: Definition, value: unknown) {
  busy.value = true;
  try {
    const updated = await api<Definition>(`definitions/${d.id}/status`, "PUT", {
      enabled: value,
      revision: d.revision,
    });
    Object.assign(d, updated);
    Message.success(t("workflow.saved"));
  } catch (e) {
    report(e);
  } finally {
    busy.value = false;
  }
}
/* 统一的二次确认弹窗：三处场景（删除流程 / 放弃修改 / 删除模板）共用一个
   ConfirmDialog 实例，保持与全站提示、问号确认弹窗同一规格。 */
interface PendingConfirm {
  title: string;
  /** 可选副标题：放弃修改类确认已统一为单行标题（designSystem.unsavedChanges），删除类仍带描述。 */
  description?: string;
  okText: string;
  cancelText: string;
  /** 返回 false 时保留弹窗并允许重试（对应原 Modal.confirm 的 onBeforeOk）。 */
  beforeOk?: () => Promise<boolean> | boolean;
  resolve: (value: boolean) => void;
}
const pendingConfirm = ref<PendingConfirm>();
const confirmBusy = ref(false);

function askConfirm(config: Omit<PendingConfirm, "resolve">): Promise<boolean> {
  return new Promise((resolve) => {
    pendingConfirm.value = { ...config, resolve };
  });
}
function settleConfirm(value: boolean) {
  const current = pendingConfirm.value;
  pendingConfirm.value = undefined;
  current?.resolve(value);
}
async function onConfirmOk() {
  const current = pendingConfirm.value;
  if (!current || confirmBusy.value) return;
  confirmBusy.value = true;
  try {
    if (!current.beforeOk || (await current.beforeOk())) settleConfirm(true);
  } finally {
    confirmBusy.value = false;
  }
}
function onConfirmVisible(value: boolean) {
  if (!value) settleConfirm(false);
}

function remove(d: Definition) {
  askConfirm({
    title: t("workflow.flowDeleteTitle", { name: d.name }),
    description: t("workflow.flowDeleteWarning"),
    okText: t("workflow.delete"),
    cancelText: t("workflow.cancel"),
    beforeOk: async () => {
      try {
        await api(`definitions/${d.id}`, "DELETE");
        await load();
        return true;
      } catch (e) {
        report(e);
        return false;
      }
    },
  });
}
function add(nodes: WorkflowNode[], index: number, kind: NodeKind) {
  if (readOnly.value || draft.value?.builtin) return;
  nodes.splice(index, 0, newNode(kind, draft.value!.type));
  checkpoint();
}
function select(node: WorkflowNode) {
  if (["condition", "parallel"].includes(node.kind)) return;
  selectedOriginal.value = node;
  selected.value = clone(node);
}
function branch(branch: Branch, node: WorkflowNode) {
  branchOriginal.value = branch;
  selectedBranch.value = clone(branch);
  branchParent.value = node;
}
async function closeConfig() {
  if (overlayDirty.value && !(await confirmDiscard())) return;
  selected.value = undefined;
  selectedBranch.value = undefined;
}
function saveConfig() {
  if (selected.value && selectedOriginal.value)
    Object.assign(selectedOriginal.value, clone(selected.value));
  if (selectedBranch.value && branchOriginal.value) {
    const old = branchOriginal.value.priority,
      other = branchParent.value?.branches?.find(
        (v) =>
          !v.fallback &&
          v.id !== branchOriginal.value!.id &&
          v.priority === selectedBranch.value!.priority,
      );
    if (other) other.priority = old;
    Object.assign(branchOriginal.value, clone(selectedBranch.value));
  }
  selected.value = undefined;
  selectedBranch.value = undefined;
  checkpoint();
}
function confirmDiscard() {
  return askConfirm({
    title: t("designSystem.unsavedChanges"),
    okText: t("workflow.leave"),
    cancelText: t("workflow.stay"),
  });
}
async function canLeave() {
  return !(dirty.value || overlayDirty.value) || (await confirmDiscard());
}
onBeforeRouteLeave(canLeave);
onBeforeRouteUpdate(async (to, from) =>
  to.params.id === from.params.id && to.params.mode === from.params.mode
    ? true
    : canLeave(),
);
const beforeUnload = (e: BeforeUnloadEvent) => {
  if (dirty.value || overlayDirty.value) {
    e.preventDefault();
    e.returnValue = "";
  }
};
window.addEventListener("beforeunload", beforeUnload);
onBeforeUnmount(() => window.removeEventListener("beforeunload", beforeUnload));
const actorOptions = computed(() => [
  { id: "u-admin", name: t("workflow.currentActor") },
  ...users.users
    .filter((u) => u.enabled)
    .map((u) => ({ id: u.id, name: u.name })),
]);
function catalogName(item: { name: string; nameEn?: string }) { return locale.value === 'en-US' ? item.nameEn || item.name : item.name; }
function platformName(code?: string) { const platform = data.value.platforms.find(item => item.code === code); return platform ? catalogName(platform) : code || t('workflow.bindingPending'); }
function formName(platformCode?: string, code?: string) { const form = data.value.platforms.find(item => item.code === platformCode)?.forms.find(item => item.code === code); return form ? catalogName(form) : code || t('workflow.bindingPending'); }
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value));
</script>
<template>
  <div class="workflow-page">
    <a-spin :loading="loading" style="width: 100%"
      ><template v-if="mode === 'list'"
        ><form class="filters panel" @submit.prevent="search()">
            <div
              v-for="item in filterState.filter((v) => v.visible)"
              :key="item.key"
              class="filter-field"
            >
              <label
                class="app-field-label"
                :for="`workflow-filter-${item.key}`"
                >{{
                  t(`workflow.${item.key === "status" ? "enabled" : item.key}`)
                }}</label
              >
              <a-input
                v-if="item.key === 'name'"
                id="workflow-filter-name"
                v-model="filters.name"
                class="app-filter-control"
                :aria-label="t('workflow.name')"
                :max-length="50"
                allow-clear
                :placeholder="t('workflow.input')"
              />
              <a-select v-else-if="item.key === 'platformCode'" v-model="filters.platformCode" class="app-filter-control" allow-search :aria-label="t('workflow.platformCode')" @change="filters.formCode = ''">
                <a-option value="">{{ t('workflow.every') }}</a-option><a-option v-for="platform in data.platforms" :key="platform.code" :value="platform.code">{{ catalogName(platform) }}</a-option>
              </a-select>
              <a-select v-else-if="item.key === 'formCode'" v-model="filters.formCode" class="app-filter-control" allow-search :disabled="!filters.platformCode" :aria-label="t('workflow.formCode')">
                <a-option value="">{{ t('workflow.every') }}</a-option><a-option v-for="form in data.platforms.find(platform => platform.code === filters.platformCode)?.forms ?? []" :key="form.code" :value="form.code">{{ catalogName(form) }}</a-option>
              </a-select>
              <a-select
                v-else-if="item.key === 'type'"
                id="workflow-filter-type"
                v-model="filters.type"
                class="app-filter-control"
                :aria-label="t('workflow.type')"
                ><a-option value="">{{ t("workflow.every") }}</a-option
                ><a-option value="normal">{{ typeLabel(t, "normal") }}</a-option
                ><a-option value="project">{{
                  typeLabel(t, "project")
                }}</a-option></a-select
              >
              <a-select
                v-else
                id="workflow-filter-status"
                v-model="filters.status"
                class="app-filter-control"
                :aria-label="t('workflow.enabled')"
                ><a-option value="">{{ t("workflow.every") }}</a-option
                ><a-option value="true">{{ t("workflow.on") }}</a-option
                ><a-option value="false">{{
                  t("workflow.off")
                }}</a-option></a-select
              >
            </div>
            <a-button type="primary" html-type="submit"
              ><template #icon><IconSearch /></template
              >{{ t("workflow.search") }}</a-button
            >
            <a-button class="app-btn-neutral" @click="search(true)"
              ><template #icon><IconRefresh /></template
              >{{ t("workflow.reset") }}</a-button
            >
            <ColumnSettingsPopover
              v-model:visible="filterSettings"
              :items="filterItems"
              :default-items="
                ['name', 'platformCode', 'formCode', 'type', 'status'].map((key) => ({
                  key,
                  visible: key !== 'formCode',
                  label: t(`workflow.${key === 'status' ? 'enabled' : key}`),
                }))
              "
              :title="t('workflow.filterSettings')"
              :list-aria-label="t('workflow.filterSettings')"
              :show-label="t('workflow.show')"
              :restore-label="t('workflow.restore')"
              @change="filterState = $event"
                ><a-tooltip :content="t('workflow.filterSettings')"
                ><a-button
                  class="app-btn-neutral settings-trigger"
                  :aria-label="t('workflow.filterSettings')"
                  ><IconFilter /></a-button></a-tooltip
              ></ColumnSettingsPopover>
          </form>
          <section class="panel">
            <div class="toolbar">
              <a-button
                type="primary"
                @click="
                  createForm.name = '';
                  createForm.type = '';
                  createForm.description = '';
                  createForm.platformCode = '';
                  createForm.formCode = '';
                  submitted = false;
                  createOpen = true;
                "
                ><IconPlus />{{ t("workflow.create") }}</a-button
              ><ColumnSettingsPopover
                  v-model:visible="settings"
                  :items="columnItems"
                  :default-items="
                    ['name', 'type', 'platformCode', 'formCode', 'description', 'enabled'].map((key) => ({
                      key,
                      label: t(`workflow.${key}`),
                      visible: true,
                      disabled: key === 'name',
                    }))
                  "
                  :title="t('workflow.columns')"
                  :list-aria-label="t('workflow.columns')"
                  :show-label="t('workflow.show')"
                  :restore-label="t('workflow.restore')"
                  @change="columnState = $event"
                  ><a-button
                    class="app-btn-neutral settings-trigger"
                    :title="t('workflow.columns')"
                    :aria-label="t('workflow.columns')"
                    ><IconSettings /></a-button></ColumnSettingsPopover

                >
            </div>
            <a-table
              :data="visible"
              :columns="columns"
              :pagination="false"
              :bordered="false"
              size="large"
              :scroll="{ x: 1280 }"
              row-key="id"
              ><template #name="{ record }"
                ><router-link
                  class="record-name"
                  :to="{
                    path: `${base}/${record.id}/detail`,
                    query: route.query,
                  }"
                  >{{ record.name }}</router-link
                >
                <a-tag v-if="record.builtin" size="small">{{
                  t("workflow.builtin")
                }}</a-tag></template
              ><template #platformCode="{ record }">{{ platformName(record.platformCode) }}</template
              ><template #formCode="{ record }">{{ formName(record.platformCode, record.formCode) }}</template
              ><template #description="{ record }">{{
                record.builtin ? t("workflow.lockedHelp") : record.description
              }}</template
              ><template #type="{ record }">{{
                typeLabel(t, record.type)
              }}</template
              ><template #enabled="{ record }"
                ><a-switch
                  :model-value="record.enabled"
                  :disabled="busy"
                  :aria-label="t('workflow.enabled')"
                  @change="toggle(record, $event)" /></template
              ><template #operations="{ record }"
                ><div class="workflow-row-actions"
                  ><a-link
                    @click="
                      router.push({
                        path: `${base}/${record.id}/detail`,
                        query: route.query,
                      })
                    "
                    >{{ t("workflow.detail") }}</a-link
                  ><template v-if="!record.enabled && !record.builtin"
                    ><a-link
                      @click="
                        router.push({
                          path: `${base}/${record.id}/edit`,
                          query: route.query,
                        })
                      "
                      >{{ t("workflow.edit") }}</a-link
                    ><a-link v-if="!record.builtin" status="danger" @click="remove(record)">{{ t('workflow.delete') }}</a-link>
                  </template></div
                ></template
              ><template #empty
                ><div v-if="loadError" class="workflow-load-error"><p>{{ t(`workflow.errors.${loadError}`) }}</p><a-button @click="load">{{ t('workflow.retry') }}</a-button></div><a-empty v-else
                  :description="
                    records.length ? t('workflow.empty') : t('workflow.noMatch')
                  " /></template
            ></a-table>
            <nav
              class="workflow-pagination app-pagination"
              :aria-label="t('workflow.pagination')"
            >
              <span>{{ t("workflow.total", { count: records.length }) }}</span>
              <div class="pagination-pages">
                <a-select
                  v-model="size"
                  class="app-page-size"
                  :aria-label="t('workflow.pageSize')"
                  ><a-option
                    v-for="value in [10, 20, 50, 100, 500]"
                    :key="value"
                    :value="value"
                    >{{ t("workflow.perPage", { count: value }) }}</a-option
                  ></a-select
                ><button
                  class="pagination-arrow"
                  :disabled="current === 1"
                  :aria-label="t('workflow.previous')"
                  @click="setPage(current - 1)"
                >
                  <IconLeft /></button
                ><button
                  v-for="number in pageNumbers"
                  :key="number"
                  class="pagination-number"
                  :class="{ active: current === number }"
                  :aria-current="current === number ? 'page' : undefined"
                  @click="setPage(number)"
                >
                  {{ number }}</button
                ><button
                  class="pagination-arrow"
                  :disabled="current === totalPages"
                  :aria-label="t('workflow.nextPage')"
                  @click="setPage(current + 1)"
                >
                  <IconRight />
                </button>
              </div>
              <span>{{ t("workflow.jump") }}</span
              ><a-input-number
                v-model="jumpPage"
                class="app-page-jump"
                :aria-label="t('workflow.jump')"
                :min="1"
                :max="totalPages"
                hide-button
                @press-enter="setPage(jumpPage)"
              /><span>{{
                t("workflow.totalPages", { count: totalPages })
              }}</span>
            </nav>
          </section></template
      ><template v-else
        ><AppDetailHeader class="workflow-detail-header" :ancestor-back="() => router.push({ path: base, query: route.query })" :ancestor-label="t('workflow.title')" :current-label="readOnly ? t('workflow.detailPage') : t('workflow.editPage')">
          <template v-if="!readOnly && !missing" #actions>
            <a-tooltip :content="t('workflow.undo')"><a-button class="app-btn-neutral" :disabled="historyIndex <= 0" :aria-label="t('workflow.undo')" @click="undo(-1)"><IconUndo /></a-button></a-tooltip>
            <a-tooltip :content="t('workflow.redo')"><a-button class="app-btn-neutral" :disabled="historyIndex >= history.length - 1" :aria-label="t('workflow.redo')" @click="undo(1)"><IconRedo /></a-button></a-tooltip>
            <a-button class="workflow-close" @click="router.push({ path: base, query: route.query })">{{ t('workflow.close') }}</a-button>
            <a-button type="primary" :loading="busy" @click="save">{{ t('workflow.save') }}</a-button>
          </template>
        </AppDetailHeader>
        <a-result
          v-if="missing"
          status="404"
          :title="t('workflow.missing')" /><template v-else-if="draft"
          ><section class="panel canvas-panel">
            <h2 v-if="readOnly">{{ t('workflow.canvas') }}</h2>
            <div class="canvas" :aria-label="t('workflow.canvas')">
              <FlowCanvas
                :nodes="draft.nodes"
                :assignee-labels="Object.fromEntries([...roles, ...actorOptions].map(person => [person.id, person.name]))"
                :readonly="readOnly"
                :locked="!!draft.builtin"
                root
                @add="add"
                @select="select"
                @branch="branch"
                @change="checkpoint"
              />
            </div></section></template></template
    ></a-spin>
    <a-modal
      v-model:visible="createOpen"
      :width="'min(560px, calc(100vw - 32px))'"
      :title="t('workflow.create')"
      :mask-closable="false"
      :ok-text="t('workflow.next')"
      :cancel-text="t('workflow.cancel')"
      :on-before-ok="
        async () => {
          await create();
          return !createOpen;
        }
      "
      :ok-loading="busy"
      ><a-form :model="createForm" layout="vertical">
        <a-form-item required
          :validate-status="
            submitted && !createForm.name.trim() ? 'error' : undefined
          "
          :help="
            submitted && !createForm.name.trim() ? t('common.requiredInput', { field: t('workflow.name') }) : ''
          "
          ><template #label
            ><span class="app-field-label">{{
              t("workflow.name")
            }}</span></template
          ><a-input
            :aria-label="t('workflow.name')"
            ref="nameInput"
            v-model="createForm.name"
            :max-length="50"
            show-word-limit
            :placeholder="t('workflow.input')" /></a-form-item
        ><a-form-item required
          :validate-status="submitted && !createForm.type ? 'error' : undefined"
          :help="submitted && !createForm.type ? t('common.requiredSelect', { field: t('workflow.type') }) : ''"
          ><template #label
            ><span class="app-field-label">{{
              t("workflow.type")
            }}</span></template
          ><a-select
            :aria-label="t('workflow.type')"
            v-model="createForm.type"
            :placeholder="t('workflow.select')"
            ><a-option value="normal">{{ typeLabel(t, "normal") }}</a-option
            ><a-option value="project">{{
              typeLabel(t, "project")
            }}</a-option></a-select
          ></a-form-item>
        <BusinessBindingFields stacked v-model:platform-code="createForm.platformCode" v-model:form-code="createForm.formCode" :platforms="data.platforms" :submitted="submitted" />
        <a-form-item
          ><template #label
            ><span class="app-field-label">{{
              t("workflow.description")
            }}</span></template
          ><a-textarea
            :aria-label="t('workflow.description')"
            v-model="createForm.description"
            :max-length="500"
            show-word-limit /></a-form-item></a-form
    ></a-modal>
    <a-drawer
      class="workflow-node-drawer"
      :visible="!!selected || !!selectedBranch"
      :width="selectedBranch ? 'min(800px, 100vw)' : 'min(500px, 100vw)'"
      :title="
        selected
          ? nodeLabel(t, selected.kind)
          : t('workflow.configureCondition')
      "
      :mask-closable="readOnly"
      :esc-to-close="readOnly"
      @cancel="closeConfig"
      ><template v-if="selected"
        ><NodeConfig
          :node="selected"
          :type="draft!.type"
          :readonly="
            readOnly || (!!draft?.builtin && selected.kind !== 'review')
          "
          :builtin="!!draft?.builtin"
          :users="actorOptions"
          :roles="roles"
        /></template
      >
      <section v-if="selectedBranch" class="panel">
        <a-alert>{{
          branchParent?.kind === "condition"
            ? t("workflow.exclusiveHelp")
            : t("workflow.parallelHelp")
        }}</a-alert
        ><label class="priority"
          ><span class="app-field-label">{{ t("workflow.order") }}</span
          ><a-select v-model="selectedBranch.priority" :disabled="readOnly"
            ><a-option
              v-for="i in (branchParent?.branches?.length ?? 1) - 1"
              :key="i"
              :value="i"
              >{{ t("workflow.priority", { count: i }) }}</a-option
            ></a-select
          ></label
        ><ConditionEditor
          :group="selectedBranch.condition"
          :type="draft!.type"
          :dictionaries="data.dictionaries"
          :fields="conditionFields"
          :readonly="readOnly"
        />
      </section>
      <template #footer
        ><a-space
          ><a-button @click="closeConfig">{{ t("workflow.cancel") }}</a-button
          ><a-button v-if="!readOnly" type="primary" @click="saveConfig">{{
            t("workflow.confirm")
          }}</a-button></a-space
        ></template
      ></a-drawer
    >
    <ConfirmDialog
      :visible="!!pendingConfirm"
      :title="pendingConfirm?.title ?? ''"
      :description="pendingConfirm?.description"
      :ok-text="pendingConfirm?.okText ?? t('common.confirm')"
      :cancel-text="pendingConfirm?.cancelText ?? t('common.cancel')"
      :ok-loading="confirmBusy"
      @update:visible="onConfirmVisible"
      @confirm="onConfirmOk"
    />
  </div>
</template>
<style scoped>
.workflow-load-error { padding: 32px 16px; color: var(--app-text-secondary); text-align: center; }
.workflow-page > :deep(.arco-spin) {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  max-width: 100%;
  width: 100% !important;
}
.workflow-page :deep(.arco-table .arco-spin) {
  max-width: 100%;
  min-width: 0;
}
.workflow-page {
  display: grid;
  align-content: start;
  gap: 12px;
  min-width: 0;
  width: 100%;
}
.workflow-detail-header { width: 100%; box-sizing: border-box; align-self: stretch; }
.panel {
  background: var(--app-surface-container);
  padding: 16px;
  border-radius: 2px;
  min-width: 0;
  margin-bottom: 0;
}
/* 筛选条（2026-11-09 用户裁决）：字段名在上、控件在下，12px / 4px / 左对齐 / 200px，
   条件与查询/重置/筛选设置统一 16px 栅栏换行分布，按钮紧跟最后一个条件右侧且左对齐 */
.filters {
  display: flex;
  align-items: flex-end;
  gap: var(--mt-ds-space-4);
  flex-wrap: wrap;
}
.filters .app-field-label {
  white-space: nowrap;
  font-size: var(--mt-ds-font-caption);
  font-weight: var(--mt-ds-weight-body);
  line-height: var(--mt-ds-line-caption);
  text-align: left;
  padding: 0;
}
.filters .filter-field {
  display: grid;
  grid-template-columns: minmax(0, var(--mt-ds-filter-width));
  align-items: start;
  justify-items: start;
  gap: var(--mt-ds-space-1);
  min-width: 0;
}
.filters .filter-field :deep(.app-filter-control) {
  width: var(--mt-ds-filter-width);
  max-width: 100%;
}
.workflow-row-actions { display: inline-flex; align-items: center; gap: 12px; font-weight: 400; }
.toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 16px; }
.toolbar :deep(.settings-trigger) { margin-inline-start: auto; }
.workflow-close { background: transparent; border: 1px solid var(--app-divider); color: var(--app-text-primary); }
.workflow-close:hover { background: transparent; border-color: var(--app-color-primary); color: var(--app-color-primary); }
.canvas {
  overflow: auto;
  min-height: 620px;
  padding: 32px 0;
}
.canvas > :deep(.flow-sequence) {
  width: max-content;
  min-width: 100%;
}
.basic :deep(.arco-alert) {
  margin-bottom: 16px;
}
.priority {
  display: flex;
  gap: 12px;
  align-items: center;
  margin: 16px 0;
}
.priority > .arco-select {
  width: 160px;
}
h2 {
  font-size: 16px;
  font-weight: 600;
  line-height: 24px;
  margin: 0 0 12px;
}
:deep(.arco-drawer-body) {
  background: var(--app-fill-1);
}
@media (max-width: 900px) {
  .toolbar {
    flex-wrap: wrap;
  }
  .canvas {
    padding: 24px 12px;
  }
}
.workflow-pagination,
.pagination-pages {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.workflow-pagination {
  justify-content: flex-end;
  margin-top: 16px;
  gap: 12px;
}
.settings-trigger {
  width: 32px;
  height: 32px;
  padding: 0;
}
.record-name {
  color: var(--app-text-primary);
  text-decoration: none;
}
.record-name:hover,
.record-name:focus-visible {
  color: var(--app-color-primary);
}
.definition-id {
  overflow-wrap: anywhere;
  user-select: all;
}
.basic :deep(.arco-descriptions-item-label) {
  color: var(--app-text-muted);
}
.workflow-page :deep(.arco-table-th) {
  background: var(--app-table-header);
  font-weight: var(--mt-ds-weight-body);
}
.workflow-page :deep(.arco-table-td) {
  font-weight: var(--mt-ds-weight-body);
}
.workflow-page :deep(.arco-table-tr:last-child .arco-table-td) {
  border-bottom: 1px solid var(--app-divider);
}
.canvas-panel {
  overflow: hidden;
}
.basic h2,
.canvas-panel h2 {
  padding: 8px 0;
  margin: 0 0 12px;
}
/* 窄屏：每个筛选单元独占一行、控件占满可用宽度（DESIGN.md · Filter geometry）。 */
@media (max-width: 760px) {
  .filters { align-items: stretch; }
  .filters .filter-field {
    width: 100%;
    grid-template-columns: minmax(0, 1fr);
  }
  .filters .filter-field :deep(.app-filter-control) {
    width: 100%;
  }
}
:global(.workflow-node-drawer .arco-drawer-body) {
  background: var(--app-page);
  padding: 16px;
}
:global(.workflow-node-drawer .arco-drawer-header) {
  height: 56px;
  box-sizing: border-box;
}
:global(.workflow-node-drawer .arco-drawer) {
  max-width: 100vw;
}
</style>
