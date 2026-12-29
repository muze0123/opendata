<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { IconLeft, IconRight } from '@arco-design/web-vue/es/icon';

const props = defineProps<{ page: number; pageSize: number; total: number }>();
const emit = defineEmits<{ 'update:page': [number]; 'update:pageSize': [number] }>();
const { t } = useI18n();

const totalPages = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize)));
const pageNumbers = computed(() => {
  const start = Math.max(1, Math.min(props.page - 2, totalPages.value - 4));
  const end = Math.min(totalPages.value, start + 4);
  return Array.from({ length: end - start + 1 }, (_, index) => start + index);
});
const jumpPage = ref(props.page);
watch(() => props.page, value => { jumpPage.value = value; });

function setPage(next: number) {
  emit('update:page', Math.max(1, Math.min(next, totalPages.value)));
}
function goToJumpPage() {
  if (jumpPage.value) setPage(jumpPage.value);
}
function onPageSizeChange(size: unknown) {
  const value = Number(size);
  if (!Number.isFinite(value) || value < 1) return;
  emit('update:pageSize', value);
  emit('update:page', 1);
}
</script>

<template>
  <nav class="mcp-pagination app-pagination" :aria-label="t('mcp.pagination.navigation')">
    <span class="pagination-total">{{ t('mcp.pagination.total', { count: total }) }}</span>
    <div class="pagination-pages">
      <a-select class="app-page-size" :model-value="pageSize" :aria-label="t('mcp.pagination.pageSizeAria')" @update:model-value="onPageSizeChange">
        <a-option v-for="size in [10, 20, 50, 100]" :key="size" :value="size">{{ t('mcp.pagination.perPage', { count: size }) }}</a-option>
      </a-select>
      <button class="pagination-arrow" type="button" :disabled="page === 1" :aria-label="t('mcp.pagination.previous')" @click="setPage(page - 1)"><IconLeft /></button>
      <button
        v-for="number in pageNumbers"
        :key="number"
        class="pagination-number"
        :class="{ active: page === number }"
        type="button"
        :aria-current="page === number ? 'page' : undefined"
        @click="setPage(number)"
      >{{ number }}</button>
      <button class="pagination-arrow" type="button" :disabled="page === totalPages" :aria-label="t('mcp.pagination.next')" @click="setPage(page + 1)"><IconRight /></button>
    </div>
    <span class="pagination-jump-label">{{ t('mcp.pagination.jumpTo') }}</span>
    <a-input-number v-model="jumpPage" class="app-page-jump" :min="1" :max="totalPages" hide-button @press-enter="goToJumpPage" />
    <span class="pagination-total-pages">{{ t('mcp.pagination.totalPages', { count: totalPages }) }}</span>
  </nav>
</template>

<style scoped>
.mcp-pagination {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: var(--mt-ds-space-2) var(--mt-ds-space-4);
  padding: var(--mt-ds-space-3) 0;
  font-size: var(--mt-ds-font-body);
  font-weight: var(--mt-ds-weight-body);
  line-height: var(--mt-ds-line-body);
}
.pagination-pages { display: flex; align-items: center; flex-wrap: wrap; gap: var(--mt-ds-space-1); }
.pagination-total, .pagination-jump-label, .pagination-total-pages { color: var(--color-text-2); }
@media (max-width: 760px) {
  .mcp-pagination { justify-content: flex-start; }
}
</style>
