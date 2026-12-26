/**
 * 版本号输入约束（全局规范，2026-12-26 用户裁决）：
 * 仅支持英文、数字及特殊符号（即 ASCII 可打印字符），不支持中文（CJK）。
 *
 * 落地方式：组件内输入实时过滤 + 表单校验兜底。粘贴、输入法组合输入（compositionstart/end）
 * 场景下 Arco Input 的 @input 事件在中文落字时同样触发，过滤函数在写入 model 前剥掉 CJK 字符，
 * 因此键入的中文不会出现在输入框中；若历史数据/程序化赋值已含中文，提交校验兜底报字段级错误。
 */

/** 判定是否为版本号允许的字符：ASCII 可打印字符（0x20-0x7E），排除全部 CJK 与全角。 */
export function isVersionChar(ch: string): boolean {
  const code = ch.codePointAt(0) ?? 0;
  return code >= 0x20 && code <= 0x7e;
}

/** 过滤版本号输入：剥掉所有非 ASCII 可打印字符（含中文、全角、控制符），其余字符（英文、数字、特殊符号）保留。 */
export function sanitizeVersionInput(value: string): string {
  return Array.from(value).filter(isVersionChar).join('');
}

/** 校验版本号是否合法：非空字符串且全部字符为 ASCII 可打印。 */
export function isValidVersionValue(value: string): boolean {
  return value.length > 0 && Array.from(value).every(isVersionChar);
}
