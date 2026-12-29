<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { IconRefresh, IconSearch } from '@arco-design/web-vue/es/icon';

defineEmits<{ query: []; reset: [] }>();
const { t } = useI18n();
</script>

<template>
  <form class="app-filter-strip mcp-filter-strip" @submit.prevent="$emit('query')">
    <slot />
    <div class="app-filter-actions">
      <a-button type="primary" html-type="submit"><template #icon><IconSearch /></template>{{ t('mcp.query') }}</a-button>
      <a-button class="app-btn-neutral" @click="$emit('reset')"><template #icon><IconRefresh /></template>{{ t('mcp.reset') }}</a-button>
    </div>
  </form>
</template>

<style scoped>
.mcp-filter-strip { display: flex; align-items: flex-end; flex-wrap: wrap; gap: var(--mt-ds-space-4); padding: var(--mt-ds-space-4); min-width: 0; background: var(--app-surface); }
:slotted(.app-filter-unit) { display: grid; grid-template-columns: minmax(0, var(--mt-ds-filter-width)); justify-items: start; gap: var(--mt-ds-space-1); min-width: 0; }
.mcp-filter-strip :deep(.mt-field-label) { color: var(--mt-ds-text-secondary); font-size: var(--mt-ds-font-caption); font-weight: var(--mt-ds-weight-body); line-height: var(--mt-ds-line-caption); }
.mcp-filter-strip :deep(.app-filter-control) { width: var(--mt-ds-filter-width); max-width: 100%; }
.app-filter-actions { display: flex; flex-wrap: wrap; gap: var(--mt-ds-space-4); }
@media (max-width: 760px) {
  :slotted(.app-filter-unit) { width: 100%; grid-template-columns: minmax(0, 1fr); }
  .mcp-filter-strip :deep(.app-filter-control) { width: 100%; }
}
</style>
