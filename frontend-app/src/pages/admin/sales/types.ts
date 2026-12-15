import { isAxiosError } from 'axios';

export type PaymentMethod = 'CASH' | 'TRANSFER' | 'QRIS';

export interface PageInfo {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}

export interface RetailSaleItem {
  id: number;
  product_name: string;
  product_sku: string;
  quantity: number;
  unit_price: number | string;
  subtotal: number | string;
}

export interface RetailSale {
  id: number;
  sale_code: string;
  customer_name: string | null;
  total_amount: number | string;
  payment_method: PaymentMethod;
  amount_received: number | string;
  change_amount: number | string;
  paid_at: string;
  cashier: { id: number; name: string } | null;
  items: RetailSaleItem[];
}

export interface RetailSaleResponse {
  sale: RetailSale;
}

export const emptyPageInfo: PageInfo = {
  current_page: 1,
  last_page: 1,
  per_page: 12,
  total: 0,
  from: null,
  to: null,
};

export const toAmount = (amount: number | string): number => {
  const parsedAmount = Number(amount);
  return Number.isFinite(parsedAmount) ? parsedAmount : 0;
};

export const formatCurrency = (amount: number | string): string =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(toAmount(amount));

export const formatDateTime = (date: string): string =>
  new Date(date).toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

export const getApiErrorMessage = (error: unknown, fallback: string): string => {
  if (isAxiosError<{ message?: string; errors?: Record<string, string[]> }>(error)) {
    const validationMessage = Object.values(error.response?.data?.errors ?? {}).flat().join(' ');
    return validationMessage || error.response?.data?.message || fallback;
  }

  return error instanceof Error ? error.message : fallback;
};

export const paymentMethodLabel = (method: PaymentMethod): string => {
  if (method === 'CASH') return 'Tunai';
  if (method === 'TRANSFER') return 'Transfer';
  return 'QRIS';
};
