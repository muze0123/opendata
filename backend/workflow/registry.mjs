import { readFileSync } from 'node:fs';
import { defaultFormFields, FIELD_OPERATORS } from './form-fields.mjs';
const defaults = [{ code: 'opendata', name: 'OpenData', forms: [
  { code: 'regulation', name: '法规', nameEn: 'Regulation' },
  { code: 'certificate', name: '证书', nameEn: 'Certificate' },
  { code: 'part', name: '零部件', nameEn: 'Part' },
  { code: 'vehicle', name: '车型车辆', nameEn: 'Vehicle' },
  { code: 'task-center', name: '任务中心', nameEn: 'Task center' },
  { code: 'activity-extension', name: '申请延期', nameEn: 'Extension request' },
  { code: 'activity-risk', name: '添加风险', nameEn: 'Risk handling' },
] }, { code: 'hmg', name: 'HMG', forms: [
  { code: 'certificate-management', name: '证书管理', nameEn: 'Certificate management' },
  { code: 'task-fill-template', name: '任务填写模版', nameEn: 'Task entry template' },
  { code: 'document-export-template', name: '文档导出模版', nameEn: 'Document export template' },
] }, { code: 'ecoc', name: 'ECOC', forms: [
  { code: 'whole-order-review', name: '整单审核', nameEn: 'Whole order review' },
  { code: 'vin-review', name: 'VIN逐车审核', nameEn: 'VIN review' },
] }];
export const platforms = process.env.WORKFLOW_CATALOG_FILE
  ? JSON.parse(readFileSync(process.env.WORKFLOW_CATALOG_FILE, 'utf8')) : defaults;
if (!Array.isArray(platforms)) throw new Error('Invalid workflow platform registry');
const codes = new Set();
for (const platform of platforms) {
  if (!/^[A-Za-z0-9._-]{1,64}$/.test(platform.code) || !platform.name || codes.has(platform.code) || !Array.isArray(platform.forms)) throw new Error('Invalid workflow platform registry');
  codes.add(platform.code);
  const forms = new Set();
  for (const form of platform.forms) {
    if (!/^[A-Za-z0-9._-]{1,64}$/.test(form.code) || !form.name || forms.has(form.code)) throw new Error('Invalid workflow form registry');
    forms.add(form.code);
    form.fields ??= defaultFormFields(platform.code, form.code);
    if (!Array.isArray(form.fields)) throw new Error('Invalid workflow form fields');
    const fieldCodes = new Set();
    for (const field of form.fields) {
      if (!/^[A-Za-z][A-Za-z0-9._-]{0,199}$/.test(field.code) || !field.name || !FIELD_OPERATORS[field.type] || fieldCodes.has(field.code)) throw new Error('Invalid workflow form field');
      fieldCodes.add(field.code);
      if (field.type === 'enum' && (!Array.isArray(field.options) || !field.options.length || field.options.some(option => typeof option.value !== 'string' || !option.label))) throw new Error('Invalid workflow field options');
    }
  }
}

export function formFields(definition) { return platforms.find(p => p.code === definition.platformCode)?.forms.find(f => f.code === definition.formCode)?.fields ?? []; }
