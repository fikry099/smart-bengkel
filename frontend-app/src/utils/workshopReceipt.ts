import ExcelJS from 'exceljs';
import {
  asReceiptNumber,
  formatWorkshopReceiptDate,
  getWorkshopReceiptLines,
  toReceiptBase64,
  workshopReceiptCompany,
} from './workshopReceiptData';
import type { WorkshopReceiptLine, WorkshopReceiptOrder } from './workshopReceiptData';

const currencyFormat = '"Rp" #,##0';
const thinBlackBorder = { style: 'thin' as const, color: { argb: 'FF000000' } };
const red = 'FFFF0000';
const white = 'FFFFFFFF';
const black = 'FF000000';

const setCellBorder = (cell: ExcelJS.Cell) => {
  cell.border = {
    top: thinBlackBorder,
    right: thinBlackBorder,
    bottom: thinBlackBorder,
    left: thinBlackBorder,
  };
};

const styleTableHeader = (worksheet: ExcelJS.Worksheet, rowNumber: number, itemLabel: string) => {
  const row = worksheet.getRow(rowNumber);
  row.values = [undefined, undefined, 'No.', itemLabel, 'Qty', 'Harga', 'Jumlah'];
  row.height = 28.8;

  for (let column = 3; column <= 7; column += 1) {
    const cell = row.getCell(column);
    cell.font = { name: 'Aptos Narrow', size: 11, bold: true, color: { argb: white } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: red } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    setCellBorder(cell);
  }
};

const styleReceiptLine = (row: ExcelJS.Row) => {
  row.height = 15;
  for (let column = 3; column <= 7; column += 1) {
    const cell = row.getCell(column);
    cell.font = { name: 'Aptos Narrow', size: 10, color: { argb: black } };
    cell.alignment = {
      horizontal: column === 4 ? 'left' : column === 3 || column === 5 ? 'center' : 'right',
      vertical: 'middle',
      shrinkToFit: column === 4,
    };
    setCellBorder(cell);
  }
};

const writeReceiptLines = (
  worksheet: ExcelJS.Worksheet,
  startRow: number,
  slotCount: number,
  lines: WorkshopReceiptLine[]
) => {
  for (let index = 0; index < slotCount; index += 1) {
    const row = worksheet.getRow(startRow + index);
    const line = lines[index];
    row.values = [
      undefined,
      undefined,
      index + 1,
      line?.name || '',
      line?.quantity ?? '',
      line?.price ?? '',
      line?.subtotal ?? '',
    ];
    styleReceiptLine(row);
    row.getCell(6).numFmt = currencyFormat;
    row.getCell(7).numFmt = currencyFormat;
  }
};

const setMergedText = (
  worksheet: ExcelJS.Worksheet,
  range: string,
  value: string,
  font: Partial<ExcelJS.Font>,
  alignment: Partial<ExcelJS.Alignment>
) => {
  worksheet.mergeCells(range);
  const cell = worksheet.getCell(range.split(':')[0]);
  cell.value = value;
  cell.font = { name: 'Tahoma', size: 9, ...font };
  cell.alignment = { vertical: 'middle', wrapText: true, ...alignment };
};

export const createWorkshopReceiptWorkbook = async (order: WorkshopReceiptOrder) => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Bekti Auto Solution';
  workbook.created = new Date();
  workbook.subject = `Nota ${order.order_code || ''}`;

  const worksheet = workbook.addWorksheet('Nota', {
    pageSetup: {
      paperSize: 9,
      orientation: 'portrait',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: { left: 0.35, right: 0.35, top: 0.4, bottom: 0.4, header: 0.1, footer: 0.1 },
    },
    views: [{ showGridLines: false }],
  });
  worksheet.columns = [
    { width: 8.43 },
    { width: 8.43 },
    { width: 7.66 },
    { width: 38.89 },
    { width: 4.33 },
    { width: 16 },
    { width: 24.22 },
  ];

  const logoResponse = await fetch('/BAS-icon.png');
  if (!logoResponse.ok) {
    throw new Error('Logo Bekti Auto Solution tidak dapat dimuat.');
  }
  const logoId = workbook.addImage({
    base64: toReceiptBase64(await logoResponse.arrayBuffer()),
    extension: 'png',
  });
  worksheet.addImage(logoId, {
    tl: { col: 3.85, row: 5.5 },
    ext: { width: 140, height: 140 },
  });

  for (const [rowNumber, value, size, bold] of [
    [11, workshopReceiptCompany.name, 11, false],
    [12, workshopReceiptCompany.service, 12, false],
    [13, workshopReceiptCompany.addressLine1, 9, false],
    [14, workshopReceiptCompany.addressLine2, 9, false],
    [15, workshopReceiptCompany.phone, 9, true],
  ] as const) {
    setMergedText(
      worksheet,
      `C${rowNumber}:E${rowNumber}`,
      value,
      { size, bold },
      { horizontal: 'center' }
    );
    worksheet.getRow(rowNumber).height = rowNumber === 12 ? 19 : 16;
  }

  const receiptDate = formatWorkshopReceiptDate(order.paid_at || order.created_at);
  const vehicle = order.vehicle?.brand_model || order.vehicle_brand_model || '-';
  const mileage =
    order.current_mileage_km == null
      ? '-'
      : `${asReceiptNumber(order.current_mileage_km).toLocaleString('id-ID')} km`;
  const details: Array<[number, string, string]> = [
    [10, 'No. Transaksi :', order.order_code || '-'],
    [11, 'Tanggal :', receiptDate],
    [12, 'Pelanggan :', order.customer?.name || order.customer_name || '-'],
    [13, 'No HP :', order.customer?.whatsapp_number || order.whatsapp_number || '-'],
    [14, 'Kendaraan :', vehicle],
    [15, 'No Pol / Km :', `${order.plate_number || '-'} / ${mileage}`],
  ];

  details.forEach(([rowNumber, label, value]) => {
    const row = worksheet.getRow(rowNumber);
    row.getCell(6).value = label;
    row.getCell(6).font = { name: 'Tahoma', size: 9 };
    row.getCell(6).alignment = { vertical: 'middle', wrapText: true };
    row.getCell(7).value = value;
    row.getCell(7).font = { name: 'Tahoma', size: 9 };
    row.getCell(7).alignment = { vertical: 'middle', wrapText: true };
    row.height = Math.max(row.height || 15, 18);
  });

  const { parts, services } = getWorkshopReceiptLines(order);
  const partSlots = Math.max(15, parts.length);
  const serviceSlots = Math.max(5, services.length);
  const partsHeaderRow = 17;
  const partsStartRow = partsHeaderRow + 1;
  const partsTotalRow = partsStartRow + partSlots;
  const servicesHeaderRow = partsTotalRow + 2;
  const servicesStartRow = servicesHeaderRow + 1;
  const servicesTotalRow = servicesStartRow + serviceSlots;
  const mechanicRow = servicesTotalRow + 1;
  const totalRowNumber = servicesTotalRow + 2;
  const noteHeaderRow = totalRowNumber + 1;
  const noteBodyStartRow = noteHeaderRow + 1;
  const noteBodyEndRow = noteBodyStartRow + 2;
  const attentionHeaderRow = noteBodyEndRow + 2;
  const attentionBodyStartRow = attentionHeaderRow + 1;
  const attentionBodyEndRow = attentionBodyStartRow + 1;
  const bankRow = attentionBodyEndRow + 2;

  styleTableHeader(worksheet, partsHeaderRow, 'Nama Barang');
  writeReceiptLines(worksheet, partsStartRow, partSlots, parts);
  styleTableHeader(worksheet, servicesHeaderRow, 'Nama Jasa');
  writeReceiptLines(worksheet, servicesStartRow, serviceSlots, services);

  const partTotal = parts.reduce((total, line) => total + line.subtotal, 0);
  const serviceTotal = services.reduce((total, line) => total + line.subtotal, 0);
  const totalAmount =
    order.total_amount == null ? partTotal + serviceTotal : asReceiptNumber(order.total_amount);

  const addSubtotalRow = (rowNumber: number, label: string, formula: string, result: number) => {
    const row = worksheet.getRow(rowNumber);
    row.getCell(6).value = label;
    row.getCell(6).font = { name: 'Tahoma', size: 9, bold: true };
    row.getCell(6).alignment = { horizontal: 'center', vertical: 'middle' };
    row.getCell(7).value = { formula, result };
    row.getCell(7).numFmt = currencyFormat;
    row.getCell(7).font = { name: 'Aptos Narrow', size: 11, bold: true };
    row.getCell(7).alignment = { horizontal: 'right', vertical: 'middle' };
    setCellBorder(row.getCell(7));
    row.height = 15.6;
  };

  addSubtotalRow(
    partsTotalRow,
    'Total Sparepart :',
    `SUM(G${partsStartRow}:G${partsStartRow + partSlots - 1})`,
    partTotal
  );
  addSubtotalRow(
    servicesTotalRow,
    'Total Jasa :',
    `SUM(G${servicesStartRow}:G${servicesStartRow + serviceSlots - 1})`,
    serviceTotal
  );

  const mechanic = order.mechanic?.name || order.mechanic_name || '';
  worksheet.getCell(`C${mechanicRow}`).value = 'Mekanik';
  worksheet.getCell(`C${mechanicRow}`).font = { name: 'Aptos Narrow', size: 10 };
  worksheet.getCell(`C${mechanicRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
  worksheet.mergeCells(`D${mechanicRow}:E${mechanicRow}`);
  worksheet.getCell(`D${mechanicRow}`).value = mechanic;
  worksheet.getCell(`D${mechanicRow}`).font = { name: 'Aptos Narrow', size: 10 };
  worksheet.getCell(`D${mechanicRow}`).alignment = { vertical: 'middle' };
  setCellBorder(worksheet.getCell(`C${mechanicRow}`));
  setCellBorder(worksheet.getCell(`D${mechanicRow}`));

  const totalRow = worksheet.getRow(totalRowNumber);
  totalRow.getCell(6).value = 'Total Part + Jasa';
  totalRow.getCell(6).font = { name: 'Tahoma', size: 9, bold: true };
  totalRow.getCell(6).alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  totalRow.getCell(7).value = {
    formula: `G${partsTotalRow}+G${servicesTotalRow}`,
    result: totalAmount,
  };
  totalRow.getCell(7).numFmt = currencyFormat;
  totalRow.getCell(7).font = { name: 'Aptos Narrow', size: 11, bold: true };
  totalRow.getCell(7).alignment = { horizontal: 'right', vertical: 'middle' };
  setCellBorder(totalRow.getCell(6));
  setCellBorder(totalRow.getCell(7));
  totalRow.height = 15.6;

  const notes = [
    order.initial_complaint,
    order.inspection_notes,
    order.additional_notes,
    order.user_acc_notes,
  ]
    .filter((note, index, allNotes): note is string =>
      Boolean(note && allNotes.indexOf(note) === index)
    )
    .join('\n');

  setMergedText(
    worksheet,
    `C${noteHeaderRow}:G${noteHeaderRow}`,
    'Note',
    { bold: true, size: 10 },
    { horizontal: 'left' }
  );
  worksheet.mergeCells(`C${noteBodyStartRow}:G${noteBodyEndRow}`);
  const noteCell = worksheet.getCell(`C${noteBodyStartRow}`);
  noteCell.value = notes;
  noteCell.font = { name: 'Arial', size: 9 };
  noteCell.alignment = { vertical: 'top', wrapText: true };
  worksheet.getRow(noteHeaderRow).height = 20;
  worksheet.getRow(noteBodyStartRow).height = 42;
  setCellBorder(worksheet.getCell(`C${noteHeaderRow}`));
  setCellBorder(noteCell);

  setMergedText(
    worksheet,
    `C${attentionHeaderRow}:E${attentionHeaderRow}`,
    'Perhatian',
    { bold: true, size: 9 },
    { horizontal: 'left' }
  );
  worksheet.mergeCells(`C${attentionBodyStartRow}:E${attentionBodyEndRow}`);
  const attentionCell = worksheet.getCell(`C${attentionBodyStartRow}`);
  attentionCell.value = workshopReceiptCompany.attention;
  attentionCell.font = { name: 'Arial', size: 9, color: { argb: black } };
  attentionCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFFFE5E5' },
  };
  attentionCell.alignment = { vertical: 'middle', wrapText: true };
  worksheet.getRow(attentionHeaderRow).height = 20;
  worksheet.getRow(attentionBodyStartRow).height = 30;
  const attentionHeaderCell = worksheet.getCell(`C${attentionHeaderRow}`);
  attentionHeaderCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFFFE5E5' },
  };
  attentionHeaderCell.border = {
    top: { style: 'medium', color: { argb: red } },
    left: { style: 'medium', color: { argb: red } },
    right: { style: 'medium', color: { argb: red } },
  };
  attentionCell.border = {
    left: { style: 'medium', color: { argb: red } },
    right: { style: 'medium', color: { argb: red } },
    bottom: { style: 'medium', color: { argb: red } },
  };

  setMergedText(
    worksheet,
    `C${bankRow}:E${bankRow}`,
    workshopReceiptCompany.bank,
    { bold: true, size: 9 },
    { horizontal: 'center' }
  );
  setMergedText(
    worksheet,
    `C${bankRow + 1}:E${bankRow + 1}`,
    workshopReceiptCompany.bankAccountName,
    { bold: true, size: 9 },
    { horizontal: 'center' }
  );
  for (const rowNumber of [bankRow, bankRow + 1]) {
    const cell = worksheet.getCell(`C${rowNumber}`);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE5E7EB' } };
    cell.border = {
      left: { style: 'medium', color: { argb: black } },
      right: { style: 'medium', color: { argb: black } },
      top: rowNumber === bankRow ? { style: 'medium', color: { argb: black } } : undefined,
      bottom: rowNumber === bankRow + 1 ? { style: 'medium', color: { argb: black } } : undefined,
    };
  }
  worksheet.mergeCells(`F${attentionBodyStartRow}:G${attentionBodyStartRow}`);
  worksheet.getCell(`F${attentionBodyStartRow}`).value = 'Hormat Kami,';
  worksheet.getCell(`F${attentionBodyStartRow}`).font = { name: 'Tahoma', size: 9, bold: true };
  worksheet.getCell(`F${attentionBodyStartRow}`).alignment = {
    horizontal: 'center',
    vertical: 'middle',
  };
  worksheet.mergeCells(`F${attentionBodyStartRow + 1}:G${bankRow - 1}`);
  worksheet.mergeCells(`F${bankRow}:G${bankRow}`);
  worksheet.getCell(`F${bankRow}`).value = 'Bekti Auto Solution';
  worksheet.getCell(`F${bankRow}`).font = { name: 'Tahoma', size: 9, bold: true };
  worksheet.getCell(`F${bankRow}`).alignment = { horizontal: 'center', vertical: 'middle' };

  worksheet.pageSetup.printArea = `C5:G${bankRow + 1}`;
  worksheet.pageSetup.horizontalCentered = true;

  return workbook;
};

export const downloadWorkshopReceipt = async (order: WorkshopReceiptOrder) => {
  const workbook = await createWorkshopReceiptWorkbook(order);
  const workbookData = await workbook.xlsx.writeBuffer();
  const file = new Blob([new Uint8Array(workbookData)], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const downloadUrl = URL.createObjectURL(file);
  const link = document.createElement('a');
  const fileOrderCode = (order.order_code || 'order').replace(/[^a-zA-Z0-9-_]/g, '-');
  link.href = downloadUrl;
  link.download = `Nota-${fileOrderCode}.xlsx`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
};
