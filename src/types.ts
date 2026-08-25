/**
 * SAVORA Restaurant Application - Complete Data Types and Interfaces
 */

export type UserRole = 'customer' | 'admin';

export interface DeliveryAddress {
  id?: string;
  address: string;
  city: string;
  state: string;
  instructions?: string;
}

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  phone?: string;
  avatar_url?: string;
  role: UserRole;
  saved_addresses?: DeliveryAddress[];
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image_url?: string;
  icon?: string;
  sort_order?: number;
}

export interface MenuItemOption {
  id: string;
  menu_item_id?: string;
  name: string;
  price: number;
  option_type?: 'extra' | 'size' | 'sauce';
}

export interface MenuItem {
  id: string;
  category_id: string;
  category_name?: string;
  name: string;
  slug?: string;
  description: string;
  price: number;
  image_url: string;
  ingredients: string[];
  allergens: string[];
  preparation_time: number; // in minutes
  rating: number;
  reviews_count?: number;
  is_available: boolean;
  is_featured?: boolean;
  is_popular?: boolean;
  options?: MenuItemOption[];
  created_at?: string;
  updated_at?: string;
}

export interface CartItemOption {
  id: string;
  name: string;
  price: number;
}

export interface CartItem {
  id: string;
  menuItem: MenuItem;
  quantity: number;
  selectedOptions: CartItemOption[];
  unitPrice: number;
  totalPrice: number;
  specialInstructions?: string;
}

export type OrderStatus =
  | 'pending_payment'
  | 'pending'
  | 'paid'
  | 'confirmed'
  | 'accepted'
  | 'preparing'
  | 'ready'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'declined'
  | 'rejected';

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export interface OrderItem {
  id: string;
  order_id?: string;
  menu_item_id: string;
  item_name: string;
  quantity: number;
  unit_price: number;
  options?: CartItemOption[];
  total_price: number;
}

export interface Order {
  id: string;
  order_number: string;
  user_id?: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  delivery_address: string;
  delivery_city: string;
  delivery_state: string;
  delivery_instructions?: string;
  subtotal: number;
  delivery_fee: number;
  discount: number;
  promo_code?: string;
  total_amount: number;
  total?: number;
  currency: string;
  payment_status: PaymentStatus;
  status: OrderStatus;
  order_status?: OrderStatus;
  paystack_reference?: string;
  payment_reference?: string;
  payment_channel?: string;
  estimated_delivery_time?: string;
  items: OrderItem[];
  created_at: string;
  updated_at?: string;
}

export interface Promotion {
  id: string;
  title: string;
  description: string;
  promo_code: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number; // e.g. 20 for 20% or 2000 for ₦2,000
  min_order_amount: number;
  is_active: boolean;
  start_date?: string;
  end_date?: string;
}

export interface Review {
  id: string;
  user_id?: string;
  user_name: string;
  menu_item_id?: string;
  menu_item_name?: string;
  order_id?: string;
  rating: number;
  comment: string;
  avatar_url?: string;
  is_approved?: boolean;
  created_at: string;
}

export interface PaymentRecord {
  id: string;
  order_id: string;
  order_number?: string;
  customer_name?: string;
  reference: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  gateway: string;
  gateway_response?: Record<string, any>;
  paid_at?: string;
  created_at: string;
}

export interface RestaurantSettings {
  id?: string;
  name?: string;
  tagline?: string;
  phone: string;
  email: string;
  address: string;
  opening_hours: string;
  delivery_fee: number;
  min_order_amount?: number;
  currency: string;
  is_open: boolean;
  announcement?: string;
}
