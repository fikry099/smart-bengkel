import { CustomerAPI } from './api';

export interface CustomerProfile {
  id: number;
  customer_code: string;
  name: string;
  whatsapp_number: string;
  address?: string | null;
  vehicles: CustomerVehicle[];
}

export interface CustomerVehicle {
  id: number;
  plate_number: string;
  brand_model: string;
  year?: number | null;
  transmission?: 'AT' | 'MT' | 'CVT' | null;
}

export type CustomerVehicleInput = Pick<CustomerVehicle, 'plate_number' | 'brand_model' | 'year' | 'transmission'>;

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

export interface CustomerNotification {
  id: string;
  orderId: number;
  title: string;
  description: string;
  createdAt: string;
  href: string;
  status: string;
  requiresAction: boolean;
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

export async function fetchCustomerNotifications(): Promise<CustomerNotification[]> {
  const [activeOrders, history] = await Promise.all([
    fetchActiveServices(),
    fetchServiceHistory(),
  ]);
  const ordersById = new Map<number, CustomerServiceOrder>();

  [...history, ...activeOrders].forEach((order) => {
    const currentOrder = ordersById.get(order.id);
    if (!currentOrder || new Date(order.updated_at) >= new Date(currentOrder.updated_at)) {
      ordersById.set(order.id, order);
    }
  });

  return [...ordersById.values()]
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
    .map((order) => {
      const requiresAction = order.status === 'PENDING_ACC' || order.status === 'WAITING_ACC';
      const isClosed = order.status === 'COMPLETED' || order.status === 'CANCELLED';

      return {
        id: `${order.id}:${order.status}`,
        orderId: order.id,
        title: requiresAction
          ? 'Persetujuan servis diperlukan'
          : `Status servis: ${getServiceStatusLabel(order.status)}`,
        description: `${order.order_code} · ${order.plate_number}`,
        createdAt: order.updated_at,
        href: isClosed ? '/customer/history' : '/customer/service',
        status: order.status,
        requiresAction,
      };
    });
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
