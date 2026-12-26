<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import AppFieldLabel from '../../../design/components/AppFieldLabel.vue';
import AppDetailList from '../../../design/components/AppDetailList.vue';
import type { WorkflowPlatform } from '../data/model';
const props = defineProps<{ platformCode?: string; formCode?: string; platforms: WorkflowPlatform[]; readonly?: boolean; disabled?: boolean; submitted?: boolean; stacked?: boolean }>();
const emit = defineEmits<{ 'update:platformCode': [value: string]; 'update:formCode': [value: string] }>();
const { t, locale } = useI18n();
const platform = computed(() => props.platforms.find(item => item.code === props.platformCode));
const form = computed(() => platform.value?.forms.find(item => item.code === props.formCode));
function name(item?: { name: string; nameEn?: string }) { return item ? (locale.value === 'en-US' ? item.nameEn || item.name : item.name) : t('workflow.bindingPending'); }
function changePlatform(value: unknown) { emit('update:platformCode', String(value ?? '')); emit('update:formCode', ''); }
</script>
<template>
  <AppDetailList v-if="readonly" :fields="[
    { key: 'platformCode', label: t('workflow.platformCode'), value: platform ? name(platform) : platformCode || t('workflow.bindingPending') },
    { key: 'formCode', label: t('workflow.formCode'), value: form ? name(form) : formCode || t('workflow.bindingPending') },
  ]" />
  <div v-else class="binding-fields" :class="{ 'binding-fields--stacked': stacked }">
    <a-form-item required :validate-status="submitted && !platformCode ? 'error' : undefined" :help="submitted && !platformCode ? t('common.requiredSelect', { field: t('workflow.platformCode') }) : undefined">
      <template #label><AppFieldLabel :text="t('workflow.platformCode')" /></template>
      <a-select :model-value="platformCode" allow-search :disabled="disabled" :aria-label="t('workflow.platformCode')" :placeholder="t('workflow.choosePlatform')" @change="changePlatform">
        <a-option v-for="item in platforms" :key="item.code" :value="item.code">{{ name(item) }}</a-option>
      </a-select>
    </a-form-item>
    <a-form-item required :validate-status="submitted && !formCode ? 'error' : undefined" :help="submitted && !formCode ? t('common.requiredSelect', { field: t('workflow.formCode') }) : undefined">
      <template #label><AppFieldLabel :text="t('workflow.formCode')" /></template>
      <a-select :model-value="formCode" allow-search :disabled="disabled || !platformCode" :aria-label="t('workflow.formCode')" :placeholder="t('workflow.chooseForm')" @change="emit('update:formCode', String($event ?? ''))">
        <a-option v-for="item in platform?.forms ?? []" :key="item.code" :value="item.code">{{ name(item) }}</a-option>
        <template #empty>{{ t('workflow.noRegisteredForms') }}</template>
      </a-select>
    </a-form-item>
  </div>
</template>
<style scoped>
.binding-fields { display: flex; flex-wrap: wrap; gap: 16px; }
.binding-fields :deep(.arco-form-item) { flex: 1 1 200px; min-width: 0; }
.binding-fields--stacked { display: block; }
</style>
