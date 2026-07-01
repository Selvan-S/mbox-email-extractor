import ExcelJS from "exceljs";

/** One worksheet's worth of data. */
export interface SheetSpec {
  /** Worksheet tab name (Excel limits this to 31 chars). */
  name: string;
  /** Header row labels. */
  columns: string[];
  /** Data rows, aligned to `columns`. */
  rows: Array<Array<string | number>>;
}

/**
 * Build a multi-sheet `.xlsx` workbook and return it as a Buffer ready to send
 * as a download. Each sheet gets a bold, frozen header row and a sensible
 * default column width.
 */
export async function buildWorkbook(sheets: SheetSpec[]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Email Extractor";

  for (const spec of sheets) {
    const sheet = workbook.addWorksheet(spec.name.slice(0, 31));
    sheet.columns = spec.columns.map((header) => ({ header, width: 24 }));
    sheet.getRow(1).font = { bold: true };
    sheet.views = [{ state: "frozen", ySplit: 1 }];
    for (const row of spec.rows) sheet.addRow(row);
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
