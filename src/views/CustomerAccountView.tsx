import React, { useState } from 'react';
import {
  Clock,
  Compass,
  MapPin,
  Package,
  Plus,
  Receipt,
  RotateCcw,
  Sparkles,
  Star,
  Trash2,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useRestaurant } from '../context/RestaurantContext';
import { api } from '../lib/api';
import { formatCurrency, getStatusColor, getStatusLabel } from '../lib/utils';
import { Order } from '../types';

interface CustomerAccountViewProps {
  onTrackOrder: (orderId: string) => void;
  onOpenAuth: () => void;
}

export const CustomerAccountView: React.FC<CustomerAccountViewProps> = ({
  onTrackOrder,
  onOpenAuth,
}) => {
  const { user, isAuthLoading, saveAddress, removeAddress } = useAuth();
  const { orders, menuItems, refreshData } = useRestaurant();
  const { addItem } = useCart();

  const [newAddrStreet, setNewAddrStreet] = useState('');
  const [newAddrCity, setNewAddrCity] = useState('');
  const [newAddrInstructions, setNewAddrInstructions] = useState('');
  const [isAddingAddr, setIsAddingAddr] = useState(false);

  // Review modal state
  const [reviewOrder, setReviewOrder] = useState<Order | null>(null);
  const [selectedMenuItemId, setSelectedMenuItemId] = useState<string>('');
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState<string>('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState(false);

  if (isAuthLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center space-y-4">
        <div className="w-12 h-12 border-3 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs text-zinc-400">Verifying customer credentials...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-6">
        <div className="w-16 h-16 rounded-3xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto text-amber-500 shadow-xl shadow-amber-500/5">
          <User className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-black text-white">Sign In to Your Account</h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Access your order history, manage your saved delivery addresses, and track real-time kitchen orders.
          </p>
        </div>
        <div className="pt-2">
          <button
            onClick={onOpenAuth}
            className="w-full py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs uppercase tracking-wider transition-all shadow-lg shadow-amber-500/20 cursor-pointer flex items-center justify-center gap-2"
          >
            <User className="w-4 h-4" />
            Sign In / Create Account
          </button>
        </div>
      </div>
    );
  }

  // Filter orders for this user or customer email
  const userOrders = orders.filter(
    (o) =>
      o.customer_email.toLowerCase() === user.email.toLowerCase() ||
      (o.user_id && o.user_id === user.id)
  );

  const handleSaveNewAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAddrStreet.trim() || !newAddrCity.trim()) return;
    saveAddress({
      address: newAddrStreet,
      city: newAddrCity,
      state: 'Lagos State',
      instructions: newAddrInstructions,
    });
    setNewAddrStreet('');
    setNewAddrCity('');
    setNewAddrInstructions('');
    setIsAddingAddr(false);
  };

  const handleReorder = (order: Order) => {
    for (const it of order.items) {
      const foundMenuItem = menuItems.find((m) => m.id === it.menu_item_id);
      if (foundMenuItem) {
        addItem(foundMenuItem, it.quantity, it.options || []);
      }
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;
    setIsSubmittingReview(true);
    try {
      const selectedItem = menuItems.find((m) => m.id === selectedMenuItemId);
      await api.createReview({
        user_id: user.id,
        user_name: user.full_name,
        menu_item_id: selectedMenuItemId || undefined,
        menu_item_name: selectedItem?.name || undefined,
        rating: reviewRating,
        comment: reviewComment,
      });
      setReviewSuccess(true);
      await refreshData();
      setTimeout(() => {
        setReviewOrder(null);
        setReviewSuccess(false);
        setReviewComment('');
      }, 1500);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-in fade-in">
      {/* Profile Header */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#141414] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-xl">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border-2 border-amber-500/40 text-amber-400 flex items-center justify-center text-2xl font-black">
            {user.full_name.charAt(0)}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-white">{user.full_name}</h1>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30 uppercase">
                {user.role}
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">{user.email} • {user.phone}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs text-zinc-400">
          <div className="p-3 rounded-2xl bg-black/40 border border-white/5 text-center">
            <span className="text-lg font-black text-white block">{userOrders.length}</span>
            <span>Total Orders</span>
          </div>
          <div className="p-3 rounded-2xl bg-black/40 border border-white/5 text-center">
            <span className="text-lg font-black text-amber-400 block">
              {formatCurrency(userOrders.reduce((sum, o) => sum + o.total_amount, 0))}
            </span>
            <span>Total Spent</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Saved Addresses (1 col) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <MapPin className="w-4 h-4 text-amber-400" /> Saved Addresses
            </h3>
            <button
              onClick={() => setIsAddingAddr(!isAddingAddr)}
              className="text-xs text-amber-400 hover:text-amber-300 font-bold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>

          {/* Add Address Form */}
          {isAddingAddr && (
            <form onSubmit={handleSaveNewAddress} className="p-4 rounded-2xl bg-[#181818] border border-amber-500/30 space-y-3">
              <p className="text-xs font-bold text-white">Add Delivery Address</p>
              <input
                type="text"
                required
                placeholder="Street address (e.g. 14 Admiralty Way)"
                value={newAddrStreet}
                onChange={(e) => setNewAddrStreet(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-500"
              />
              <input
                type="text"
                required
                placeholder="City/Area (e.g. Lekki Phase 1)"
                value={newAddrCity}
                onChange={(e) => setNewAddrCity(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-500"
              />
              <input
                type="text"
                placeholder="Delivery instructions (optional)"
                value={newAddrInstructions}
                onChange={(e) => setNewAddrInstructions(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-500"
              />
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsAddingAddr(false)}
                  className="px-3 py-1.5 rounded-lg bg-white/5 text-zinc-400 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-amber-500 text-black font-bold text-xs"
                >
                  Save
                </button>
              </div>
            </form>
          )}

          {/* Address List */}
          <div className="space-y-3">
            {(!user.saved_addresses || user.saved_addresses.length === 0) ? (
              <div className="p-6 rounded-2xl bg-[#141414] border border-white/5 text-center text-xs text-zinc-500">
                No saved addresses yet. Add your favorite delivery spots.
              </div>
            ) : (
              user.saved_addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="p-4 rounded-2xl bg-[#141414] border border-white/5 space-y-2 text-xs relative group"
                >
                  <button
                    onClick={() => removeAddress(addr.id)}
                    className="absolute top-3 right-3 text-zinc-600 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <p className="font-bold text-white">{addr.address}</p>
                  <p className="text-zinc-400">{addr.city}, {addr.state}</p>
                  {addr.instructions && (
                    <p className="text-zinc-500 italic">"{addr.instructions}"</p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Order History (2 cols) */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <Package className="w-4 h-4 text-amber-400" /> Order History ({userOrders.length})
          </h3>

          {userOrders.length === 0 ? (
            <div className="p-12 rounded-3xl bg-[#141414] border border-white/5 text-center text-zinc-500 space-y-2">
              <Receipt className="w-8 h-8 mx-auto text-zinc-600" />
              <p className="text-sm font-bold text-zinc-300">No past orders yet</p>
              <p className="text-xs">Your culinary dining orders and receipts will appear here.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {userOrders.map((ord) => (
                <div
                  key={ord.id}
                  className="p-6 rounded-3xl bg-[#141414] border border-white/10 space-y-4 shadow-lg hover:border-amber-500/30 transition-all"
                >
                  {/* Order Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-mono font-bold text-white">#{ord.order_number}</span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                            ord.payment_status === 'paid'
                              ? 'bg-emerald-500/10 text-emerald-400'
                              : ord.payment_status === 'failed'
                              ? 'bg-rose-500/10 text-rose-400'
                              : 'bg-amber-500/10 text-amber-400'
                          }`}
                        >
                          {ord.payment_status === 'paid' ? 'Paystack Paid' : 'Payment Pending'}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-500 mt-0.5">
                        {new Date(ord.created_at).toLocaleDateString()} at{' '}
                        {new Date(ord.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`px-3 py-1 rounded-xl text-xs font-bold ${getStatusColor(ord.status || ord.order_status)}`}>
                        {getStatusLabel(ord.status || ord.order_status)}
                      </span>
                    </div>
                  </div>

                  {/* Items List */}
                  <div className="space-y-1.5 text-xs">
                    {ord.items.map((it) => (
                      <div key={it.id} className="flex justify-between text-zinc-300">
                        <span>{it.quantity}x {it.item_name}</span>
                        <span className="font-medium text-white">{formatCurrency(it.total_price)}</span>
                      </div>
                    ))}
                  </div>

                  {/* Footer & Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/5">
                    <div className="text-xs">
                      <span className="text-zinc-500">Total: </span>
                      <strong className="text-sm font-bold text-amber-400">{formatCurrency(ord.total_amount)}</strong>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onTrackOrder(ord.id)}
                        className="px-3.5 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-400 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Compass className="w-3.5 h-3.5" /> Track Live
                      </button>

                      <button
                        onClick={() => handleReorder(ord)}
                        className="px-3.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Reorder
                      </button>

                      <button
                        onClick={() => {
                          setReviewOrder(ord);
                          setSelectedMenuItemId(ord.items[0]?.menu_item_id || '');
                        }}
                        className="px-3.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Star className="w-3.5 h-3.5 text-amber-400" /> Review
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Review Modal */}
      {reviewOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="relative w-full max-w-md bg-[#151515] border border-white/10 rounded-3xl p-6 text-white space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Star className="w-4 h-4 text-amber-400 fill-amber-400" /> Write a Dining Review
            </h3>

            {reviewSuccess ? (
              <div className="py-6 text-center text-emerald-400 space-y-2">
                <Sparkles className="w-8 h-8 mx-auto" />
                <p className="text-sm font-bold">Thank you for your review!</p>
              </div>
            ) : (
              <form onSubmit={handleSubmitReview} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-400">Select Dish</label>
                  <select
                    value={selectedMenuItemId}
                    onChange={(e) => setSelectedMenuItemId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-amber-500"
                  >
                    {reviewOrder.items.map((it) => (
                      <option key={it.id} value={it.menu_item_id} className="bg-[#151515]">
                        {it.item_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-400">Rating</label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        className="p-1 cursor-pointer"
                      >
                        <Star
                          className={`w-6 h-6 ${
                            star <= reviewRating
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-zinc-600'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-400">Your Experience</label>
                  <textarea
                    required
                    rows={3}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Tell us what you loved about the food and service..."
                    className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setReviewOrder(null)}
                    className="px-4 py-2 rounded-xl bg-white/5 text-zinc-400 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingReview}
                    className="px-6 py-2 rounded-xl bg-amber-500 text-black font-bold text-xs cursor-pointer shadow-md"
                  >
                    {isSubmittingReview ? 'Submitting...' : 'Submit Review'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
