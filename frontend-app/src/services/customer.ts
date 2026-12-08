import { CustomerAPI } from './api';

export interface CustomerProfile {
  id: number;
  name: string;
  whatsapp_number: string;
  address?: string | null;
  vehicles: CustomerVehicle[];
}

export interface CustomerVehicle {
  id: number;
  plate_number: string;
  brand_model: string;
}

export type CustomerVehicleInput = Pick<CustomerVehicle, 'plate_number' | 'brand_model'>;

export interface CustomerProfileInput {
  name: string;
  whatsapp_number: string;
  phone_change_otp?: string;
}

export interface CustomerPhoneChangeOtpResponse {
  message: string;
  debug_otp: string | null;
}

export interface CustomerOrderItem {
  id: number;
  item_name: string;
  item_type: string;
  price: string | number;
  quantity: number;
  subtotal?: string | number;
}

export interface CustomerServiceOrder {
  id: number;
  order_code: string;
  plate_number: string;
  status: string;
  customer_address?: string | null;
  initial_complaint: string;
  inspection_notes?: string | null;
  additional_notes?: string | null;
  user_acc_notes?: string | null;
  user_budget_limit?: string | number | null;
  current_mileage_km?: number | null;
  estimated_days?: number | null;
  estimated_completion_date?: string | null;
  approved_items?: Array<{
    id?: number | string;
    item_name?: string | null;
    item_type?: string | null;
    price?: string | number | null;
    quantity?: number | null;
    is_approved?: boolean;
  }> | null;
  additional_cost?: string | number | null;
  additional_cost_reason?: string | null;
  difficulty_surcharge?: string | number | null;
  total_amount: string | number;
  payment_method?: string | null;
  amount_received?: string | number | null;
  change_amount?: string | number | null;
  payment_reference?: string | null;
  paid_at?: string | null;
  created_at: string;
  updated_at: string;
  vehicle?: { brand_model: string };
  items: CustomerOrderItem[];
}

export async function fetchCustomerProfile(): Promise<CustomerProfile> {
  const response = await CustomerAPI.get<{ customer: CustomerProfile }>('/customer/profile');
  return response.data.customer;
}

export async function updateCustomerProfile(input: CustomerProfileInput): Promise<CustomerProfile> {
  const response = await CustomerAPI.put<{ customer: CustomerProfile }>('/customer/profile', input);
  return response.data.customer;
}

export async function requestCustomerPhoneChangeOtp(
  whatsapp_number: string,
): Promise<CustomerPhoneChangeOtpResponse> {
  const response = await CustomerAPI.post<CustomerPhoneChangeOtpResponse>(
    '/customer/profile/phone-change-otp',
    { whatsapp_number },
  );
  return response.data;
}

export async function createCustomerVehicle(input: CustomerVehicleInput): Promise<CustomerProfile> {
  const response = await CustomerAPI.post<{ customer: CustomerProfile }>('/customer/vehicles', input);
  return response.data.customer;
}

export async function updateCustomerVehicle(
  vehicleId: number,
  input: CustomerVehicleInput,
): Promise<CustomerProfile> {
  const response = await CustomerAPI.put<{ customer: CustomerProfile }>(`/customer/vehicles/${vehicleId}`, input);
  return response.data.customer;
}

export async function fetchActiveServices(): Promise<CustomerServiceOrder[]> {
  const response = await CustomerAPI.get<{
    has_active_service: boolean;
    orders: CustomerServiceOrder[];
  }>('/customer/active-service');

  return response.data.orders;
}

export async function fetchServiceHistory(): Promise<CustomerServiceOrder[]> {
  const response = await CustomerAPI.get<{ history: CustomerServiceOrder[] }>('/customer/history');
  return response.data.history;
}

export function getServiceStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    QUEUED: 'Menunggu pemeriksaan',
    INSPECTING: 'Sedang diperiksa',
    INSPECTED: 'Pemeriksaan selesai',
    PENDING_ACC: 'Menunggu konfirmasi WhatsApp',
    WAITING_ACC: 'Menunggu konfirmasi WhatsApp',
    IN_PROGRESS: 'Sedang dikerjakan',
    READY_FOR_PICKUP: 'Siap diambil',
    READY: 'Siap diambil',
    COMPLETED: 'Selesai',
    CANCELLED: 'Dibatalkan',
  };

  return labels[status] ?? status;
}
