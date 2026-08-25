import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Lock,
  MapPin,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { api } from '../lib/api';
import { formatCurrency } from '../lib/utils';
import { Order } from '../types';

interface CheckoutViewProps {
  onBackToMenu: () => void;
  onOrderSuccess: (order: Order) => void;
  onOpenAuth?: (mode?: 'signin' | 'signup') => void;
}

export const CheckoutView: React.FC<CheckoutViewProps> = ({ onBackToMenu, onOrderSuccess, onOpenAuth }) => {
  const { user, isAuthLoading, saveAddress } = useAuth();
  const { items, subtotal, deliveryFee, discount, total, appliedPromo, clearCart } = useCart();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Step 1: Customer Info
  const [customerName, setCustomerName] = useState(user?.full_name || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');

  // Step 2: Delivery Info
  const savedAddr = user?.saved_addresses?.[0];
  const [deliveryAddress, setDeliveryAddress] = useState(savedAddr?.address || '');
  const [deliveryCity, setDeliveryCity] = useState(savedAddr?.city || 'Lagos');
  const [deliveryState, setDeliveryState] = useState(savedAddr?.state || 'Lagos State');
  const [deliveryInstructions, setDeliveryInstructions] = useState(savedAddr?.instructions || '');

  // Keep state synced when user logs in during checkout
  React.useEffect(() => {
    if (user) {
      if (user.full_name) setCustomerName(user.full_name);
      if (user.email) setCustomerEmail(user.email);
      if (user.phone) setCustomerPhone(user.phone);
      if (user.saved_addresses && user.saved_addresses.length > 0) {
        const addr = user.saved_addresses[0];
        if (addr.address) setDeliveryAddress(addr.address);
        if (addr.city) setDeliveryCity(addr.city);
        if (addr.state) setDeliveryState(addr.state);
        if (addr.instructions) setDeliveryInstructions(addr.instructions);
      }
    }
  }, [user]);

  const handleNextStep = () => {
    setErrorMessage(null);
    if (!user) {
      setErrorMessage('Please sign in or create an account to proceed with checkout.');
      onOpenAuth?.('signin');
      return;
    }
    if (step === 1) {
      if (!customerName.trim() || !customerEmail.trim() || !customerPhone.trim()) {
        setErrorMessage('Please fill in all contact information');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (!deliveryAddress.trim() || !deliveryCity.trim()) {
        setErrorMessage('Please provide a complete delivery street address and city');
        return;
      }
      // Save address to profile
      saveAddress({
        address: deliveryAddress,
        city: deliveryCity,
        state: deliveryState,
        instructions: deliveryInstructions,
      });
      setStep(3);
    } else if (step === 3) {
      setStep(4);
    }
  };

  // Payment Execution with Paystack
  const handlePaystackPayment = async () => {
    if (!user) {
      setErrorMessage('Please sign in to place an order.');
      onOpenAuth?.('signin');
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);

    try {
      // 1. Initialize with server (Server verifies authentication and sets user_id = authUser.id)
      const initResult = await api.initializePayment({
        items: items.map((i) => ({
          menu_item_id: i.menuItem.id,
          quantity: i.quantity,
          options: i.selectedOptions || [],
        })),
        customer_name: customerName || user.full_name || user.email.split('@')[0],
        customer_email: user.email || customerEmail,
        customer_phone: customerPhone || user.phone || '+234 800 000 0000',
        delivery_address: deliveryAddress,
        delivery_city: deliveryCity,
        delivery_state: deliveryState,
        delivery_instructions: deliveryInstructions,
        promo_code: appliedPromo?.promo_code,
        user_id: user.id,
      });

      if (!initResult.success || !initResult.reference) {
        throw new Error('Could not initialize payment transaction');
      }

      // If live authorization URL exists and popup is not blocked, redirect or open popup
      if (initResult.authorization_url && initResult.mode === 'live_paystack') {
        // Open Paystack Gateway
        window.location.href = initResult.authorization_url;
        return;
      }

      // 2. Server-Side Verification
      const verifyResult = await api.verifyPayment(initResult.reference);

      if (verifyResult.success && verifyResult.order) {
        clearCart();
        onOrderSuccess(verifyResult.order);
      } else {
        throw new Error('Payment verification unsuccessful. Please retry.');
      }
    } catch (err: any) {
      console.error('Checkout error:', err);
      const msg = err.message || 'Payment processing failed. Please check your details and try again.';
      setErrorMessage(msg);
      if (msg.includes('Unauthorized') || msg.includes('Authentication required') || msg.includes('sign in')) {
        onOpenAuth?.('signin');
      }
    } finally {
      setIsProcessing(false);
    }
  };

  if (isAuthLoading) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
        <div className="w-12 h-12 border-3 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs text-zinc-400">Verifying customer session...</p>
      </div>
    );
  }

  // AUTHENTICATION GATE: Unauthenticated visitors cannot checkout or create an order
  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12 space-y-6">
        <button
          onClick={onBackToMenu}
          className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-400 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Return to Menu
        </button>

        <div className="p-8 rounded-3xl bg-[#141414] border border-white/10 text-center space-y-6 shadow-2xl">
          <div className="w-16 h-16 rounded-3xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto text-amber-500 shadow-xl shadow-amber-500/5">
            <Lock className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-black text-white">Please sign in to place an order.</h2>
            <p className="text-xs text-zinc-400 max-w-md mx-auto leading-relaxed">
              You can browse our menu and add culinary selections to your cart freely. An authenticated customer account is required to complete checkout, secure your payment, and track live kitchen delivery.
            </p>
          </div>

          {/* Preserved Cart Summary Preview */}
          {items.length > 0 && (
            <div className="p-4 rounded-2xl bg-black/40 border border-white/5 text-left space-y-3">
              <div className="flex items-center justify-between text-xs border-b border-white/5 pb-2">
                <span className="font-bold text-zinc-300 flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-amber-500" />
                  Preserved Cart ({items.length} {items.length === 1 ? 'item' : 'items'})
                </span>
                <span className="font-black text-amber-400">{formatCurrency(total)}</span>
              </div>
              <div className="space-y-1 max-h-32 overflow-y-auto pr-1">
                {items.map((item) => (
                  <div key={item.id} className="flex justify-between text-[11px] text-zinc-400">
                    <span className="truncate max-w-[240px]">{item.quantity}x {item.menuItem.name}</span>
                    <span className="text-zinc-300">{formatCurrency(item.totalPrice)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <button
              id="checkout-signin-btn"
              onClick={() => onOpenAuth?.('signin')}
              className="w-full py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs uppercase tracking-wider transition-all shadow-lg shadow-amber-500/20 cursor-pointer flex items-center justify-center gap-2"
            >
              <User className="w-4 h-4" />
              Sign In
            </button>
            <button
              id="checkout-signup-btn"
              onClick={() => onOpenAuth?.('signup')}
              className="w-full py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs uppercase tracking-wider transition-all border border-white/10 cursor-pointer flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4 text-amber-400" />
              Create Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mx-auto text-zinc-600">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-white">Your Cart is Empty</h2>
        <p className="text-xs text-zinc-400">Add some delicious dishes from our menu before proceeding to checkout.</p>
        <button
          onClick={onBackToMenu}
          className="px-6 py-3 rounded-2xl bg-amber-500 text-black font-bold text-xs shadow-lg cursor-pointer"
        >
          Return to Menu
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Back Link */}
      <button
        onClick={onBackToMenu}
        className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-400 hover:text-white transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Menu
      </button>

      {/* Checkout Steps Stepper */}
      <div className="grid grid-cols-4 gap-2 border-b border-white/10 pb-6">
        {[
          { num: 1, label: 'Customer' },
          { num: 2, label: 'Delivery' },
          { num: 3, label: 'Summary' },
          { num: 4, label: 'Payment' },
        ].map((s) => (
          <div key={s.num} className="text-center space-y-1">
            <div
              className={`w-8 h-8 rounded-full mx-auto flex items-center justify-center text-xs font-bold transition-all ${
                step === s.num
                  ? 'bg-amber-500 text-black ring-4 ring-amber-500/20'
                  : step > s.num
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                  : 'bg-white/5 text-zinc-500'
              }`}
            >
              {step > s.num ? <Check className="w-4 h-4" /> : s.num}
            </div>
            <p
              className={`text-[11px] font-semibold hidden sm:block ${
                step >= s.num ? 'text-white' : 'text-zinc-500'
              }`}
            >
              {s.label}
            </p>
          </div>
        ))}
      </div>

      {errorMessage && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-3">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* STEP 1: CUSTOMER CONTACT */}
      {step === 1 && (
        <div className="bg-[#141414] border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6 animate-in fade-in">
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <User className="w-5 h-5 text-amber-400" />
              Step 1: Customer Contact Information
            </h2>
            <p className="text-xs text-zinc-400">
              We'll send your live order receipt and courier SMS notifications here.
            </p>
          </div>

          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-zinc-300 uppercase tracking-wider">Full Name</label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Babajide Adeleke"
                className="w-full px-4 py-3 rounded-2xl bg-black/40 border border-white/10 text-sm text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-300 uppercase tracking-wider">Email Address</label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="e.g. babajide@gmail.com"
                  className="w-full px-4 py-3 rounded-2xl bg-black/40 border border-white/10 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-300 uppercase tracking-wider">Nigerian Phone Number</label>
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="e.g. +234 809 111 2233"
                  className="w-full px-4 py-3 rounded-2xl bg-black/40 border border-white/10 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 flex justify-end">
            <button
              onClick={handleNextStep}
              className="px-8 py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-amber-500/20"
            >
              Next: Delivery Details <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: DELIVERY ADDRESS */}
      {step === 2 && (
        <div className="bg-[#141414] border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6 animate-in fade-in">
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <MapPin className="w-5 h-5 text-amber-400" />
              Step 2: Lagos Delivery Address
            </h2>
            <p className="text-xs text-zinc-400">
              Provide exact street address and building instructions for swift courier dispatch.
            </p>
          </div>

          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-zinc-300 uppercase tracking-wider">Street / Building Address</label>
              <input
                type="text"
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="e.g. Apartment 4B, Bella Vista Towers, 12 Ozumba Mbadiwe Ave"
                className="w-full px-4 py-3 rounded-2xl bg-black/40 border border-white/10 text-sm text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-300 uppercase tracking-wider">City / Area</label>
                <input
                  type="text"
                  value={deliveryCity}
                  onChange={(e) => setDeliveryCity(e.target.value)}
                  placeholder="e.g. Victoria Island / Lekki / Ikoyi / Ikeja"
                  className="w-full px-4 py-3 rounded-2xl bg-black/40 border border-white/10 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-300 uppercase tracking-wider">State</label>
                <input
                  type="text"
                  value={deliveryState}
                  onChange={(e) => setDeliveryState(e.target.value)}
                  placeholder="Lagos State"
                  className="w-full px-4 py-3 rounded-2xl bg-black/40 border border-white/10 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-zinc-300 uppercase tracking-wider">
                Courier Delivery Instructions (Optional)
              </label>
              <input
                type="text"
                value={deliveryInstructions}
                onChange={(e) => setDeliveryInstructions(e.target.value)}
                placeholder="e.g. Gate code #129, leave with front security guard"
                className="w-full px-4 py-3 rounded-2xl bg-black/40 border border-white/10 text-sm text-white focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="pt-4 flex justify-between">
            <button
              onClick={() => setStep(1)}
              className="px-6 py-3 rounded-2xl bg-white/5 hover:bg-white/10 text-zinc-300 font-bold text-xs cursor-pointer"
            >
              Back
            </button>
            <button
              onClick={handleNextStep}
              className="px-8 py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-amber-500/20"
            >
              Next: Review Order <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: ORDER SUMMARY */}
      {step === 3 && (
        <div className="bg-[#141414] border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6 animate-in fade-in">
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-amber-400" />
              Step 3: Review Order & Delivery Summary
            </h2>
            <p className="text-xs text-zinc-400">
              Confirm your selected gourmet meals and delivery address.
            </p>
          </div>

          {/* Delivery & Customer Info Card */}
          <div className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-zinc-400">Recipient:</span>
              <span className="text-white font-bold">{customerName} ({customerPhone})</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400">Destination:</span>
              <span className="text-white font-medium">{deliveryAddress}, {deliveryCity}</span>
            </div>
            {deliveryInstructions && (
              <div className="flex justify-between text-zinc-400">
                <span>Instructions:</span>
                <span className="italic">{deliveryInstructions}</span>
              </div>
            )}
          </div>

          {/* Items Breakdown */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-wider">Ordered Items</h4>
            <div className="space-y-2">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/5 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={item.menuItem.image_url}
                      alt={item.menuItem.name}
                      className="w-10 h-10 rounded-lg object-cover"
                    />
                    <div>
                      <p className="font-bold text-white">{item.quantity}x {item.menuItem.name}</p>
                      {item.selectedOptions.length > 0 && (
                        <p className="text-[10px] text-zinc-400">
                          {item.selectedOptions.map((o) => o.name).join(', ')}
                        </p>
                      )}
                    </div>
                  </div>
                  <span className="font-bold text-white">{formatCurrency(item.totalPrice)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Cost Totals */}
          <div className="p-4 rounded-2xl bg-black/50 border border-white/10 space-y-2 text-xs">
            <div className="flex justify-between text-zinc-400">
              <span>Subtotal</span>
              <span className="text-white">{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between text-zinc-400">
              <span>Standard Delivery</span>
              <span className="text-white">{formatCurrency(deliveryFee)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-400 font-bold">
                <span>Promo Discount ({appliedPromo?.promo_code})</span>
                <span>-{formatCurrency(discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-black text-white pt-2 border-t border-white/10">
              <span>Final Total to Pay</span>
              <span className="text-amber-400">{formatCurrency(total)}</span>
            </div>
          </div>

          <div className="pt-4 flex justify-between">
            <button
              onClick={() => setStep(2)}
              className="px-6 py-3 rounded-2xl bg-white/5 hover:bg-white/10 text-zinc-300 font-bold text-xs cursor-pointer"
            >
              Back
            </button>
            <button
              onClick={handleNextStep}
              className="px-8 py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-amber-500/20"
            >
              Proceed to Paystack Payment <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: PAYSTACK PAYMENT */}
      {step === 4 && (
        <div className="bg-[#141414] border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6 animate-in fade-in">
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-amber-400" />
              Step 4: Paystack Online Payment
            </h2>
            <p className="text-xs text-zinc-400">
              Complete your checkout securely with Paystack payment gateway.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-black/60 border border-amber-500/30 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto text-amber-400">
              <Lock className="w-7 h-7" />
            </div>

            <div>
              <p className="text-xs text-zinc-400 uppercase font-semibold">Total Amount Payable</p>
              <h3 className="text-3xl font-black text-amber-400 mt-1">{formatCurrency(total)}</h3>
              <p className="text-[11px] text-zinc-500 mt-1">Currency: Nigerian Naira (NGN)</p>
            </div>

            <div className="p-4 rounded-xl bg-white/5 border border-white/5 text-left text-xs space-y-2">
              <div className="flex items-center gap-2 text-zinc-300 font-semibold">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Protected by 256-bit Paystack Encryption</span>
              </div>
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                Accepts all Nigerian Debit Cards (Mastercard, Visa, Verve), Bank Transfers, and USSD.
              </p>
            </div>

            <button
              id="paystack-pay-now-btn"
              disabled={isProcessing}
              onClick={handlePaystackPayment}
              className="w-full py-4 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-black text-sm flex items-center justify-center gap-2 shadow-xl shadow-amber-500/25 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
            >
              {isProcessing ? (
                <>
                  <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                  Verifying with Paystack...
                </>
              ) : (
                <>
                  <CreditCard className="w-4 h-4" />
                  Pay Now with Paystack • {formatCurrency(total)}
                </>
              )}
            </button>
          </div>

          <div className="pt-2 flex justify-between">
            <button
              disabled={isProcessing}
              onClick={() => setStep(3)}
              className="px-6 py-3 rounded-2xl bg-white/5 hover:bg-white/10 text-zinc-300 font-bold text-xs cursor-pointer"
            >
              Back
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
