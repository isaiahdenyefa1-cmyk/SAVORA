import { OrderStatus, PaymentStatus } from '../types';

/**
 * Formats a numeric price into Nigerian Naira currency representation
 * e.g. 18500 -> "₦18,500"
 */
export function formatCurrency(amount: number, currency: string = 'NGN'): string {
  const numericAmount = Number(amount) || 0;
  const formattedNumber = new Intl.NumberFormat('en-NG', {
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(numericAmount);

  if (currency === 'NGN' || !currency) {
    return `₦${formattedNumber}`;
  }
  return `${currency} ${formattedNumber}`;
}

/**
 * Formats ISO date string to a human readable format
 */
export function formatDate(dateString: string): string {
  try {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return dateString;
  }
}

/**
 * Format relative time (e.g. "5 mins ago")
 */
export function formatRelativeTime(dateString: string): string {
  try {
    const now = new Date().getTime();
    const past = new Date(dateString).getTime();
    const diffInSeconds = Math.floor((now - past) / 1000);

    if (diffInSeconds < 60) return 'Just now';
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays}d ago`;
  } catch {
    return dateString;
  }
}

/**
 * Status display configuration
 */
export const ORDER_STATUS_CONFIG: Record<
  string,
  { label: string; bg: string; text: string; border: string; step: number; description: string }
> = {
  pending_payment: {
    label: 'Awaiting Payment',
    bg: 'bg-zinc-500/10',
    text: 'text-zinc-400',
    border: 'border-zinc-500/20',
    step: 0,
    description: 'Order created, waiting for payment processing',
  },
  pending: {
    label: 'Order Placed',
    bg: 'bg-yellow-500/10',
    text: 'text-yellow-400',
    border: 'border-yellow-500/20',
    step: 1,
    description: 'Order received and awaiting restaurant confirmation',
  },
  confirmed: {
    label: 'Order Confirmed',
    bg: 'bg-blue-500/10',
    text: 'text-blue-400',
    border: 'border-blue-500/20',
    step: 2,
    description: 'Order confirmed and approved by restaurant manager',
  },
  paid: {
    label: 'Payment Verified',
    bg: 'bg-emerald-500/10',
    text: 'text-emerald-400',
    border: 'border-emerald-500/20',
    step: 2,
    description: 'Paystack payment confirmed and ticket approved for kitchen',
  },
  accepted: {
    label: 'Order Accepted',
    bg: 'bg-blue-500/10',
    text: 'text-blue-400',
    border: 'border-blue-500/20',
    step: 3,
    description: 'Kitchen team has accepted and queued your ticket',
  },
  preparing: {
    label: 'Chef Preparing',
    bg: 'bg-amber-500/10',
    text: 'text-amber-400',
    border: 'border-amber-500/20',
    step: 4,
    description: 'Our master chefs are cooking your meal on the grill and wood-fired oven',
  },
  ready: {
    label: 'Packed & Ready',
    bg: 'bg-purple-500/10',
    text: 'text-purple-400',
    border: 'border-purple-500/20',
    step: 5,
    description: 'Packaged in thermal insulated bags and awaiting rider dispatch',
  },
  out_for_delivery: {
    label: 'Out for Delivery',
    bg: 'bg-cyan-500/10',
    text: 'text-cyan-400',
    border: 'border-cyan-500/20',
    step: 6,
    description: 'SAVORA express courier is currently en route to your address',
  },
  delivered: {
    label: 'Delivered',
    bg: 'bg-emerald-500/10',
    text: 'text-emerald-400',
    border: 'border-emerald-500/20',
    step: 7,
    description: 'Order delivered successfully. Enjoy your delicious feast!',
  },
  cancelled: {
    label: 'Cancelled',
    bg: 'bg-rose-500/10',
    text: 'text-rose-400',
    border: 'border-rose-500/20',
    step: -1,
    description: 'This order was cancelled',
  },
  declined: {
    label: 'Order Declined',
    bg: 'bg-red-500/10',
    text: 'text-red-400',
    border: 'border-red-500/20',
    step: -1,
    description: 'This order was declined by the restaurant manager',
  },
  rejected: {
    label: 'Declined',
    bg: 'bg-red-500/10',
    text: 'text-red-400',
    border: 'border-red-500/20',
    step: -1,
    description: 'The kitchen was unable to fulfill this order',
  },
};

export function getStatusLabel(status: OrderStatus | string): string {
  return ORDER_STATUS_CONFIG[status]?.label || status.replace(/_/g, ' ').toUpperCase();
}

export function getStatusColor(status: OrderStatus | string): string {
  const conf = ORDER_STATUS_CONFIG[status];
  if (!conf) return 'bg-zinc-800 text-zinc-300 border border-zinc-700';
  return `${conf.bg} ${conf.text} border ${conf.border}`;
}

export function getStatusDescription(status: OrderStatus | string): string {
  return ORDER_STATUS_CONFIG[status]?.description || 'Order processing';
}

export const PAYMENT_STATUS_CONFIG: Record<
  PaymentStatus,
  { label: string; bg: string; text: string }
> = {
  pending: { label: 'Pending', bg: 'bg-amber-500/10', text: 'text-amber-400' },
  paid: { label: 'Paid', bg: 'bg-emerald-500/10', text: 'text-emerald-400' },
  failed: { label: 'Failed', bg: 'bg-rose-500/10', text: 'text-rose-400' },
  refunded: { label: 'Refunded', bg: 'bg-slate-500/10', text: 'text-slate-400' },
};
