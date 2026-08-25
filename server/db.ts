import { randomUUID } from 'crypto';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  CartItem,
  Category,
  MenuItem,
  Order,
  OrderItem,
  OrderStatus,
  PaymentRecord,
  PaymentStatus,
  Promotion,
  RestaurantSettings,
  Review,
  UserProfile,
  UserRole,
} from '../src/types';
import {
  INITIAL_CATEGORIES,
  INITIAL_MENU_ITEMS,
  INITIAL_PROMOTIONS,
  INITIAL_REVIEWS,
  INITIAL_SETTINGS,
} from './seedData';
import { deleteFoodImage } from './storage';

// Helper to check if string is a valid UUID
export const isUUID = (str?: string): boolean =>
  Boolean(str && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(str));

// Supabase client instance (if configured)
let supabase: SupabaseClient | null = null;
const supabaseUrl =
  process.env.SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL;
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY;

if (supabaseUrl && supabaseKey) {
  try {
    supabase = createClient(supabaseUrl, supabaseKey);
    console.log('[DB] Connected to Supabase Cloud Database at', supabaseUrl);
    // Ensure initial admin profile sync in Supabase
    supabase
      .from('profiles')
      .select('id, email, role')
      .eq('email', 'isaiahdenyefa1@gmail.com')
      .maybeSingle()
      .then(
        async ({ data: existingAdmin, error: selErr }) => {
          if (!selErr && existingAdmin) {
            if (existingAdmin.role !== 'admin') {
              await supabase!
                .from('profiles')
                .update({ role: 'admin', updated_at: new Date().toISOString() })
                .eq('id', existingAdmin.id);
            }
            console.log('[DB] Supabase Admin verified: isaiahdenyefa1@gmail.com (role: admin)');
          } else if (!selErr && !existingAdmin) {
            await supabase!
              .from('profiles')
              .insert([
                {
                  email: 'isaiahdenyefa1@gmail.com',
                  role: 'admin',
                  full_name: 'Isaiah Denyefa',
                  updated_at: new Date().toISOString(),
                },
              ]);
            console.log('[DB] Supabase Admin profile created: isaiahdenyefa1@gmail.com (role: admin)');
          } else if (selErr) {
            console.log('[DB] Supabase admin sync note:', selErr.message);
          }
        },
        (err: any) => console.warn('[DB] Supabase admin sync notice:', err)
      );
  } catch (err) {
    console.warn('[DB] Could not initialize Supabase client:', err);
  }
} else {
  console.log('[DB] Running with active in-memory and local cache store with full real-time engine');
}

// In-Memory Database Store (active by default or fallback)
class DatabaseStore {
  public settings: RestaurantSettings = { ...INITIAL_SETTINGS };
  public categories: Category[] = [...INITIAL_CATEGORIES];
  public menuItems: MenuItem[] = [...INITIAL_MENU_ITEMS];
  public orders: Order[] = [];
  public promotions: Promotion[] = [...INITIAL_PROMOTIONS];
  public reviews: Review[] = [...INITIAL_REVIEWS];
  public payments: PaymentRecord[] = [];
  public users: UserProfile[] = [
    {
      id: 'usr-admin-isaiah',
      full_name: 'Isaiah Denyefa',
      email: 'isaiahdenyefa1@gmail.com',
      phone: '+234 812 345 6789',
      role: 'admin',
      created_at: new Date().toISOString(),
    },
  ];

  // Event subscribers for real-time order and status updates
  private listeners: Array<(event: { type: string; payload: any }) => void> = [];

  constructor() {
    this.seedInitialOrders();
  }

  private seedInitialOrders() {
    const today = new Date();
    const order1Number = `SV-${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, '0')}${String(
      today.getDate()
    ).padStart(2, '0')}-001`;
    const order2Number = `SV-${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, '0')}${String(
      today.getDate()
    ).padStart(2, '0')}-002`;

    const sampleOrder1: Order = {
      id: 'ord-seed-1',
      order_number: order1Number,
      user_id: 'usr-customer-demo',
      customer_name: 'Babajide Adeleke',
      customer_email: 'customer@savora.com',
      customer_phone: '+234 809 111 2233',
      delivery_address: 'Apartment 4B, Bella Vista Towers, 12 Ozumba Mbadiwe Ave',
      delivery_city: 'Victoria Island',
      delivery_state: 'Lagos State',
      delivery_instructions: 'Please call on arrival at main security gate',
      subtotal: 18300,
      delivery_fee: 2000,
      discount: 0,
      total_amount: 20300,
      total: 20300,
      currency: 'NGN',
      payment_status: 'paid',
      status: 'preparing',
      order_status: 'preparing',
      paystack_reference: 'PSTK_TEST_REF_8741928',
      payment_reference: 'PSTK_TEST_REF_8741928',
      payment_channel: 'paystack',
      estimated_delivery_time: new Date(Date.now() + 25 * 60 * 1000).toISOString(),
      items: [
        {
          id: 'oi-1',
          order_id: 'ord-seed-1',
          menu_item_id: 'item-burger-savora-signature',
          item_name: 'The SAVORA Royal Truffle Burger',
          quantity: 1,
          unit_price: 9500,
          options: [{ id: 'opt-b1-cheese', name: 'Extra Aged Cheddar & Gouda', price: 800 }],
          total_price: 10300,
        },
        {
          id: 'oi-2',
          order_id: 'ord-seed-1',
          menu_item_id: 'item-rice-smoky-jollof-platter',
          item_name: 'SAVORA Royal Smoky Party Jollof Feast',
          quantity: 1,
          unit_price: 8800,
          options: [],
          total_price: 8800,
        },
      ],
      created_at: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
      updated_at: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
    };

    const sampleOrder2: Order = {
      id: 'ord-seed-2',
      order_number: order2Number,
      user_id: 'usr-customer-demo',
      customer_name: 'Amina Yusuf',
      customer_email: 'amina.yusuf@gmail.com',
      customer_phone: '+234 818 999 8877',
      delivery_address: 'Plot 18 Admiralty Way, Lekki Phase 1',
      delivery_city: 'Lekki',
      delivery_state: 'Lagos State',
      delivery_instructions: 'Leave at office reception front desk',
      subtotal: 28500,
      delivery_fee: 2000,
      discount: 5700,
      promo_code: 'SAVORA20',
      total_amount: 24800,
      total: 24800,
      currency: 'NGN',
      payment_status: 'paid',
      status: 'out_for_delivery',
      order_status: 'out_for_delivery',
      paystack_reference: 'PSTK_TEST_REF_9123847',
      payment_reference: 'PSTK_TEST_REF_9123847',
      payment_channel: 'paystack',
      estimated_delivery_time: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      items: [
        {
          id: 'oi-3',
          order_id: 'ord-seed-2',
          menu_item_id: 'item-combo-royal-duo',
          item_name: 'The SAVORA Emperor Feast (Serves 2-3)',
          quantity: 1,
          unit_price: 28500,
          options: [],
          total_price: 28500,
        },
      ],
      created_at: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
      updated_at: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
    };

    this.orders.push(sampleOrder1, sampleOrder2);

    this.payments.push({
      id: 'pay-1',
      order_id: 'ord-seed-1',
      order_number: order1Number,
      customer_name: 'Babajide Adeleke',
      reference: 'PSTK_TEST_REF_8741928',
      amount: 20300,
      currency: 'NGN',
      status: 'paid',
      gateway: 'paystack',
      paid_at: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
      created_at: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
    });

    this.payments.push({
      id: 'pay-2',
      order_id: 'ord-seed-2',
      order_number: order2Number,
      customer_name: 'Amina Yusuf',
      reference: 'PSTK_TEST_REF_9123847',
      amount: 24800,
      currency: 'NGN',
      status: 'paid',
      gateway: 'paystack',
      paid_at: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
      created_at: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
    });
  }

  public subscribe(fn: (event: { type: string; payload: any }) => void) {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }

  public broadcast(event: { type: string; payload: any }) {
    for (const listener of this.listeners) {
      try {
        listener(event);
      } catch (err) {
        console.error('Error broadcasting real-time event:', err);
      }
    }
  }

  // --- MENU ITEMS ---
  public async getMenuItems(): Promise<MenuItem[]> {
    console.log('MENU FETCH STARTED');
    if (supabase) {
      const { data, error } = await supabase
        .from('menu_items')
        .select('*, options:menu_item_options(*), category:categories(*)')
        .order('is_featured', { ascending: false });

      console.log('RAW SUPABASE MENU DATA:', data);
      console.log('RAW SUPABASE MENU COUNT:', data?.length);
      if (error) {
        console.error('SUPABASE MENU ITEMS FETCH ERROR:', error);
        throw new Error(`Supabase query failed: ${error.message}`);
      }

      console.log(`MENU ITEMS FETCHED: ${data?.length || 0}`);

      if (data) {
        return data.map((item: any) => ({
          ...item,
          category_name: item.category?.name || item.category_name || 'Gourmet',
          options: Array.isArray(item.options) ? item.options : [],
          ingredients: Array.isArray(item.ingredients)
            ? item.ingredients
            : typeof item.ingredients === 'string'
            ? JSON.parse(item.ingredients || '[]')
            : [],
          allergens: Array.isArray(item.allergens)
            ? item.allergens
            : typeof item.allergens === 'string'
            ? JSON.parse(item.allergens || '[]')
            : [],
          dietary_tags: Array.isArray(item.dietary_tags)
            ? item.dietary_tags
            : typeof item.dietary_tags === 'string'
            ? JSON.parse(item.dietary_tags || '[]')
            : [],
        })) as MenuItem[];
      }
    }
    console.warn('[DB] Supabase not connected. Unable to fetch from public.menu_items');
    throw new Error('Supabase client is not connected to fetch real menu items');
  }

  public async getMenuItemById(id: string): Promise<MenuItem | null> {
    const cleanId = id?.trim();
    if (!cleanId) return null;

    if (supabase) {
      try {
        let query = supabase
          .from('menu_items')
          .select('*, options:menu_item_options(*), category:categories(*)');

        if (isUUID(cleanId)) {
          query = query.eq('id', cleanId);
        } else {
          query = query.eq('slug', cleanId);
        }

        const { data, error } = await query.maybeSingle();

        if (!error && data) {
          return {
            ...data,
            category_name: data.category?.name || data.category_name || 'Gourmet',
            options: Array.isArray(data.options) ? data.options : [],
            ingredients: Array.isArray(data.ingredients)
              ? data.ingredients
              : typeof data.ingredients === 'string'
              ? JSON.parse(data.ingredients || '[]')
              : [],
            allergens: Array.isArray(data.allergens)
              ? data.allergens
              : typeof data.allergens === 'string'
              ? JSON.parse(data.allergens || '[]')
              : [],
            dietary_tags: Array.isArray(data.dietary_tags)
              ? data.dietary_tags
              : typeof data.dietary_tags === 'string'
              ? JSON.parse(data.dietary_tags || '[]')
              : [],
          } as MenuItem;
        }
      } catch (err) {
        console.warn('[DB] Supabase getMenuItemById error:', err);
      }
    }
    return this.menuItems.find((i) => i.id === cleanId || i.slug === cleanId) || null;
  }

  public async createMenuItem(item: Omit<MenuItem, 'id'>): Promise<MenuItem> {
    const newItemId = randomUUID();
    const baseSlug = (item.name || 'dish')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const slug = item.slug || `${baseSlug}-${Date.now().toString().slice(-6)}`;

    const newItem: MenuItem = {
      ...item,
      id: newItemId,
      slug,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    if (supabase) {
      try {
        const dbRecord: Record<string, any> = {
          id: newItemId,
          name: newItem.name,
          slug,
          description: newItem.description || '',
          price: Number(newItem.price) || 0,
          image_url: newItem.image_url || null,
          preparation_time: Number(newItem.preparation_time || (newItem as any).preparation_time_minutes || 20),
          rating: Number(newItem.rating) || 4.9,
          is_available: newItem.is_available !== false,
          is_featured: Boolean(newItem.is_featured),
          is_popular: Boolean(newItem.is_popular),
          ingredients: Array.isArray(newItem.ingredients) ? newItem.ingredients : null,
          allergens: Array.isArray(newItem.allergens) ? newItem.allergens : null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        if (isUUID(newItem.category_id)) {
          dbRecord.category_id = newItem.category_id;
        }

        const { error } = await supabase.from('menu_items').insert([dbRecord]);
        if (error) {
          console.warn('[DB] Supabase createMenuItem insert error:', error.message);
        }

        const options = item.options;
        if (!error && options && Array.isArray(options) && options.length > 0) {
          const optionRows = options.map((opt: any) => ({
            id: randomUUID(),
            menu_item_id: newItemId,
            name: opt.name,
            price: Number(opt.price) || 0,
            created_at: new Date().toISOString(),
          }));
          await supabase.from('menu_item_options').insert(optionRows);
        }
      } catch (err: any) {
        console.warn('[DB] Supabase createMenuItem error:', err.message);
      }
    }

    this.menuItems.unshift(newItem);
    this.broadcast({ type: 'menu_updated', payload: newItem });
    return newItem;
  }

  public async updateMenuItem(id: string, updates: Partial<MenuItem>): Promise<MenuItem | null> {
    const index = this.menuItems.findIndex((i) => i.id === id);
    if (index !== -1) {
      this.menuItems[index] = { ...this.menuItems[index], ...updates, updated_at: new Date().toISOString() };
    }

    if (supabase && isUUID(id)) {
      try {
        const dbUpdate: Record<string, any> = {
          updated_at: new Date().toISOString(),
        };
        if (updates.name !== undefined) dbUpdate.name = updates.name;
        if (updates.slug !== undefined) dbUpdate.slug = updates.slug;
        if (updates.description !== undefined) dbUpdate.description = updates.description;
        if (updates.price !== undefined) dbUpdate.price = Number(updates.price);
        if (updates.image_url !== undefined) dbUpdate.image_url = updates.image_url;
        if (updates.preparation_time !== undefined) dbUpdate.preparation_time = Number(updates.preparation_time);
        if ((updates as any).preparation_time_minutes !== undefined) dbUpdate.preparation_time = Number((updates as any).preparation_time_minutes);
        if (updates.rating !== undefined) dbUpdate.rating = Number(updates.rating);
        if (updates.is_available !== undefined) dbUpdate.is_available = Boolean(updates.is_available);
        if (updates.is_featured !== undefined) dbUpdate.is_featured = Boolean(updates.is_featured);
        if (updates.is_popular !== undefined) dbUpdate.is_popular = Boolean(updates.is_popular);
        if (updates.ingredients !== undefined) dbUpdate.ingredients = Array.isArray(updates.ingredients) ? updates.ingredients : null;
        if (updates.allergens !== undefined) dbUpdate.allergens = Array.isArray(updates.allergens) ? updates.allergens : null;
        if (updates.category_id !== undefined) {
          dbUpdate.category_id = isUUID(updates.category_id) ? updates.category_id : null;
        }

        const { error } = await supabase.from('menu_items').update(dbUpdate).eq('id', id);
        if (error) {
          console.warn('[DB] Supabase updateMenuItem error:', error.message);
        }

        const options = updates.options;
        if (options && Array.isArray(options)) {
          await supabase.from('menu_item_options').delete().eq('menu_item_id', id);
          if (options.length > 0) {
            const optionRows = options.map((opt: any) => ({
              id: randomUUID(),
              menu_item_id: id,
              name: opt.name,
              price: Number(opt.price) || 0,
              created_at: new Date().toISOString(),
            }));
            await supabase.from('menu_item_options').insert(optionRows);
          }
        }
      } catch (err: any) {
        console.warn('[DB] Supabase updateMenuItem error:', err.message);
      }
    }

    const updated = this.menuItems[index] || (await this.getMenuItemById(id));
    if (updated) {
      this.broadcast({ type: 'menu_updated', payload: updated });
    }
    return updated;
  }

  public async deleteMenuItem(id: string): Promise<boolean> {
    const existing = this.menuItems.find((i) => i.id === id);
    const imageUrl = existing?.image_url;

    const index = this.menuItems.findIndex((i) => i.id === id);
    if (index !== -1) {
      this.menuItems.splice(index, 1);
    }
    if (supabase && isUUID(id)) {
      try {
        await supabase.from('menu_item_options').delete().eq('menu_item_id', id);
        await supabase.from('menu_items').delete().eq('id', id);
      } catch (err) {
        console.warn('[DB] Supabase deleteMenuItem error:', err);
      }
    }
    if (imageUrl) {
      deleteFoodImage(imageUrl).catch(() => {});
    }
    this.broadcast({ type: 'menu_deleted', payload: { id } });
    return true;
  }

  // --- CATEGORIES ---
  public async getCategories(): Promise<Category[]> {
    if (supabase) {
      const { data, error } = await supabase.from('categories').select('*');
      if (error) {
        console.error('SUPABASE CATEGORIES FETCH ERROR:', error);
        throw new Error(`Supabase query failed: ${error.message}`);
      }
      console.log(`CATEGORIES FETCHED: ${data?.length || 0}`);
      if (data) {
        // Sort in memory safely in case sort_order, display_order, or name exists
        const sorted = (data as any[]).sort((a, b) => {
          if (a.sort_order !== undefined && b.sort_order !== undefined) {
            return Number(a.sort_order) - Number(b.sort_order);
          }
          if (a.name && b.name) {
            return String(a.name).localeCompare(String(b.name));
          }
          return 0;
        });
        return sorted as Category[];
      }
    }
    console.warn('[DB] Supabase not connected. Unable to fetch from public.categories');
    throw new Error('Supabase client is not connected to fetch real categories');
  }

  public async createCategory(cat: Omit<Category, 'id'>): Promise<Category> {
    const newCat: Category = {
      ...cat,
      id: randomUUID(),
    };
    if (supabase) {
      try {
        await supabase.from('categories').insert([newCat]);
      } catch (err) {
        console.warn('[DB] Supabase createCategory error:', err);
      }
    }
    this.categories.push(newCat);
    return newCat;
  }

  // --- ORDERS ---
  private formatOrderFromSupabase(data: any): Order {
    return {
      ...data,
      items: Array.isArray(data.items)
        ? data.items.map((it: any) => ({
            ...it,
            options: Array.isArray(it.options)
              ? it.options
              : typeof it.options === 'string'
              ? JSON.parse(it.options || '[]')
              : [],
          }))
        : [],
      status: (data.order_status || data.status || 'pending') as OrderStatus,
      order_status: (data.order_status || data.status || 'pending') as OrderStatus,
      total_amount: Number(data.total_amount || data.total || 0),
      total: Number(data.total || data.total_amount || 0),
      subtotal: Number(data.subtotal || 0),
      delivery_fee: Number(data.delivery_fee || 0),
      discount: Number(data.discount || 0),
    };
  }

  public async getOrders(): Promise<Order[]> {
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from('orders')
          .select('*, items:order_items(*)')
          .order('created_at', { ascending: false });
        if (!error && data && data.length > 0) {
          return data.map((o: any) => this.formatOrderFromSupabase(o));
        }
      } catch (err) {
        console.warn('[DB] Supabase getOrders error:', err);
      }
    }
    return [...this.orders].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }

  public async getOrderById(idOrNumberOrRef: string): Promise<Order | null> {
    const target = idOrNumberOrRef?.trim();
    if (!target) return null;

    if (supabase) {
      try {
        // 1. If target is a valid UUID, search by id
        if (isUUID(target)) {
          const { data, error } = await supabase
            .from('orders')
            .select('*, items:order_items(*)')
            .eq('id', target)
            .maybeSingle();
          if (!error && data) {
            return this.formatOrderFromSupabase(data);
          }
        }

        // 2. Search by order_number (string column)
        const { data: byNum, error: numErr } = await supabase
          .from('orders')
          .select('*, items:order_items(*)')
          .eq('order_number', target)
          .maybeSingle();

        if (!numErr && byNum) {
          return this.formatOrderFromSupabase(byNum);
        }

        // 3. Search by paystack_reference or payment_reference
        const { data: byRef, error: refErr } = await supabase
          .from('orders')
          .select('*, items:order_items(*)')
          .or(`paystack_reference.eq.${target},payment_reference.eq.${target}`)
          .maybeSingle();

        if (!refErr && byRef) {
          return this.formatOrderFromSupabase(byRef);
        }
      } catch (err) {
        console.warn('[DB] Supabase getOrderById error:', err);
      }
    }

    return (
      this.orders.find(
        (o) =>
          o.id === target ||
          o.order_number.toLowerCase() === target.toLowerCase() ||
          o.paystack_reference?.toLowerCase() === target.toLowerCase() ||
          o.payment_reference?.toLowerCase() === target.toLowerCase()
      ) || null
    );
  }

  public async getOrdersByUser(userId: string): Promise<Order[]> {
    if (supabase) {
      try {
        let query = supabase.from('orders').select('*, items:order_items(*)');
        if (isUUID(userId)) {
          query = query.eq('user_id', userId);
        } else {
          query = query.eq('customer_email', userId);
        }
        const { data, error } = await query.order('created_at', { ascending: false });
        if (!error && data && data.length > 0) {
          return data.map((o: any) => this.formatOrderFromSupabase(o));
        }
      } catch (err) {
        console.warn('[DB] Supabase getOrdersByUser error:', err);
      }
    }
    return this.orders
      .filter((o) => o.user_id === userId || o.customer_email.toLowerCase() === userId.toLowerCase())
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  public async createOrder(orderData: Partial<Order>): Promise<Order> {
    const now = new Date();
    const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
      now.getDate()
    ).padStart(2, '0')}`;
    const seq = String(this.orders.length + 1).padStart(3, '0');
    
    const orderNumber =
      orderData.order_number ||
      orderData.payment_reference ||
      orderData.paystack_reference ||
      `SAVORA-${Date.now()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

    const orderId = orderData.id && isUUID(orderData.id) ? orderData.id : randomUUID();

    const itemsWithOrder: OrderItem[] = (orderData.items || []).map((item) => ({
      ...item,
      id: item.id && isUUID(item.id) ? item.id : randomUUID(),
      order_id: orderId,
    }));

    const newOrder: Order = {
      id: orderId,
      order_number: orderNumber,
      user_id: orderData.user_id && isUUID(orderData.user_id) ? orderData.user_id : undefined,
      customer_name: orderData.customer_name || 'Guest Customer',
      customer_email: orderData.customer_email || 'guest@savora.com',
      customer_phone: orderData.customer_phone || '+234 800 000 0000',
      delivery_address: orderData.delivery_address || '',
      delivery_city: orderData.delivery_city || 'Lagos',
      delivery_state: orderData.delivery_state || 'Lagos State',
      delivery_instructions: orderData.delivery_instructions || '',
      subtotal: Number(orderData.subtotal || 0),
      delivery_fee: Number(orderData.delivery_fee ?? this.settings.delivery_fee ?? 2000),
      discount: Number(orderData.discount || 0),
      promo_code: orderData.promo_code,
      total_amount: Number(orderData.total_amount || orderData.total || 0),
      total: Number(orderData.total || orderData.total_amount || 0),
      currency: orderData.currency || 'NGN',
      payment_status: (orderData.payment_status || 'pending') as PaymentStatus,
      status: (orderData.status || orderData.order_status || 'pending_payment') as OrderStatus,
      order_status: (orderData.order_status || orderData.status || 'pending_payment') as OrderStatus,
      paystack_reference: orderData.paystack_reference || orderData.payment_reference || orderNumber,
      payment_reference: orderData.payment_reference || orderData.paystack_reference || orderNumber,
      payment_channel: orderData.payment_channel || 'paystack',
      estimated_delivery_time: orderData.estimated_delivery_time || new Date(Date.now() + 35 * 60 * 1000).toISOString(),
      items: itemsWithOrder,
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
    };

    if (supabase) {
      const orderRow: any = {
        id: newOrder.id,
        order_number: newOrder.order_number,
        user_id: newOrder.user_id || null,
        customer_name: newOrder.customer_name,
        customer_email: newOrder.customer_email,
        customer_phone: newOrder.customer_phone,
        delivery_address: newOrder.delivery_address,
        delivery_city: newOrder.delivery_city,
        delivery_state: newOrder.delivery_state,
        delivery_instructions: newOrder.delivery_instructions || null,
        subtotal: newOrder.subtotal,
        delivery_fee: newOrder.delivery_fee,
        discount: newOrder.discount,
        total: newOrder.total,
        currency: newOrder.currency,
        payment_status: newOrder.payment_status,
        order_status: newOrder.order_status,
        payment_reference: newOrder.payment_reference || null,
        created_at: newOrder.created_at,
        updated_at: newOrder.updated_at,
      };

      let { data: insertedOrder, error: ordErr } = await supabase
        .from('orders')
        .insert([orderRow])
        .select()
        .single();

      // If user_id violates foreign key constraint (e.g. user_id not in auth.users), retry with null user_id
      if (ordErr && ordErr.code === '23503' && orderRow.user_id) {
        console.log('[ORDER] Retrying order insertion with user_id=null due to auth.users FK constraint...');
        orderRow.user_id = null;
        const retryResult = await supabase
          .from('orders')
          .insert([orderRow])
          .select()
          .single();
        insertedOrder = retryResult.data;
        ordErr = retryResult.error;
      }

      console.log('[ORDER] Supabase insert result:', {
        success: !ordErr,
        error: ordErr ? { code: ordErr.code, message: ordErr.message, details: ordErr.details } : null,
        orderId: insertedOrder?.id,
        orderNumber: insertedOrder?.order_number,
      });

      if (ordErr) {
        console.error('ORDER CREATION ERROR:', ordErr);
        throw new Error(`Order creation failed: ${ordErr.message} (code ${ordErr.code})`);
      }

      if (!insertedOrder) {
        throw new Error('Order was not created.');
      }

      console.log('ORDER CREATED:', {
        id: insertedOrder.id,
        orderNumber: insertedOrder.order_number,
      });

      const authoritativeOrderId = insertedOrder.id;

      if (itemsWithOrder.length > 0) {
        const itemRows = itemsWithOrder.map((it: any) => ({
          id: it.id && isUUID(it.id) ? it.id : randomUUID(),
          order_id: authoritativeOrderId,
          menu_item_id: isUUID(it.menu_item_id) ? it.menu_item_id : null,
          item_name: it.item_name || it.name || 'Menu Item',
          quantity: Number(it.quantity) || 1,
          unit_price: Number(it.unit_price ?? it.price ?? 0),
          options: it.options || [],
          total_price: Number(it.total_price ?? (it.price ? it.price * (it.quantity || 1) : 0)),
          created_at: newOrder.created_at,
        }));

        const { data: insertedItems, error: itemErr } = await supabase
          .from('order_items')
          .insert(itemRows)
          .select();

        if (itemErr) {
          console.error('ORDER ITEMS CREATION ERROR:', itemErr);
          throw itemErr;
        }

        console.log('ORDER ITEMS CREATED:', { count: insertedItems?.length || itemRows.length });
      }

      newOrder.id = insertedOrder.id;
      newOrder.order_number = insertedOrder.order_number;
    } else {
      console.warn('[DB] Supabase is not connected. Local fallback used.');
    }

    this.orders.unshift(newOrder);
    this.broadcast({ type: 'order_created', payload: newOrder });
    return newOrder;
  }

  public async deleteOrder(id: string): Promise<boolean> {
    this.orders = this.orders.filter((o) => o.id !== id && o.order_number !== id);
    if (supabase) {
      try {
        if (isUUID(id)) {
          await supabase.from('orders').delete().eq('id', id);
        } else {
          await supabase.from('orders').delete().eq('order_number', id);
        }
      } catch (err) {
        console.warn('[DB] Supabase deleteOrder error:', err);
      }
    }
    return true;
  }

  public async updateOrderStatus(id: string, status: OrderStatus): Promise<Order | null> {
    const nowIso = new Date().toISOString();
    const order = this.orders.find((o) => o.id === id || o.order_number === id);

    if (order) {
      order.status = status;
      order.order_status = status;
      order.updated_at = nowIso;
    }

    if (supabase) {
      try {
        const updatePayload = {
          order_status: status,
          updated_at: nowIso,
        };

        if (isUUID(id)) {
          const { error: updErr } = await supabase
            .from('orders')
            .update(updatePayload)
            .eq('id', id);
          if (updErr) {
            console.warn('[DB] Supabase updateOrderStatus by ID error:', updErr);
          }
        } else {
          const { error: updErr } = await supabase
            .from('orders')
            .update(updatePayload)
            .eq('order_number', id);
          if (updErr) {
            console.warn('[DB] Supabase updateOrderStatus by order_number error:', updErr);
          }
        }
      } catch (err) {
        console.warn('[DB] Supabase updateOrderStatus error:', err);
      }
    }

    const resolvedOrder = order || (await this.getOrderById(id));
    if (resolvedOrder) {
      resolvedOrder.status = status;
      resolvedOrder.order_status = status;
      resolvedOrder.updated_at = nowIso;
      this.broadcast({
        type: 'order_status_updated',
        payload: { id: resolvedOrder.id, order_number: resolvedOrder.order_number, status, updated_at: nowIso },
      });
    }
    return resolvedOrder;
  }

  public async updateOrderPayment(
    reference: string,
    paymentStatus: PaymentStatus,
    gatewayResponse?: any
  ): Promise<Order | null> {
    const nowIso = new Date().toISOString();
    let targetOrder = await this.getOrderById(reference);

    if (targetOrder) {
      targetOrder.payment_status = paymentStatus;
      if (paymentStatus === 'paid') {
        targetOrder.status = 'paid';
        targetOrder.order_status = 'paid';
      }
      targetOrder.updated_at = nowIso;
    }

    const paymentRecord: PaymentRecord = {
      id: randomUUID(),
      order_id: targetOrder?.id || reference,
      order_number: targetOrder?.order_number || reference,
      customer_name: targetOrder?.customer_name || 'Customer',
      reference,
      amount: targetOrder?.total || targetOrder?.total_amount || 0,
      currency: targetOrder?.currency || 'NGN',
      status: paymentStatus,
      gateway: 'paystack',
      gateway_response: gatewayResponse,
      paid_at: paymentStatus === 'paid' ? nowIso : undefined,
      created_at: nowIso,
    };

    this.payments.unshift(paymentRecord);

    if (supabase) {
      try {
        if (targetOrder) {
          if (isUUID(targetOrder.id)) {
            await supabase
              .from('orders')
              .update({
                payment_status: paymentStatus,
                order_status: paymentStatus === 'paid' ? 'paid' : targetOrder.order_status,
                status: paymentStatus === 'paid' ? 'paid' : targetOrder.status,
                updated_at: nowIso,
              })
              .eq('id', targetOrder.id);
          } else {
            await supabase
              .from('orders')
              .update({
                payment_status: paymentStatus,
                order_status: paymentStatus === 'paid' ? 'paid' : targetOrder.order_status,
                status: paymentStatus === 'paid' ? 'paid' : targetOrder.status,
                updated_at: nowIso,
              })
              .eq('order_number', targetOrder.order_number);
          }
        }

        await supabase.from('payments').insert([
          {
            id: paymentRecord.id,
            order_id: isUUID(paymentRecord.order_id) ? paymentRecord.order_id : null,
            order_number: paymentRecord.order_number,
            customer_name: paymentRecord.customer_name,
            reference: paymentRecord.reference,
            amount: paymentRecord.amount,
            currency: paymentRecord.currency,
            status: paymentRecord.status,
            gateway: paymentRecord.gateway,
            gateway_response: paymentRecord.gateway_response || null,
            paid_at: paymentRecord.paid_at || null,
            created_at: paymentRecord.created_at,
          },
        ]);
      } catch (err) {
        console.warn('[DB] Supabase payment recording error:', err);
      }
    }

    if (targetOrder) {
      this.broadcast({
        type: 'payment_verified',
        payload: { order: targetOrder, reference, status: paymentStatus },
      });
    }

    return targetOrder;
  }

  public async getPayments(): Promise<PaymentRecord[]> {
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from('payments')
          .select('*')
          .order('created_at', { ascending: false });
        if (!error && data && data.length > 0) return data as PaymentRecord[];
      } catch (err) {
        console.warn('[DB] Supabase getPayments error:', err);
      }
    }
    return this.payments;
  }

  // --- PROMOTIONS ---
  public async getPromotions(): Promise<Promotion[]> {
    if (supabase) {
      try {
        const { data, error } = await supabase.from('promotions').select('*').order('created_at', { ascending: false });
        if (!error && data && data.length > 0) return data as Promotion[];
      } catch (err) {
        console.warn('[DB] Supabase getPromotions error:', err);
      }
    }
    return this.promotions;
  }

  public async createPromotion(promo: Omit<Promotion, 'id'>): Promise<Promotion> {
    const newPromo: Promotion = {
      ...promo,
      id: randomUUID(),
    };
    if (supabase) {
      try {
        await supabase.from('promotions').insert([
          {
            id: newPromo.id,
            title: newPromo.title,
            description: newPromo.description,
            promo_code: newPromo.promo_code,
            discount_type: newPromo.discount_type,
            discount_value: newPromo.discount_value,
            min_order_amount: newPromo.min_order_amount || 0,
            is_active: newPromo.is_active,
            created_at: new Date().toISOString(),
          },
        ]);
      } catch (err) {
        console.warn('[DB] Supabase createPromotion error:', err);
      }
    }
    this.promotions.push(newPromo);
    this.broadcast({ type: 'promotion_created', payload: newPromo });
    return newPromo;
  }

  public async deletePromotion(id: string): Promise<boolean> {
    const idx = this.promotions.findIndex((p) => p.id === id);
    if (idx !== -1) {
      this.promotions.splice(idx, 1);
    }
    if (supabase && isUUID(id)) {
      try {
        await supabase.from('promotions').delete().eq('id', id);
      } catch (err) {
        console.warn('[DB] Supabase deletePromotion error:', err);
      }
    }
    this.broadcast({ type: 'promotion_deleted', payload: { id } });
    return true;
  }

  public async validatePromoCode(
    code: string,
    subtotal: number
  ): Promise<{ valid: boolean; discount: number; message?: string; promotion?: Promotion }> {
    const cleanCode = code.trim().toUpperCase();
    let promo: Promotion | undefined;

    if (supabase) {
      try {
        const { data, error } = await supabase
          .from('promotions')
          .select('*')
          .ilike('promo_code', cleanCode)
          .eq('is_active', true)
          .maybeSingle();
        if (!error && data) {
          promo = data as Promotion;
        }
      } catch (err) {
        console.warn('[DB] Supabase validatePromoCode query error:', err);
      }
    }

    if (!promo) {
      promo = this.promotions.find(
        (p) => p.promo_code.toUpperCase() === cleanCode && p.is_active
      );
    }

    if (!promo) {
      return { valid: false, discount: 0, message: 'Invalid promo code' };
    }

    if (promo.min_order_amount && subtotal < promo.min_order_amount) {
      return {
        valid: false,
        discount: 0,
        message: `Minimum order amount for this code is ₦${promo.min_order_amount.toLocaleString()}`,
      };
    }

    let discount = 0;
    if (promo.discount_type === 'percentage') {
      discount = Math.round((subtotal * promo.discount_value) / 100);
    } else {
      discount = promo.discount_value;
    }

    return { valid: true, discount, promotion: promo };
  }

  // --- REVIEWS ---
  public async getReviews(): Promise<Review[]> {
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from('reviews')
          .select('*')
          .order('created_at', { ascending: false });
        if (!error && data && data.length > 0) return data as Review[];
      } catch (err) {
        console.warn('[DB] Supabase getReviews error:', err);
      }
    }
    return this.reviews;
  }

  public async createReview(review: Omit<Review, 'id' | 'created_at'>): Promise<Review> {
    const newRev: Review = {
      ...review,
      id: randomUUID(),
      created_at: new Date().toISOString(),
    };
    if (supabase) {
      try {
        await supabase.from('reviews').insert([
          {
            id: newRev.id,
            user_name: newRev.user_name,
            rating: newRev.rating,
            comment: newRev.comment,
            menu_item_id: isUUID(newRev.menu_item_id) ? newRev.menu_item_id : null,
            menu_item_name: newRev.menu_item_name || null,
            user_id: isUUID(newRev.user_id) ? newRev.user_id : null,
            order_id: isUUID(newRev.order_id) ? newRev.order_id : null,
            is_approved: newRev.is_approved ?? true,
            created_at: newRev.created_at,
          },
        ]);
      } catch (err) {
        console.warn('[DB] Supabase createReview error:', err);
      }
    }
    this.reviews.unshift(newRev);
    return newRev;
  }

  public async approveReview(id: string): Promise<Review | null> {
    const rev = this.reviews.find((r) => r.id === id);
    if (rev) {
      rev.is_approved = true;
    }
    if (supabase && isUUID(id)) {
      try {
        await supabase.from('reviews').update({ is_approved: true }).eq('id', id);
      } catch (err) {
        console.warn('[DB] Supabase approveReview error:', err);
      }
    }
    const target = rev || (await this.getReviews()).find((r) => r.id === id);
    if (target) {
      this.broadcast({ type: 'review_approved', payload: target });
    }
    return target || null;
  }

  public async deleteReview(id: string): Promise<boolean> {
    const idx = this.reviews.findIndex((r) => r.id === id);
    if (idx !== -1) {
      this.reviews.splice(idx, 1);
    }
    if (supabase && isUUID(id)) {
      try {
        await supabase.from('reviews').delete().eq('id', id);
      } catch (err) {
        console.warn('[DB] Supabase deleteReview error:', err);
      }
    }
    this.broadcast({ type: 'review_deleted', payload: { id } });
    return true;
  }

  // --- RESTAURANT SETTINGS ---
  public async getSettings(): Promise<RestaurantSettings> {
    if (supabase) {
      try {
        const { data, error } = await supabase.from('restaurant_settings').select('*').eq('id', 'default').maybeSingle();
        if (!error && data) return data as RestaurantSettings;
      } catch (e) {
        console.warn('[DB] Supabase settings error:', e);
      }
    }
    return this.settings;
  }

  public async updateSettings(updates: Partial<RestaurantSettings>): Promise<RestaurantSettings> {
    this.settings = { ...this.settings, ...updates };
    if (supabase) {
      try {
        await supabase.from('restaurant_settings').update(updates).eq('id', 'default');
      } catch (e) {
        console.warn('[DB] Supabase updateSettings error:', e);
      }
    }
    this.broadcast({ type: 'settings_updated', payload: this.settings });
    return this.settings;
  }

  // --- USERS, CUSTOMERS & AUTH ---
  public async getUserById(id: string): Promise<UserProfile | null> {
    const user = this.users.find((u) => u.id === id);
    if (user) return user;
    if (supabase && isUUID(id)) {
      const { data } = await supabase.from('profiles').select('*').eq('id', id).maybeSingle();
      if (data) return data as UserProfile;
    }
    return null;
  }

  public async getUserByEmail(email: string): Promise<UserProfile | null> {
    const normalized = email.toLowerCase().trim();
    const isDesignatedAdmin = normalized === 'isaiahdenyefa1@gmail.com';
    const user = this.users.find((u) => u.email.toLowerCase() === normalized);
    if (user) {
      if (isDesignatedAdmin && user.role !== 'admin') {
        user.role = 'admin';
      }
      return user;
    }
    if (supabase) {
      const { data } = await supabase.from('profiles').select('*').eq('email', normalized).maybeSingle();
      if (data) {
        return {
          ...data,
          role: isDesignatedAdmin ? 'admin' : (data.role || 'customer'),
        } as UserProfile;
      }
    }
    if (isDesignatedAdmin) {
      const adminProf: UserProfile = {
        id: 'isaiah-admin-uuid',
        email: 'isaiahdenyefa1@gmail.com',
        full_name: 'Isaiah Denyefa',
        role: 'admin',
        created_at: new Date().toISOString(),
      };
      this.users.push(adminProf);
      return adminProf;
    }
    return null;
  }

  /**
   * Securely retrieve or register an authenticated profile.
   * Enforces role integrity: 'isaiahdenyefa1@gmail.com' is guaranteed admin role.
   */
  public async getOrCreateProfile(params: {
    email: string;
    full_name?: string;
    id?: string;
    phone?: string;
    role?: UserRole;
  }): Promise<UserProfile> {
    const normalizedEmail = params.email.toLowerCase().trim();
    const isDesignatedAdmin = normalizedEmail === 'isaiahdenyefa1@gmail.com';
    const assignedRole = isDesignatedAdmin ? 'admin' : (params.role || 'customer');

    // First check if profile already exists in Supabase profiles
    if (supabase) {
      try {
        let query = supabase.from('profiles').select('*');
        if (params.id && isUUID(params.id)) {
          query = query.eq('id', params.id);
        } else {
          query = query.eq('email', normalizedEmail);
        }
        const { data: existingSbProfile } = await query.maybeSingle();

        if (existingSbProfile) {
          const profile: UserProfile = {
            id: existingSbProfile.id,
            email: existingSbProfile.email,
            full_name: existingSbProfile.full_name || params.full_name || (isDesignatedAdmin ? 'Isaiah Denyefa' : normalizedEmail.split('@')[0]),
            phone: existingSbProfile.phone || params.phone,
            role: isDesignatedAdmin ? 'admin' : (existingSbProfile.role || 'customer'),
            saved_addresses: existingSbProfile.saved_addresses || [],
            created_at: existingSbProfile.created_at || new Date().toISOString(),
          };
          const memIdx = this.users.findIndex((u) => u.email === normalizedEmail || u.id === profile.id);
          if (memIdx !== -1) {
            this.users[memIdx] = profile;
          } else {
            this.users.push(profile);
          }
          return profile;
        }
      } catch (err) {
        console.warn('[DB] Supabase getOrCreateProfile check error:', err);
      }
    }

    let existing = this.users.find((u) => u.email.toLowerCase() === normalizedEmail || (params.id && u.id === params.id));

    if (existing) {
      if (isDesignatedAdmin && existing.role !== 'admin') {
        existing.role = 'admin';
      }
      if (params.full_name && !existing.full_name) {
        existing.full_name = params.full_name;
      }
      if (params.id && isUUID(params.id)) {
        existing.id = params.id;
      }
      return existing;
    }

    const newProfileId = params.id && isUUID(params.id) ? params.id : randomUUID();

    const newProfile: UserProfile = {
      id: newProfileId,
      email: normalizedEmail,
      full_name: params.full_name || (isDesignatedAdmin ? 'Isaiah Denyefa' : normalizedEmail.split('@')[0]),
      phone: params.phone,
      role: assignedRole,
      saved_addresses: [],
      created_at: new Date().toISOString(),
    };

    this.users.push(newProfile);

    // Sync to Supabase profiles table if active
    if (supabase) {
      try {
        await supabase.from('profiles').upsert(
          {
            id: newProfile.id,
            email: newProfile.email,
            full_name: newProfile.full_name,
            role: newProfile.role,
            phone: newProfile.phone || null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' }
        );
      } catch (e) {
        console.warn('[DB] Profile upsert notice:', e);
      }
    }

    return newProfile;
  }

  public async deleteUser(id: string): Promise<boolean> {
    this.users = this.users.filter((u) => u.id !== id && u.email !== id);
    if (supabase) {
      try {
        if (isUUID(id)) {
          await supabase.from('profiles').delete().eq('id', id);
        } else {
          await supabase.from('profiles').delete().eq('email', id);
        }
      } catch (err) {
        console.warn('[DB] Supabase deleteUser error:', err);
      }
    }
    return true;
  }

  public async getCustomers(): Promise<Array<{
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
    const customerMap = new Map<string, {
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
    }>();

    let profilesList: any[] = this.users;
    let ordersList: any[] = this.orders;

    if (supabase) {
      try {
        const [{ data: pData }, { data: oData }] = await Promise.all([
          supabase.from('profiles').select('*'),
          supabase.from('orders').select('*'),
        ]);
        if (pData && pData.length > 0) {
          profilesList = pData;
        }
        if (oData && oData.length > 0) {
          ordersList = oData;
        }
      } catch (err) {
        console.warn('[DB] Supabase getCustomers fetch error:', err);
      }
    }

    // Add registered profiles
    for (const u of profilesList) {
      if (!u.email) continue;
      const normalizedEmail = u.email.toLowerCase().trim();
      const isDesignatedAdmin = normalizedEmail === 'isaiahdenyefa1@gmail.com';
      customerMap.set(normalizedEmail, {
        id: u.id,
        full_name: u.full_name || (isDesignatedAdmin ? 'Isaiah Denyefa' : normalizedEmail.split('@')[0]),
        email: u.email,
        phone: u.phone,
        role: isDesignatedAdmin ? 'admin' : (u.role || 'customer'),
        total_orders: 0,
        total_spent: 0,
        created_at: u.created_at || new Date().toISOString(),
        addresses_count: Array.isArray(u.saved_addresses) ? u.saved_addresses.length : 0,
      });
    }

    // Aggregate orders
    for (const ord of ordersList) {
      if (!ord.customer_email) continue;
      const email = ord.customer_email.toLowerCase().trim();
      const existing = customerMap.get(email);
      const isPaid = ord.payment_status === 'paid' || ord.status === 'paid' || ord.order_status === 'paid';
      const orderTotal = Number(ord.total_amount || ord.total || 0);

      if (existing) {
        existing.total_orders += 1;
        if (isPaid) {
          existing.total_spent += orderTotal;
        }
        if (!existing.last_order_at || new Date(ord.created_at) > new Date(existing.last_order_at)) {
          existing.last_order_at = ord.created_at;
        }
      } else {
        const isDesignatedAdmin = email === 'isaiahdenyefa1@gmail.com';
        customerMap.set(email, {
          id: ord.user_id || randomUUID(),
          full_name: ord.customer_name || (isDesignatedAdmin ? 'Isaiah Denyefa' : email.split('@')[0]),
          email: ord.customer_email,
          phone: ord.customer_phone,
          role: isDesignatedAdmin ? 'admin' : 'customer',
          total_orders: 1,
          total_spent: isPaid ? orderTotal : 0,
          last_order_at: ord.created_at,
          created_at: ord.created_at || new Date().toISOString(),
          addresses_count: 1,
        });
      }
    }

    return Array.from(customerMap.values());
  }

  // --- USER CART & ORDER-SESSION ISOLATION ---
  public userCarts = new Map<
    string,
    {
      items: CartItem[];
      promo_code?: string;
      applied_promo?: Promotion | null;
      updated_at: string;
    }
  >();

  public async getCart(userId: string): Promise<{
    items: CartItem[];
    promo_code?: string;
    applied_promo?: Promotion | null;
    updated_at: string;
  }> {
    const cleanId = userId?.trim();
    if (!cleanId) {
      return { items: [], promo_code: '', applied_promo: null, updated_at: new Date().toISOString() };
    }
    const cart = this.userCarts.get(cleanId);
    if (!cart) {
      return { items: [], promo_code: '', applied_promo: null, updated_at: new Date().toISOString() };
    }
    return cart;
  }

  public async saveCart(
    userId: string,
    cartData: { items: CartItem[]; promo_code?: string; applied_promo?: Promotion | null }
  ): Promise<{
    items: CartItem[];
    promo_code?: string;
    applied_promo?: Promotion | null;
    updated_at: string;
  }> {
    const cleanId = userId?.trim();
    if (!cleanId) {
      throw new Error('User ID is required to save cart session.');
    }
    const cartRecord = {
      items: Array.isArray(cartData.items) ? cartData.items : [],
      promo_code: cartData.promo_code || '',
      applied_promo: cartData.applied_promo || null,
      updated_at: new Date().toISOString(),
    };
    this.userCarts.set(cleanId, cartRecord);
    return cartRecord;
  }

  public async clearCart(userId: string): Promise<boolean> {
    const cleanId = userId?.trim();
    if (!cleanId) return false;
    this.userCarts.delete(cleanId);
    return true;
  }

  // --- OTP PERSISTENCE (Supabase email_otps table with strict production enforcement) ---
  public otps = new Map<string, any>();

  public async saveOtpRecord(record: any): Promise<void> {
    const isProd = process.env.NODE_ENV === 'production';
    const normalizedEmail = (record.email || '').toLowerCase().trim();
    if (!normalizedEmail) {
      throw new Error('Email is required for OTP record persistence');
    }

    if (isProd) {
      if (!supabase) {
        console.error('[Auth/DB Error] Supabase client is uninitialized in production.');
        throw new Error('Authentication database service is not configured');
      }

      const { error } = await supabase
        .from('email_otps')
        .upsert(
          {
            id: record.id,
            email: normalizedEmail,
            otp_hash: record.otp_hash,
            full_name: record.full_name || null,
            attempts: record.attempts || 0,
            is_used: Boolean(record.is_used),
            created_at: new Date(record.created_at).toISOString(),
            last_sent_at: new Date(record.last_sent_at || record.created_at).toISOString(),
            expires_at: new Date(record.expires_at).toISOString(),
          },
          { onConflict: 'email' }
        );

      if (error) {
        console.error('[Auth/DB Error] Production Supabase email_otps save failed:', error.message);
        throw new Error(`Authentication database persistence error: ${error.message}`);
      }
      return;
    }

    // Development / Local Testing Mode only (explicitly bypassed in production)
    this.otps.set(normalizedEmail, record);

    if (supabase) {
      try {
        const { error } = await supabase
          .from('email_otps')
          .upsert(
            {
              id: record.id,
              email: normalizedEmail,
              otp_hash: record.otp_hash,
              full_name: record.full_name || null,
              attempts: record.attempts || 0,
              is_used: Boolean(record.is_used),
              created_at: new Date(record.created_at).toISOString(),
              last_sent_at: new Date(record.last_sent_at || record.created_at).toISOString(),
              expires_at: new Date(record.expires_at).toISOString(),
            },
            { onConflict: 'email' }
          );
        if (error) {
          console.warn('[Auth/DB Dev Mode] Supabase email_otps sync notice in dev:', error.message);
        }
      } catch (err: any) {
        console.warn('[Auth/DB Dev Mode] Supabase unavailable in dev, using memory store:', err?.message);
      }
    }
  }

  public async getOtpRecord(email: string): Promise<any | null> {
    const isProd = process.env.NODE_ENV === 'production';
    const normalizedEmail = (email || '').toLowerCase().trim();
    if (!normalizedEmail) return null;

    if (isProd) {
      if (!supabase) {
        console.error('[Auth/DB Error] Supabase client is uninitialized in production.');
        throw new Error('Authentication database service is not configured');
      }

      const { data, error } = await supabase
        .from('email_otps')
        .select('*')
        .eq('email', normalizedEmail)
        .maybeSingle();

      if (error) {
        console.error('[Auth/DB Error] Production Supabase email_otps lookup failed:', error.message);
        throw new Error(`Authentication database lookup error: ${error.message}`);
      }

      if (!data) return null;

      return {
        id: data.id,
        email: data.email,
        otp_hash: data.otp_hash,
        full_name: data.full_name || undefined,
        attempts: data.attempts || 0,
        is_used: Boolean(data.is_used),
        created_at: new Date(data.created_at).getTime(),
        last_sent_at: new Date(data.last_sent_at || data.created_at).getTime(),
        expires_at: new Date(data.expires_at).getTime(),
      };
    }

    // Development / Local Testing Mode only (explicitly bypassed in production)
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from('email_otps')
          .select('*')
          .eq('email', normalizedEmail)
          .maybeSingle();

        if (!error && data) {
          const rec = {
            id: data.id,
            email: data.email,
            otp_hash: data.otp_hash,
            full_name: data.full_name || undefined,
            attempts: data.attempts || 0,
            is_used: Boolean(data.is_used),
            created_at: new Date(data.created_at).getTime(),
            last_sent_at: new Date(data.last_sent_at || data.created_at).getTime(),
            expires_at: new Date(data.expires_at).getTime(),
          };
          this.otps.set(normalizedEmail, rec);
          return rec;
        }
      } catch {
        // Fall back to memory store in dev
      }
    }

    return this.otps.get(normalizedEmail) || null;
  }

  public async updateOtpRecord(record: any): Promise<void> {
    const isProd = process.env.NODE_ENV === 'production';
    const normalizedEmail = (record.email || '').toLowerCase().trim();
    if (!normalizedEmail) return;

    if (isProd) {
      if (!supabase) {
        throw new Error('Authentication database service is not configured');
      }

      const { error } = await supabase
        .from('email_otps')
        .update({
          attempts: record.attempts,
          is_used: Boolean(record.is_used),
          last_sent_at: new Date(record.last_sent_at || Date.now()).toISOString(),
        })
        .eq('email', normalizedEmail);

      if (error) {
        console.error('[Auth/DB Error] Production Supabase email_otps update failed:', error.message);
        throw new Error(`Authentication database update error: ${error.message}`);
      }
      return;
    }

    // Development Mode
    this.otps.set(normalizedEmail, record);

    if (supabase) {
      try {
        await supabase
          .from('email_otps')
          .update({
            attempts: record.attempts,
            is_used: Boolean(record.is_used),
            last_sent_at: new Date(record.last_sent_at || Date.now()).toISOString(),
          })
          .eq('email', normalizedEmail);
      } catch {
        // In-memory fallback in dev
      }
    }
  }

  public async deleteOtpRecord(email: string): Promise<void> {
    const isProd = process.env.NODE_ENV === 'production';
    const normalizedEmail = (email || '').toLowerCase().trim();
    if (!normalizedEmail) return;

    if (isProd) {
      if (!supabase) {
        throw new Error('Authentication database service is not configured');
      }

      const { error } = await supabase.from('email_otps').delete().eq('email', normalizedEmail);
      if (error) {
        console.error('[Auth/DB Error] Production Supabase email_otps delete failed:', error.message);
        throw new Error(`Authentication database deletion error: ${error.message}`);
      }
      return;
    }

    // Development Mode
    this.otps.delete(normalizedEmail);

    if (supabase) {
      try {
        await supabase.from('email_otps').delete().eq('email', normalizedEmail);
      } catch {
        // In-memory fallback in dev
      }
    }
  }
}

export const db = new DatabaseStore();

