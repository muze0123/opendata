import type { Composer } from 'vue-i18n';
import type { ACTION_CODES, MODULE_CODES } from './data/roles';
export function actionLabel(t: Composer['t'], code: typeof ACTION_CODES[number]) { return t(`roleManagement.actions.${code}`); }
export function moduleLabel(t: Composer['t'], code: typeof MODULE_CODES[number]) { return t(`roleManagement.modules.${code}`); }
/** 权限矩阵一级 Tab 的应用名（OpenData 本系统 / 子应用），文案键集中在 roleManagement.apps。 */
export function appLabel(t: Composer['t'], appId: string) { return t(`roleManagement.apps.${appId}`); }
/** 二级功能行名：命中 roleManagement.modules.{page} 时用文案，未登记的业务键原样展示。 */
export function pageLabel(t: Composer['t'], page: string) {
  const key = `roleManagement.modules.${page}`;
  const text = t(key);
  return text === key ? page : text;
}
