<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { Message } from '@arco-design/web-vue';
import { IconCloseCircle } from '@arco-design/web-vue/es/icon';
import AppFieldLabel from '../../../design/components/AppFieldLabel.vue';
import McpFilterStrip from './McpFilterStrip.vue';
import McpClients from './McpClients.vue';
import McpPagination from './McpPagination.vue';
import ConfirmDialog from '../../../shared/components/ConfirmDialog.vue';
import { createMcpCredential, getMcpSettings, listMcpCredentials, revokeMcpCredential, saveMcpSettings,
  listMcpClients, revokeMcpGroup, type McpClient, type McpCredential, type McpSettings } from '../api';

const { t, te } = useI18n();
const settings = ref<McpSettings>();
const enabled = ref(false);
const tasksAllowed = ref(true);
const additionalToolFamilies = ref<string[]>([]);
const administrationDataRequested = ref(false);
const admissionMode = ref<McpSettings['admissionMode']>('registered');
const allowedHosts = ref<string[]>([]);
const hostInput = ref('');
const loopbackAllowed = ref(false);
const suggestedHosts = ['claude.ai', 'claude.com', 'chatgpt.com'];
const egressProfile = [
  { field: 'mcp.profileFreeText', value: 'TITLE_ONLY' },
  { field: 'mcp.profileAuthorization', value: 'OMIT' },
  { field: 'mcp.profileIoc', value: 'OMIT' },
  { field: 'mcp.profileIdentity', value: 'OMIT' },
  { field: 'mcp.profileAdministration', value: 'OMIT' },
];
const additionalFamilyOptions = [
  { value: 'vehicles', label: 'vehicles.title' },
  { value: 'parts', label: 'parts.title' },
  { value: 'certificates', label: 'certificates.title' },
  { value: 'regulations', label: 'regulations.title' },
  { value: 'home', label: 'nav.home' },
  { value: 'messages', label: 'messageCenter.title' },
  { value: 'settings', label: 'nav.systemSettings' },
];
const selectedToolFamilies = computed({
  get: () => tasksAllowed.value ? ['tasks', ...additionalToolFamilies.value] : additionalToolFamilies.value,
  set: (families: string[]) => {
    tasksAllowed.value = families.includes('tasks');
    additionalToolFamilies.value = families.filter(family => family !== 'tasks');
  },
});
const clients = ref<McpClient[]>([]);
interface CredentialFilters {
  type?: McpCredential['credentialType'];
  status?: 'valid' | 'revoked' | 'expired';
  user?: string;
  client?: string;
}
const credentialDraft = ref<CredentialFilters>({});
const credentialFilters = ref<CredentialFilters>({});
const credentialPage = ref(1);
const credentialPageSize = ref(20);
const credentialUsers = computed(() => [...new Set(credentials.value.map(row => row.userId))].sort());
const credentialClients = computed(() => [...new Set(credentials.value.map(row => row.clientName))].sort());
const hasCredentialFilters = computed(() => Object.values(credentialFilters.value).some(Boolean));
const revokeUserTarget = ref<string>();
const revokeAllVisible = ref(false);
const revokeAllError = ref('');
const revokeAllPassword = ref('');
const revokeAllWord = ref('');
const revokeAllAlsoDisable = ref(false);
const revokeAllReady = computed(() => Boolean(revokeAllPassword.value.trim()) && revokeAllWord.value === 'REVOKE ALL');

function queryCredentials() {
  credentialFilters.value = { ...credentialDraft.value };
  credentialPage.value = 1;
}

function resetCredentials() {
  credentialDraft.value = {};
  queryCredentials();
}

const confirmed = ref(false);
const credentials = ref<McpCredential[]>([]);
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const modalError = ref('');
const tab = ref('settings');
const creating = ref(false);
const issuing = ref(false);
const token = ref('');
const clientName = ref('');
const validDays = ref(7);
const revokeTarget = ref<McpCredential>();
const revoking = ref(false);
const tableRows = computed(() => credentials.value.filter(row => {
  const { status: state, type, user, client } = credentialFilters.value;
  return (!state || status(row) === state) && (!type || row.credentialType === type)
    && (!user || row.userId === user) && (!client || row.clientName === client);
}));
const pagedCredentials = computed(() => tableRows.value.slice((credentialPage.value - 1) * credentialPageSize.value, credentialPage.value * credentialPageSize.value));
const publicOrigin = window.location.origin;
const endpoint = new URL('/api/mcp', publicOrigin).href;
function formatDateTime(value: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const pad = (part: number) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}
const status = (item: McpCredential) => item.revokedAt ? 'revoked' : Date.parse(item.expiresAt) <= Date.now() ? 'expired' : 'valid';

function errorText(cause: unknown) {
  const code = cause instanceof Error ? `mcp.errors.${cause.message}` : '';
  return code && te(code) ? t(code) : t('mcp.errors.SERVICE_UNAVAILABLE');
}

async function load() {
  loading.value = true;
  error.value = '';
  try {
    const [next, items, registered] = await Promise.all([getMcpSettings(), listMcpCredentials(), listMcpClients()]);
    clients.value = registered;
    tasksAllowed.value = next.tasksAllowed;
    additionalToolFamilies.value = next.additionalToolFamilies ?? [];
    administrationDataRequested.value = next.administrationDataRequested ?? false;
    admissionMode.value = next.admissionMode;
    allowedHosts.value = next.allowedHosts;
    loopbackAllowed.value = next.loopbackAllowed;
    settings.value = next;
    enabled.value = next.enabled;
    credentials.value = items;
  } catch (cause) {
    error.value = errorText(cause);
  } finally {
    loading.value = false;
  }
}

async function save() {
  if (saving.value || (enabled.value && !confirmed.value)) return;
  saving.value = true;
  error.value = '';
  try {
    settings.value = await saveMcpSettings({
      enabled: enabled.value, tasksAllowed: tasksAllowed.value, admissionMode: admissionMode.value,
      allowedHosts: allowedHosts.value, loopbackAllowed: loopbackAllowed.value,
      additionalToolFamilies: additionalToolFamilies.value, administrationDataRequested: administrationDataRequested.value,
    }, confirmed.value);
    confirmed.value = false;
    Message.success(t('mcp.saved'));
  } catch (cause) {
    error.value = errorText(cause);
  } finally {
    saving.value = false;
  }
}

function addHosts(hosts: string[]) {
  if (saving.value) return;
  error.value = '';
  const values = hosts.map(host => host.trim().toLowerCase());
  if (values.some(host => !/^(?=.{1,253}$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/.test(host))) {
    error.value = t('mcp.errors.MCP_INVALID_HOST');
    return;
  }
  allowedHosts.value = [...new Set([...allowedHosts.value, ...values])];
  hostInput.value = '';
}

async function copy(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    Message.success(t('mcp.copied'));
  } catch {
    Message.error(t('mcp.copyFailed'));
  }
}

function openCreate() {
  clientName.value = '';
  validDays.value = 7;
  token.value = '';
  modalError.value = '';
  creating.value = true;
}

function closeCreate() {
  if (issuing.value) return;
  creating.value = false;
  token.value = '';
}

async function issue() {
  if (issuing.value || !clientName.value.trim() || !validDays.value) return;
  issuing.value = true;
  modalError.value = '';
  try {
    const result = await createMcpCredential(clientName.value.trim(), validDays.value);
    credentials.value.unshift(result.credential);
    token.value = result.token;
  } catch (cause) {
    modalError.value = errorText(cause);
  } finally {
    issuing.value = false;
  }
}

async function revoke() {
  const target = revokeTarget.value;
  if (!target || revoking.value) return;
  revoking.value = true;
  error.value = '';
  try {
    await revokeMcpCredential(target.id);
    credentials.value = await listMcpCredentials();
    Message.success(t('mcp.revoked'));
  } catch (cause) {
    error.value = errorText(cause);
  } finally {
    revoking.value = false;
    revokeTarget.value = undefined;
  }
}

async function revokeUser() {
  const user = revokeUserTarget.value;
  if (!user || revoking.value) return;
  revoking.value = true;
  error.value = '';
  try {
    const { count } = await revokeMcpGroup(user);
    credentials.value = await listMcpCredentials();
    revokeUserTarget.value = undefined;
    Message.success(t('mcp.revokedCount', { count }));
  } catch (cause) {
    error.value = errorText(cause);
    revokeUserTarget.value = undefined;
  } finally {
    revoking.value = false;
  }
}

function openRevokeAll() {
  revokeAllPassword.value = '';
  revokeAllWord.value = '';
  revokeAllAlsoDisable.value = false;
  revokeAllError.value = '';
  revokeAllVisible.value = true;
}

async function revokeAll() {
  if (!revokeAllReady.value || revoking.value) return;
  revoking.value = true;
  revokeAllError.value = '';
  try {
    const { count } = await revokeMcpGroup(undefined, revokeAllAlsoDisable.value);
    credentials.value = await listMcpCredentials();
    if (revokeAllAlsoDisable.value) {
      settings.value = await getMcpSettings();
      enabled.value = settings.value.enabled;
      confirmed.value = false;
    }
    revokeAllVisible.value = false;
    Message.success(t('mcp.revokedCount', { count }));
  } catch (cause) {
    revokeAllError.value = errorText(cause);
  } finally {
    revoking.value = false;
  }
}

onMounted(load);
</script>

<template>
  <section class="mcp-page">
    <a-alert v-if="error" type="error" class="mcp-feedback">{{ error }}</a-alert>
    <a-skeleton v-if="loading" animation><a-skeleton-line :rows="5" /></a-skeleton>
    <a-button v-else-if="!settings" @click="load">{{ t('mcp.retry') }}</a-button>
    <a-tabs v-else v-model:active-key="tab">
      <a-tab-pane key="settings" :title="t('mcp.settings')">
        <a-form v-show="tab === 'settings'" class="settings-form" :model="{ enabled, confirmed }" layout="vertical" :disabled="saving" @submit-success="save">
          <section class="settings-section">
            <h2 class="settings-heading">{{ t('mcp.serviceState') }}</h2>
            <a-form-item field="enabled">
              <template #label><AppFieldLabel as="span" :text="t('mcp.enable')" /></template>
              <a-switch v-model="enabled" :aria-label="t('mcp.enable')" />
            </a-form-item>
            <dl class="settings-grid address-grid">
              <div>
                <dt><AppFieldLabel as="span" context="detail" :text="t('mcp.publicUrl')" /></dt>
                <dd>{{ publicOrigin }}</dd>
              </div>
              <div>
                <dt><AppFieldLabel as="span" context="detail" text="Issuer" /></dt>
                <dd>{{ settings.issuer || t('mcp.issuerUnavailable') }}</dd>
              </div>
              <div class="settings-full">
                <dt><AppFieldLabel as="span" context="detail" :text="t('mcp.endpoint')" /></dt>
                <dd class="mcp-endpoint">
                  <span>{{ endpoint }}</span>
                  <a-button type="text" size="small" @click="copy(endpoint)">{{ t('mcp.copy') }}</a-button>
                </dd>
              </div>
            </dl>
            <div class="egress-confirmation">
              <a-checkbox v-model="confirmed" :disabled="saving" :aria-label="t('mcp.confirmed')">
                {{ t('mcp.egressHelp') }}
              </a-checkbox>
              <div class="egress-details">
                <p class="mcp-note">{{ t('mcp.confirmationNote') }}</p>
                <div class="confirmation-record">
                  <span>{{ t('mcp.lastConfirmedUser', { user: settings.confirmedBy || '—' }) }}</span>
                  <span>{{ t('mcp.lastConfirmedTime', { time: formatDateTime(settings.confirmedAt) }) }}</span>
                </div>
              </div>
            </div>
            <div class="egress-profile">
              <div class="settings-inline">
                <AppFieldLabel as="span" context="detail" :text="t('mcp.egressProfile')" />
                <span class="mcp-note">{{ t('mcp.egressProfileHelp') }}</span>
              </div>
              <dl class="profile-grid">
                <div v-for="item in egressProfile" :key="item.field">
                  <dt><AppFieldLabel as="span" context="detail" :text="t(item.field)" /></dt>
                  <dd><a-tag>{{ item.value }}</a-tag></dd>
                </div>
              </dl>
            </div>
          </section>
          <section class="settings-section">
            <h2 class="settings-heading">{{ t('mcp.admission') }}</h2>
            <div class="settings-grid">
              <a-form-item field="admissionMode" class="settings-full">
                <template #label><AppFieldLabel as="span" :text="t('mcp.admissionMode')" /></template>
                <a-radio-group v-model="admissionMode">
                  <a-radio value="registered">{{ t('mcp.registeredOnly') }}</a-radio>
                  <a-radio value="allowlist">{{ t('mcp.allowlist') }}</a-radio>
                  <a-radio value="open">{{ t('mcp.openAdmission') }}</a-radio>
                </a-radio-group>
              </a-form-item>
              <a-alert v-if="admissionMode === 'open'" class="settings-full" type="warning">{{ t('mcp.openAdmissionWarning') }}</a-alert>
              <a-form-item field="cimd">
                <template #label><AppFieldLabel as="span" :text="t('mcp.cimd')" /></template>
                <a-switch :model-value="false" disabled :aria-label="t('mcp.cimd')" />
                <template #extra>{{ t('mcp.cimdHelp') }}</template>
              </a-form-item>
              <a-form-item field="dcr">
                <template #label><AppFieldLabel as="span" :text="t('mcp.dcr')" /></template>
                <a-switch :model-value="false" disabled :aria-label="t('mcp.dcr')" />
                <template #extra>{{ t('mcp.dcrHelp') }}</template>
              </a-form-item>
              <a-form-item field="loopbackAllowed" class="settings-full">
                <template #label><AppFieldLabel as="span" :text="t('mcp.loopbackAllowed')" /></template>
                <a-switch v-model="loopbackAllowed" :aria-label="t('mcp.loopbackAllowed')" />
              </a-form-item>
              <a-form-item field="allowedHosts" class="settings-full">
                <template #label>
                  <span class="settings-inline">
                    <AppFieldLabel as="span" :text="t('mcp.allowedHosts')" />
                    <span class="mcp-note">{{ t('mcp.allowlistHelp') }}</span>
                  </span>
                </template>
                <div class="mcp-hosts">
                  <a-space v-if="allowedHosts.length" wrap>
                    <a-tag v-for="host in allowedHosts" :key="host" :closable="!saving" @close="allowedHosts = allowedHosts.filter(value => value !== host)">{{ host }}</a-tag>
                  </a-space>
                  <span v-else>{{ t('mcp.noHosts') }}</span>
                  <div class="mcp-endpoint">
                    <a-input v-model="hostInput" class="host-input" :placeholder="t('mcp.hostPlaceholder')" @keydown.enter.prevent="hostInput.trim() && addHosts([hostInput])" />
                    <a-button class="app-btn-neutral" :disabled="!hostInput.trim()" @click="addHosts([hostInput])">{{ t('mcp.addHost') }}</a-button>
                  </div>
                  <a-space wrap>
                    <span class="mcp-note">{{ t('mcp.suggestedHosts') }}</span>
                    <a-tag v-for="host in suggestedHosts" :key="host">{{ host }}</a-tag>
                    <a-button class="app-btn-neutral" @click="addHosts(suggestedHosts)">{{ t('mcp.addSuggested') }}</a-button>
                  </a-space>
                </div>
              </a-form-item>
            </div>
          </section>
          <section class="settings-section">
            <h2 class="settings-heading">{{ t('mcp.scope') }}</h2>
            <a-form-item field="tasksAllowed">
              <template #label><AppFieldLabel as="span" :text="t('mcp.toolFamilies')" /></template>
              <a-checkbox-group v-model="selectedToolFamilies" class="tool-families">
                <a-checkbox value="tasks">{{ t('nav.tasks') }}</a-checkbox>
                <a-checkbox v-for="family in additionalFamilyOptions" :key="family.value" :value="family.value">{{ t(family.label) }}</a-checkbox>
              </a-checkbox-group>
              <template #extra>{{ t('mcp.familyHelp') }}</template>
            </a-form-item>
            <a-form-item field="administrationData">
              <template #label><AppFieldLabel as="span" :text="t('mcp.allowAdministration')" /></template>
              <a-switch v-model="administrationDataRequested" :aria-label="t('mcp.allowAdministration')" />
              <template #extra>{{ t('mcp.administrationScopeHelp') }}</template>
            </a-form-item>
          </section>
          <div class="settings-actions">
            <a-button type="primary" html-type="submit" :disabled="enabled && !confirmed" :loading="saving">{{ t('mcp.save') }}</a-button>
          </div>
        </a-form>
      </a-tab-pane>
      <a-tab-pane key="clients" :title="t('mcp.clients')">
        <McpClients v-show="tab === 'clients'" v-model="clients" />
      </a-tab-pane>
      <a-tab-pane key="credentials" :title="t('mcp.credentials')">
        <div v-show="tab === 'credentials'">
          <McpFilterStrip @query="queryCredentials" @reset="resetCredentials">
            <div class="app-filter-unit">
              <AppFieldLabel as="span" context="filter" :text="t('mcp.credentialType')" />
              <a-select v-model="credentialDraft.type" class="app-filter-control" allow-clear :placeholder="t('mcp.select')" :aria-label="t('mcp.credentialType')">
                <a-option value="oauth">{{ t('mcp.oauthCredentialFilter') }}</a-option>
                <a-option value="personal">{{ t('mcp.personalToken') }}</a-option>
              </a-select>
            </div>
            <div class="app-filter-unit">
              <AppFieldLabel as="span" context="filter" :text="t('mcp.status')" />
              <a-select v-model="credentialDraft.status" class="app-filter-control" allow-clear :placeholder="t('mcp.select')" :aria-label="t('mcp.status')">
                <a-option value="valid">{{ t('mcp.statuses.valid') }}</a-option>
                <a-option value="revoked">{{ t('mcp.statuses.revoked') }}</a-option>
                <a-option value="expired">{{ t('mcp.statuses.expired') }}</a-option>
              </a-select>
            </div>
            <div class="app-filter-unit">
              <AppFieldLabel as="span" context="filter" :text="t('mcp.filterUser')" />
              <a-select v-model="credentialDraft.user" class="app-filter-control" allow-clear allow-search :placeholder="t('mcp.searchUser')" :aria-label="t('mcp.filterUser')" :options="credentialUsers" />
            </div>
            <div class="app-filter-unit">
              <AppFieldLabel as="span" context="filter" :text="t('mcp.clients')" />
              <a-select v-model="credentialDraft.client" class="app-filter-control" allow-clear allow-search :placeholder="t('mcp.searchClientName')" :aria-label="t('mcp.clients')" :options="credentialClients" />
            </div>
          </McpFilterStrip>
          <div class="mcp-toolbar">
            <a-button type="primary" :disabled="!settings.enabled" @click="openCreate">{{ t('mcp.issue') }}</a-button>
          </div>
          <a-alert v-if="!settings.enabled" class="mcp-feedback">{{ t('mcp.disabled') }}</a-alert>
          <a-table class="mcp-table" :data="pagedCredentials" row-key="id" :scroll="{ x: 1320 }" :pagination="false">
            <template #columns>
              <a-table-column :title="t('mcp.filterUser')" data-index="userId" :width="110" />
              <a-table-column :title="t('mcp.credentialTypeShort')" :width="140">
                <template #cell="{ record }">{{ record.credentialType === 'oauth' ? t('mcp.oauthCredential') : t('mcp.personalToken') }}</template>
              </a-table-column>
              <a-table-column :title="t('mcp.credentialTarget')" data-index="clientName" :width="150" />
              <a-table-column :title="t('mcp.grantScopes')" :width="160">
                <template #cell><a-tag>{{ t('mcp.taskScope') }}</a-tag></template>
              </a-table-column>
              <a-table-column :title="t('mcp.issuedAt')" :width="170">
                <template #cell="{ record }">{{ formatDateTime(record.issuedAt) }}</template>
              </a-table-column>
              <a-table-column :title="t('mcp.expires')" :width="170">
                <template #cell="{ record }">{{ formatDateTime(record.expiresAt) }}</template>
              </a-table-column>
              <a-table-column :title="t('mcp.lastUsed')" :width="170">
                <template #cell="{ record }">{{ formatDateTime(record.lastUsedAt) }}</template>
              </a-table-column>
              <a-table-column :title="t('mcp.status')" :width="90">
                <template #cell="{ record }">
                  <a-tag :color="status(record) === 'valid' ? 'green' : status(record) === 'revoked' ? 'red' : 'gray'">{{ t(`mcp.statuses.${status(record)}`) }}</a-tag>
                </template>
              </a-table-column>
              <a-table-column :title="t('mcp.revokeReason')" :width="120">
                <template #cell="{ record }">{{ record.revokedReason ? t(`mcp.reasons.${record.revokedReason}`) : '—' }}</template>
              </a-table-column>
              <a-table-column :title="t('mcp.actions')" :width="190">
                <template #cell="{ record }">
                  <div class="credential-actions">
                    <a-link v-if="status(record) === 'valid'" status="danger" @click="revokeTarget = record">{{ t('mcp.revoke') }}</a-link>
                    <a-link status="danger" @click="revokeUserTarget = record.userId">{{ t('mcp.revokeUser') }}</a-link>
                  </div>
                </template>
              </a-table-column>
            </template>
            <template #empty><a-empty :description="hasCredentialFilters ? t('mcp.noMatches') : t('mcp.empty')" /></template>
          </a-table>
          <McpPagination v-model:page="credentialPage" v-model:page-size="credentialPageSize" :total="tableRows.length" />
          <section class="mcp-danger">
            <div class="mcp-danger-copy">
              <h2>{{ t('mcp.danger') }}</h2>
              <p>{{ t('mcp.dangerHelp') }}</p>
            </div>
            <a-button type="primary" status="danger" :disabled="!settings.enabled || !credentials.some(item => status(item) === 'valid')" @click="openRevokeAll">{{ t('mcp.revokeAll') }}</a-button>
          </section>
        </div>
      </a-tab-pane>
    </a-tabs>

    <a-modal :visible="creating" :title="token ? t('mcp.tokenTitle') : t('mcp.issue')"
      :width="'min(560px, 95vw)'" :mask-closable="false" :closable="!issuing" :esc-to-close="!issuing"
      @cancel="closeCreate">
      <template v-if="token">
        <a-alert type="warning" class="mcp-feedback">{{ t('mcp.tokenHelp') }}</a-alert>
        <a-input :model-value="token" readonly :aria-label="t('mcp.tokenTitle')" />
      </template>
      <a-form v-else :model="{ clientName, validDays }" layout="vertical" :disabled="issuing" @submit-success="issue">
        <a-form-item field="clientName" required>
          <template #label><AppFieldLabel as="span" :text="t('mcp.client')" /></template>
          <a-input v-model="clientName" :max-length="100" :placeholder="t('mcp.clientPlaceholder')" />
        </a-form-item>
        <a-form-item field="validDays" required>
          <template #label><AppFieldLabel as="span" :text="t('mcp.validDays')" /></template>
          <a-input-number v-model="validDays" :min="1" :max="30" :precision="0" />
        </a-form-item>
        <a-alert v-if="modalError" type="error">{{ modalError }}</a-alert>
      </a-form>
      <template #footer>
        <a-space v-if="token">
          <a-button class="app-btn-neutral" @click="closeCreate">{{ t('mcp.done') }}</a-button>
          <a-button type="primary" @click="copy(token)">{{ t('mcp.copy') }}</a-button>
        </a-space>
        <a-space v-else>
          <a-button class="app-btn-neutral" :disabled="issuing" @click="closeCreate">{{ t('mcp.cancel') }}</a-button>
          <a-button type="primary" :disabled="!clientName.trim() || !validDays" :loading="issuing" @click="issue">{{ t('mcp.issue') }}</a-button>
        </a-space>
      </template>
    </a-modal>
    <a-modal :visible="Boolean(revokeUserTarget)" :title="''" :width="'min(480px, 95vw)'"
      :closable="false" :esc-to-close="!revoking" :mask-closable="!revoking" @cancel="revokeUserTarget = undefined">
      <p class="mcp-revoke-user-text">{{ t('mcp.revokeUserConfirm', { user: revokeUserTarget }) }}</p>
      <template #footer>
        <a-space>
          <a-button class="app-btn-neutral" :disabled="revoking" @click="revokeUserTarget = undefined">{{ t('mcp.cancel') }}</a-button>
          <a-button type="primary" status="danger" :loading="revoking" @click="revokeUser">{{ t('mcp.revokeUserConfirmOk') }}</a-button>
        </a-space>
      </template>
    </a-modal>
    <a-modal :visible="revokeAllVisible" :title="t('mcp.revokeAllTitle')" :width="'min(560px, 95vw)'"
      :closable="!revoking" :esc-to-close="!revoking" :mask-closable="!revoking" @cancel="revokeAllVisible = false">
      <div class="mcp-revoke-all-body">
        <div class="mcp-revoke-all-warning">
          <IconCloseCircle class="mcp-revoke-all-warning-icon" />
          <span>{{ t('mcp.revokeAllWarning') }}</span>
        </div>
        <div class="mcp-revoke-all-field">
          <AppFieldLabel as="span" :text="t('mcp.revokeAllPassword')" />
          <a-input-password v-model="revokeAllPassword" :placeholder="t('mcp.revokeAllPasswordPlaceholder')"
            :disabled="revoking" :aria-label="t('mcp.revokeAllPassword')" />
        </div>
        <div class="mcp-revoke-all-field">
          <p class="mcp-revoke-all-hint">{{ t('mcp.revokeAllWordHint') }}</p>
          <a-input v-model="revokeAllWord" :disabled="revoking" :aria-label="t('mcp.revokeAllWordHint')" />
        </div>
        <a-checkbox v-model="revokeAllAlsoDisable" :disabled="revoking">{{ t('mcp.revokeAllAlsoDisable') }}</a-checkbox>
        <a-alert v-if="revokeAllError" type="error">{{ revokeAllError }}</a-alert>
      </div>
      <template #footer>
        <a-space>
          <a-button class="app-btn-neutral" :disabled="revoking" @click="revokeAllVisible = false">{{ t('mcp.cancel') }}</a-button>
          <a-button type="primary" status="danger" :disabled="!revokeAllReady" :loading="revoking" @click="revokeAll">{{ t('mcp.revokeAllConfirmOk') }}</a-button>
        </a-space>
      </template>
    </a-modal>
    <ConfirmDialog :visible="Boolean(revokeTarget)" icon="warning" :title="t('mcp.revokeTitle')"
      :description="t('mcp.revokeHelp', { client: revokeTarget?.clientName })" :ok-text="t('mcp.revoke')"
      :ok-loading="revoking" :dismissible="!revoking" @update:visible="revokeTarget = undefined" @confirm="revoke" />
  </section>
</template>

<style scoped src="./mcp-table.css"></style>
<style scoped>
.mcp-page { background: var(--app-surface); padding: var(--mt-ds-space-4); min-width: 0; }
.mcp-feedback { margin-bottom: var(--mt-ds-space-4); }
.mcp-endpoint { display: flex; align-items: center; flex-wrap: wrap; gap: var(--mt-ds-space-2); min-width: 0; }
.mcp-endpoint span { min-width: 0; overflow-wrap: anywhere; }
.mcp-toolbar { display: flex; align-items: center; gap: var(--mt-ds-space-3); flex-wrap: wrap; }
.settings-form { min-width: 0; }
.settings-section + .settings-section { border-top: 1px solid var(--app-divider); margin-top: var(--mt-ds-space-5); padding-top: var(--mt-ds-space-5); }
.settings-heading { display: flex; align-items: center; gap: var(--mt-ds-space-2); font-size: var(--mt-ds-font-title); font-weight: 600; line-height: var(--mt-ds-line-title); margin: 0 0 var(--mt-ds-space-4); }
.settings-heading::before { content: ''; width: 2px; height: var(--mt-ds-font-body); background: var(--app-accent); }
.settings-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--mt-ds-space-4) var(--mt-ds-space-5); max-width: 1080px; min-width: 0; }
.settings-full { grid-column: 1 / -1; }
.settings-grid :deep(.arco-form-item) { margin-bottom: 0; }
.address-grid { margin: 0 0 var(--mt-ds-space-4); }
.settings-form dt { margin-bottom: var(--mt-ds-space-1); }
.settings-form dd { margin: 0; min-width: 0; overflow-wrap: anywhere; color: var(--color-text-1); }
.settings-inline { display: flex; align-items: baseline; flex-wrap: wrap; gap: var(--mt-ds-space-1) var(--mt-ds-space-3); min-width: 0; }
.egress-confirmation { padding: var(--mt-ds-space-3) var(--mt-ds-space-4); border: 1px solid var(--color-warning-light-3); border-radius: var(--mt-ds-control-radius); background: var(--app-warning-bg); }
.egress-confirmation :deep(.arco-checkbox) { align-items: flex-start; }
.egress-confirmation :deep(.arco-checkbox-label) { white-space: normal; overflow-wrap: anywhere; }
.egress-details { padding-inline-start: var(--mt-ds-space-6); }
.confirmation-record { display: flex; flex-wrap: wrap; gap: var(--mt-ds-space-1) var(--mt-ds-space-4); font-size: var(--mt-ds-font-caption); color: var(--mt-ds-text-secondary); }
.mcp-note { margin: 0; color: var(--mt-ds-text-secondary); font-size: var(--mt-ds-font-caption); line-height: var(--mt-ds-line-caption); }
.egress-profile { margin-top: var(--mt-ds-space-5); }
.profile-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: var(--mt-ds-space-4); margin: var(--mt-ds-space-3) 0 0; }
.tool-families { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: var(--mt-ds-space-2) var(--mt-ds-space-4); width: min(100%, 960px); }
.mcp-hosts { display: grid; gap: var(--mt-ds-space-2); }
.host-input { width: min(var(--mt-ds-form-width), 100%); }
.settings-actions { margin-top: var(--mt-ds-space-4); }
@media (max-width: 960px) {
  .profile-grid, .tool-families { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@media (max-width: 600px) {
  .settings-grid { grid-template-columns: minmax(0, 1fr); }
  .profile-grid, .tool-families { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .host-input { width: 100%; }
  .egress-details { padding-inline-start: 0; }
}
.mcp-toolbar { margin-bottom: var(--mt-ds-space-3); }
.credential-actions { display: flex; align-items: center; gap: var(--mt-ds-space-3); flex-wrap: nowrap; white-space: nowrap; }
.credential-actions :deep(.arco-link) { font-weight: var(--mt-ds-weight-body); text-decoration: none; }
.credential-actions :deep(.arco-link:hover) { text-decoration: none; }
.mcp-danger { display: flex; align-items: center; justify-content: space-between; gap: var(--mt-ds-space-4); flex-wrap: wrap; margin-top: var(--mt-ds-space-4); padding: var(--mt-ds-space-4); border: 1px solid var(--app-color-danger); border-radius: var(--app-notice-radius); }
.mcp-danger-copy { min-width: 0; }
.mcp-danger h2 { margin: 0 0 var(--mt-ds-space-1); font-size: var(--mt-ds-font-body); font-weight: var(--mt-ds-weight-body); color: var(--app-color-danger); }
.mcp-danger p { margin: 0; font-size: var(--mt-ds-font-caption); line-height: var(--mt-ds-line-caption); color: var(--mt-ds-text-secondary); }
.mcp-revoke-user-text { margin: 0; font-size: var(--mt-ds-font-body); line-height: var(--mt-ds-line-body); }
.mcp-revoke-all-body { display: grid; gap: var(--mt-ds-space-4); }
.mcp-revoke-all-warning { display: flex; align-items: flex-start; gap: var(--mt-ds-space-2); padding: var(--mt-ds-space-3); border: 1px solid var(--app-color-danger); border-radius: var(--app-notice-radius); background: var(--app-status-danger-bg); color: var(--app-status-danger-fg); font-size: var(--mt-ds-font-body); line-height: var(--mt-ds-line-body); }
.mcp-revoke-all-warning-icon { flex: none; font-size: 16px; color: var(--app-color-danger); margin-top: 1px; }
.mcp-revoke-all-field { display: grid; gap: var(--mt-ds-space-2); }
.mcp-revoke-all-hint { margin: 0; font-size: var(--mt-ds-font-body); line-height: var(--mt-ds-line-body); }
</style>
