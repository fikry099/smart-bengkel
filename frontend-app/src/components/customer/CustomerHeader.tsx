import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, Check, ChevronRight, LoaderCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { fetchCustomerNotifications } from '../../services/customer';
import type { CustomerNotification } from '../../services/customer';

interface Props {
  badge?: string;
}

interface NotificationReadState {
  initialized: boolean;
  knownStatuses: Record<string, string>;
  unreadStatuses: Record<string, string>;
}

const createEmptyReadState = (): NotificationReadState => ({
  initialized: false,
  knownStatuses: {},
  unreadStatuses: {},
});

const isStringRecord = (value: unknown): value is Record<string, string> =>
  typeof value === 'object'
  && value !== null
  && Object.values(value).every((item) => typeof item === 'string');

const readStoredState = (storageKey: string): NotificationReadState => {
  const storedState = localStorage.getItem(storageKey);
  if (!storedState) return createEmptyReadState();

  let parsedState: unknown;
  try {
    parsedState = JSON.parse(storedState);
  } catch {
    localStorage.removeItem(storageKey);
    return createEmptyReadState();
  }

  if (
    typeof parsedState !== 'object'
    || parsedState === null
    || !('knownStatuses' in parsedState)
    || !('unreadStatuses' in parsedState)
    || !('initialized' in parsedState)
    || typeof parsedState.initialized !== 'boolean'
    || !isStringRecord(parsedState.knownStatuses)
    || !isStringRecord(parsedState.unreadStatuses)
  ) {
    return createEmptyReadState();
  }

  return {
    initialized: parsedState.initialized,
    knownStatuses: parsedState.knownStatuses,
    unreadStatuses: parsedState.unreadStatuses,
  };
};

export const CustomerHeader: React.FC<Props> = ({ badge = 'PORTAL PELANGGAN' }) => {
  const { customerUser } = useAuth();
  const storageKey = `customer_notification_state_${customerUser?.id ?? 'current'}`;
  const [storedReadState] = useState(() => readStoredState(storageKey));
  const initialReadState = useRef(storedReadState);
  const knownStatuses = useRef(initialReadState.current.knownStatuses);
  const unreadStatusesRef = useRef(initialReadState.current.unreadStatuses);
  const isRefreshing = useRef(false);
  const [unreadStatuses, setUnreadStatuses] = useState(initialReadState.current.unreadStatuses);
  const [notifications, setNotifications] = useState<CustomerNotification[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const refreshNotifications = useCallback(async () => {
    if (isRefreshing.current) return;
    isRefreshing.current = true;

    try {
      const latestNotifications = await fetchCustomerNotifications();
      const nextKnownStatuses = { ...knownStatuses.current };
      const nextUnreadStatuses = { ...unreadStatusesRef.current };
      const wasInitialized = initialReadState.current.initialized;

      latestNotifications.forEach((notification) => {
        const orderKey = String(notification.orderId);
        const previousStatus = nextKnownStatuses[orderKey];

        if (wasInitialized && previousStatus !== notification.status) {
          nextUnreadStatuses[orderKey] = notification.status;
        } else if (!wasInitialized && notification.requiresAction) {
          nextUnreadStatuses[orderKey] = notification.status;
        }

        nextKnownStatuses[orderKey] = notification.status;
      });

      const nextReadState: NotificationReadState = {
        initialized: true,
        knownStatuses: nextKnownStatuses,
        unreadStatuses: nextUnreadStatuses,
      };
      localStorage.setItem(storageKey, JSON.stringify(nextReadState));
      knownStatuses.current = nextKnownStatuses;
      unreadStatusesRef.current = nextUnreadStatuses;
      initialReadState.current = nextReadState;
      setUnreadStatuses(nextUnreadStatuses);
      setNotifications(latestNotifications);
      setError(null);
    } catch {
      setError('Notifikasi belum dapat diperbarui. Periksa koneksi lalu coba lagi.');
    } finally {
      isRefreshing.current = false;
      setLoading(false);
    }
  }, [storageKey]);

  useEffect(() => {
    void refreshNotifications();
    const intervalId = window.setInterval(() => void refreshNotifications(), 30_000);
    const refreshOnFocus = () => void refreshNotifications();
    window.addEventListener('focus', refreshOnFocus);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', refreshOnFocus);
    };
  }, [refreshNotifications]);

  useEffect(() => {
    if (!isOpen) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (event.target instanceof Node && !panelRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('keydown', closeOnEscape);
    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.removeEventListener('mousedown', closeOnOutsideClick);
    };
  }, [isOpen]);

  const markAllAsRead = () => {
    const nextReadState: NotificationReadState = {
      initialized: true,
      knownStatuses: knownStatuses.current,
      unreadStatuses: {},
    };
    localStorage.setItem(storageKey, JSON.stringify(nextReadState));
    unreadStatusesRef.current = {};
    initialReadState.current = nextReadState;
    setUnreadStatuses({});
  };

  const markNotificationAsRead = (notification: CustomerNotification) => {
    if (unreadStatusesRef.current[notification.orderId] !== notification.status) return;

    const nextUnreadStatuses = { ...unreadStatusesRef.current };
    delete nextUnreadStatuses[notification.orderId];
    const nextReadState: NotificationReadState = {
      initialized: true,
      knownStatuses: knownStatuses.current,
      unreadStatuses: nextUnreadStatuses,
    };
    localStorage.setItem(storageKey, JSON.stringify(nextReadState));
    unreadStatusesRef.current = nextUnreadStatuses;
    initialReadState.current = nextReadState;
    setUnreadStatuses(nextUnreadStatuses);
  };

  const unreadCount = Object.keys(unreadStatuses).length;

  return (
    <header className="p-4 md:px-8 md:py-5 bg-white border-b border-slate-200/90 flex items-center justify-between sticky top-0 z-30 shadow-sm">
      <div className="flex items-center gap-2.5 md:hidden">
        <img src="/BAS-icon.png" alt="" className="h-9 w-12 rounded-lg bg-white object-cover" />
        <div>
          <h1 className="font-extrabold text-sm tracking-tight uppercase leading-none text-slate-900">Bekti Auto</h1>
          <p className="text-[9px] text-slate-400 font-medium tracking-wide">SOLUTION</p>
        </div>
      </div>

      <div className="hidden md:block">
        <h2 className="font-extrabold text-base text-slate-900">Bengkel Mobil Injeksi Spesialis Nissan & Umum</h2>
        <p className="text-xs text-slate-400">Pantau progres, estimasi, dan riwayat perbaikan Anda</p>
      </div>

      <div className="relative flex items-center gap-3" ref={panelRef}>
        <span className="hidden sm:inline-block bg-red-50 text-red-700 border border-red-200 text-[10px] font-bold px-2.5 py-1 rounded-md">
          {badge}
        </span>
        <button
          type="button"
          aria-label={unreadCount ? `Notifikasi, ${unreadCount} belum dibaca` : 'Notifikasi'}
          aria-expanded={isOpen}
          aria-controls="customer-notifications-panel"
          onClick={() => setIsOpen((open) => !open)}
          className="p-2 text-slate-700 hover:text-red-600 hover:bg-red-50 rounded-full transition relative"
        >
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="min-w-4 h-4 px-1 bg-red-600 text-white rounded-full absolute -top-1 -right-1 flex items-center justify-center text-[9px] font-bold leading-none">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        {isOpen && (
          <section
            id="customer-notifications-panel"
            aria-label="Notifikasi servis"
            className="absolute right-0 top-full mt-3 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">Notifikasi servis</h3>
                <p className="text-xs text-slate-500">
                  {unreadCount ? `${unreadCount} belum dibaca` : 'Semua sudah dibaca'}
                </p>
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllAsRead}
                  className="text-xs font-bold text-red-600 hover:text-red-700"
                >
                  Tandai dibaca
                </button>
              )}
            </div>

            {error ? (
              <div className="p-4">
                <p role="alert" className="text-sm text-red-700">{error}</p>
                <button
                  type="button"
                  onClick={() => void refreshNotifications()}
                  className="mt-2 text-xs font-bold text-red-600 hover:text-red-700"
                >
                  Coba lagi
                </button>
              </div>
            ) : loading ? (
              <div className="flex items-center justify-center gap-2 p-6 text-sm text-slate-500">
                <LoaderCircle className="h-4 w-4 animate-spin" />
                Memuat notifikasi...
              </div>
            ) : notifications.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">Belum ada aktivitas servis.</p>
            ) : (
              <ul className="max-h-96 divide-y divide-slate-100 overflow-y-auto">
                {notifications.slice(0, 10).map((notification) => {
                  const isUnread = unreadStatuses[notification.orderId] === notification.status;
                  return (
                    <li key={notification.id}>
                      <Link
                        to={notification.href}
                        onClick={() => markNotificationAsRead(notification)}
                        className={`flex items-start gap-3 px-4 py-3 transition hover:bg-slate-50 ${
                          isUnread ? 'bg-red-50/60' : ''
                        }`}
                      >
                        <span className={`mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                          notification.requiresAction
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}>
                          {isUnread ? <span className="h-2 w-2 rounded-full bg-red-600" /> : <Check className="h-4 w-4" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-bold text-slate-900">{notification.title}</span>
                          <span className="mt-0.5 block truncate text-xs text-slate-500">{notification.description}</span>
                          <time className="mt-1 block text-[10px] text-slate-400" dateTime={notification.createdAt}>
                            {new Date(notification.createdAt).toLocaleString('id-ID')}
                          </time>
                        </span>
                        <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-slate-400" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}
      </div>
    </header>
  );
};