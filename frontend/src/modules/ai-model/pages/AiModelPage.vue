<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { Message } from '@arco-design/web-vue';
import AppFormLayout from '../../../design/components/AppFormLayout.vue';
import AppFieldLabel from '../../../design/components/AppFieldLabel.vue';
import { AiApiError, loadModel, saveModel, testModel, type ModelConfiguration, type ModelSettings } from '../api';

const { t, te, locale } = useI18n();
const configuration = ref<ModelConfiguration>();
const settings = ref<ModelSettings>();
const drafts: Partial<Record<ModelSettings['format'], ModelSettings>> = {};
const efforts = ['low', 'medium', 'high', 'xhigh', 'max'];
const tested = ref(false);
const apiKey = ref('');
const egressConfirmed = ref(false);
const formModel = computed(() => ({ ...settings.value, apiKey: apiKey.value, egressConfirmed: egressConfirmed.value }));
const loading = ref(true);
const operation = ref<'save' | 'test'>();
const error = ref('');
const formRef = ref<{ validate: () => Promise<unknown> }>();
const activeFormat = computed(() => configuration.value?.settings.format === 'anthropic' ? 'Claude API' : 'OpenAI API');
const sameEndpoint = computed(() => {
  const saved = configuration.value?.settings;
  const draft = settings.value;
  return Boolean(saved && draft && saved.format === draft.format && saved.internal === draft.internal
    && saved.baseUrl.trim() === draft.baseUrl.trim());
});
const canReuseKey = computed(() => sameEndpoint.value && Boolean(configuration.value?.hasApiKey));
const sameDestination = computed(() => sameEndpoint.value
  && configuration.value?.settings.modelName.trim() === settings.value?.modelName.trim());
const needsConfirmation = computed(() => !settings.value?.internal && !egressConfirmed.value
  && !(sameDestination.value && configuration.value?.confirmedAt));
const canTest = computed(() => Boolean(settings.value?.baseUrl.trim() && settings.value?.modelName.trim()
  && (apiKey.value.trim() || canReuseKey.value) && settings.value.maxOutputTokens
  && settings.value.timeoutSeconds && !needsConfirmation.value));
const confirmationTime = computed(() => configuration.value?.confirmedAt
  ? new Date(configuration.value.confirmedAt).toLocaleString(locale.value) : '');

function showError(cause: unknown) {
  const key = cause instanceof AiApiError ? `aiModel.errors.${cause.code}` : '';
  error.value = key && te(key) ? t(key) : t('aiModel.errors.SERVICE_UNAVAILABLE');
}

function changeFormat(format: ModelSettings['format']) {
  const previous = settings.value;
  if (!previous || previous.format === format) return;
  drafts[previous.format] = { ...previous };
  settings.value = drafts[format] ? { ...drafts[format] } : {
    ...previous, format, baseUrl: format === 'openai' && !previous.internal ? 'https://api.openai.com/v1' : '',
    modelName: '', effort: 'medium', maxOutputTokens: format === 'openai' ? 8192 : 64000, timeoutSeconds: 300,
  };
  apiKey.value = '';
}

watch(() => [settings.value?.format, settings.value?.internal, settings.value?.baseUrl, settings.value?.modelName], () => {
  egressConfirmed.value = false;
}, { flush: 'sync' });
watch(formModel, () => { tested.value = false; error.value = ''; }, { flush: 'sync' });

function apply(value: ModelConfiguration) {
  configuration.value = value;
  delete drafts.anthropic;
  delete drafts.openai;
  settings.value = { ...value.settings };
  apiKey.value = '';
  egressConfirmed.value = false;
}

async function load() {
  loading.value = true;
  error.value = '';
  try { apply(await loadModel()); }
  catch (cause) { showError(cause); }
  finally { loading.value = false; }
}

async function submit(action: 'save' | 'test') {
  if (!settings.value || operation.value) return;
  operation.value = action;
  error.value = '';
  try {
    if (await formRef.value?.validate()) return;
    const update = {
      settings: { ...settings.value, baseUrl: settings.value.baseUrl.trim(), modelName: settings.value.modelName.trim() },
      apiKey: apiKey.value.trim(),
      egressConfirmed: egressConfirmed.value,
    };
    if (!(update.settings.baseUrl && update.settings.modelName && (update.apiKey || canReuseKey.value))) {
      error.value = t('aiModel.errors.AI_REQUIRED_FIELDS');
      return;
    }
    if ((action === 'test' || update.settings.enabled) && needsConfirmation.value) {
      error.value = t('aiModel.errors.AI_EGRESS_REQUIRED');
      return;
    }
    if (action === 'save') {
      apply(await saveModel(update));
      Message.success(t('aiModel.saved'));
    } else {
      await testModel(update);
      tested.value = true;
    }
  } catch (cause) {
    showError(cause);
  } finally {
    operation.value = undefined;
  }
}

onMounted(load);
</script>

<template>
  <section class="ai-model">
    <a-skeleton v-if="loading" animation><a-skeleton-line :rows="6" /></a-skeleton>
    <template v-else-if="settings">
      <a-tag v-if="configuration?.settings.enabled" color="green" class="model-status">
        {{ t('aiModel.active', { format: activeFormat }) }}
      </a-tag>
      <AppFormLayout>
        <a-form ref="formRef" :model="formModel" layout="vertical" :disabled="Boolean(operation)" scroll-to-first-error @submit-success="submit('save')">
          <section class="model-section">
            <h2>{{ t('aiModel.connectionSection') }}</h2>
            <a-form-item field="format">
              <template #label><AppFieldLabel as="span" :text="t('aiModel.format')" /></template>
              <a-radio-group :model-value="settings.format" @change="changeFormat($event === 'openai' ? 'openai' : 'anthropic')">
                <a-radio value="anthropic">Anthropic</a-radio>
                <a-radio value="openai">OpenAI</a-radio>
              </a-radio-group>
            </a-form-item>
            <a-form-item field="internal">
              <div>
                <a-checkbox v-model="settings.internal" @change="egressConfirmed = false">{{ t('aiModel.internal') }}</a-checkbox>
                <div class="model-help">{{ t('aiModel.internalHelp') }}</div>
              </div>
            </a-form-item>
            <p v-if="settings.format === 'openai'" class="model-help model-format-help">{{ t('aiModel.openaiHelp') }}</p>
            <a-form-item field="baseUrl" required :rules="[{ required: true, message: t('aiModel.enter', { field: t('aiModel.baseUrl') }) }]">
              <template #label><AppFieldLabel as="span" :text="t('aiModel.baseUrl')" /></template>
              <a-input v-model="settings.baseUrl" allow-clear :max-length="2048" :placeholder="t('aiModel.enter', { field: t('aiModel.baseUrl') })" />
              <template v-if="settings.format === 'openai'" #extra>{{ t('aiModel.deepseek') }}</template>
            </a-form-item>
            <a-form-item field="modelName" required :rules="[{ required: true, message: t('aiModel.enter', { field: t('aiModel.modelName') }) }]">
              <template #label><AppFieldLabel as="span" :text="t('aiModel.modelName')" /></template>
              <a-input v-model="settings.modelName" allow-clear :max-length="200" :placeholder="t('aiModel.enter', { field: t('aiModel.modelName') })" />
            </a-form-item>
            <a-form-item field="apiKey" :required="!canReuseKey">
              <template #label><AppFieldLabel as="span" text="API Key" /></template>
              <a-input-password v-model="apiKey" autocomplete="new-password" :max-length="2048"
                :placeholder="canReuseKey ? t('aiModel.keepKey') : t('aiModel.enter', { field: 'API Key' })" />
            </a-form-item>
          </section>
          <section class="model-section">
            <h2>{{ t('aiModel.outputSection') }}</h2>
            <a-form-item v-if="settings.format === 'anthropic'" field="effort">
              <template #label><AppFieldLabel as="span" :text="t('aiModel.effort')" /></template>
              <a-select v-model="settings.effort" :options="efforts" />
              <template #extra>{{ t('aiModel.effortHelp') }}</template>
            </a-form-item>
            <a-form-item field="maxOutputTokens" required :rules="[{ required: true, message: t('aiModel.enter', { field: t('aiModel.maxOutputTokens') }) }]">
              <template #label><AppFieldLabel as="span" :text="t('aiModel.maxOutputTokens')" /></template>
              <a-input-number v-model="settings.maxOutputTokens" mode="button" :min="1" :max="128000" :precision="0" :placeholder="t('aiModel.enter', { field: t('aiModel.maxOutputTokens') })" />
            </a-form-item>
            <a-form-item field="timeoutSeconds" required :rules="[{ required: true, message: t('aiModel.enter', { field: t('aiModel.timeoutSeconds') }) }]">
              <template #label><AppFieldLabel as="span" :text="t('aiModel.timeoutSeconds')" /></template>
              <a-input-number v-model="settings.timeoutSeconds" mode="button" :min="1" :max="600" :precision="0" :placeholder="t('aiModel.enter', { field: t('aiModel.timeoutSeconds') })" />
            </a-form-item>
          </section>
          <section class="model-section">
            <h2>{{ t('aiModel.activationSection') }}</h2>
            <a-form-item field="enabled">
              <template #label><AppFieldLabel as="span" :text="t('aiModel.enabled')" /></template>
              <a-switch v-model="settings.enabled" :aria-label="t('aiModel.enabled')" />
            </a-form-item>
            <a-form-item v-if="!settings.internal" field="egressConfirmed">
              <template #label><AppFieldLabel as="span" :text="t('aiModel.egress')" /></template>
              <div>
                <a-alert type="warning">{{ t('aiModel.egressHelp') }}</a-alert>
                <a-checkbox v-model="egressConfirmed" class="model-confirm">{{ t('aiModel.confirmed') }}</a-checkbox>
                <div v-if="confirmationTime && sameDestination" class="model-help">
                  {{ t('aiModel.lastConfirmed', { user: configuration?.confirmedBy, time: confirmationTime }) }}
                </div>
              </div>
            </a-form-item>
          </section>
          <div class="model-actions">
            <a-alert v-if="tested && !error" type="success" class="model-status">{{ t('aiModel.connected') }}</a-alert>
            <a-alert v-if="error" type="error" class="model-status">{{ error }}</a-alert>
            <a-space>
              <a-button type="primary" html-type="submit" :loading="operation === 'save'" :disabled="operation === 'test'">{{ t('aiModel.save') }}</a-button>
              <a-button :loading="operation === 'test'" :disabled="operation === 'save' || !canTest" @click="submit('test')">{{ t('aiModel.test') }}</a-button>
            </a-space>
          </div>
        </a-form>
      </AppFormLayout>
    </template>
    <a-space v-else direction="vertical">
      <a-alert type="error">{{ error }}</a-alert>
      <a-button @click="load">{{ t('aiModel.retry') }}</a-button>
    </a-space>
  </section>
</template>

<style scoped>
.ai-model { padding: var(--mt-ds-space-4); background: var(--app-surface); }
.model-section + .model-section, .model-actions { border-top: 1px solid var(--color-border-2); padding-top: var(--mt-ds-space-4); }
.model-section h2 { margin: 0 0 var(--mt-ds-space-4); font-size: var(--mt-ds-font-body); }
.model-format-help { margin: 0 0 var(--mt-ds-space-4); }
.model-status { margin-bottom: var(--mt-ds-space-4); }
.model-help { color: var(--mt-ds-text-secondary); }
.model-confirm { margin-top: var(--mt-ds-space-2); }
</style>
