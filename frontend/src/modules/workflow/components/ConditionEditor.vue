<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { IconPlus, IconDelete } from '@arco-design/web-vue/es/icon';
import { FIELD_CODES, newCondition, type Condition, type Leaf, type FormField } from '../data/model';
import { fieldLabel, valueLabel } from '../labels';
const props = withDefaults(defineProps<{ group: Condition; type: string; dictionaries: Record<string, string[]>; fields?: FormField[]; depth?: number; readonly?: boolean }>(), { depth: 1, fields: () => [] });
const { t, locale } = useI18n();
const uuid = () => crypto.randomUUID();
const metadata = (code: string) => props.fields.find(field => `form.${field.code}` === code);
const fieldType = (code: string) => metadata(code)?.type ?? (code === 'returnCount' ? 'number' : 'enum');
const fieldName = (field: FormField) => locale.value === 'en-US' ? field.nameEn || field.name : field.name;
const isEmpty = (leaf: Leaf) => !leaf.operator || ['empty', 'notEmpty'].includes(leaf.operator);
function reset(leaf: Leaf) { leaf.operator = ''; leaf.value = ''; }
function resetValue(leaf: Leaf) { leaf.value = ['in','notIn'].includes(leaf.operator) ? [] : fieldType(leaf.field) === 'number' ? 0 : fieldType(leaf.field) === 'boolean' ? true : ''; }
function operators(code: string) {
  if (code === 'returnCount') return ['eq','gt','gte','lt','lte'];
  return { text: ['eq','ne','contains','notContains','empty','notEmpty'], number: ['eq','ne','gt','gte','lt','lte','empty','notEmpty'], date: ['eq','ne','gt','gte','lt','lte','empty','notEmpty'], enum: ['eq','ne','in','notIn','empty','notEmpty'], boolean: ['eq','ne','empty','notEmpty'] }[fieldType(code)];
}
function options(code: string) {
  const field = metadata(code);
  if (field) return (field.options ?? []).map(option => ({ value: option.value, label: locale.value === 'en-US' ? option.labelEn || option.label : option.label }));
  return (props.dictionaries[code] ?? []).map(value => ({ value, label: valueLabel(t, value) }));
}
</script>
<template>
  <div class="condition-group">
    <div class="condition-tools">
      <a-select v-model="group.logic" :disabled="readonly" :aria-label="t('workflow.logic')" style="width:90px"><a-option value="and">{{ t('workflow.and') }}</a-option><a-option value="or">{{ t('workflow.or') }}</a-option></a-select>
      <template v-if="!readonly"><a-button size="small" @click="group.children.push({ id: uuid(), field: '', operator: '', value: '' })"><IconPlus />{{ t('workflow.addCondition') }}</a-button><a-button v-if="depth < 3" size="small" @click="group.children.push(newCondition())">{{ t('workflow.addGroup') }}</a-button></template>
    </div>
    <div v-for="(child,index) in group.children" :key="child.id" class="condition-child">
      <ConditionEditor v-if="'logic' in child" :group="child" :type="type" :dictionaries="dictionaries" :fields="fields" :depth="depth+1" :readonly="readonly" />
      <div v-else class="condition-item">
        <div class="condition-row">
          <a-select v-model="child.field" allow-search :disabled="readonly" :aria-label="t('workflow.field')" :placeholder="t('workflow.field')" @change="reset(child)">
            <a-optgroup v-if="fields.length" :label="t('workflow.businessFields')"><a-option v-for="field in fields" :key="field.code" :value="`form.${field.code}`">{{ fieldName(field) }}</a-option></a-optgroup>
            <a-optgroup :label="t('workflow.systemFields')"><a-option v-for="field in FIELD_CODES.filter(f => type === 'project' || ['approvalResult','returnCount'].includes(f))" :key="field" :value="field">{{ fieldLabel(t,field) }}</a-option></a-optgroup>
          </a-select>
          <a-select v-model="child.operator" :disabled="readonly || !child.field" :aria-label="t('workflow.operator')" :placeholder="t('workflow.operator')" @change="resetValue(child)"><a-option v-for="op in operators(child.field)" :key="op" :value="op">{{ t(`workflow.operators.${op}`) }}</a-option></a-select>
          <a-input-number v-if="fieldType(child.field)==='number'" v-model="child.value as number" :min="child.field==='returnCount' ? 0 : metadata(child.field)?.min" :max="metadata(child.field)?.max" :precision="child.field==='returnCount' ? 0 : metadata(child.field)?.precision" :disabled="readonly || isEmpty(child)" :aria-label="t('workflow.value')" />
          <a-date-picker v-else-if="fieldType(child.field)==='date'" v-model="child.value as string" value-format="YYYY-MM-DD" :disabled="readonly || isEmpty(child)" :aria-label="t('workflow.value')" :placeholder="t('workflow.value')" />
          <a-select v-else-if="fieldType(child.field)==='boolean'" v-model="child.value as boolean" :disabled="readonly || isEmpty(child)" :aria-label="t('workflow.value')"><a-option :value="true">{{ t('workflow.yes') }}</a-option><a-option :value="false">{{ t('workflow.no') }}</a-option></a-select>
          <a-input v-else-if="fieldType(child.field)==='text'" v-model="child.value as string" :max-length="metadata(child.field)?.maxLength" :disabled="readonly || isEmpty(child)" :aria-label="t('workflow.value')" :placeholder="t('workflow.value')" />
          <a-select v-else v-model="child.value as string | string[]" allow-search :multiple="['in','notIn'].includes(child.operator)" :disabled="readonly || isEmpty(child)" :aria-label="t('workflow.value')" :placeholder="t('workflow.value')"><a-option v-for="option in options(child.field)" :key="option.value" :value="option.value">{{ option.label }}</a-option></a-select>
        </div>
        <div v-if="metadata(child.field)" class="field-properties">{{ t('workflow.fieldType') }}{{ t(`workflow.fieldTypes.${fieldType(child.field)}`) }}<template v-if="metadata(child.field)?.required"> · {{ t('workflow.requiredField') }}</template><template v-if="metadata(child.field)?.maxLength"> · {{ t('workflow.fieldMaxLength', { count: metadata(child.field)?.maxLength }) }}</template></div>
      </div>
      <a-button v-if="!readonly" :aria-label="t('workflow.delete')" @click="group.children.splice(index,1)"><IconDelete /></a-button>
    </div>
  </div>
</template>
<style scoped>
.condition-group {
  border-left: 2px solid var(--app-color-primary);
  padding: 12px;
  background: var(--app-surface-container);
  min-width: 0;
}
.condition-tools {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}
.condition-child {
  display: flex;
  gap: 8px;
  align-items: start;
  margin-top: 8px;
}
.condition-child > .condition-group {
  flex: 1;
}
.condition-item { flex: 1; min-width: 0; }
.field-properties { margin-top: 4px; color: var(--app-text-muted); font-size: 12px; }
.condition-row {
  display: grid;
  grid-template-columns: 1.2fr 1fr 1fr;
  gap: 8px;
  flex: 1;
  min-width: 0;
}
@media (max-width: 700px) {
  .condition-row {
    grid-template-columns: 1fr;
  }
}
</style>
