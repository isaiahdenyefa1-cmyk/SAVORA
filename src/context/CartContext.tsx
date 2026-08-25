import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useAuth } from './AuthContext';
import { api } from '../lib/api';
import { CartItem, CartItemOption, MenuItem, Promotion } from '../types';

interface CartContextType {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  promoCode: string;
  appliedPromo: Promotion | null;
  promoError: string | null;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addItem: (menuItem: MenuItem, quantity?: number, selectedOptions?: CartItemOption[], instructions?: string) => void;
  updateQuantity: (cartItemId: string, quantity: number) => void;
  removeItem: (cartItemId: string) => void;
  clearCart: () => void;
  applyPromoCode: (code: string) => Promise<boolean>;
  removePromoCode: () => void;
  setDeliveryFee: (fee: number) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [deliveryFee, setDeliveryFee] = useState(2000);
  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<Promotion | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const isInitialLoadRef = useRef(true);
  const currentUserIdRef = useRef<string | null>(null);

  // Load user-isolated cart session on user authentication change or boot
  useEffect(() => {
    let isCancelled = false;
    const userId = user?.id || null;
    currentUserIdRef.current = userId;

    if (!user) {
      // Logged out / unauthenticated: Clear in-memory cart to prevent data leakage
      setItems([]);
      setAppliedPromo(null);
      setPromoCode('');
      setPromoError(null);
      isInitialLoadRef.current = false;
      return;
    }

    // Authenticated customer or admin: strictly isolate cart session
    const storageKey = `savora_cart_${user.id}`;
    let loadedFromLocal = false;

    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setItems(parsed);
          loadedFromLocal = true;
        }
      }
    } catch {}

    // Fetch authoritative server-side cart session
    api.getCartSession()
      .then((serverCart) => {
        if (isCancelled || currentUserIdRef.current !== user.id) return;
        if (serverCart && Array.isArray(serverCart.items) && serverCart.items.length > 0) {
          setItems(serverCart.items);
          if (serverCart.applied_promo) setAppliedPromo(serverCart.applied_promo);
          if (serverCart.promo_code) setPromoCode(serverCart.promo_code);
        } else if (!loadedFromLocal) {
          setItems([]);
        }
      })
      .catch((err) => {
        console.warn('[Cart] Notice fetching server cart session:', err);
      })
      .finally(() => {
        if (!isCancelled) {
          isInitialLoadRef.current = false;
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [user?.id]);

  // Persist user-isolated cart to local storage and sync with server
  useEffect(() => {
    if (isInitialLoadRef.current) return;
    if (!user) {
      // Don't save empty state over any user's storage when unauthenticated
      return;
    }

    const storageKey = `savora_cart_${user.id}`;
    try {
      localStorage.setItem(storageKey, JSON.stringify(items));
    } catch {}

    // Sync to secure backend cart endpoint
    api.saveCartSession({
      items,
      promo_code: promoCode,
      applied_promo: appliedPromo,
    }).catch(() => {});
  }, [items, promoCode, appliedPromo, user?.id]);

  // Subtotal calculation
  const subtotal = items.reduce((sum, item) => sum + item.totalPrice, 0);

  // Discount calculation
  let discount = 0;
  if (appliedPromo) {
    if (appliedPromo.discount_type === 'percentage') {
      discount = Math.round((subtotal * appliedPromo.discount_value) / 100);
    } else {
      discount = appliedPromo.discount_value;
    }
  }

  // Ensure discount doesn't exceed subtotal
  discount = Math.min(discount, subtotal);
  const total = Math.max(0, subtotal + (items.length > 0 ? deliveryFee : 0) - discount);
  const itemCount = items.reduce((count, item) => count + item.quantity, 0);

  const addItem = (
    menuItem: MenuItem,
    quantity = 1,
    selectedOptions: CartItemOption[] = [],
    instructions?: string
  ) => {
    // Generate unique ID based on item ID and sorted options
    const optionsKey = selectedOptions
      .map((o) => o.id)
      .sort()
      .join('-');
    const cartItemId = `${menuItem.id}__${optionsKey}`;

    const optionsPrice = selectedOptions.reduce((sum, opt) => sum + opt.price, 0);
    const unitPrice = menuItem.price + optionsPrice;

    setItems((prev) => {
      const existing = prev.find((i) => i.id === cartItemId);
      if (existing) {
        const newQty = existing.quantity + quantity;
        return prev.map((i) =>
          i.id === cartItemId
            ? { ...i, quantity: newQty, totalPrice: unitPrice * newQty }
            : i
        );
      } else {
        const newItem: CartItem = {
          id: cartItemId,
          menuItem,
          quantity,
          selectedOptions,
          unitPrice,
          totalPrice: unitPrice * quantity,
          specialInstructions: instructions,
        };
        return [...prev, newItem];
      }
    });

    setIsCartOpen(true);
  };

  const updateQuantity = (cartItemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(cartItemId);
      return;
    }
    setItems((prev) =>
      prev.map((item) =>
        item.id === cartItemId
          ? {
              ...item,
              quantity,
              totalPrice: item.unitPrice * quantity,
            }
          : item
      )
    );
  };

  const removeItem = (cartItemId: string) => {
    setItems((prev) => prev.filter((item) => item.id !== cartItemId));
  };

  const clearCart = () => {
    setItems([]);
    setAppliedPromo(null);
    setPromoCode('');
    setPromoError(null);
    if (user) {
      try {
        localStorage.removeItem(`savora_cart_${user.id}`);
      } catch {}
      api.clearCartSession().catch(() => {});
    }
  };

  const applyPromoCode = async (code: string): Promise<boolean> => {
    setPromoError(null);
    if (!code.trim()) {
      setPromoError('Please enter a voucher code');
      return false;
    }

    try {
      const res = await api.validatePromoCode(code.trim(), subtotal);
      if (res.valid && res.promotion) {
        setAppliedPromo(res.promotion);
        setPromoCode(code.trim().toUpperCase());
        return true;
      } else {
        setPromoError(res.message || 'Invalid promotion code');
        setAppliedPromo(null);
        return false;
      }
    } catch {
      setPromoError('Failed to validate promotion');
      return false;
    }
  };

  const removePromoCode = () => {
    setAppliedPromo(null);
    setPromoCode('');
    setPromoError(null);
  };

  return (
    <CartContext.Provider
      value={{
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
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        applyPromoCode,
        removePromoCode,
        setDeliveryFee,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within a CartProvider');
  return ctx;
};
