import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useAuth } from './AuthContext';
import { api } from '../lib/api';
import { Category, MenuItem, Order, OrderStatus, RestaurantSettings, Review } from '../types';

interface RestaurantContextType {
  settings: RestaurantSettings | null;
  categories: Category[];
  menuItems: MenuItem[];
  orders: Order[];
  reviews: Review[];
  isLoading: boolean;
  isSoundEnabled: boolean;
  setIsSoundEnabled: (enabled: boolean) => void;
  playNotificationSound: () => void;
  refreshData: () => Promise<void>;
  refreshOrders: () => Promise<void>;
  updateOrderStatus: (id: string, status: OrderStatus) => Promise<Order>;
  updateSettings: (settings: Partial<RestaurantSettings>) => Promise<RestaurantSettings>;
  createMenuItem: (item: Partial<MenuItem>) => Promise<MenuItem>;
  updateMenuItem: (id: string, updates: Partial<MenuItem>) => Promise<MenuItem>;
  deleteMenuItem: (id: string) => Promise<{ success: boolean }>;
  toggleAvailability: (id: string) => Promise<MenuItem>;
  latestNotification: { title: string; message: string; timestamp: number } | null;
  clearNotification: () => void;
}

const RestaurantContext = createContext<RestaurantContextType | undefined>(undefined);

export const RestaurantProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAdmin } = useAuth();
  const [settings, setSettings] = useState<RestaurantSettings | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSoundEnabled, setIsSoundEnabled] = useState(true);
  const [latestNotification, setLatestNotification] = useState<{
    title: string;
    message: string;
    timestamp: number;
  } | null>(null);

  // Audio synthesizer for crisp restaurant order chime
  const playNotificationSound = () => {
    if (!isSoundEnabled) return;
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();

      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(587.33, now); // D5
      osc1.frequency.exponentialRampToValueAtTime(880, now + 0.15); // A5

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(880, now);
      osc2.frequency.exponentialRampToValueAtTime(1174.66, now + 0.2); // D6

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.6);
      osc2.stop(now + 0.6);
    } catch (e) {
      console.warn('Could not play order chime:', e);
    }
  };

  const refreshData = async () => {
    try {
      const [fetchedSettings, fetchedCategories, fetchedMenu, fetchedReviews] = await Promise.all([
        api.getSettings(),
        api.getCategories(),
        api.getMenuItems(),
        api.getReviews(),
      ]);

      setSettings(fetchedSettings);
      setCategories(fetchedCategories);
      setMenuItems(fetchedMenu);
      setReviews(fetchedReviews);
    } catch (err) {
      console.warn('Failed to load menu data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const refreshOrders = async () => {
    if (!isAdmin && !user) {
      setOrders([]);
      return;
    }
    try {
      if (isAdmin) {
        const fetchedOrders = await api.getOrders();
        setOrders(fetchedOrders);
      } else if (user) {
        const fetchedOrders = await api.getOrders(user.id || user.email);
        setOrders(fetchedOrders);
      }
    } catch (err) {
      console.warn('Failed to refresh orders:', err);
    }
  };

  const updateOrderStatus = async (id: string, status: OrderStatus): Promise<Order> => {
    if (!isAdmin) {
      throw new Error('Access Denied: Only administrators can update order status.');
    }
    const updated = await api.updateOrderStatus(id, status);
    setOrders((prev) =>
      prev.map((o) => (o.id === id || o.order_number === id ? { ...o, status, order_status: status } : o))
    );
    return updated;
  };

  const updateSettings = async (newSettings: Partial<RestaurantSettings>): Promise<RestaurantSettings> => {
    if (!isAdmin) throw new Error('Access Denied: Only administrators can update settings.');
    const updated = await api.updateSettings(newSettings);
    setSettings(updated);
    return updated;
  };

  const createMenuItem = async (item: Partial<MenuItem>): Promise<MenuItem> => {
    if (!isAdmin) throw new Error('Access Denied: Only administrators can add dishes.');
    const created = await api.createMenuItem(item);
    setMenuItems((prev) => [created, ...prev]);
    return created;
  };

  const updateMenuItem = async (id: string, updates: Partial<MenuItem>): Promise<MenuItem> => {
    if (!isAdmin) throw new Error('Access Denied: Only administrators can edit dishes.');
    const updated = await api.updateMenuItem(id, updates);
    setMenuItems((prev) => prev.map((m) => (m.id === id ? updated : m)));
    return updated;
  };

  const deleteMenuItem = async (id: string): Promise<{ success: boolean }> => {
    if (!isAdmin) throw new Error('Access Denied: Only administrators can delete dishes.');
    const res = await api.deleteMenuItem(id);
    setMenuItems((prev) => prev.filter((m) => m.id !== id));
    return res;
  };

  const toggleAvailability = async (id: string): Promise<MenuItem> => {
    if (!isAdmin) throw new Error('Access Denied: Only administrators can change availability.');
    const updated = await api.toggleAvailability(id);
    setMenuItems((prev) => prev.map((m) => (m.id === id ? updated : m)));
    return updated;
  };

  // Re-fetch orders when user or auth status changes
  useEffect(() => {
    refreshOrders();
  }, [user?.id, user?.email, isAdmin]);

  useEffect(() => {
    refreshData();

    // Setup Server-Sent Events (SSE) for instant real-time sync
    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource('/api/realtime/stream');

      eventSource.onmessage = (e) => {
        try {
          const event = JSON.parse(e.data);
          if (event.type === 'order_created') {
            const newOrder = event.payload as Order;
            if (isAdmin) {
              setOrders((prev) => [newOrder, ...prev.filter((o) => o.id !== newOrder.id)]);
              playNotificationSound();
              setLatestNotification({
                title: '🔔 New Order Received',
                message: `Order #${newOrder.order_number} (₦${newOrder.total.toLocaleString()}) by ${newOrder.customer_name}`,
                timestamp: Date.now(),
              });
            } else if (
              user &&
              (newOrder.customer_email?.toLowerCase() === user.email?.toLowerCase() ||
                newOrder.user_id === user.id)
            ) {
              setOrders((prev) => [newOrder, ...prev.filter((o) => o.id !== newOrder.id)]);
              playNotificationSound();
              setLatestNotification({
                title: '🎉 Order Received',
                message: `Your order #${newOrder.order_number} has been placed.`,
                timestamp: Date.now(),
              });
            }
          } else if (event.type === 'order_status_updated') {
            const { id, status } = event.payload;
            setOrders((prev) =>
              prev.map((o) =>
                o.id === id || o.order_number === id ? { ...o, status, order_status: status } : o
              )
            );
          } else if (event.type === 'payment_verified') {
            const { order } = event.payload;
            if (order) {
              if (isAdmin) {
                setOrders((prev) => [order, ...prev.filter((o) => o.id !== order.id)]);
                playNotificationSound();
                setLatestNotification({
                  title: '💳 Payment Confirmed',
                  message: `Order #${order.order_number} marked paid (₦${order.total.toLocaleString()})`,
                  timestamp: Date.now(),
                });
              } else if (
                user &&
                (order.customer_email?.toLowerCase() === user.email?.toLowerCase() ||
                  order.user_id === user.id)
              ) {
                setOrders((prev) => [order, ...prev.filter((o) => o.id !== order.id)]);
                playNotificationSound();
                setLatestNotification({
                  title: '💳 Payment Successful',
                  message: `Payment confirmed for order #${order.order_number}`,
                  timestamp: Date.now(),
                });
              }
            }
          } else if (event.type === 'menu_updated' || event.type === 'menu_deleted') {
            api.getMenuItems().then(setMenuItems).catch(() => {});
          } else if (event.type === 'settings_updated') {
            setSettings(event.payload);
          }
        } catch (err) {
          console.error('Error handling SSE message:', err);
        }
      };

      eventSource.onerror = () => {
        // SSE disconnected, will reconnect automatically
      };
    } catch (sseErr) {
      console.warn('SSE not initialized:', sseErr);
    }

    // Polling fallback every 10 seconds
    const pollInterval = setInterval(() => {
      refreshOrders();
    }, 10000);

    return () => {
      clearInterval(pollInterval);
      if (eventSource) eventSource.close();
    };
  }, [isAdmin, user?.id, user?.email]);

  const clearNotification = () => setLatestNotification(null);

  return (
    <RestaurantContext.Provider
      value={{
        settings,
        categories,
        menuItems,
        orders,
        reviews,
        isLoading,
        isSoundEnabled,
        setIsSoundEnabled,
        playNotificationSound,
        refreshData,
        refreshOrders,
        updateOrderStatus,
        updateSettings,
        createMenuItem,
        updateMenuItem,
        deleteMenuItem,
        toggleAvailability,
        latestNotification,
        clearNotification,
      }}
    >
      {children}
    </RestaurantContext.Provider>
  );
};

export const useRestaurant = () => {
  const context = useContext(RestaurantContext);
  if (!context) {
    throw new Error('useRestaurant must be used within a RestaurantProvider');
  }
  return context;
};
