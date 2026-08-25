import React, { useState } from 'react';
import {
  ArrowRight,
  ChefHat,
  Lock,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { formatCurrency } from '../../lib/utils';

interface CartDrawerProps {
  onProceedToCheckout: () => void;
  onExploreMenu: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  onProceedToCheckout,
  onExploreMenu,
}) => {
  const { user } = useAuth();
  const {
    items,
    itemCount,
    subtotal,
    deliveryFee,
    discount,
    total,
    promoCode,
    appliedPromo,
    promoError,
    isCartOpen,
    setIsCartOpen,
    updateQuantity,
    removeItem,
    applyPromoCode,
    removePromoCode,
  } = useCart();

  const [inputCode, setInputCode] = useState('');
  const [isApplying, setIsApplying] = useState(false);

  if (!isCartOpen) return null;

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputCode.trim()) return;
    setIsApplying(true);
    await applyPromoCode(inputCode);
    setIsApplying(false);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-sm transition-opacity"
        onClick={() => setIsCartOpen(false)}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-[#111111] border-l border-white/10 shadow-2xl flex flex-col text-white animate-in slide-in-from-right duration-300">
          {/* Header */}
          <div className="p-6 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">Your Order Cart</h2>
                <p className="text-xs text-zinc-400">{itemCount} items selected</p>
              </div>
            </div>
            <button
              id="close-cart-btn"
              onClick={() => setIsCartOpen(false)}
              className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Cart Body */}
          {items.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4">
              <div className="w-20 h-20 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-zinc-600">
                <ShoppingBag className="w-10 h-10" />
              </div>
              <div className="space-y-1">
                <p className="text-base font-bold text-white">Your cart is feeling a little empty</p>
                <p className="text-xs text-zinc-400 max-w-xs">
                  Discover our chef-curated burgers, wood-fired pizzas, grills and signature jollof bowls.
                </p>
              </div>
              <button
                id="cart-explore-menu-btn"
                onClick={() => {
                  setIsCartOpen(false);
                  onExploreMenu();
                }}
                className="px-6 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center gap-2 transition-all shadow-lg shadow-amber-500/20 cursor-pointer"
              >
                Explore Culinary Menu <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl bg-[#171717] border border-white/5 space-y-3"
                >
                  <div className="flex items-start gap-3">
                    <img
                      src={item.menuItem.image_url}
                      alt={item.menuItem.name}
                      className="w-16 h-16 rounded-xl object-cover shrink-0 border border-white/10"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-sm font-bold text-white truncate leading-tight">
                          {item.menuItem.name}
                        </h4>
                        <button
                          onClick={() => removeItem(item.id)}
                          className="text-zinc-500 hover:text-rose-400 transition-colors p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs font-bold text-amber-400 mt-1">
                        {formatCurrency(item.unitPrice)}
                      </p>

                      {/* Selected Customization Options */}
                      {item.selectedOptions && item.selectedOptions.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {item.selectedOptions.map((opt) => (
                            <span
                              key={opt.id}
                              className="text-[10px] px-2 py-0.5 rounded-md bg-white/5 text-zinc-400 border border-white/10"
                            >
                              +{opt.name} ({formatCurrency(opt.price)})
                            </span>
                          ))}
                        </div>
                      )}

                      {item.specialInstructions && (
                        <p className="text-[11px] text-zinc-500 italic mt-1">
                          Note: "{item.specialInstructions}"
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Quantity and Line Total */}
                  <div className="flex items-center justify-between pt-2 border-t border-white/5">
                    <div className="flex items-center gap-2 bg-black/40 border border-white/10 p-1 rounded-xl">
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="w-6 h-6 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-white cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-xs font-bold text-white px-2">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="w-6 h-6 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-white cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <span className="text-sm font-black text-white">
                      {formatCurrency(item.totalPrice)}
                    </span>
                  </div>
                </div>
              ))}

              {/* Promo Code Box */}
              <div className="p-4 rounded-2xl bg-[#171717] border border-white/5 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-zinc-300">
                  <Tag className="w-3.5 h-3.5 text-amber-400" />
                  <span>Have a Promo Code?</span>
                </div>

                {appliedPromo ? (
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs">
                    <div className="flex items-center gap-2 font-bold">
                      <Sparkles className="w-4 h-4" />
                      <span>{appliedPromo.promo_code} applied</span>
                      <span className="text-[11px] text-emerald-300">
                        (-{formatCurrency(discount)})
                      </span>
                    </div>
                    <button
                      onClick={removePromoCode}
                      className="text-xs text-emerald-300 hover:text-white underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyPromo} className="flex gap-2">
                    <input
                      type="text"
                      value={inputCode}
                      onChange={(e) => setInputCode(e.target.value)}
                      placeholder="e.g. SAVORA20"
                      className="flex-1 px-3 py-2 rounded-xl bg-black/50 border border-white/10 text-xs text-white uppercase placeholder:text-zinc-600 focus:outline-none focus:border-amber-500"
                    />
                    <button
                      type="submit"
                      disabled={isApplying}
                      className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {isApplying ? 'Checking...' : 'Apply'}
                    </button>
                  </form>
                )}

                {promoError && <p className="text-[11px] text-rose-400">{promoError}</p>}
              </div>
            </div>
          )}

          {/* Checkout Action & Summary */}
          {items.length > 0 && (
            <div className="p-6 border-t border-white/10 bg-[#0e0e0e] space-y-4">
              <div className="space-y-2 text-xs text-zinc-400">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="text-white font-medium">{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Estimated Delivery (Lagos Island / Mainland)</span>
                  <span className="text-white font-medium">{formatCurrency(deliveryFee)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-400 font-medium">
                    <span>Promo Discount</span>
                    <span>-{formatCurrency(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-black text-white pt-2 border-t border-white/10">
                  <span>Total Amount</span>
                  <span className="text-amber-400">{formatCurrency(total)}</span>
                </div>
              </div>

              {!user && (
                <div className="flex items-center justify-center gap-1.5 py-1 text-[11px] text-amber-400/90 font-medium">
                  <Lock className="w-3 h-3" />
                  <span>Sign in required at checkout to place order</span>
                </div>
              )}

              <button
                id="cart-proceed-checkout-btn"
                onClick={() => {
                  setIsCartOpen(false);
                  onProceedToCheckout();
                }}
                className="w-full py-4 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-sm flex items-center justify-center gap-2 shadow-xl shadow-amber-500/20 active:scale-[0.98] transition-all cursor-pointer"
              >
                Proceed to Checkout • {formatCurrency(total)}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
