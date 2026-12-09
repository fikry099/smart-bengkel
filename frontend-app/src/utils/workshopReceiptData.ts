export interface WorkshopReceiptItem {
  id?: number | string;
  item_name?: string | null;
  name?: string | null;
  item_type?: string | null;
  type?: string | null;
  quantity?: number | string | null;
  qty?: number | string | null;
  price?: number | string | null;
  cost?: number | string | null;
  subtotal?: number | string | null;
  is_approved?: boolean;
}

export interface WorkshopReceiptOrder {
  order_code?: string | null;
  created_at?: string | null;
  paid_at?: string | null;
  status?: string | null;
  customer?: {
    name?: string | null;
    whatsapp_number?: string | null;
    address?: string | null;
  } | null;
  customer_name?: string | null;
  whatsapp_number?: string | null;
  customer_address?: string | null;
  vehicle?: { brand_model?: string | null } | null;
  vehicle_brand_model?: string | null;
  plate_number?: string | null;
  current_mileage_km?: number | string | null;
  receipt_note?: string | null;
  initial_complaint?: string | null;
  inspection_notes?: string | null;
  additional_notes?: string | null;
  user_acc_notes?: string | null;
  mechanic_name?: string | null;
  mechanic?: { name?: string | null } | null;
  items?: WorkshopReceiptItem[] | null;
  details?: WorkshopReceiptItem[] | null;
  order_items?: WorkshopReceiptItem[] | null;
  approved_items?: WorkshopReceiptItem[] | null;
  additional_cost?: number | string | null;
  additional_cost_reason?: string | null;
  difficulty_surcharge?: number | string | null;
  total_amount?: number | string | null;
}

export interface WorkshopReceiptLine {
  name: string;
  quantity: number;
  price: number;
  subtotal: number;
}

export const workshopReceiptCompany = {
  name: 'Bekti Auto Solution Spesialis Nissan',
  service: 'Sparepart & Service',
  addressLine1: 'Jl. H. Abdul Kahar, Somodaran RT 01/RW 10,',
  addressLine2: 'Banyuraden, Gamping, Sleman, DIY 55293',
  phone: 'WA & Telp  082245829969/082138345136',
  bank: 'BCA 8020664771',
  bankAccountName: 'a/n : Dyah Nurul Iswari',
  attention: 'Barang yang sudah dibeli tidak dapat ditukar atau dikembalikan kecuali ada perjanjian',
};

export const asReceiptNumber = (value?: number | string | null) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

export const formatWorkshopReceiptDate = (value?: string | null) => {
  if (!value) return '-';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(date);
};

export const getWorkshopReceiptNote = (order: WorkshopReceiptOrder) =>
  order.receipt_note?.trim() || '';

const getOrderItems = (order: WorkshopReceiptOrder) => {
  const items = [order.items, order.details, order.order_items].find(
    (candidate) => Array.isArray(candidate) && candidate.length > 0
  );
  return items || (order.approved_items || []).filter((item) => item.is_approved !== false);
};

const toReceiptLine = (item: WorkshopReceiptItem): WorkshopReceiptLine => {
  const quantity = asReceiptNumber(item.quantity ?? item.qty) || 1;
  const price = asReceiptNumber(item.price ?? item.cost);
  const savedSubtotal = asReceiptNumber(item.subtotal);

  return {
    name: item.item_name || item.name || '-',
    quantity,
    price,
    subtotal: savedSubtotal > 0 ? savedSubtotal : price * quantity,
  };
};

export const getWorkshopReceiptLines = (order: WorkshopReceiptOrder) => {
  const parts: WorkshopReceiptLine[] = [];
  const services: WorkshopReceiptLine[] = [];

  getOrderItems(order).forEach((item) => {
    const type = (item.item_type || item.type || '').toLowerCase();
    const line = toReceiptLine(item);

    if (type === 'service' || type === 'jasa') {
      services.push(line);
    } else {
      parts.push(line);
    }
  });

  const additionalCost = asReceiptNumber(order.additional_cost ?? order.difficulty_surcharge);
  if (additionalCost > 0) {
    services.push({
      name: `Biaya tambahan${order.additional_cost_reason ? ` - ${order.additional_cost_reason}` : ''}`,
      quantity: 1,
      price: additionalCost,
      subtotal: additionalCost,
    });
  }

  return { parts, services };
};

export const toReceiptBase64 = (buffer: ArrayBuffer) => {
  const bytes = new Uint8Array(buffer);
  let binary = '';

  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }

  return window.btoa(binary);
};
