<script setup lang="ts">
import { computed, ref } from 'vue';
import { Message } from '@arco-design/web-vue';
import { IconPlus } from '@arco-design/web-vue/es/icon';
import { useI18n } from 'vue-i18n';
import AppFieldLabel from '../../../design/components/AppFieldLabel.vue';
import McpFilterStrip from './McpFilterStrip.vue';
import McpPagination from './McpPagination.vue';
import ConfirmDialog from '../../../shared/components/ConfirmDialog.vue';
import { deleteMcpClient, registerMcpClient, setMcpClientState, updateMcpClient, type McpClient, type McpClientRegistration } from '../api';

const clients = defineModel<McpClient[]>({ required: true });
const { t, te } = useI18n();
type ClientType = 'registered' | 'metadata' | 'dynamic';
interface ClientFilters { type?: ClientType; state?: 'enabled' | 'disabled'; keyword: string }
const clientTypes: ClientType[] = ['registered', 'metadata', 'dynamic'];
const filterDraft = ref<ClientFilters>({ keyword: '' });
const filters = ref<ClientFilters>({ keyword: '' });
const currentPage = ref(1);
const pageSize = ref(20);

function query() {
  filters.value = { ...filterDraft.value, keyword: filterDraft.value.keyword.trim().toLowerCase() };
  currentPage.value = 1;
}

function reset() {
  filterDraft.value = { keyword: '' };
  query();
}
const visible = ref(false);
const processing = ref(false);
const error = ref('');
const pageError = ref('');
const selection = ref<{ client: McpClient; action: 'state' | 'delete' }>();
const editing = ref<McpClient>();
const confirmationTitle = computed(() => {
  const target = selection.value;
  if (!target) return '';
  if (target.action === 'delete') return t('mcp.deleteClient');
  return target.client.enabled ? t('mcp.disableClient') : t('mcp.enableClient');
});
const emptyDraft = (): McpClientRegistration => ({
  name: '', providerClientId: '', redirectUris: [''], authMethod: 'none', notes: '',
});
const draft = ref(emptyDraft());
const rows = computed(() => clients.value.filter(client =>
  (!filters.value.type || (client.type ?? 'registered') === filters.value.type) &&
  (!filters.value.state || client.enabled === (filters.value.state === 'enabled')) &&
  `${client.name} ${client.providerClientId}`.toLowerCase().includes(filters.value.keyword)));
const pagedRows = computed(() => rows.value.slice((currentPage.value - 1) * pageSize.value, currentPage.value * pageSize.value));
const ready = computed(() => draft.value.name.trim() && draft.value.providerClientId.trim()
  && draft.value.redirectUris.every(uri => uri.trim()));
const authMethods = ['none', 'client_secret_basic', 'client_secret_post'] as const;

function showError(cause: unknown) {
  const key = cause instanceof Error ? `mcp.errors.${cause.message}` : '';
  return key && te(key) ? t(key) : t('mcp.errors.SERVICE_UNAVAILABLE');
}

function open(client?: McpClient) {
  editing.value = client;
  draft.value = client ? {
    name: client.name,
    providerClientId: client.providerClientId,
    redirectUris: [...client.redirectUris],
    authMethod: client.authMethod,
    notes: client.notes,
  } : emptyDraft();
  error.value = '';
  visible.value = true;
}

async function saveClient() {
  if (!ready.value || processing.value) return;
  processing.value = true;
  error.value = '';
  try {
    if (editing.value) {
      const updated = await updateMcpClient(editing.value.id, draft.value);
      clients.value = clients.value.map(client => client.id === updated.id ? updated : client);
    } else {
      const client = await registerMcpClient(draft.value);
      clients.value = [client, ...clients.value];
      currentPage.value = 1;
    }
    visible.value = false;
    Message.success(t('mcp.clientSaved'));
  } catch (cause) {
    error.value = showError(cause);
  } finally {
    processing.value = false;
  }
}

function redirectHosts(client: McpClient) {
  const hosts = client.redirectUris.map(uri => {
    try {
      return new URL(uri).host;
    } catch {
      return '';
    }
  }).filter(Boolean);
  return [...new Set(hosts)].join(' / ') || '—';
}

function formatDateTime(value: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const pad = (part: number) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

async function copyClientId(id: string) {
  try {
    await navigator.clipboard.writeText(id);
    Message.success(t('mcp.copied'));
  } catch {
    Message.error(t('mcp.copyFailed'));
  }
}

async function applyAction() {
  const target = selection.value;
  if (!target || processing.value) return;
  processing.value = true;
  pageError.value = '';
  try {
    if (target.action === 'delete') {
      await deleteMcpClient(target.client.id);
      clients.value = clients.value.filter(client => client.id !== target.client.id);
      currentPage.value = Math.min(currentPage.value, Math.max(1, Math.ceil(rows.value.length / pageSize.value)));
      Message.success(t('mcp.clientDeleted'));
    } else {
      const updated = await setMcpClientState(target.client.id, !target.client.enabled);
      clients.value = clients.value.map(client => client.id === updated.id ? updated : client);
      Message.success(t('mcp.saved'));
    }
    selection.value = undefined;
  } catch (cause) {
    pageError.value = showError(cause);
    selection.value = undefined;
  } finally {
    processing.value = false;
  }
}
</script>

<template>
  <section>
    <a-alert v-if="pageError" type="error">{{ pageError }}</a-alert>
    <McpFilterStrip @query="query" @reset="reset">
      <div class="app-filter-unit">
        <AppFieldLabel as="span" context="filter" :text="t('mcp.clientType')" />
        <a-select v-model="filterDraft.type" class="app-filter-control" allow-clear :placeholder="t('mcp.select')" :aria-label="t('mcp.clientType')">
          <a-option v-for="type in clientTypes" :key="type" :value="type">{{ t(`mcp.clientTypes.${type}`) }}</a-option>
        </a-select>
      </div>
      <div class="app-filter-unit">
        <AppFieldLabel as="span" context="filter" :text="t('mcp.status')" />
        <a-select v-model="filterDraft.state" class="app-filter-control" allow-clear :placeholder="t('mcp.select')" :aria-label="t('mcp.status')">
          <a-option value="enabled">{{ t('mcp.clientEnabled') }}</a-option>
          <a-option value="disabled">{{ t('mcp.clientDisabled') }}</a-option>
        </a-select>
      </div>
      <div class="app-filter-unit">
        <AppFieldLabel as="span" context="filter" :text="t('mcp.keyword')" />
        <a-input v-model="filterDraft.keyword" class="app-filter-control" allow-clear :placeholder="t('mcp.clientSearch')" :aria-label="t('mcp.keyword')" />
      </div>
    </McpFilterStrip>
    <div class="client-toolbar">
      <a-button type="primary" @click="open()"><template #icon><IconPlus /></template>{{ t('mcp.registerClient') }}</a-button>
    </div>
    <a-table class="clients-table mcp-table" :data="pagedRows" row-key="id" :scroll="{ x: 1280 }" :pagination="false">
      <template #columns>
        <a-table-column :title="t('mcp.clientListName')" data-index="name" :width="135" />
        <a-table-column :title="t('mcp.clientType')" :width="95"><template #cell="{ record }">{{ t(`mcp.clientTypes.${record.type ?? 'registered'}`) }}</template></a-table-column>
        <a-table-column title="Client ID" :width="260">
          <template #cell="{ record }">
            <div class="client-id">
              <code>{{ record.providerClientId }}</code>
              <a-button type="text" size="small" @click="copyClientId(record.providerClientId)">{{ t('mcp.copy') }}</a-button>
            </div>
          </template>
        </a-table-column>
        <a-table-column :title="t('mcp.redirectHosts')" :width="155">
          <template #cell="{ record }">{{ redirectHosts(record) }}</template>
        </a-table-column>
        <a-table-column :title="t('mcp.authMethod')" :width="145">
          <template #cell="{ record }">{{ record.authMethod === 'none' ? t('mcp.publicClient') : record.authMethod }}</template>
        </a-table-column>
        <a-table-column :title="t('mcp.secretSuffix')" :width="105"><template #cell>—</template></a-table-column>
        <a-table-column :title="t('mcp.status')" :width="80">
          <template #cell="{ record }">{{ record.enabled ? t('mcp.clientStatusEnabled') : t('mcp.clientStatusDisabled') }}</template>
        </a-table-column>
        <a-table-column :title="t('mcp.activeGrants')" :width="110">
          <template #cell="{ record }">{{ record.activeGrants ?? 0 }}</template>
        </a-table-column>
        <a-table-column :title="t('mcp.lastGrant')" :width="160">
          <template #cell="{ record }">{{ formatDateTime(record.lastGrantAt) }}</template>
        </a-table-column>
        <a-table-column :title="t('mcp.actions')" :width="160">
          <template #cell="{ record }">
            <div class="client-actions">
              <a-link @click="open(record)">{{ t('mcp.editClient') }}</a-link>
              <a-link @click="selection = { client: record, action: 'state' }">{{ record.enabled ? t('mcp.clientStatusDisabled') : t('mcp.clientStatusEnabled') }}</a-link>
              <a-link status="danger" @click="selection = { client: record, action: 'delete' }">{{ t('mcp.deleteClient') }}</a-link>
            </div>
          </template>
        </a-table-column>
      </template>
      <template #empty><a-empty :description="clients.length ? t('mcp.noClientMatches') : t('mcp.noClients')" /></template>
    </a-table>
    <McpPagination v-model:page="currentPage" v-model:page-size="pageSize" :total="rows.length" />

    <a-modal v-model:visible="visible" :title="editing ? t('mcp.editClientTitle') : t('mcp.registerClient')" :width="'min(560px, 95vw)'"
      :mask-closable="false" :esc-to-close="!processing" :closable="!processing">
      <a-form layout="vertical" :model="draft" :disabled="processing" @submit-success="saveClient">
        <a-form-item field="name" required>
          <template #label><AppFieldLabel as="span" :text="t('mcp.client')" /></template>
          <a-input v-model="draft.name" :placeholder="t('mcp.clientPlaceholder')" :max-length="100" />
        </a-form-item>
        <a-form-item field="providerClientId" required>
          <template #label><AppFieldLabel as="span" text="Client ID" /></template>
          <a-input v-model="draft.providerClientId" :readonly="Boolean(editing)" :placeholder="t('mcp.providerClientId')" :max-length="200" />
        </a-form-item>
        <a-form-item field="redirectUris" required>
          <template #label><AppFieldLabel as="span" :text="t('mcp.redirects')" /></template>
          <div class="client-redirects">
            <p>{{ t('mcp.redirectHelp') }}</p>
            <div v-for="(_, index) in draft.redirectUris" :key="index" class="redirect-row">
              <a-input v-model="draft.redirectUris[index]" :placeholder="t('mcp.redirectPlaceholder')" :max-length="2048" />
              <a-button class="app-btn-neutral" :disabled="draft.redirectUris.length === 1" @click="draft.redirectUris.splice(index, 1)">{{ t('mcp.removeRedirect') }}</a-button>
            </div>
            <a-button class="app-btn-neutral" :disabled="draft.redirectUris.length === 5" @click="draft.redirectUris.push('')">{{ t('mcp.addRedirect') }}</a-button>
          </div>
        </a-form-item>
        <a-form-item field="authMethod" required>
          <template #label><AppFieldLabel as="span" :text="t('mcp.authMethod')" /></template>
          <a-radio-group v-model="draft.authMethod" direction="vertical">
            <a-radio v-for="method in authMethods" :key="method" :value="method">{{ method === 'none' ? t('mcp.publicClient') : method }}</a-radio>
          </a-radio-group>
        </a-form-item>
        <a-form-item field="notes">
          <template #label><AppFieldLabel as="span" :text="t('mcp.notes')" /></template>
          <a-textarea v-model="draft.notes" :max-length="500" :placeholder="t('mcp.notesPlaceholder')" />
        </a-form-item>
        <a-alert v-if="error" type="error">{{ error }}</a-alert>
      </a-form>
      <template #footer>
        <a-space>
          <a-button class="app-btn-neutral" :disabled="processing" @click="visible = false">{{ t('mcp.cancel') }}</a-button>
          <a-button type="primary" :disabled="!ready" :loading="processing" @click="saveClient">{{ t('mcp.save') }}</a-button>
        </a-space>
      </template>
    </a-modal>
    <ConfirmDialog :visible="Boolean(selection)" :title="confirmationTitle"
      :icon="selection?.action === 'delete' ? 'danger' : 'question'"
      :description="selection?.action === 'delete' ? t('mcp.deleteClientHelp', { client: selection.client.name }) : selection?.client.name"
      :ok-loading="processing" :dismissible="!processing"
      @update:visible="selection = undefined" @confirm="applyAction" />
  </section>
</template>

<style scoped src="./mcp-table.css"></style>
<style scoped>
.client-toolbar, .redirect-row { display: flex; gap: var(--mt-ds-space-3); flex-wrap: wrap; align-items: flex-start; }
.client-toolbar { justify-content: space-between; margin-bottom: var(--mt-ds-space-3); }
.client-id, .client-actions { display: flex; align-items: center; gap: var(--mt-ds-space-2); }
.client-id code { min-width: 0; overflow-wrap: anywhere; }
.client-actions { flex-wrap: nowrap; white-space: nowrap; gap: var(--mt-ds-space-3); }
.client-actions :deep(.arco-link) { font-weight: var(--mt-ds-weight-body); text-decoration: none; }
.client-actions :deep(.arco-link:hover) { text-decoration: none; }
.clients-table :deep(.arco-table-th), .clients-table :deep(.arco-table-td) { overflow-wrap: anywhere; }
.client-redirects { display: grid; gap: var(--mt-ds-space-2); width: 100%; }
.client-redirects p { margin: 0; color: var(--mt-ds-text-secondary); }
.redirect-row :deep(.arco-input-wrapper) { flex: 1; }
</style>
