import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  asReceiptNumber,
  formatWorkshopReceiptDate,
  getWorkshopReceiptLines,
  workshopReceiptCompany,
} from './workshopReceiptData';
import type { WorkshopReceiptLine, WorkshopReceiptOrder } from './workshopReceiptData';

const pageMargin = 12;
const pageWidth = 210;
const contentWidth = pageWidth - pageMargin * 2;
const black: [number, number, number] = [0, 0, 0];
const red: [number, number, number] = [255, 0, 0];
const white: [number, number, number] = [255, 255, 255];
const paleRed: [number, number, number] = [255, 229, 229];

const formatCurrency = (value: number) => `Rp ${Math.round(value).toLocaleString('id-ID')}`;

const createReceiptLogoData = async (source: Blob) => {
  const imageUrl = URL.createObjectURL(source);

  try {
    const image = new Image();
    image.src = imageUrl;
    await image.decode();

    const scale = Math.min(1, 600 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Logo tidak dapat disiapkan untuk PDF.');

    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.9);
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
};

const getReceiptNotes = (order: WorkshopReceiptOrder) =>
  [
    order.initial_complaint,
    order.inspection_notes,
    order.additional_notes,
    order.user_acc_notes,
  ]
    .filter((note, index, allNotes): note is string =>
      Boolean(note && allNotes.indexOf(note) === index)
    )
    .join('\n');

const addReceiptTable = (
  doc: jsPDF,
  lines: WorkshopReceiptLine[],
  rowCount: number,
  label: string,
  totalLabel: string,
  total: number,
  startY: number,
) => {
  const rows = Array.from({ length: Math.max(rowCount, lines.length) }, (_, index) => {
    const line = lines[index];
    return [
      String(index + 1),
      line?.name || '',
      line ? String(line.quantity) : '',
      line ? formatCurrency(line.price) : '',
      line ? formatCurrency(line.subtotal) : '',
    ];
  });

  let finalY = startY;
  autoTable(doc, {
    head: [['No.', label, 'Qty', 'Harga', 'Jumlah']],
    body: rows,
    foot: [['', '', '', `Total ${totalLabel} :`, formatCurrency(total)]],
    startY,
    margin: { left: pageMargin, right: pageMargin },
    tableWidth: contentWidth,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.5,
      textColor: black,
      lineColor: black,
      lineWidth: 0.15,
      cellPadding: 1.15,
      minCellHeight: 4.5,
      valign: 'middle',
    },
    headStyles: {
      fillColor: red,
      textColor: white,
      fontStyle: 'bold',
      halign: 'center',
    },
    footStyles: {
      fillColor: white,
      textColor: black,
      fontStyle: 'bold',
      halign: 'right',
    },
    columnStyles: {
      0: { cellWidth: 11, halign: 'center' },
      1: { cellWidth: 88, halign: 'left' },
      2: { cellWidth: 15, halign: 'center' },
      3: { cellWidth: 34, halign: 'right' },
      4: { cellWidth: 38, halign: 'right' },
    },
    didDrawPage: (data) => {
      if (data.cursor) finalY = data.cursor.y;
    },
  });

  return finalY + 2;
};

const drawNoteBox = (doc: jsPDF, text: string, y: number) => {
  const lines = doc.splitTextToSize(text || '-', contentWidth - 8);
  const height = Math.max(15, 8 + lines.length * 3.8);

  doc.setDrawColor(...black);
  doc.setLineWidth(0.25);
  doc.rect(pageMargin, y, contentWidth, height);
  doc.line(pageMargin, y + 6, pageMargin + contentWidth, y + 6);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('Note', pageMargin + 3, y + 4.2);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(lines, pageMargin + 3, y + 10);

  return y + height + 4;
};

const drawReceiptFooter = (doc: jsPDF, y: number) => {
  const leftWidth = 112;
  const gap = 4;
  const rightX = pageMargin + leftWidth + gap;
  const rightWidth = contentWidth - leftWidth - gap;
  const attentionLines = doc.splitTextToSize(workshopReceiptCompany.attention, leftWidth - 8);
  const attentionHeight = Math.max(18, 8 + attentionLines.length * 3.7);

  doc.setFillColor(...paleRed);
  doc.setDrawColor(...red);
  doc.setLineWidth(0.45);
  doc.rect(pageMargin, y, leftWidth, attentionHeight, 'FD');
  doc.line(pageMargin, y + 6, pageMargin + leftWidth, y + 6);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('Perhatian', pageMargin + 3, y + 4.2);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.text(attentionLines, pageMargin + 3, y + 10);

  doc.setDrawColor(...black);
  doc.setLineWidth(0.25);
  doc.rect(rightX, y, rightWidth, attentionHeight);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('Hormat Kami,', rightX + rightWidth / 2, y + 5, { align: 'center' });
  doc.text('Bekti Auto Solution', rightX + rightWidth / 2, y + attentionHeight - 3, { align: 'center' });

  const bankY = y + attentionHeight + 3;
  const bankLines = [workshopReceiptCompany.bank, workshopReceiptCompany.bankAccountName];
  const bankHeight = 12;
  doc.setFillColor(229, 231, 235);
  doc.setDrawColor(...black);
  doc.rect(pageMargin, bankY, leftWidth, bankHeight, 'FD');
  doc.line(pageMargin, bankY + bankHeight / 2, pageMargin + leftWidth, bankY + bankHeight / 2);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text(bankLines[0], pageMargin + leftWidth / 2, bankY + 4, { align: 'center' });
  doc.text(bankLines[1], pageMargin + leftWidth / 2, bankY + 10, { align: 'center' });
};

export const downloadWorkshopReceiptPdf = async (order: WorkshopReceiptOrder) => {
  const logoResponse = await fetch('/BAS-icon.png');
  if (!logoResponse.ok) {
    throw new Error('Logo Bekti Auto Solution tidak dapat dimuat.');
  }

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const logoData = await createReceiptLogoData(await logoResponse.blob());
  const logoSize = doc.getImageProperties(logoData);
  const logoWidth = 32;
  const logoHeight = logoWidth * logoSize.height / logoSize.width;
  const leftWidth = 104;
  const rightX = pageMargin + leftWidth + 4;
  const rightValueX = rightX + 27;
  const rightValueWidth = pageWidth - pageMargin - rightValueX;

  doc.addImage(logoData, 'JPEG', pageMargin + (leftWidth - logoWidth) / 2, 4, logoWidth, logoHeight);
  let companyY = 4 + logoHeight + 3;
  doc.setTextColor(...black);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(workshopReceiptCompany.name, pageMargin + leftWidth / 2, companyY, { align: 'center' });
  companyY += 4.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(workshopReceiptCompany.service, pageMargin + leftWidth / 2, companyY, { align: 'center' });
  companyY += 4;
  doc.setFontSize(7);
  for (const line of [
    workshopReceiptCompany.addressLine1,
    workshopReceiptCompany.addressLine2,
    workshopReceiptCompany.phone,
  ]) {
    const wrapped = doc.splitTextToSize(line, leftWidth - 4);
    doc.text(wrapped, pageMargin + leftWidth / 2, companyY, { align: 'center' });
    companyY += wrapped.length * 3.5;
  }

  const vehicle = order.vehicle?.brand_model || order.vehicle_brand_model || '-';
  const mileage = order.current_mileage_km == null
    ? '-'
    : `${asReceiptNumber(order.current_mileage_km).toLocaleString('id-ID')} km`;
  const details: Array<[string, string]> = [
    ['No. Transaksi', order.order_code || '-'],
    ['Tanggal', formatWorkshopReceiptDate(order.paid_at || order.created_at)],
    ['Pelanggan', order.customer?.name || order.customer_name || '-'],
    ['No. HP', order.customer?.whatsapp_number || order.whatsapp_number || '-'],
    ['Kendaraan', vehicle],
    ['No. Pol / Km', `${order.plate_number || '-'} / ${mileage}`],
  ];

  let detailY = 14;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  for (const [label, value] of details) {
    const valueLines = doc.splitTextToSize(value, rightValueWidth);
    doc.text(`${label} :`, rightX, detailY);
    doc.text(valueLines, rightValueX, detailY);
    detailY += Math.max(5, valueLines.length * 3.5);
  }

  const headerBottom = Math.max(companyY, detailY) + 2;
  doc.setDrawColor(...black);
  doc.setLineWidth(0.25);
  doc.line(pageMargin, headerBottom, pageWidth - pageMargin, headerBottom);

  const { parts, services } = getWorkshopReceiptLines(order);
  const partTotal = parts.reduce((sum, line) => sum + line.subtotal, 0);
  const serviceTotal = services.reduce((sum, line) => sum + line.subtotal, 0);
  const totalAmount = order.total_amount == null
    ? partTotal + serviceTotal
    : asReceiptNumber(order.total_amount);

  let y = addReceiptTable(doc, parts, 15, 'Nama Barang', 'Sparepart', partTotal, headerBottom + 3);
  y = addReceiptTable(doc, services, 5, 'Nama Jasa', 'Jasa', serviceTotal, y);

  let mechanicY = y;
  autoTable(doc, {
    body: [['Mekanik', order.mechanic?.name || order.mechanic_name || '']],
    startY: y,
    margin: { left: pageMargin, right: pageMargin },
    tableWidth: 104,
    theme: 'grid',
    styles: { font: 'helvetica', fontSize: 7.5, textColor: black, lineColor: black, lineWidth: 0.2, cellPadding: 1.5 },
    columnStyles: { 0: { cellWidth: 22, fontStyle: 'bold' }, 1: { cellWidth: 82 } },
    didDrawPage: (data) => {
      if (data.cursor) mechanicY = data.cursor.y;
    },
  });

  const totalY = Math.max(mechanicY, y) + 1;
  autoTable(doc, {
    body: [['Total Part + Jasa', formatCurrency(totalAmount)]],
    startY: totalY,
    margin: { left: pageWidth - pageMargin - 78, right: pageMargin },
    tableWidth: 78,
    theme: 'grid',
    styles: { font: 'helvetica', fontSize: 8, fontStyle: 'bold', textColor: black, lineColor: black, lineWidth: 0.2, cellPadding: 1.5 },
    columnStyles: { 0: { cellWidth: 48, halign: 'center' }, 1: { cellWidth: 30, halign: 'right' } },
    didDrawPage: (data) => {
      if (data.cursor) mechanicY = data.cursor.y;
    },
  });

  const noteText = getReceiptNotes(order);
  const noteLines = doc.splitTextToSize(noteText || '-', contentWidth - 8);
  const noteHeight = Math.max(15, 8 + noteLines.length * 3.8);
  const attentionLines = doc.splitTextToSize(workshopReceiptCompany.attention, 104);
  const attentionHeight = Math.max(18, 8 + attentionLines.length * 3.7);
  const footerHeight = noteHeight + 4 + attentionHeight + 15;
  const pageHeight = doc.internal.pageSize.getHeight();
  let footerY = mechanicY + 3;

  if (footerY + footerHeight > pageHeight - pageMargin) {
    doc.addPage();
    footerY = pageMargin;
  }

  footerY = drawNoteBox(doc, noteText, footerY);
  drawReceiptFooter(doc, footerY);

  const fileOrderCode = (order.order_code || 'order').replace(/[^a-zA-Z0-9-_]/g, '-');
  doc.save(`Nota-${fileOrderCode}.pdf`);
};
