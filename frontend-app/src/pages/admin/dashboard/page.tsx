import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { isAxiosError } from 'axios';
import {
  ArrowRight,
  ArrowUpRight,
  Car,
  CheckCircle2,
  FilterX,
  Package,
  Plus,
  RefreshCw,
  Wallet,
  Wrench,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import API from '../../../services/api';
import { showToast } from '../../../utils/swalHelper';
import {
  getWorkshopStatusLabel,
  getWorkshopWorkflowStageId,
  WORKSHOP_STAGES,
} from '../../../components/workshop/workshopStages';

interface DashboardOrder {
  id: number | string;
  orderCode: string;
  plateNumber: string;
  customerName: string;
  vehicleModel: string;
  status: string;
  createdAt: string | null;
  paidAt: string | null;
  totalAmount: number;
}

interface DashboardProduct {
  id: number | string;
  name: string;
  type: string;
  stock: number;
  minStock: number;
}

interface DashboardInventory {
  products: DashboardProduct[];
  lowStockCount: number;
}

interface DashboardOrders {
  orders: DashboardOrder[];
  statusCounts: Record<string, number>;
}

type DashboardRange = 7 | 14 | 30;
type DashboardChartSource = 'revenue' | 'check-in';

interface DashboardDay {
  key: string;
  label: string;
  dateLabel: string;
  revenue: number;
  checkIns: number;
}

interface DashboardRevenueDay {
  paid_date: string;
  total: number;
}

interface KpiItem {
  label: string;
  value: string;
  subtext: string;
  icon: React.ReactNode;
  iconBgClass: string;
  highlight?: 'warning' | 'positive';
  onClick?: () => void;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const toStringValue = (value: unknown): string =>
  typeof value === 'string' ? value : '';

const toNumberValue = (value: unknown): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const toNullableDateString = (value: unknown): string | null =>
  typeof value === 'string' && value.length > 0 ? value : null;

const mapDashboardOrder = (value: unknown): DashboardOrder | null => {
  if (!isRecord(value) || typeof value.status !== 'string') return null;
  if (typeof value.id !== 'string' && typeof value.id !== 'number') return null;

  const customer = isRecord(value.customer) ? value.customer : {};
  const vehicle = isRecord(value.vehicle) ? value.vehicle : {};

  return {
    id: value.id,
    orderCode: toStringValue(value.order_code),
    plateNumber: toStringValue(value.plate_number),
    customerName: toStringValue(customer.name) || toStringValue(value.customer_name) || '-',
    vehicleModel:
      toStringValue(vehicle.brand_model) || toStringValue(value.vehicle_brand_model) || '-',
    status: value.status,
    createdAt: toNullableDateString(value.created_at),
    paidAt: toNullableDateString(value.paid_at),
    totalAmount: toNumberValue(value.total_amount),
  };
};

const mapDashboardProduct = (value: unknown): DashboardProduct | null => {
  if (!isRecord(value) || (typeof value.id !== 'string' && typeof value.id !== 'number')) {
    return null;
  }

  return {
    id: value.id,
    name: toStringValue(value.name) || 'Item tanpa nama',
    type: toStringValue(value.type),
    stock: toNumberValue(value.stock),
    minStock: toNumberValue(value.min_stock),
  };
};

const loadDashboardOrders = async (): Promise<DashboardOrders> => {
  const response = await API.get('/workshop/orders', { params: { dashboard: 1 } });
  const payload: unknown = response.data;
  const record = isRecord(payload) ? payload : null;
  const rows = record?.orders ?? record?.data ?? payload;

  if (!Array.isArray(rows) || !isRecord(record?.status_counts)) {
    throw new Error('Format data order dari server tidak sesuai.');
  }

  return {
    orders: rows.map(mapDashboardOrder).filter((order): order is DashboardOrder => order !== null),
    statusCounts: Object.fromEntries(
      Object.entries(record.status_counts).map(([status, count]) => [status, toNumberValue(count)])
    ),
  };
};

const loadDashboardInventory = async (): Promise<DashboardInventory> => {
  const response = await API.get('/products', { params: { dashboard: 1 } });
  const payload: unknown = response.data;
  const record = isRecord(payload) ? payload : null;
  const rows = record?.products;

  if (!Array.isArray(rows)) {
    throw new Error('Format data inventori dari server tidak sesuai.');
  }

  const products = rows
    .map(mapDashboardProduct)
    .filter((product): product is DashboardProduct => product !== null);
  const stats = isRecord(record?.stats) ? record.stats : null;
  const lowStockCount =
    stats?.low_stock_count == null
      ? products.filter(
          (product) => product.type === 'sparepart' && product.stock <= product.minStock
        ).length
      : toNumberValue(stats.low_stock_count);
  return { products, lowStockCount };
};

const loadDashboardRevenue = async (): Promise<DashboardRevenueDay[]> => {
  const toDate = new Date();
  const fromDate = new Date(toDate);
  fromDate.setDate(fromDate.getDate() - 29);

  const response = await API.get<{ daily_revenue: unknown }>('/finance/revenue-trend', {
    params: {
      from_date: getDateKey(fromDate),
      to_date: getDateKey(toDate),
    },
  });
  const rows = response.data?.daily_revenue;

  if (!Array.isArray(rows)) {
    throw new Error('Format data tren pendapatan dari server tidak sesuai.');
  }

  return rows.flatMap((row): DashboardRevenueDay[] => {
    if (!isRecord(row) || typeof row.paid_date !== 'string') return [];
    return [{ paid_date: row.paid_date, total: toNumberValue(row.total) }];
  });
};

const getErrorMessage = (error: unknown, fallback: string): string => {
  if (isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || fallback;
  }
  return error instanceof Error ? error.message : fallback;
};

const getDateKey = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const getDateKeyFromValue = (value: string | null): string | null => {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : getDateKey(parsed);
};

const buildDashboardTrend = (
  orders: DashboardOrder[],
  revenueByDay: DashboardRevenueDay[],
  range: DashboardRange
): DashboardDay[] => {
  const endDate = new Date();
  endDate.setHours(0, 0, 0, 0);

  const days = Array.from({ length: range }, (_, index) => {
    const date = new Date(endDate);
    date.setDate(date.getDate() - (range - index - 1));
    const key = getDateKey(date);
    const dateLabel = date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });

    return {
      key,
      label:
        range === 7
          ? date.toLocaleDateString('id-ID', { weekday: 'short' })
          : dateLabel,
      dateLabel,
      revenue: 0,
      checkIns: 0,
    };
  });
  const dayByKey = new Map(days.map((day) => [day.key, day]));
  const revenueByDate = new Map(revenueByDay.map((day) => [day.paid_date, day.total]));
  days.forEach((day) => {
    day.revenue = revenueByDate.get(day.key) ?? 0;
  });

  orders.forEach((order) => {
    const checkInDay = getDateKeyFromValue(order.createdAt);

    if (checkInDay) {
      const day = dayByKey.get(checkInDay);
      if (day) day.checkIns += 1;
    }
  });

  return days;
};

const formatCurrency = (amount: number): string =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);

const formatCompactCurrency = (amount: number): string => {
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(1)}jt`;
  if (amount >= 1_000) return `${Math.round(amount / 1_000)}rb`;
  return String(amount);
};

const formatDateTime = (value: string | null): string => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';

  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const getStatusBadgeClass = (status: string): string => {
  switch (status) {
    case 'QUEUED':
      return 'bg-slate-100 text-slate-700';
    case 'INSPECTING':
    case 'INSPECTED':
      return 'bg-amber-50 text-amber-700';
    case 'PENDING_ACC':
    case 'WAITING_ACC':
      return 'bg-blue-50 text-blue-700';
    case 'IN_PROGRESS':
      return 'bg-indigo-50 text-indigo-700';
    case 'READY_FOR_PICKUP':
    case 'READY':
    case 'COMPLETED':
      return 'bg-emerald-50 text-emerald-700';
    case 'CANCELLED':
      return 'bg-red-50 text-red-700';
    default:
      return 'bg-slate-100 text-slate-600';
  }
};

const CustomChartTooltip = ({ active, payload, mode }: any) => {
  if (!active || !payload || !payload.length) return null;
  const data: DashboardDay = payload[0].payload;

  return (
    <div className="rounded-xl border border-slate-200/90 bg-white px-3 py-2 shadow-lg">
      <p className="text-[11px] font-medium text-slate-500">{data.dateLabel}</p>
      <p className="mt-0.5 text-sm font-bold text-slate-900">
        {mode === 'revenue' ? formatCurrency(data.revenue) : `${data.checkIns} unit`}
      </p>
    </div>
  );
};

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<DashboardOrder[] | null>(null);
  const [orderStatusCounts, setOrderStatusCounts] = useState<Record<string, number> | null>(null);
  const [products, setProducts] = useState<DashboardProduct[] | null>(null);
  const [revenueByDay, setRevenueByDay] = useState<DashboardRevenueDay[] | null>(null);
  const [lowStockCount, setLowStockCount] = useState<number | null>(null);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [inventoryError, setInventoryError] = useState<string | null>(null);
  const [revenueError, setRevenueError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [chartRange, setChartRange] = useState<DashboardRange>(7);
  const [activeMetricTab, setActiveMetricTab] = useState<DashboardChartSource>('revenue');
  const [selectedChartDay, setSelectedChartDay] = useState<string | null>(null);
  const [selectedChartSource, setSelectedChartSource] = useState<DashboardChartSource | null>(null);
  const [hiddenStageIds, setHiddenStageIds] = useState<string[]>([]);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setOrdersError(null);
    setInventoryError(null);
    setRevenueError(null);

    const ordersRequest = loadDashboardOrders()
      .then((result) => {
        setOrders(result.orders);
        setOrderStatusCounts(result.statusCounts);
      })
      .catch((error: unknown) => {
        const message = getErrorMessage(error, 'Gagal memuat data order workshop.');
        setOrders(null);
        setOrderStatusCounts(null);
        setOrdersError(message);
        showToast('error', 'Dashboard Order', message);
      });
    const inventoryRequest = loadDashboardInventory()
      .then((result) => {
        setProducts(result.products);
        setLowStockCount(result.lowStockCount);
      })
      .catch((error: unknown) => {
        const message = getErrorMessage(error, 'Gagal memuat data inventori.');
        setProducts(null);
        setLowStockCount(null);
        setInventoryError(message);
        showToast('error', 'Dashboard Inventori', message);
      });
    const revenueRequest = loadDashboardRevenue()
      .then((result) => setRevenueByDay(result))
      .catch((error: unknown) => {
        const message = getErrorMessage(error, 'Gagal memuat tren pendapatan.');
        setRevenueByDay(null);
        setRevenueError(message);
        showToast('error', 'Dashboard Pendapatan', message);
      });

    await Promise.all([ordersRequest, inventoryRequest, revenueRequest]);

    setLastUpdated(new Date());
    setLoading(false);
  }, []);

  useEffect(() => {
    void fetchDashboardData();
  }, [fetchDashboardData]);

  const today = new Date();
  const todayKey = getDateKey(today);
  const todayCheckIns =
    orders?.filter((order) => getDateKeyFromValue(order.createdAt) === todayKey).length ?? null;
  const servicesInProgress =
    orderStatusCounts?.IN_PROGRESS ?? orders?.filter((order) => order.status === 'IN_PROGRESS').length ?? null;
  const todayRevenue = revenueByDay === null
    ? null
    : revenueByDay.find((day) => day.paid_date === todayKey)?.total ?? 0;

  const trendDays = useMemo(
    () => buildDashboardTrend(orders ?? [], revenueByDay ?? [], chartRange),
    [orders, revenueByDay, chartRange]
  );

  const periodTotalRevenue = useMemo(
    () => trendDays.reduce((sum, day) => sum + day.revenue, 0),
    [trendDays]
  );
  const periodTotalCheckIns = useMemo(
    () => trendDays.reduce((sum, day) => sum + day.checkIns, 0),
    [trendDays]
  );

  const recentOrders = useMemo(() => {
    const sortedOrders = [...(orders ?? [])].sort((left, right) => {
      const leftTime = left.createdAt ? new Date(left.createdAt).getTime() : 0;
      const rightTime = right.createdAt ? new Date(right.createdAt).getTime() : 0;
      return rightTime - leftTime;
    });
    const filteredOrders = selectedChartDay
      ? sortedOrders.filter(
          (order) =>
            getDateKeyFromValue(
              selectedChartSource === 'revenue' ? order.paidAt : order.createdAt
            ) === selectedChartDay
        )
      : sortedOrders;

    return filteredOrders.slice(0, 7);
  }, [orders, selectedChartDay, selectedChartSource]);

  const lowStockItems = useMemo(
    () =>
      (products ?? [])
        .filter((product) => product.type === 'sparepart' && product.stock <= product.minStock)
        .sort((left, right) => left.stock - right.stock || left.name.localeCompare(right.name))
        .slice(0, 10),
    [products]
  );
  const stageRows = WORKSHOP_STAGES.filter((stage) => !['all', 'history'].includes(stage.id));
  const getStageCount = (statuses: string[]) =>
    orderStatusCounts
      ? statuses.reduce((count, status) => count + (orderStatusCounts[status] ?? 0), 0)
      : orders?.filter((order) => statuses.includes(order.status)).length ?? null;
  const stageColors = ['#f59e0b', '#3b82f6', '#6366f1', '#10b981'];
  const stageSlices = stageRows.map((stage, index) => ({
    id: stage.id,
    label: stage.label,
    count: getStageCount(stage.statuses) ?? 0,
    color: stageColors[index] ?? '#64748b',
  }));
  const statusTotal = stageSlices.reduce((total, stage) => total + stage.count, 0);
  const visibleStageSlices = stageSlices.filter(
    (stage) => !hiddenStageIds.includes(stage.id) && stage.count > 0
  );
  const visibleStatusTotal = visibleStageSlices.reduce((total, stage) => total + stage.count, 0);

  const selectChartDay = (dayKey: string, source: DashboardChartSource) => {
    if (selectedChartDay === dayKey && selectedChartSource === source) {
      setSelectedChartDay(null);
      setSelectedChartSource(null);
      return;
    }
    setSelectedChartDay(dayKey);
    setSelectedChartSource(source);
  };

  const selectChartRange = (range: DashboardRange) => {
    setChartRange(range);
    setSelectedChartDay(null);
    setSelectedChartSource(null);
  };

  const toggleStageVisibility = (stageId: string) => {
    setHiddenStageIds((currentStages) =>
      currentStages.includes(stageId)
        ? currentStages.filter((id) => id !== stageId)
        : [...currentStages, stageId]
    );
  };

  const selectedChartDateLabel =
    trendDays.find((day) => day.key === selectedChartDay)?.dateLabel ?? null;

  const openOrder = (order: DashboardOrder) => {
    if (['PENDING_ACC', 'WAITING_ACC'].includes(order.status)) {
      navigate(`/auth-admin/workshop/${order.id}/approval?stage=waiting_acc`);
      return;
    }
    if (['READY_FOR_PICKUP', 'READY'].includes(order.status)) {
      navigate(`/auth-admin/workshop/${order.id}/payment`);
      return;
    }
    if (['COMPLETED', 'CANCELLED'].includes(order.status)) {
      navigate(`/auth-admin/workshop/${order.id}?stage=history`);
      return;
    }
    navigate(`/auth-admin/workshop/${order.id}?stage=${getWorkshopWorkflowStageId(order.status)}`);
  };

  const kpiItems: KpiItem[] = [
    {
      label: 'Kedatangan Hari Ini',
      value: todayCheckIns === null ? (loading ? '…' : '—') : `${todayCheckIns} unit`,
      subtext: 'Check-in masuk hari ini',
      icon: <Car className="h-5 w-5 text-blue-600" />,
      iconBgClass: 'bg-blue-50',
      onClick: () => navigate('/auth-admin/workshop?stage=diagnosis'),
    },
    {
      label: 'Sedang Dikerjakan',
      value: servicesInProgress === null ? (loading ? '…' : '—') : `${servicesInProgress} unit`,
      subtext: 'Dalam proses servis',
      icon: <Wrench className="h-5 w-5 text-indigo-600" />,
      iconBgClass: 'bg-indigo-50',
      onClick: () => navigate('/auth-admin/workshop?stage=in_progress'),
    },
    {
      label: 'Stok Perlu Dicek',
      value: lowStockCount === null ? (loading ? '…' : '—') : `${lowStockCount} item`,
      subtext: 'Di bawah batas minimum',
      icon: <Package className="h-5 w-5 text-amber-600" />,
      iconBgClass: 'bg-amber-50',
      highlight: lowStockCount && lowStockCount > 0 ? 'warning' : undefined,
      onClick: () => navigate('/auth-admin/inventory'),
    },
    {
      label: 'Pendapatan Hari Ini',
      value: todayRevenue === null ? (loading ? '…' : '—') : formatCurrency(todayRevenue),
      subtext: 'Servis & penjualan sparepart',
      icon: <Wallet className="h-5 w-5 text-emerald-600" />,
      iconBgClass: 'bg-emerald-50',
      highlight: 'positive',
      onClick: () => navigate('/auth-admin/finance'),
    },
  ];

  const formattedDate = today.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="workshop-light w-full space-y-6 pb-12">
      {/* 1. PAGE HEADER BERSIH */}
      <header className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">
            Ringkasan Operasional
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            {formattedDate}
            {lastUpdated && (
              <span className="ml-2 text-slate-400">
                • Diperbarui{' '}
                {lastUpdated.toLocaleTimeString('id-ID', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void fetchDashboardData()}
            disabled={loading}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Muat Ulang
          </button>
          <button
            type="button"
            onClick={() => navigate('/auth-admin/reception')}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-red-700"
          >
            <Plus className="h-4 w-4" />
            Check-in Unit
          </button>
        </div>
      </header>

      {/* 2. KPI SUMMARY STRIP */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiItems.map((item) => (
          <button
            type="button"
            key={item.label}
            onClick={item.onClick}
            className="group relative w-full cursor-pointer overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-5 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/30"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[11px] font-bold text-slate-500">{item.label}</span>
                <p
                  className={`mt-2 text-2xl font-black tracking-tight ${
                    item.highlight === 'warning'
                      ? 'text-amber-600'
                      : item.highlight === 'positive'
                      ? 'text-emerald-700'
                      : 'text-slate-900'
                  }`}
                >
                  {item.value}
                </p>
              </div>
              <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${item.iconBgClass}`}>
                {item.icon}
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <p className="text-[11px] text-slate-400">{item.subtext}</p>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-300 transition group-hover:text-slate-600" />
            </div>
          </button>
        ))}
      </section>

      {/* 3. GRAFIK TREN (7 KOLOM) & STATUS PENANGANAN (5 KOLOM) */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* GRAFIK PENDAPATAN / CHECK-IN */}
        <article className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs lg:col-span-7">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                {activeMetricTab === 'revenue' ? 'Tren Pendapatan' : 'Tren Kedatangan Unit'}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Total {chartRange} hari terakhir:{' '}
                <span className="font-bold text-slate-800">
                  {activeMetricTab === 'revenue'
                    ? formatCurrency(periodTotalRevenue)
                    : `${periodTotalCheckIns} unit`}
                </span>
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-xl border border-slate-200/90 bg-[#F4F5F3] p-0.5">
                <button
                  type="button"
                  onClick={() => setActiveMetricTab('revenue')}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                    activeMetricTab === 'revenue'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Pendapatan
                </button>
                <button
                  type="button"
                  onClick={() => setActiveMetricTab('check-in')}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                    activeMetricTab === 'check-in'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Check-in
                </button>
              </div>

              <div className="inline-flex rounded-xl border border-slate-200/90 bg-[#F4F5F3] p-0.5">
                {([7, 14, 30] as const).map((range) => (
                  <button
                    key={range}
                    type="button"
                    onClick={() => selectChartRange(range)}
                    className={`cursor-pointer rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                      chartRange === range
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {range}H
                  </button>
                ))}
              </div>
            </div>
          </div>

          {ordersError ? (
            <p className="rounded-lg bg-red-50 p-3.5 text-xs text-red-700">{ordersError}</p>
          ) : activeMetricTab === 'revenue' && revenueError ? (
            <p className="rounded-lg bg-red-50 p-3.5 text-xs text-red-700">{revenueError}</p>
          ) : loading && (!orders || (activeMetricTab === 'revenue' && !revenueByDay)) ? (
            <div className="flex h-60 items-center justify-center text-xs text-slate-400">
              Memuat grafik…
            </div>
          ) : (
            (activeMetricTab === 'revenue' ? periodTotalRevenue : periodTotalCheckIns) === 0 ? (
              <div className="flex h-60 flex-col items-center justify-center rounded-xl bg-slate-50/70 px-6 text-center">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-white text-slate-400 shadow-xs">
                  {activeMetricTab === 'revenue' ? (
                    <Wallet className="h-5 w-5" />
                  ) : (
                    <Car className="h-5 w-5" />
                  )}
                </span>
                <p className="mt-3 text-xs font-bold text-slate-700">
                  Belum ada {activeMetricTab === 'revenue' ? 'pendapatan' : 'check-in'} pada periode ini
                </p>
                <p className="mt-1 max-w-sm text-[11px] text-slate-400">
                  Data tren akan muncul di sini setelah ada aktivitas baru.
                </p>
              </div>
            ) : (
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  {activeMetricTab === 'revenue' ? (
                  <AreaChart
                    data={trendDays}
                    margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                    onClick={(state) => {
                      const index = state.activeTooltipIndex;
                      const clickedDay = typeof index === 'number' ? trendDays[index] : undefined;
                      if (clickedDay) selectChartDay(clickedDay.key, 'revenue');
                    }}
                  >
                    <defs>
                      <linearGradient id="revenueCleanGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#dc2626" stopOpacity={0.14} />
                        <stop offset="95%" stopColor="#dc2626" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#64748b', fontSize: 11 }}
                      dy={6}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={formatCompactCurrency}
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                    />
                    <Tooltip
                      content={<CustomChartTooltip mode="revenue" />}
                      cursor={{ stroke: '#cbd5e1', strokeWidth: 1 }}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#dc2626"
                      strokeWidth={2}
                      fill="url(#revenueCleanGrad)"
                      activeDot={{
                        r: 5,
                        fill: '#dc2626',
                        stroke: '#ffffff',
                        strokeWidth: 2,
                        className: 'cursor-pointer',
                      }}
                    />
                  </AreaChart>
                ) : (
                  <BarChart
                    data={trendDays}
                    margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
                    onClick={(state) => {
                      const index = state.activeTooltipIndex;
                      const clickedDay = typeof index === 'number' ? trendDays[index] : undefined;
                      if (clickedDay) selectChartDay(clickedDay.key, 'check-in');
                    }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#64748b', fontSize: 11 }}
                      dy={6}
                    />
                    <YAxis
                      allowDecimals={false}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                    />
                    <Tooltip
                      content={<CustomChartTooltip mode="check-in" />}
                      cursor={{ fill: '#f8fafc' }}
                    />
                    <Bar
                      dataKey="checkIns"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={32}
                      className="cursor-pointer"
                    >
                      {trendDays.map((entry) => (
                        <Cell
                          key={entry.key}
                          fill={
                            selectedChartDay === entry.key && selectedChartSource === 'check-in'
                              ? '#1e293b'
                              : '#475569'
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                  )}
                </ResponsiveContainer>
              </div>
            )
          )}
        </article>

        {/* STATUS PENANGANAN */}
        <article className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs lg:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Status Penanganan</h2>
                <p className="mt-0.5 text-xs text-slate-500">Order aktif di workshop</p>
              </div>
              <span className="text-xs font-bold text-slate-500">{statusTotal} unit</span>
            </div>

            {ordersError ? (
              <p className="mt-4 rounded-lg bg-red-50 p-3.5 text-xs text-red-700">{ordersError}</p>
            ) : loading && !orders ? (
              <div className="flex h-52 items-center justify-center text-xs text-slate-400">
                Memuat status…
              </div>
            ) : (
              <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row lg:flex-col xl:flex-row">
                <div className="relative h-40 w-40 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={
                          visibleStatusTotal > 0
                            ? visibleStageSlices
                            : [{ id: 'empty', label: 'Kosong', count: 1, color: '#e2e8f0' }]
                        }
                        dataKey="count"
                        nameKey="label"
                        cx="50%"
                        cy="50%"
                        innerRadius={48}
                        outerRadius={70}
                        paddingAngle={visibleStatusTotal > 0 ? 3 : 0}
                        stroke="none"
                      >
                        {visibleStatusTotal > 0 ? (
                          visibleStageSlices.map((stage) => (
                            <Cell key={stage.id} fill={stage.color} />
                          ))
                        ) : (
                          <Cell fill="#e2e8f0" />
                        )}
                      </Pie>
                      {visibleStatusTotal > 0 && (
                        <Tooltip
                          formatter={(value: any, name: any) => [`${value} unit`, name]}
                          contentStyle={{
                            backgroundColor: '#ffffff',
                            borderColor: '#e2e8f0',
                            borderRadius: '8px',
                            color: '#0f172a',
                            fontSize: '12px',
                          }}
                        />
                      )}
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xl font-black text-slate-900">{visibleStatusTotal}</span>
                    <span className="text-[11px] text-slate-400">Aktif</span>
                  </div>
                </div>

                <div className="w-full flex-1 space-y-1.5">
                  {stageSlices.map((stage) => {
                    const percentage =
                      statusTotal > 0 ? Math.round((stage.count / statusTotal) * 100) : 0;
                    const isVisible = !hiddenStageIds.includes(stage.id);

                    return (
                      <button
                        key={stage.id}
                        type="button"
                        onClick={() => toggleStageVisibility(stage.id)}
                        className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition hover:bg-slate-50 ${
                          isVisible ? 'opacity-100' : 'opacity-40'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2 text-slate-700">
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: stage.color }}
                          />
                          <span className="truncate font-semibold">{stage.label}</span>
                        </span>
                        <span className="shrink-0 font-bold text-slate-900">
                          {stage.count}{' '}
                          <span className="text-[11px] text-slate-400">({percentage}%)</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => navigate('/auth-admin/workshop?stage=diagnosis')}
              className="inline-flex w-full cursor-pointer items-center justify-between text-xs font-bold text-slate-600 transition hover:text-slate-900"
            >
              <span>Lihat antrean service workshop</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </article>
      </section>

      {/* 4. ORDER TERBARU (8 KOLOM) & STOK PERLU DICEK (4 KOLOM) */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* TABEL ORDER TERBARU */}
        <article className="min-w-0 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Order Terbaru</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {selectedChartDateLabel
                  ? selectedChartSource === 'revenue'
                    ? `Menampilkan transaksi lunas pada ${selectedChartDateLabel}`
                    : `Menampilkan unit masuk pada ${selectedChartDateLabel}`
                  : 'Klik baris untuk membuka detail pengerjaan'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {selectedChartDay && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedChartDay(null);
                    setSelectedChartSource(null);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 transition hover:bg-slate-200"
                >
                  <FilterX className="h-3 w-3" />
                  Hapus filter ({selectedChartDateLabel})
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate('/auth-admin/workshop?stage=all')}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-slate-600 transition hover:text-slate-900"
              >
                Semua order
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-[#F4F5F3] text-[11px] font-bold text-slate-600">
                  <th className="py-2.5 pr-3">No. Polisi</th>
                  <th className="px-3 py-2.5">Pelanggan</th>
                  <th className="px-3 py-2.5">Masuk</th>
                  <th className="py-2.5 pl-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ordersError ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-red-600">
                      Tidak dapat memuat data order.
                    </td>
                  </tr>
                ) : loading && !orders ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-400">
                      Memuat daftar order…
                    </td>
                  </tr>
                ) : recentOrders.length > 0 ? (
                  recentOrders.map((order) => (
                    <tr
                      key={order.id}
                      onClick={() => openOrder(order)}
                      className="group cursor-pointer transition hover:bg-red-50/30"
                    >
                      <td className="py-3 pr-3">
                        <span className="block font-black text-slate-900 group-hover:text-red-600">
                          {order.plateNumber || '-'}
                        </span>
                        <span className="text-[11px] text-slate-400">{order.orderCode || '-'}</span>
                      </td>
                      <td className="px-3 py-3">
                        <span className="block font-bold text-slate-800">{order.customerName}</span>
                        <span className="text-[11px] text-slate-500">{order.vehicleModel}</span>
                      </td>
                      <td className="px-3 py-3 text-slate-500">{formatDateTime(order.createdAt)}</td>
                      <td className="py-3 pl-3 text-right">
                        <span
                          className={`inline-flex rounded-lg px-2 py-0.5 text-[11px] font-bold ${getStatusBadgeClass(
                            order.status
                          )}`}
                        >
                          {getWorkshopStatusLabel(order.status)}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-400">
                      {selectedChartDay
                        ? selectedChartSource === 'revenue'
                          ? `Tidak ada transaksi lunas pada ${selectedChartDateLabel ?? 'tanggal ini'}.`
                          : `Tidak ada unit masuk pada ${selectedChartDateLabel ?? 'tanggal ini'}.`
                        : 'Belum ada data order.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>

        {/* STOK PERLU DICEK */}
        <article className="flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs lg:col-span-4">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Stok Perlu Dicek</h2>
                <p className="mt-0.5 text-xs text-slate-500">Di bawah batas minimum</p>
              </div>
              {lowStockCount !== null && lowStockCount > 0 && (
                <span className="rounded-lg bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-700">
                  {lowStockCount}
                </span>
              )}
            </div>

            {inventoryError ? (
              <p className="rounded-lg bg-red-50 p-3.5 text-xs text-red-700">{inventoryError}</p>
            ) : loading && !products ? (
              <div className="flex h-40 items-center justify-center text-xs text-slate-400">
                Memuat inventori…
              </div>
            ) : lowStockItems.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {lowStockItems.map((product) => {
                  const isOut = product.stock === 0;
                  return (
                    <div
                      key={product.id}
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <span className="truncate text-xs font-semibold text-slate-800">
                        {product.name}
                      </span>
                      <span
                        className={`shrink-0 text-xs font-bold ${
                          isOut ? 'text-red-600' : 'text-amber-600'
                        }`}
                      >
                        {product.stock} / {product.minStock}
                      </span>
                    </div>
                  );
                })}
                {lowStockCount !== null && lowStockCount > lowStockItems.length && (
                  <p className="pt-2.5 text-[11px] text-slate-400">
                    +{lowStockCount - lowStockItems.length} item lainnya
                  </p>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                <p className="mt-2 text-xs font-bold text-slate-700">Semua stok mencukupi</p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Tidak ada item di bawah batas minimum.
                </p>
              </div>
            )}
          </div>

          <div className="mt-4 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => navigate('/auth-admin/inventory')}
              className="inline-flex w-full cursor-pointer items-center justify-between text-xs font-bold text-slate-600 transition hover:text-slate-900"
            >
              <span>Kelola stok inventori</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </article>
      </section>
    </div>
  );
};