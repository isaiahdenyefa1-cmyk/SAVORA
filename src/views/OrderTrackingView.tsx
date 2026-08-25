import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Bike,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  Lock,
  MapPin,
  Package,
  Phone,
  Receipt,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRestaurant } from '../context/RestaurantContext';
import { api } from '../lib/api';
import { formatCurrency, getStatusColor, getStatusDescription, getStatusLabel } from '../lib/utils';
import { Order, OrderStatus } from '../types';

interface OrderTrackingViewProps {
  orderId: string;
  onBack: () => void;
  onOpenAuth?: () => void;
}

const ORDER_STAGES = [
  {
    key: 'received',
    label: 'Order Received',
    icon: Receipt,
    desc: 'Your ticket has been recorded in our system.',
    matches: (s: string) => s === 'pending' || s === 'pending_payment',
  },
  {
    key: 'confirmed',
    label: 'Order Confirmed',
    icon: CheckCircle2,
    desc: 'Approved by kitchen management.',
    matches: (s: string) => s === 'confirmed' || s === 'accepted' || s === 'paid',
  },
  {
    key: 'preparing',
    label: 'Chef Cooking',
    icon: ChefHat,
    desc: 'Fresh ingredients on the grill & wood-fired oven.',
    matches: (s: string) => s === 'preparing',
  },
  {
    key: 'ready',
    label: 'Packed & Ready',
    icon: Package,
    desc: 'Sealed in thermal insulated packaging.',
    matches: (s: string) => s === 'ready',
  },
  {
    key: 'out_for_delivery',
    label: 'Out for Delivery',
    icon: Bike,
    desc: 'Courier dispatched and on the way.',
    matches: (s: string) => s === 'out_for_delivery',
  },
  {
    key: 'delivered',
    label: 'Delivered',
    icon: Check,
    desc: 'Enjoy your delicious SAVORA meal!',
    matches: (s: string) => s === 'delivered',
  },
];

export const OrderTrackingView: React.FC<OrderTrackingViewProps> = ({ orderId, onBack, onOpenAuth }) => {
  const { user, isAuthenticated, isAuthLoading } = useAuth();
  const { orders } = useRestaurant();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLatestOrder = async (isInitial = false) => {
    if (!isAuthenticated) return;
    try {
      if (isInitial) setLoading(true);
      const res = await api.getOrderById(orderId);
      if (res.success && res.data) {
        setOrder(res.data);
        setError(null);
      } else if (isInitial) {
        setError('Order not found or you do not have permission to view it.');
      }
    } catch (err: any) {
      if (isInitial) setError(err.message || 'Could not load order tracking details');
    } finally {
      if (isInitial) setLoading(false);
    }
  };

  // Synchronize with context orders or fetch by ID
  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }

    const found = orders.find((o) => o.id === orderId || o.order_number === orderId);
    if (found) {
      setOrder(found);
      setLoading(false);
    } else {
      fetchLatestOrder(true);
    }

    // Active polling interval for real-time status updates on customer tracking screen
    const interval = setInterval(() => {
      fetchLatestOrder(false);
    }, 3500);

    return () => clearInterval(interval);
  }, [orderId, orders, isAuthenticated]);

  if (isAuthLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center space-y-4">
        <div className="w-12 h-12 border-3 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs text-zinc-400">Verifying session credentials...</p>
      </div>
    );
  }

  // Authentication Gate for Order Tracking
  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-6">
        <div className="w-16 h-16 rounded-3xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto text-amber-500 shadow-xl shadow-amber-500/5">
          <Lock className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-black text-white">Order Tracking Requires Sign In</h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            To protect your privacy and order details, live dispatch tracking is accessible only to the customer who placed the order.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          {onOpenAuth && (
            <button
              onClick={onOpenAuth}
              className="px-6 py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs uppercase tracking-wider transition-all shadow-lg shadow-amber-500/20 cursor-pointer flex items-center justify-center gap-2"
            >
              <User className="w-4 h-4" />
              Sign In to View Order
            </button>
          )}
          <button
            onClick={onBack}
            className="px-6 py-3.5 rounded-2xl bg-white/5 hover:bg-white/10 text-zinc-300 font-semibold text-xs transition-colors cursor-pointer"
          >
            Return to Menu
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-12 h-12 border-3 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs text-zinc-400">Connecting to SAVORA live dispatch satellite...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center mx-auto text-rose-400">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-white">Order Not Found or Access Restricted</h2>
        <p className="text-xs text-zinc-400 leading-relaxed">
          {error || `We couldn't locate order "${orderId}" under your account. Ensure you are signed in with the correct email.`}
        </p>
        <button
          onClick={onBack}
          className="px-6 py-3 rounded-2xl bg-amber-500 text-black font-bold text-xs shadow-md cursor-pointer"
        >
          Return to Home
        </button>
      </div>
    );
  }

  // Determine stage progress
  const currentStatus = order.status || order.order_status || 'pending';
  const isDeclined = currentStatus === 'declined' || currentStatus === 'rejected';
  const isCancelled = currentStatus === 'cancelled';
  const isTerminalNegative = isDeclined || isCancelled;

  let currentStageIndex = ORDER_STAGES.findIndex((s) => s.matches(currentStatus));
  if (currentStageIndex === -1 && !isTerminalNegative) {
    currentStageIndex = 0;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-in fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-400 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Dining
        </button>

        <span className="text-xs text-emerald-400 flex items-center gap-1.5 font-semibold bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 rounded-full">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          Live Satellite Tracking
        </span>
      </div>

      {/* Hero Live Status Card */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#141414] border border-white/10 space-y-6 shadow-2xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold text-amber-400 uppercase tracking-widest block">
              Real-Time Kitchen Feed
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-white uppercase mt-1">
              Order #{order.order_number}
            </h1>
            <p className="text-xs text-zinc-400 mt-1">
              Placed on {new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {order.delivery_city}, {order.delivery_state}
            </p>
          </div>

          <div>
            <span
              className={`px-4 py-2 rounded-2xl text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 shadow-md ${
                order.status === 'delivered'
                  ? 'bg-emerald-500 text-black'
                  : isDeclined
                  ? 'bg-red-500 text-white'
                  : isCancelled
                  ? 'bg-rose-500 text-white'
                  : 'bg-amber-500 text-black animate-pulse'
              }`}
            >
              {getStatusLabel(order.status)}
            </span>
          </div>
        </div>

        {/* Live Timeline Stepper */}
        {!isTerminalNegative ? (
          <div className="pt-6 border-t border-white/10 space-y-8">
            {/* Horizontal Timeline on Desktop */}
            <div className="hidden lg:grid grid-cols-6 gap-2 relative">
              {/* Connecting Line */}
              <div className="absolute top-5 left-6 right-6 h-0.5 bg-white/10 -z-0" />
              <div
                className="absolute top-5 left-6 h-0.5 bg-amber-500 transition-all duration-700 -z-0"
                style={{
                  width: `${Math.max(0, (currentStageIndex / (ORDER_STAGES.length - 1)) * 100)}%`,
                }}
              />

              {ORDER_STAGES.map((stg, idx) => {
                const isPassed = idx <= currentStageIndex;
                const isCurrent = idx === currentStageIndex;
                const IconComponent = stg.icon;

                return (
                  <div key={stg.key} className="flex flex-col items-center text-center space-y-2 z-10">
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center transition-all ${
                        isCurrent
                          ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/40 ring-4 ring-amber-500/20 scale-110'
                          : isPassed
                          ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                          : 'bg-[#181818] text-zinc-600 border border-white/5'
                      }`}
                    >
                      <IconComponent className="w-5 h-5" />
                    </div>
                    <div>
                      <p
                        className={`text-xs font-bold ${
                          isCurrent ? 'text-amber-400' : isPassed ? 'text-white' : 'text-zinc-500'
                        }`}
                      >
                        {stg.label}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Vertical Timeline on Mobile */}
            <div className="lg:hidden space-y-4">
              {ORDER_STAGES.map((stg, idx) => {
                const isPassed = idx <= currentStageIndex;
                const isCurrent = idx === currentStageIndex;
                const IconComponent = stg.icon;

                return (
                  <div key={stg.key} className="flex items-start gap-4">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isCurrent
                          ? 'bg-amber-500 text-black ring-4 ring-amber-500/20'
                          : isPassed
                          ? 'bg-amber-500/20 text-amber-400'
                          : 'bg-white/5 text-zinc-600'
                      }`}
                    >
                      <IconComponent className="w-4 h-4" />
                    </div>
                    <div className="space-y-0.5">
                      <p className={`text-xs font-bold ${isCurrent ? 'text-amber-400' : isPassed ? 'text-white' : 'text-zinc-500'}`}>
                        {stg.label}
                      </p>
                      <p className="text-[11px] text-zinc-400">{stg.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : isDeclined ? (
          <div className="p-6 rounded-2xl bg-red-500/10 border border-red-500/30 space-y-3 text-red-300 text-xs">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-500/20 flex items-center justify-center text-red-400 shrink-0">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Order Declined by Restaurant Management</h3>
                <p className="text-zinc-400 text-xs mt-0.5">
                  We are unable to fulfill this order at this time. If payment was completed, a full refund or support resolution is being handled.
                </p>
              </div>
            </div>
            <div className="pt-2 border-t border-red-500/20 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-zinc-400">Questions about your declined order?</span>
              <a
                href="tel:+2348123456789"
                className="px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Phone className="w-3.5 h-3.5" /> Call Restaurant Desk (+234 812 345 6789)
              </a>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
            This order was cancelled. If you have any inquiries, please contact our support desk.
          </div>
        )}
      </div>

      {/* Courier & Dispatch Driver Details (if out for delivery or preparing) */}
      {(order.status === 'out_for_delivery' || order.status === 'ready') && (
        <div className="p-6 rounded-3xl bg-[#141414] border border-amber-500/30 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
              <Bike className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-amber-400 uppercase tracking-wider">Assigned Courier</p>
              <h4 className="text-base font-bold text-white">Tunde Bakare (Honda CB150)</h4>
              <p className="text-xs text-zinc-400">Express Lagos Island & Victoria Island Route</p>
            </div>
          </div>

          <a
            href="tel:+2348120004455"
            className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center gap-2 transition-all cursor-pointer shadow-md"
          >
            <Phone className="w-4 h-4" /> Call Courier (+234 812 000 4455)
          </a>
        </div>
      )}

      {/* Delivery Destination & Ticket Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
        {/* Delivery Details */}
        <div className="p-6 rounded-3xl bg-[#141414] border border-white/10 space-y-3">
          <h3 className="font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <MapPin className="w-4 h-4 text-amber-400" />
            Delivery Destination
          </h3>
          <div className="space-y-1 text-zinc-300">
            <p className="font-bold text-white">{order.customer_name}</p>
            <p>{order.delivery_address}</p>
            <p>{order.delivery_city}, {order.delivery_state}</p>
            <p className="text-zinc-400">{order.customer_phone}</p>
            {order.delivery_instructions && (
              <p className="text-zinc-500 italic pt-1">Note: "{order.delivery_instructions}"</p>
            )}
          </div>
        </div>

        {/* Payment Summary */}
        <div className="p-6 rounded-3xl bg-[#141414] border border-white/10 space-y-3">
          <h3 className="font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <Receipt className="w-4 h-4 text-amber-400" />
            Ticket Items ({order.items.length})
          </h3>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {order.items.map((it) => (
              <div key={it.id} className="flex justify-between text-zinc-300">
                <span>{it.quantity}x {it.item_name}</span>
                <span className="font-bold text-white">{formatCurrency(it.total_price)}</span>
              </div>
            ))}
          </div>
          <div className="pt-3 border-t border-white/10 flex justify-between text-sm font-bold text-white">
            <span>Total Paid (Paystack)</span>
            <span className="text-amber-400">{formatCurrency(order.total_amount)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
