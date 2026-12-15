import ExcelJS from 'exceljs';

type FinanceExportPayment = {
  id: number;
  transaction_code: string;
  transaction_type: 'SERVICE' | 'SPAREPART';
  customer_name: string | null;
  detail: string | null;
  jasa_amount: number | string;
  sparepart_amount: number | string;
  oil_amount: number | string;
  payment_method: 'CASH' | 'TRANSFER' | 'QRIS';
  paid_at: string;
};

type FinanceExportExpense = {
  id: number;
  title: string;
  category: string | null;
  amount: number | string;
  expense_date: string;
  notes: string | null;
};

type FinanceExportSummary = {
  total_income: number | string;
  total_service_income: number | string;
  total_retail_income: number | string;
  total_hpp: number | string;
  total_service_hpp: number | string;
  total_retail_hpp: number | string;
  total_expenses: number | string;
  gross_profit: number | string;
  net_profit: number | string;
};

export type FinanceExportData = {
  summary: FinanceExportSummary;
  payments: FinanceExportPayment[];
  expenses: FinanceExportExpense[];
};

const currencyFormat = '"Rp"#,##0_);[Red]("Rp"#,##0)';
const colors = {
  navy: 'FF111827',
  red: 'FFE60012',
  redLight: 'FFFFF1F2',
  slateLight: 'FFF8FAFC',
  slateBorder: 'FFE2E8F0',
  slateText: 'FF475569',
  white: 'FFFFFFFF',
  greenLight: 'FFECFDF5',
  greenText: 'FF047857',
  yellowLight: 'FFFFFBEB',
};

const toAmount = (value: number | string): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const normalizeCategory = (category: string | null): string =>
  (category || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const getExpenseCategoryColumn = (category: string | null): 'L' | 'M' | 'N' | 'O' | 'P' => {
  const normalized = normalizeCategory(category);

  if (normalized.includes('alat')) return 'L';
  if (normalized.includes('sparepart')) return 'M';
  if (normalized.includes('oli')) return 'O';
  if (normalized.includes('sub') || normalized.includes('tim')) return 'P';
  return 'N';
};

const paymentMethodLabel = (method: FinanceExportPayment['payment_method']): string => {
  if (method === 'CASH') return 'cash';
  if (method === 'TRANSFER') return 'transfer';
  return 'QRIS';
};

const setCurrencyCell = (cell: ExcelJS.Cell, value: number) => {
  cell.value = value;
  cell.numFmt = currencyFormat;
  cell.alignment = { horizontal: 'right', vertical: 'middle' };
};

const setSummaryLabel = (cell: ExcelJS.Cell, value: string, bold = false) => {
  cell.value = value;
  cell.font = { bold };
};

const setSummaryValue = (cell: ExcelJS.Cell, value: number) => {
  setCurrencyCell(cell, value);
  cell.border = {
    bottom: { style: 'thin', color: { argb: colors.slateBorder } },
  };
};

export const downloadFinanceReportExcel = async (data: FinanceExportData): Promise<void> => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Bekti Auto Solution';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Sheet1', {
    pageSetup: {
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    },
  });

  const columnWidths = [
    9.11, 11, 13.55, 16.44, 12.11, 13.22, 12.11, 9.11, 9.11, 11,
    31.44, 10.22, 12.78, 11.66, 11.44, 11.66, 9.11, 9.11, 9.11, 29.44,
    13.89, 9.11, 18.78,
  ];
  columnWidths.forEach((width, index) => {
    sheet.getColumn(index + 1).width = width;
  });

  sheet.getRow(1).height = 30;
  sheet.getRow(2).height = 24;
  sheet.getRow(3).height = 23;
  sheet.getRow(4).height = 22;

  sheet.mergeCells('B1:Q1');
  sheet.getCell('B1').value = 'LAPORAN KEUANGAN | BEKTI AUTO SOLUTION';
  sheet.getCell('B1').font = { name: 'Aptos Display', size: 16, bold: true, color: { argb: colors.white } };
  sheet.getCell('B1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.navy } };
  sheet.getCell('B1').alignment = { vertical: 'middle', indent: 1 };
  for (let column = 2; column <= 17; column += 1) {
    sheet.getCell(1, column).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.navy } };
  }

  sheet.mergeCells('T2:U2');
  sheet.getCell('T2').value = 'RINGKASAN KEUANGAN';
  sheet.getCell('T2').font = { bold: true, color: { argb: colors.white }, size: 11 };
  sheet.getCell('T2').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.red } };
  sheet.getCell('T2').alignment = { horizontal: 'center', vertical: 'middle' };
  sheet.mergeCells('T3:U3');
  sheet.getCell('T3').value = 'Seluruh transaksi tercatat';
  sheet.getCell('T3').font = { italic: true, size: 9, color: { argb: colors.slateText } };
  sheet.getCell('T3').alignment = { horizontal: 'center', vertical: 'middle' };
  sheet.mergeCells('T4:U4');
  sheet.getCell('T4').value = `Diekspor: ${new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })}`;
  sheet.getCell('T4').font = { size: 9, color: { argb: colors.slateText } };
  sheet.getCell('T4').alignment = { horizontal: 'center', vertical: 'middle' };

  sheet.getCell('B3').value = 'Kas Masuk';
  sheet.getCell('B3').font = { bold: true, color: { argb: colors.white }, size: 11 };
  sheet.getCell('B3').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.navy } };
  sheet.getCell('B3').alignment = { vertical: 'middle', indent: 1 };
  sheet.getCell('J3').value = 'Kas Keluar';
  sheet.getCell('J3').font = { bold: true, color: { argb: colors.white }, size: 11 };
  sheet.getCell('J3').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.navy } };
  sheet.getCell('J3').alignment = { vertical: 'middle', indent: 1 };
  for (let column = 2; column <= 8; column += 1) {
    sheet.getCell(3, column).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.navy } };
  }
  for (let column = 10; column <= 17; column += 1) {
    sheet.getCell(3, column).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.navy } };
  }

  const incomeHeaders = ['Tanggal', 'No Transaksi', 'Nama pelanggan', 'Jasa', 'Sparepart', 'Oli', 'Via'];
  incomeHeaders.forEach((header, index) => {
    const cell = sheet.getCell(4, 2 + index);
    cell.value = header;
    cell.font = { bold: true, color: { argb: colors.navy }, size: 9 };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.redLight } };
    cell.alignment = { horizontal: index === 2 ? 'left' : 'center', vertical: 'middle' };
    cell.border = { bottom: { style: 'medium', color: { argb: colors.red } } };
  });

  const expenseHeaders = ['Tanggal', 'Deskripsi', 'Alat', 'Sparepart', 'Operasional', 'Oli', 'Sub/Tim', 'Via'];
  expenseHeaders.forEach((header, index) => {
    const cell = sheet.getCell(4, 10 + index);
    cell.value = header;
    cell.font = { bold: true, color: { argb: colors.navy }, size: 9 };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.redLight } };
    cell.alignment = { horizontal: index === 1 ? 'left' : 'center', vertical: 'middle' };
    cell.border = { bottom: { style: 'medium', color: { argb: colors.red } } };
  });

  data.payments.forEach((payment, index) => {
    const row = sheet.getRow(5 + index);
    row.height = 15;
    const fillColor = index % 2 === 0 ? colors.white : colors.slateLight;
    for (let column = 2; column <= 8; column += 1) {
      const cell = row.getCell(column);
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillColor } };
      cell.border = { bottom: { style: 'thin', color: { argb: colors.slateBorder } } };
    }
    row.getCell(2).value = new Date(payment.paid_at);
    row.getCell(2).numFmt = 'mm-dd-yy';
    row.getCell(2).alignment = { horizontal: 'center', vertical: 'middle' };
    row.getCell(3).value = payment.transaction_code;
    row.getCell(3).alignment = { vertical: 'middle' };
    row.getCell(4).value = payment.customer_name || payment.detail || '-';
    row.getCell(4).alignment = { vertical: 'middle' };
    setCurrencyCell(row.getCell(5), toAmount(payment.jasa_amount));
    setCurrencyCell(row.getCell(6), toAmount(payment.sparepart_amount));
    setCurrencyCell(row.getCell(7), toAmount(payment.oil_amount));
    row.getCell(8).value = paymentMethodLabel(payment.payment_method);
    row.getCell(8).font = { bold: true };
    row.getCell(8).alignment = { horizontal: 'center', vertical: 'middle' };
    row.getCell(3).font = { color: { argb: colors.navy }, bold: true };
    row.getCell(4).font = { color: { argb: colors.slateText } };
  });

  data.expenses.forEach((expense, index) => {
    const row = sheet.getRow(5 + index);
    row.height = 15;
    const fillColor = index % 2 === 0 ? colors.white : colors.slateLight;
    for (let column = 10; column <= 17; column += 1) {
      const cell = row.getCell(column);
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillColor } };
      cell.border = { bottom: { style: 'thin', color: { argb: colors.slateBorder } } };
    }
    row.getCell(10).value = new Date(`${expense.expense_date}T00:00:00`);
    row.getCell(10).numFmt = 'mm-dd-yy';
    row.getCell(10).alignment = { horizontal: 'center', vertical: 'middle' };
    row.getCell(11).value = expense.notes
      ? `${expense.title} - ${expense.notes}`
      : expense.title;
    row.getCell(11).alignment = { vertical: 'middle' };
    const categoryColumn = getExpenseCategoryColumn(expense.category);
    setCurrencyCell(row.getCell(categoryColumn), toAmount(expense.amount));
    row.getCell(11).font = { color: { argb: colors.slateText } };
  });

  const expenseCategoryTotals = {
    alat: 0,
    sparepart: 0,
    operasional: 0,
    oli: 0,
    subTim: 0,
  };

  data.expenses.forEach((expense) => {
    const normalized = normalizeCategory(expense.category);
    const amount = toAmount(expense.amount);
    if (normalized.includes('alat')) expenseCategoryTotals.alat += amount;
    else if (normalized.includes('sparepart')) expenseCategoryTotals.sparepart += amount;
    else if (normalized.includes('oli')) expenseCategoryTotals.oli += amount;
    else if (normalized.includes('sub') || normalized.includes('tim')) expenseCategoryTotals.subTim += amount;
    else expenseCategoryTotals.operasional += amount;
  });

  const jasaIncome = data.payments.reduce((total, payment) => total + toAmount(payment.jasa_amount), 0);
  const sparepartIncome = data.payments.reduce(
    (total, payment) => total + toAmount(payment.sparepart_amount),
    0
  );
  const oilIncome = data.payments.reduce((total, payment) => total + toAmount(payment.oil_amount), 0);
  const totalIncome = toAmount(data.summary.total_income);
  const totalExpenses = toAmount(data.summary.total_expenses);
  const totalHpp = toAmount(data.summary.total_hpp);
  const netProfit = toAmount(data.summary.net_profit);

  const setSummarySection = (range: string, label: string) => {
    sheet.mergeCells(range);
    const cell = sheet.getCell(range.split(':')[0]);
    cell.value = label;
    cell.font = { bold: true, color: { argb: colors.white }, size: 10 };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.navy } };
    cell.alignment = { vertical: 'middle', indent: 1 };
    const [start, end] = range.split(':');
    const startColumn = sheet.getCell(start).col;
    const endColumn = sheet.getCell(end).col;
    const row = sheet.getCell(start).row;
    for (let column = startColumn; column <= endColumn; column += 1) {
      sheet.getCell(row, column).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.navy } };
    }
  };

  setSummarySection('T9:U9', 'PEMASUKAN');

  const incomeSummary = [
    ['T10', 'Total Jasa', jasaIncome],
    ['T11', 'Penjualan Sparepart', sparepartIncome],
    ['T12', 'Oli', oilIncome],
    ['T13', 'Total Pemasukan', totalIncome],
  ] as const;
  incomeSummary.forEach(([labelCell, label, value]) => {
    const row = Number(labelCell.slice(1));
    setSummaryLabel(sheet.getCell(labelCell), label, row === 13);
    setSummaryValue(sheet.getCell(`U${row}`), value);
    sheet.getCell(labelCell).font = { bold: row === 13, color: { argb: colors.slateText } };
    sheet.getCell(labelCell).border = { bottom: { style: 'thin', color: { argb: colors.slateBorder } } };
  });
  for (const cellAddress of ['T13', 'U13']) {
    sheet.getCell(cellAddress).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.redLight } };
    sheet.getCell(cellAddress).font = { bold: true, color: { argb: colors.red } };
  }

  setSummarySection('T15:U15', 'PENGELUARAN');
  const expenseSummary = [
    ['T16', 'Alat', expenseCategoryTotals.alat],
    ['T17', 'Sparepart', expenseCategoryTotals.sparepart],
    ['T18', 'Operasional', expenseCategoryTotals.operasional],
    ['T19', 'Oli', expenseCategoryTotals.oli],
    ['T20', 'Sub/Tim', expenseCategoryTotals.subTim],
    ['T21', 'Total Pengeluaran', totalExpenses],
  ] as const;
  expenseSummary.forEach(([labelCell, label, value]) => {
    const row = Number(labelCell.slice(1));
    setSummaryLabel(sheet.getCell(labelCell), label, row === 21);
    setSummaryValue(sheet.getCell(`U${row}`), value);
    sheet.getCell(labelCell).font = { bold: row === 21, color: { argb: colors.slateText } };
    sheet.getCell(labelCell).border = { bottom: { style: 'thin', color: { argb: colors.slateBorder } } };
  });
  sheet.getCell('T21').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.redLight } };
  sheet.getCell('U21').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.redLight } };
  sheet.getCell('T21').font = { bold: true, color: { argb: colors.red } };
  sheet.getCell('U21').font = { bold: true, color: { argb: colors.red } };

  sheet.getCell('T24').value = 'LABA BERSIH';
  sheet.getCell('T24').font = { bold: true, color: { argb: colors.white }, size: 10 };
  sheet.getCell('T24').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.greenText } };
  sheet.getCell('T24').alignment = { vertical: 'middle', indent: 1 };
  sheet.getCell('U24').value = netProfit;
  sheet.getCell('U24').numFmt = currencyFormat;
  sheet.getCell('U24').font = { bold: true, color: { argb: colors.greenText }, size: 12 };
  sheet.getCell('U24').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.greenLight } };
  sheet.getCell('U24').alignment = { horizontal: 'right', vertical: 'middle' };
  sheet.getCell('T24').border = { top: { style: 'medium', color: { argb: colors.greenText } } };
  sheet.getCell('U24').border = { top: { style: 'medium', color: { argb: colors.greenText } } };
  sheet.getRow(24).height = 24;

  setSummarySection('T26:U26', 'RINCIAN KEUANGAN');
  const detailSummary = [
    ['T27', 'Total Pemasukan', totalIncome],
    ['T28', 'HPP Sparepart', totalHpp],
    ['T29', 'Total Pengeluaran', totalExpenses],
  ] as const;
  detailSummary.forEach(([labelCell, label, value]) => {
    const row = Number(labelCell.slice(1));
    setSummaryLabel(sheet.getCell(labelCell), label, true);
    setSummaryValue(sheet.getCell(`U${row}`), value);
    sheet.getCell(labelCell).font = { bold: true, color: { argb: colors.slateText } };
    sheet.getCell(`U${row}`).font = { bold: true, color: { argb: colors.navy } };
    sheet.getCell(labelCell).border = { bottom: { style: 'thin', color: { argb: colors.slateBorder } } };
  });
  setSummaryValue(sheet.getCell('U31'), totalHpp + totalExpenses);
  sheet.getCell('T31').value = 'Total Biaya';
  sheet.getCell('T31').font = { bold: true, color: { argb: colors.navy } };
  sheet.getCell('U31').font = { bold: true, color: { argb: colors.navy } };
  sheet.getCell('T31').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.slateLight } };
  sheet.getCell('U31').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.slateLight } };

  sheet.pageSetup.printArea = 'A1:W31';
  sheet.pageSetup.paperSize = 9;
  sheet.pageSetup.horizontalCentered = true;
  sheet.pageSetup.margins = {
    left: 0.25,
    right: 0.25,
    top: 0.5,
    bottom: 0.5,
    header: 0.2,
    footer: 0.2,
  };
  sheet.views = [{ state: 'frozen', ySplit: 4, showGridLines: false }];

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const date = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `laporan-keuangan-bas-${date}.xlsx`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};
