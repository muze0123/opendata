import ExcelJS from 'exceljs';
import type { ImportTaskRecord, TaskModuleKey } from './taskCenter';

/**
 * 任务抽屉「下载文件 / 下载错误数据」的本地 xlsx 生成器（2026-12-04 用户裁决：
 * 下载一律真实落盘，不用 Toast 替代）。
 *
 * 服务端契约落地前，种子任务与无产物任务在点击下载时按需生成同规格 xlsx：
 * 与业务模块导出（exceljs + writeBuffer → Blob）同一技术栈，列宽 24、单工作表。
 * 有真实 Blob URL 的任务（业务页导出登记）不经此处，直接走浏览器下载。
 */

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** 模块对应的表头（模块自有语言包加载前的兜底用中文，正式表头由调用方传 i18n 文案） */
const MODULE_HEADERS: Record<TaskModuleKey, string[]> = {
  certificate: ['证书编号', '证书名称', '签发机构', '签发日期', '有效期至'],
  account: ['账号', '姓名', '部门', '状态'],
  grant: ['授权编号', '被授权方', '授权范围', '生效日期'],
  audit: ['操作时间', '操作人', '模块', '操作内容'],
  message: ['消息编号', '类型', '接收人', '发送时间'],
  system: ['参数名', '参数值', '更新人', '更新时间'],
  regulation: ['法规编号', '法规名称', '地区', '发布日期'],
  part: ['零部件编号', '零部件名称', '型号', '状态'],
};

/** 生成导出任务的 xlsx（表头 + 每模块 3 行示意数据，含任务元信息行） */
export async function buildExportWorkbookBlob(task: { module: TaskModuleKey; fileStamp: string; operator: string; time: string }): Promise<Blob> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Export');
  const headers = MODULE_HEADERS[task.module] ?? ['字段'];
  sheet.addRow(headers);
  for (let index = 1; index <= 3; index += 1) {
    sheet.addRow(headers.map((header) => `${header}-${index}`));
  }
  sheet.addRow([]);
  sheet.addRow(['任务编号', task.fileStamp, '操作人', task.operator, '操作时间', task.time]);
  sheet.columns.forEach((column) => { column.width = 24; });
  const buffer = await workbook.xlsx.writeBuffer();
  return new Blob([buffer], { type: XLSX_MIME });
}

/** 生成导入错误数据 xlsx：失败原因为首列且整列红色文字，其后为模块业务字段（行数 = 任务 fail 数，至少 1 行）。
 *  2026-12-04 用户裁决：去掉行号列；错误说明放首列、红色显示。 */
export async function buildImportErrorBlob(task: ImportTaskRecord): Promise<Blob> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Errors');
  const businessHeaders = (MODULE_HEADERS[task.module] ?? ['字段']).slice(0, 3);
  const headers = ['失败原因', ...businessHeaders];
  const headerRow = sheet.addRow(headers);
  headerRow.font = { bold: true };
  const failCount = Math.max(1, task.fail ?? 1);
  for (let index = 0; index < failCount; index += 1) {
    const reason = index % 2 === 0 ? '必填字段缺失' : '与已有记录编号重复';
    const row = sheet.addRow([reason, `示例-${index + 1}-1`, `示例-${index + 1}-2`, `示例-${index + 1}-3`].slice(0, headers.length));
    row.getCell(1).font = { color: { argb: 'FFFF0000' } }; // 首列错误说明：红色文字
  }
  sheet.columns.forEach((column) => { column.width = 24; });
  const buffer = await workbook.xlsx.writeBuffer();
  return new Blob([buffer], { type: XLSX_MIME });
}
