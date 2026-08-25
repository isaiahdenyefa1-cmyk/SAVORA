import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Compass,
  MapPin,
  Package,
  Receipt,
  Sparkles,
} from 'lucide-react';
import { formatCurrency } from '../lib/utils';
import { Order } from '../types';

interface OrderConfirmationViewProps {
  order: Order;
  onTrackOrder: (orderId: string) => void;
  onBackToHome: () => void;
}

export const OrderConfirmationView: React.FC<OrderConfirmationViewProps> = ({
  order,
  onTrackOrder,
  onBackToHome,
}) => {
  useEffect(() => {
    // Launch celebratory confetti
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#f59e0b', '#fbbf24', '#ffffff', '#10b981'],
      });
    } catch {
      // Ignore if confetti fails
    }
  }, []);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8 animate-in fade-in">
      {/* Hero Success Card */}
      <div className="text-center space-y-4 p-8 sm:p-12 rounded-3xl bg-[#141414] border border-emerald-500/40 relative overflow-hidden shadow-2xl">
        <div className="absolute inset-0 bg-emerald-500/5 blur-3xl pointer-events-none" />

        <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mx-auto text-emerald-400">
          <CheckCircle2 className="w-10 h-10" />
        </div>

        <div className="space-y-1">
          <span className="text-xs font-bold text-amber-400 uppercase tracking-widest flex items-center justify-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Order Successfully Placed & Paid
          </span>
          <h1 className="text-3xl sm:text-4xl font-black text-white uppercase">
            Thank You, {order.customer_name}!
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 max-w-md mx-auto">
            Our kitchen master chefs have received your ticket and are preparing your meal now.
          </p>
        </div>

        {/* Order Identifier Badges */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <div className="px-4 py-2 rounded-xl bg-black/60 border border-white/10 text-xs">
            <span className="text-zinc-500 block text-[10px]">Order Number</span>
            <strong className="text-white font-mono font-bold">{order.order_number}</strong>
          </div>
          <div className="px-4 py-2 rounded-xl bg-black/60 border border-white/10 text-xs">
            <span className="text-zinc-500 block text-[10px]">Payment Status</span>
            <strong className="text-emerald-400 font-bold uppercase">Paystack Paid</strong>
          </div>
          <div className="px-4 py-2 rounded-xl bg-black/60 border border-white/10 text-xs">
            <span className="text-zinc-500 block text-[10px]">Est. Delivery</span>
            <strong className="text-amber-400 font-bold">25 - 35 Minutes</strong>
          </div>
        </div>

        {/* Actions */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            id="track-order-live-btn"
            onClick={() => onTrackOrder(order.order_number || order.id)}
            className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-sm flex items-center justify-center gap-2 shadow-xl shadow-amber-500/20 active:scale-95 transition-all cursor-pointer"
          >
            <Compass className="w-4 h-4" />
            Track Live Order Status
          </button>
          <button
            onClick={onBackToHome}
            className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 font-bold text-sm cursor-pointer"
          >
            Back to Home
          </button>
        </div>
      </div>

      {/* Order Details Breakdown Card */}
      <div className="bg-[#141414] border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
          <Receipt className="w-4 h-4 text-amber-400" />
          Receipt & Delivery Details
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-1.5">
            <p className="text-zinc-500 font-semibold uppercase text-[10px]">Delivery Address</p>
            <p className="text-white font-medium">{order.delivery_address}</p>
            <p className="text-zinc-400">{order.delivery_city}, {order.delivery_state}</p>
            {order.delivery_instructions && (
              <p className="text-zinc-500 italic mt-1">"{order.delivery_instructions}"</p>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-1.5">
            <p className="text-zinc-500 font-semibold uppercase text-[10px]">Contact Info</p>
            <p className="text-white font-medium">{order.customer_name}</p>
            <p className="text-zinc-400">{order.customer_email}</p>
            <p className="text-zinc-400">{order.customer_phone}</p>
          </div>
        </div>

        {/* Ordered Items */}
        <div className="space-y-3">
          <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Dishes In This Ticket</p>
          <div className="space-y-2">
            {order.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/5 text-xs"
              >
                <div>
                  <p className="font-bold text-white">{item.quantity}x {item.item_name}</p>
                  {item.options && item.options.length > 0 && (
                    <p className="text-[10px] text-zinc-400">
                      {item.options.map((o) => o.name).join(', ')}
                    </p>
                  )}
                </div>
                <span className="font-bold text-white">{formatCurrency(item.total_price)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Totals */}
        <div className="p-4 rounded-2xl bg-black/50 border border-white/10 space-y-2 text-xs">
          <div className="flex justify-between text-zinc-400">
            <span>Subtotal</span>
            <span>{formatCurrency(order.subtotal)}</span>
          </div>
          <div className="flex justify-between text-zinc-400">
            <span>Delivery Fee</span>
            <span>{formatCurrency(order.delivery_fee)}</span>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between text-emerald-400 font-bold">
              <span>Promo Discount</span>
              <span>-{formatCurrency(order.discount)}</span>
            </div>
          )}
          <div className="flex justify-between text-base font-black text-white pt-2 border-t border-white/10">
            <span>Total Paid (Paystack)</span>
            <span className="text-amber-400">{formatCurrency(order.total_amount)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
