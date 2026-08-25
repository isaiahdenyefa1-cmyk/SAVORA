import {
  CartItem,
  Category,
  MenuItem,
  Order,
  OrderStatus,
  PaymentRecord,
  Promotion,
  RestaurantSettings,
  Review,
} from '../types';

export function getAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  try {
    const sessionToken = localStorage.getItem('savora_session_token');
    if (sessionToken) {
      headers['Authorization'] = `Bearer ${sessionToken}`;
      headers['x-session-token'] = sessionToken;
    }
    const userStr = localStorage.getItem('savora_user');
    if (userStr) {
      const u = JSON.parse(userStr);
      if (u?.id) headers['x-user-id'] = u.id;
      if (u?.email) headers['x-user-email'] = u.email;
    }
  } catch {}
  return headers;
}

export const api = {
  // Auth OTP & Sessions
  async sendOtp(email: string, fullName?: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch('/api/auth/send-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.toLowerCase().trim(), full_name: fullName }),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to send verification code');
    return data;
  },

  async resendOtp(email: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch('/api/auth/resend-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.toLowerCase().trim() }),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to resend verification code');
    return data;
  },

  async verifyOtp(
    email: string,
    otp: string,
    fullName?: string
  ): Promise<{ success: boolean; user: any; token?: string }> {
    const res = await fetch('/api/auth/verify-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.toLowerCase().trim(), otp: otp.trim(), full_name: fullName }),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Verification failed. Please check your code.');
    if (data.token) {
      localStorage.setItem('savora_session_token', data.token);
    }
    return data;
  },

  async getSession(): Promise<{ user: any | null }> {
    const res = await fetch('/api/auth/session', {
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    if (!res.ok) return { user: null };
    return res.json();
  },

  async logout(): Promise<void> {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: getAuthHeaders(),
      credentials: 'include',
    }).catch(() => {});
    localStorage.removeItem('savora_session_token');
    localStorage.removeItem('savora_user');
  },

  // Customer Cart & Order-Session Isolation
  async getCartSession(): Promise<{
    items: CartItem[];
    promo_code?: string;
    applied_promo?: Promotion | null;
    updated_at?: string;
  }> {
    const res = await fetch('/api/cart', {
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        return { items: [], promo_code: '', applied_promo: null };
      }
      throw new Error('Failed to retrieve cart session');
    }
    return res.json();
  },

  async saveCartSession(cartData: {
    items: CartItem[];
    promo_code?: string;
    applied_promo?: Promotion | null;
  }): Promise<{ success: boolean; cart: any }> {
    const res = await fetch('/api/cart', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify(cartData),
      credentials: 'include',
    });
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        return { success: false, cart: null };
      }
      throw new Error('Failed to update cart session');
    }
    return res.json();
  },

  async clearCartSession(): Promise<void> {
    await fetch('/api/cart', {
      method: 'DELETE',
      headers: getAuthHeaders(),
      credentials: 'include',
    }).catch(() => {});
  },

  // Image Upload / Storage
  async uploadFoodImage(
    imageDataBase64: string,
    filename?: string,
    contentType?: string
  ): Promise<{ success: boolean; url?: string; key?: string; error?: string }> {
    const res = await fetch('/api/admin/upload-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify({ image: imageDataBase64, filename, contentType }),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to upload food image');
    return data;
  },

  async deleteFoodImage(url: string): Promise<void> {
    await fetch('/api/admin/delete-image', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify({ url }),
      credentials: 'include',
    }).catch(() => {});
  },
  // Settings
  async getSettings(): Promise<RestaurantSettings> {
    const res = await fetch('/api/settings', {
      credentials: 'include',
    });
    if (!res.ok) throw new Error('Failed to fetch restaurant settings');
    return res.json();
  },

  async updateSettings(settings: Partial<RestaurantSettings>): Promise<RestaurantSettings> {
    const res = await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify(settings),
      credentials: 'include',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to update settings');
    }
    return res.json();
  },

  // Categories
  async getCategories(): Promise<Category[]> {
    const res = await fetch('/api/categories', {
      credentials: 'include',
    });
    if (!res.ok) throw new Error('Failed to fetch categories');
    return res.json();
  },

  async createCategory(cat: Omit<Category, 'id'>): Promise<Category> {
    const res = await fetch('/api/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify(cat),
      credentials: 'include',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to create category');
    }
    return res.json();
  },

  // Menu Items
  async getMenuItems(): Promise<MenuItem[]> {
    const res = await fetch('/api/menu', {
      credentials: 'include',
    });
    if (!res.ok) throw new Error('Failed to fetch menu');
    return res.json();
  },

  async getMenuItem(id: string): Promise<MenuItem> {
    const res = await fetch(`/api/menu/${id}`, {
      credentials: 'include',
    });
    if (!res.ok) throw new Error('Failed to fetch menu item');
    return res.json();
  },

  async createMenuItem(item: Partial<MenuItem>): Promise<MenuItem> {
    const res = await fetch('/api/menu', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify(item),
      credentials: 'include',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to create dish');
    }
    return res.json();
  },

  async updateMenuItem(id: string, updates: Partial<MenuItem>): Promise<MenuItem> {
    const res = await fetch(`/api/menu/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify(updates),
      credentials: 'include',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to update dish');
    }
    return res.json();
  },

  async deleteMenuItem(id: string): Promise<{ success: boolean }> {
    const res = await fetch(`/api/menu/${id}`, {
      method: 'DELETE',
      headers: { ...getAuthHeaders() },
      credentials: 'include',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to delete dish');
    }
    return res.json();
  },

  async toggleAvailability(id: string): Promise<MenuItem> {
    const res = await fetch(`/api/menu/${id}/toggle-availability`, {
      method: 'PATCH',
      headers: { ...getAuthHeaders() },
      credentials: 'include',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to toggle availability');
    }
    return res.json();
  },

  // Orders
  async getOrders(userId?: string): Promise<Order[]> {
    const authHeaders = getAuthHeaders();
    let url = '/api/orders';
    if (userId) {
      url = `/api/orders?user_id=${encodeURIComponent(userId)}`;
    }
    const res = await fetch(url, {
      headers: authHeaders,
      credentials: 'include',
    });
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) return [];
      throw new Error('Failed to fetch orders');
    }
    return res.json();
  },

  async getOrder(idOrNumber: string): Promise<{ success: boolean; data: Order }> {
    const res = await fetch(`/api/orders/${encodeURIComponent(idOrNumber)}`, {
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Order not found');
    }
    const data = await res.json();
    return { success: true, data };
  },

  async getOrderById(idOrNumber: string): Promise<{ success: boolean; data: Order }> {
    return this.getOrder(idOrNumber);
  },

  async updateOrderStatus(id: string, status: OrderStatus): Promise<Order> {
    const authHeaders = getAuthHeaders();
    let res: Response;
    try {
      res = await fetch(`/api/orders/${encodeURIComponent(id)}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ status }),
        credentials: 'include',
      });
    } catch (fetchErr: any) {
      console.warn('[API] PATCH /api/orders status error, retrying with PUT:', fetchErr);
      try {
        res = await fetch(`/api/orders/${encodeURIComponent(id)}/status`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', ...authHeaders },
          body: JSON.stringify({ status }),
          credentials: 'include',
        });
      } catch (retryErr: any) {
        throw new Error(retryErr?.message || 'Network error updating order status. Please check your connection.');
      }
    }

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to update order status');
    }
    return res.json();
  },

  // Paystack
  async initializePayment(payload: {
    items: Array<{
      menu_item_id: string;
      quantity: number;
      options: Array<{ id: string; name: string; price: number }>;
    }>;
    customer_name: string;
    customer_email: string;
    customer_phone: string;
    delivery_address: string;
    delivery_city: string;
    delivery_state: string;
    delivery_instructions?: string;
    promo_code?: string;
    user_id?: string;
    callback_url?: string;
  }): Promise<{
    success: boolean;
    order: Order;
    reference: string;
    authorization_url?: string;
    access_code?: string;
    public_key?: string;
    amount?: number;
    mode: string;
  }> {
    const res = await fetch('/api/paystack/initialize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify(payload),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to initialize checkout payment');
    return data;
  },

  async verifyPayment(reference: string): Promise<{ success: boolean; verified: boolean; order: Order }> {
    const res = await fetch('/api/paystack/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify({ reference }),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Payment verification failed');
    return data;
  },

  // Promotions
  async getPromotions(): Promise<Promotion[]> {
    const res = await fetch('/api/promotions', {
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) return [];
      throw new Error('Failed to fetch promotions');
    }
    return res.json();
  },

  async createPromotion(promo: Omit<Promotion, 'id'>): Promise<Promotion> {
    const res = await fetch('/api/promotions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify(promo),
      credentials: 'include',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to create promotion');
    }
    return res.json();
  },

  async deletePromotion(id: string): Promise<{ success: boolean }> {
    const res = await fetch(`/api/promotions/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to delete promotion');
    }
    return res.json();
  },

  async validatePromoCode(code: string, subtotal: number): Promise<{ valid: boolean; discount: number; message?: string; promotion?: Promotion }> {
    const res = await fetch('/api/promotions/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, subtotal }),
      credentials: 'include',
    });
    return res.json();
  },

  // Reviews
  async getReviews(): Promise<Review[]> {
    const res = await fetch('/api/reviews', {
      credentials: 'include',
    });
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) return [];
      throw new Error('Failed to fetch reviews');
    }
    return res.json();
  },

  async approveReview(id: string): Promise<Review> {
    const res = await fetch(`/api/reviews/${id}/approve`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to approve review');
    }
    return res.json();
  },

  async deleteReview(id: string): Promise<{ success: boolean }> {
    const res = await fetch(`/api/reviews/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to delete review');
    }
    return res.json();
  },

  async submitReview(review: {
    user_name: string;
    menu_item_id?: string;
    menu_item_name?: string;
    rating: number;
    comment: string;
    user_id?: string;
    order_id?: string;
  }): Promise<Review> {
    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify(review),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to submit review');
    return data;
  },

  async createReview(review: {
    user_name: string;
    menu_item_id?: string;
    menu_item_name?: string;
    rating: number;
    comment: string;
    user_id?: string;
    order_id?: string;
  }): Promise<Review> {
    return this.submitReview(review);
  },

  // Payments
  async getPayments(): Promise<PaymentRecord[]> {
    const res = await fetch('/api/payments', {
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) return [];
      throw new Error('Failed to fetch payments ledger');
    }
    return res.json();
  },

  // Customers & Profiles
  async getCustomers(): Promise<Array<{
    id: string;
    full_name: string;
    email: string;
    phone?: string;
    role: string;
    total_orders: number;
    total_spent: number;
    last_order_at?: string;
    created_at: string;
    addresses_count: number;
  }>> {
    const res = await fetch('/api/admin/customers', {
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) return [];
      throw new Error('Failed to fetch customers list');
    }
    return res.json();
  },

  async getProfile(email?: string, id?: string): Promise<any> {
    const params = new URLSearchParams();
    if (email) params.append('email', email);
    if (id) params.append('id', id);
    const res = await fetch(`/api/auth/profile?${params.toString()}`, {
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    if (!res.ok) return null;
    return res.json();
  },

  async syncProfile(data: { email: string; full_name?: string; id?: string; phone?: string }): Promise<any> {
    const res = await fetch('/api/auth/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify(data),
      credentials: 'include',
    });
    if (!res.ok) throw new Error('Failed to sync profile');
    return res.json();
  },
};
