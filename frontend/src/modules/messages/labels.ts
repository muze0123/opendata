import type { Composer } from 'vue-i18n';
import type { MessageCode } from './store';

/** 分类名，用于消息类型筛选下拉。 */
export function messageTypeLabel(t: Composer['t'], code: MessageCode) {
  return t(`mc.types.${code}`);
}
/** 消息标题。 */
export function messageTitleLabel(t: Composer['t'], code: MessageCode) {
  return t(`mc.titles.${code}`);
}
/** 消息正文。 */
export function messageDetailLabel(t: Composer['t'], code: MessageCode) {
  return t(`mc.details.${code}`);
}
/** 系统公告内容；发版公告为多行发布说明，系统通知为单行简短内容。 */
export function messageBulletinLabel(t: Composer['t'], code: string) {
  return t(`mc.bulletins.${code}`);
}
