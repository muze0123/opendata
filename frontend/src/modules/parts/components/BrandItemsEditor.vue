<script setup lang="ts">
/**
 * 商标结构化表格编辑器（2026-12-03 用户裁决，替代 wangEditor 富文本）。
 * 默认一行；只有一行时操作列仅「+」，两行及以上同时显示「+」「-」。
 * 每行类型为商标名称（文本输入，≤100 字）或商标图片（单个文件，≤20MB）；上传后隐藏上传按钮显示图片，删除后恢复上传按钮。
 */
import { computed, onBeforeUnmount } from 'vue';
import { useI18n } from 'vue-i18n';
import { Message } from '@arco-design/web-vue';
import { IconClose, IconMinus, IconPlus } from '@arco-design/web-vue/es/icon';
import { emptyBrandItem, type BrandItem, type BrandType } from '../data/parts';

const props = defineProps<{ label: string }>();
const value = defineModel<BrandItem[]>({ default: () => [emptyBrandItem()] });
const { t } = useI18n();

const items = computed<BrandItem[]>(() => value.value?.length ? value.value : [emptyBrandItem()]);
const typeOptions = computed(() => [
  { value: 'name', label: t('parts.brandType.name') },
  { value: 'image', label: t('parts.brandType.image') },
]);

function commit(next: BrandItem[]) { value.value = next; }
function addItem(id: string) {
  const index = items.value.findIndex(item => item.id === id);
  if (index < 0) return;
  const next = [...items.value];
  next.splice(index + 1, 0, emptyBrandItem());
  commit(next);
}
function removeItem(id: string) {
  if (items.value.length <= 1) return;
  commit(items.value.filter(item => item.id !== id));
}
function setType(id: string, type: BrandType) {
  commit(items.value.map(item => item.id === id
    ? { ...item, type, value: type === 'name' ? item.value : '', image: type === 'image' ? item.image : undefined }
    : item));
}
/** 商标名称上限 100 字：max-length 负责输入截断，这里兜住程序化赋值与输入法组合态溢出。 */
const BRAND_NAME_MAX = 100;
function setName(id: string, text: string) {
  const next = text.slice(0, BRAND_NAME_MAX);
  commit(items.value.map(item => item.id === id ? { ...item, value: next } : item));
}

/** 每个商标图片单元格内只有一个隐藏文件输入；按钮按行查找并触发。 */
function chooseImage(event: MouseEvent) {
  const cell = (event.currentTarget as HTMLElement)?.closest('td');
  cell?.querySelector<HTMLInputElement>('input[type="file"]')?.click();
}
function selectImage(item: BrandItem, event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  const supported = /^image\/(png|jpeg|gif|webp)$/i.test(file.type) || /\.(png|jpe?g|gif|webp)$/i.test(file.name);
  if (!supported || file.size > 20 * 1024 * 1024) {
    Message.error(t('parts.brandImageError'));
    return;
  }
  commit(items.value.map(row => row.id === item.id ? { ...row, image: { name: file.name, file } } : row));
}
function removeImage(id: string) {
  commit(items.value.map(item => item.id === id ? { ...item, image: undefined } : item));
}

const createdUrls: string[] = [];
const urlCache = new WeakMap<Blob, string>();
function imageUrl(item: BrandItem): string {
  if (!(item.image?.file instanceof Blob)) return '';
  const file = item.image.file;
  const cached = urlCache.get(file);
  if (cached) return cached;
  const url = URL.createObjectURL(file);
  urlCache.set(file, url);
  createdUrls.push(url);
  return url;
}
onBeforeUnmount(() => { createdUrls.forEach(url => URL.revokeObjectURL(url)); });
</script>

<template>
  <div class="brand-items" :aria-label="props.label">
    <table class="brand-items-table">
      <colgroup><col class="brand-type-col" /><col /><col class="brand-action-col" /></colgroup>
      <thead>
        <tr>
          <th scope="col">{{ t('parts.brandColumns.type') }}</th>
          <th scope="col">{{ t('parts.brandColumns.content') }}</th>
          <th scope="col">{{ t('parts.brandColumns.action') }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="item in items" :key="item.id">
          <td>
            <a-select
              :model-value="item.type || undefined"
              :options="typeOptions"
              :placeholder="t('parts.select')" :aria-label="t('parts.brandColumns.type')"
              class="brand-type-select"
              @update:model-value="setType(item.id, $event as BrandType)"
            />
          </td>
          <td>
            <a-input
              v-if="item.type === 'name'"
              :model-value="item.value"
              :placeholder="t('parts.input')" :aria-label="t('parts.brandColumns.content')" :max-length="100" allow-clear
              class="brand-value-input"
              @update:model-value="setName(item.id, $event)"
            />
            <div v-else-if="item.type === 'image'" class="brand-image-cell">
              <input type="file" accept=".png,.jpg,.jpeg,.gif,.webp" hidden @change="selectImage(item, $event)" />
              <div v-if="item.image" class="brand-image-preview">
                <img v-if="imageUrl(item)" :src="imageUrl(item)" :alt="item.image.name" />
                <span class="brand-image-name">{{ item.image.name }}</span>
                <a-button type="text" size="mini" class="brand-image-remove" :aria-label="t('parts.removeFile')" :title="t('parts.removeFile')" @click="removeImage(item.id)">
                  <template #icon><IconClose :size="14" /></template>
                </a-button>
              </div>
              <a-button v-else class="app-btn-neutral brand-upload" @click="chooseImage($event)">
                <template #icon><IconPlus :size="14" /></template>{{ t('parts.brandUpload') }}
              </a-button>
            </div>
            <span v-else class="brand-empty">--</span>
          </td>
          <td>
            <div class="brand-row-actions">
              <a-button type="text" size="mini" :aria-label="t('parts.brandAdd')" :title="t('parts.brandAdd')" @click="addItem(item.id)">
                <template #icon><IconPlus :size="16" /></template>
              </a-button>
              <a-button v-if="items.length > 1" type="text" size="mini" :aria-label="t('parts.brandRemove')" :title="t('parts.brandRemove')" @click="removeItem(item.id)">
                <template #icon><IconMinus :size="16" /></template>
              </a-button>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.brand-type-col { width: 30%; }
.brand-action-col { width: 80px; }
.brand-items { width: 100%; min-width: 0; }
.brand-items-table { width: 100%; table-layout: fixed; border-collapse: collapse; font-size: 14px; line-height: 22px; color: var(--color-text-1); }
.brand-items-table th,
.brand-items-table td { border: 1px solid var(--app-control-border); padding: 8px 12px; text-align: left; vertical-align: middle; }
.brand-items-table th { background: var(--color-fill-2); font-weight: var(--mt-ds-weight-body); }
.brand-type-select,
.brand-value-input { width: 100%; }
.brand-empty { color: var(--color-text-3); }
.brand-image-cell { width: 100%; min-width: 0; }
.brand-upload { max-width: 100%; }
.brand-image-preview { display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; min-width: 0; }
.brand-image-preview img { flex: none; width: 32px; height: 32px; object-fit: cover; border: 1px solid var(--app-control-border); border-radius: var(--mt-ds-control-radius); }
.brand-image-name { flex: 1; min-width: 0; overflow-wrap: anywhere; text-align: left; }
.brand-image-remove { flex: none; }
.brand-row-actions { display: flex; align-items: center; justify-content: center; gap: 8px; }
.brand-row-actions :deep(.arco-btn) { width: 24px; height: 24px; padding: 0; }
</style>

<style scoped>
.brand-row-actions :deep(.arco-btn:focus-visible) { outline: 2px solid var(--app-accent); outline-offset: 2px; }
.brand-items-table :deep(input::placeholder), .brand-items-table :deep(.arco-select-view-placeholder) { color: var(--color-text-3); opacity: 1; }
@media (max-width: 480px) {
  .brand-items-table th, .brand-items-table td { padding: 8px 6px; }
  .brand-type-col { width: 34%; }
  .brand-action-col { width: 64px; }
  .brand-image-preview { flex-wrap: wrap; }
}
</style>
