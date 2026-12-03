import ExcelJS from 'exceljs';
import type { AuditFieldChange, AuditRecord } from './audit';

/**
 * 审计报告导出（对齐 01 文档 F-AUDIT-06 / P7「导出审计报告」）。
 *
 * 只负责把已翻译好的行写成 xlsx；文案与翻译由页面层传入，
 * 保持本文件与 i18n 解耦。
 *
 * 变更明细（PRD §5.5）：主表「审计报告」保持一行一条记录，
 * 字段级 before/after 明细写入独立工作表「变更明细」，
 * 通过「审计编号」与主表关联，避免主表被多行拆散。
 */

const SHEET_NAME = '审计报告';
const CHANGES_SHEET_NAME = '变更明细';
const HEADERS = [
  '审计编号', '操作时间', '操作人', '角色', '应用平台', '操作模块',
  '操作类型', '操作摘要', '变更字段数', '结果',
];
const CHANGES_HEADERS = ['审计编号', '字段', '修改前', '修改后'];

export interface AuditExportInput {
  /** 已应用筛选后的记录（时间倒序） */
  records: AuditRecord[];
  /** 各枚举的展示文案（页面层用 t() 翻译好再传入） */
  text: (record: AuditRecord) => {
    role: string;
    actionType: string;
    module: string;
    platform: string;
    result: string;
  };
  /** 变更明细工作表文案（页面层用 t() 翻译好再传入） */
  changesText: {
    sheetName: string;
    headers: string[];
    emptyCell: string;
    /** 字段展示名：有分组时输出「分组 · 字段」，由页面层按语言拼好 */
    fieldText: (change: AuditFieldChange) => string;
  };
  /** 报告表头的元信息（生成时间、筛选条件说明），留空则不写说明行 */
  meta?: string[];
}

export async function makeAuditExport(input: AuditExportInput): Promise<Blob> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'app';
  const sheet = workbook.addWorksheet(SHEET_NAME, { views: [{ state: 'frozen', ySplit: 1 }] });
  sheet.addRow([...HEADERS]);
  sheet.getRow(1).font = { bold: true };
  sheet.getRow(1).height = 26;
  sheet.columns = [18, 21, 10, 12, 14, 12, 10, 52, 10, 8].map((width) => ({ width }));
  sheet.getColumn(2).numFmt = '@';

  input.records.forEach((record) => {
    const text = input.text(record);
    sheet.addRow([
      record.id, record.time, record.actor, text.role, text.platform, text.module,
      text.actionType, record.summary, record.changes.length, text.result,
    ]);
  });

  const changeRows = input.records.flatMap((record) =>
    record.changes.map((change) => [
      record.id, input.changesText.fieldText(change), change.before ?? input.changesText.emptyCell, change.after ?? input.changesText.emptyCell,
    ]),
  );
  if (changeRows.length) {
    const changes = workbook.addWorksheet(input.changesText.sheetName || CHANGES_SHEET_NAME, { views: [{ state: 'frozen', ySplit: 1 }] });
    changes.addRow([...(input.changesText.headers.length ? input.changesText.headers : CHANGES_HEADERS)]);
    changes.getRow(1).font = { bold: true };
    changes.getRow(1).height = 26;
    changes.columns = [18, 24, 30, 30].map((width) => ({ width }));
    changeRows.forEach((row) => changes.addRow(row));
  }

  if (input.meta?.length) {
    const help = workbook.addWorksheet('导出说明');
    input.meta.forEach((line) => help.addRow([line]));
    help.getColumn(1).width = 105;
  }

  return new Blob([await workbook.xlsx.writeBuffer() as BlobPart], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}
