/** 静态演示数据层的种子常量（与后端默认值对齐）。 */

export const AI_DEFAULT_SETTINGS = {
  format: 'anthropic' as 'anthropic' | 'openai',
  baseUrl: '',
  modelName: '',
  effort: 'medium' as 'low' | 'medium' | 'high' | 'xhigh' | 'max',
  maxOutputTokens: 64000,
  timeoutSeconds: 300,
  internal: false,
  enabled: false,
};
