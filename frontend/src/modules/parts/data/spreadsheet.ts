import ExcelJS from 'exceljs';
import { emptyPart, seedPart, type Part } from './parts';
import { isValidVersionValue } from '../../../shared/versionInput';

/** 导入导出列与抽屉字段保持一致（2026-11-23 重排）；商标结构化行与证书附件不随表格传输，需在导入后逐条补齐。 */
export const PART_SHEET_FIELDS = [
  'code', 'regulationCode', 'name', 'manufacturer', 'model', 'certificateNo', 'certificateVersion',
  'issueDate', 'issuer', 'agency', 'validUntil', 'versionNote',
] as const;

export async function exportParts(records: Part[], labels: string[]): Promise<Blob> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Parts');
  sheet.addRow(labels);
  for (const record of records) sheet.addRow(PART_SHEET_FIELDS.map(key => record[key]));
  sheet.columns.forEach(column => { column.width = 24; });
  const buffer = await workbook.xlsx.writeBuffer();
  return new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

/** 生成空白导入模板（表头 = 传入的本地化列名），供批量导入抽屉预生成下载。 */
export async function partsTemplateBlob(labels: string[]): Promise<Blob> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Parts');
  sheet.addRow(labels);
  sheet.columns.forEach(column => { column.width = 24; });
  return new Blob([await workbook.xlsx.writeBuffer() as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

export async function importParts(file: File, current: Part[], labels: string[][]): Promise<Part[]> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await file.arrayBuffer());
  const sheet = workbook.worksheets[0];
  if (!sheet) throw new Error('invalid');
  const headers = PART_SHEET_FIELDS.map((key, index) => {
    let found = 0;
    sheet.getRow(1).eachCell((cell, column) => { if ([key, ...labels.map(items => items[index])].includes(cell.text.trim())) found = column; });
    if (!found) throw new Error('invalid');
    return found;
  });
  const required = ['code', 'name', 'regulationCode', 'manufacturer', 'certificateNo', 'certificateVersion', 'issueDate', 'issuer', 'agency', 'validUntil', 'model'] as const;
  const records: Part[] = [];
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const values = headers.map(column => row.getCell(column).text.trim());
    if (values.every(value => !value)) return;
    const record = {
      ...emptyPart(),
      ...Object.fromEntries(PART_SHEET_FIELDS.map((key, index) => [key, values[index]])),
      id: crypto.randomUUID(),
    } as Part;
    if (required.some(key => !record[key])) throw new Error('invalid');
    // 版本号字符约束（全局规范）：仅英文、数字及特殊符号；导入行含中文版本号整单拒绝。
    if (!isValidVersionValue(record.certificateVersion)) throw new Error('invalid');
    if ([...current, ...records].some(item => item.code === record.code || item.name === record.name)) throw new Error('duplicate');
    records.push(seedPart(record));
  });
  if (!records.length) throw new Error('invalid');
  return records;
}
