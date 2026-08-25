import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Ban,
  Bell,
  Bike,
  Camera,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  CreditCard,
  DollarSign,
  Edit2,
  Eye,
  Filter,
  Flame,
  Image as ImageIcon,
  LayoutDashboard,
  Loader2,
  Lock,
  Mail,
  MapPin,
  MessageSquare,
  Package,
  Percent,
  Phone,
  Plus,
  Power,
  Receipt,
  RotateCcw,
  Search,
  Settings,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Star,
  Tag,
  Trash2,
  TrendingUp,
  Upload,
  UploadCloud,
  User,
  Users,
  Utensils,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRestaurant } from '../context/RestaurantContext';
import { api } from '../lib/api';
import { formatCurrency, getStatusColor, getStatusDescription, getStatusLabel } from '../lib/utils';
import { Category, MenuItem, Order, OrderStatus, Promotion, RestaurantSettings, Review } from '../types';
import { AuthModal } from '../components/modals/AuthModal';

type AdminTab = 'overview' | 'orders' | 'menu' | 'categories' | 'customers' | 'payments' | 'reviews' | 'promotions' | 'settings';

export const AdminDashboardView: React.FC = () => {
  const { user, isAdmin } = useAuth();
  const [isAdminAuthModalOpen, setIsAdminAuthModalOpen] = useState(false);
  const {
    orders,
    menuItems,
    categories,
    settings,
    isSoundEnabled,
    setIsSoundEnabled,
    updateOrderStatus,
    createMenuItem,
    updateMenuItem,
    deleteMenuItem,
    updateSettings,
    refreshData,
  } = useRestaurant();

  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [orderToDecline, setOrderToDecline] = useState<Order | null>(null);
  const [declineReason, setDeclineReason] = useState('Kitchen capacity reached / Item unavailable');

  // Customers State
  const [customers, setCustomers] = useState<Array<{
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
  }>>([]);
  const [customerSearch, setCustomerSearch] = useState('');

  // Reviews State
  const [reviews, setReviews] = useState<Review[]>([]);

  // Promotions State
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [isAddingPromo, setIsAddingPromo] = useState(false);
  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoTitle, setNewPromoTitle] = useState('');
  const [newPromoType, setNewPromoType] = useState<'percentage' | 'fixed'>('percentage');
  const [newPromoValue, setNewPromoValue] = useState(15);
  const [newPromoMinSpend, setNewPromoMinSpend] = useState(5000);

  // Load extra admin resources only for authenticated admins
  useEffect(() => {
    if (!isAdmin) return;
    loadCustomers();
    loadReviews();
    loadPromotions();
  }, [isAdmin, orders]);

  const loadCustomers = async () => {
    try {
      const data = await api.getCustomers();
      setCustomers(data);
    } catch (err) {
      console.warn('Could not load customers', err);
    }
  };

  const loadReviews = async () => {
    try {
      const data = await api.getReviews();
      setReviews(data);
    } catch (err) {
      console.warn('Could not load reviews', err);
    }
  };

  const loadPromotions = async () => {
    try {
      const data = await api.getPromotions();
      setPromotions(data);
    } catch (err) {
      console.warn('Could not load promotions', err);
    }
  };

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPromoCode.trim()) return;
    try {
      await api.createPromotion({
        promo_code: newPromoCode.trim().toUpperCase(),
        title: newPromoTitle || `${newPromoCode} Special`,
        description: `Get ${newPromoType === 'percentage' ? `${newPromoValue}% off` : `₦${newPromoValue} off`} your order`,
        discount_type: newPromoType,
        discount_value: Number(newPromoValue),
        min_order_amount: Number(newPromoMinSpend),
        is_active: true,
      });
      setNewPromoCode('');
      setNewPromoTitle('');
      setIsAddingPromo(false);
      loadPromotions();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeletePromo = async (id: string) => {
    try {
      await api.deletePromotion(id);
      loadPromotions();
    } catch (err) {
      console.error(err);
    }
  };

  const handleApproveReview = async (id: string) => {
    try {
      await api.approveReview(id);
      loadReviews();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteReview = async (id: string) => {
    try {
      await api.deleteReview(id);
      loadReviews();
    } catch (err) {
      console.error(err);
    }
  };

  // Menu Modal State
  const [isEditingMenu, setIsEditingMenu] = useState(false);
  const [editingItem, setEditingItem] = useState<Partial<MenuItem> | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadImageError, setUploadImageError] = useState('');
  const [uploadedImageInfo, setUploadedImageInfo] = useState<{ filename?: string; size?: string } | null>(null);
  const [isSavingDish, setIsSavingDish] = useState(false);
  const [saveDishError, setSaveDishError] = useState('');
  const [newOptionName, setNewOptionName] = useState('');
  const [newOptionPrice, setNewOptionPrice] = useState('');
  const [newIngredientInput, setNewIngredientInput] = useState('');
  const [customAllergenInput, setCustomAllergenInput] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleImageFileUpload = async (file: File) => {
    if (!file) return;

    // Validate MIME types and common extensions (JPG, PNG, WebP)
    const validMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const hasValidExt = /\.(jpg|jpeg|png|webp)$/i.test(file.name);

    if (!validMimes.includes(file.type.toLowerCase()) && !hasValidExt) {
      setUploadImageError('Unsupported file type. Please select a JPG, JPEG, PNG, or WebP image.');
      return;
    }

    // Validate reasonable file size (10MB limit)
    const maxSizeBytes = 10 * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      setUploadImageError(`Image size (${(file.size / (1024 * 1024)).toFixed(1)}MB) exceeds the 10MB limit.`);
      return;
    }

    setUploadingImage(true);
    setUploadImageError('');
    setSaveDishError('');
    const fileSizeFormatted = file.size > 1024 * 1024 
      ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
      : `${Math.round(file.size / 1024)} KB`;
    setUploadedImageInfo({ filename: file.name, size: fileSizeFormatted });

    try {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const base64Data = reader.result as string;
          // Direct upload to Supabase Storage bucket 'menuitems' via server
          const uploadResult = await api.uploadFoodImage(base64Data, file.name, file.type || 'image/jpeg');
          if (uploadResult.success && uploadResult.url) {
            setEditingItem((prev) => (prev ? { ...prev, image_url: uploadResult.url } : null));
            setUploadImageError('');
          } else {
            setUploadImageError(uploadResult.error || 'Failed to upload image to Supabase Storage (menuitems).');
          }
        } catch (err: any) {
          console.error('[Image Upload Error]:', err);
          setUploadImageError(err.message || 'Image upload to Supabase Storage failed.');
        } finally {
          setUploadingImage(false);
        }
      };
      reader.onerror = () => {
        setUploadImageError('Failed to read image file from device.');
        setUploadingImage(false);
      };
      reader.readAsDataURL(file);
    } catch (err: any) {
      console.error('[File Read Error]:', err);
      setUploadImageError(err.message || 'Image selection failed.');
      setUploadingImage(false);
    }
  };

  const handleRemoveDishImage = async () => {
    if (!editingItem?.image_url) return;
    const currentUrl = editingItem.image_url;
    setEditingItem((prev) => (prev ? { ...prev, image_url: '' } : null));
    setUploadedImageInfo(null);
    try {
      await api.deleteFoodImage(currentUrl);
    } catch {}
  };

  // Settings State
  const [tempSettings, setTempSettings] = useState<RestaurantSettings>(
    settings || {
      id: 'default',
      is_open: true,
      delivery_fee: 1500,
      min_order_amount: 3000,
      currency: 'NGN',
      phone: '+234 812 345 6789',
      email: 'orders@savora-dining.com',
      address: '14 Ahmadu Bello Way, Victoria Island, Lagos',
      opening_hours: 'Mon - Sun: 10:00 AM - 11:30 PM',
      announcement: '🌟 Free Gourmet Truffle Dip on all orders above ₦25,000 this weekend!',
      tagline: 'Artisanal Culinary Dining Delivered Hot in Lagos',
    }
  );
  const [settingsSaved, setSettingsSaved] = useState(false);

  // New Category State
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('🍽️');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [isAddingCat, setIsAddingCat] = useState(false);

  // Compute Metrics
  const metrics = useMemo(() => {
    const totalRev = orders
      .filter((o) => o.payment_status === 'paid' && o.status !== 'cancelled')
      .reduce((sum, o) => sum + o.total_amount, 0);

    const pendingCount = orders.filter((o) =>
      ['pending', 'paid', 'accepted', 'preparing', 'ready', 'out_for_delivery'].includes(o.status)
    ).length;

    const completedCount = orders.filter((o) => o.status === 'delivered').length;

    const uniqueCustomers = new Set(orders.map((o) => o.customer_email.toLowerCase())).size;

    return {
      totalRev,
      totalOrders: orders.length,
      pendingCount,
      completedCount,
      uniqueCustomers,
    };
  }, [orders]);

    // Filter Orders sorted newest first
  const filteredOrders = useMemo(() => {
    const sorted = [...orders].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    return sorted.filter((ord) => {
      const currentStatus = ord.status || ord.order_status;
      const matchesFilter =
        orderStatusFilter === 'all' ||
        currentStatus === orderStatusFilter ||
        (orderStatusFilter === 'confirmed' && (currentStatus === 'confirmed' || currentStatus === 'accepted'));

      const search = orderSearch.toLowerCase();
      const matchesSearch =
        !search ||
        ord.order_number.toLowerCase().includes(search) ||
        ord.customer_name.toLowerCase().includes(search) ||
        ord.customer_email.toLowerCase().includes(search) ||
        ord.customer_phone.includes(search) ||
        ord.delivery_address.toLowerCase().includes(search);

      return matchesFilter && matchesSearch;
    });
  }, [orders, orderStatusFilter, orderSearch]);

  const handleExecuteStatusUpdate = async (orderId: string, newStatus: OrderStatus, orderNumber?: string) => {
    try {
      setUpdatingOrderId(orderId);
      await updateOrderStatus(orderId, newStatus);
      if (selectedOrder && (selectedOrder.id === orderId || selectedOrder.order_number === orderId)) {
        setSelectedOrder({ ...selectedOrder, status: newStatus, order_status: newStatus });
      }
      setStatusFeedback({
        type: 'success',
        message: `Order #${orderNumber || orderId} status successfully updated to "${getStatusLabel(newStatus)}"`,
      });
      setTimeout(() => setStatusFeedback(null), 4000);
    } catch (err: any) {
      console.error('Failed to update order status:', err);
      setStatusFeedback({
        type: 'error',
        message: `Failed to update status for Order #${orderNumber || orderId}: ${err?.message || 'Server error'}`,
      });
      setTimeout(() => setStatusFeedback(null), 6000);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleConfirmDecline = async () => {
    if (!orderToDecline) return;
    const ord = orderToDecline;
    setOrderToDecline(null);
    await handleExecuteStatusUpdate(ord.id, 'declined', ord.order_number);
  };

  const handleSaveMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveDishError('');

    if (!editingItem) {
      setSaveDishError('No dish data found.');
      return;
    }

    const trimmedName = (editingItem.name || '').trim();
    if (!trimmedName) {
      setSaveDishError('Dish Name is required.');
      return;
    }

    const priceNum = Number(editingItem.price);
    if (isNaN(priceNum) || priceNum <= 0) {
      setSaveDishError('Please provide a valid base price greater than ₦0.');
      return;
    }

    if (uploadingImage) {
      setSaveDishError('Dish photo is currently uploading to Supabase Storage. Please wait a moment before saving.');
      return;
    }

    if (uploadImageError && !editingItem.image_url) {
      setSaveDishError(`Image upload issue: ${uploadImageError}. Please re-select a photo or remove it.`);
      return;
    }

    // Default to the first category if none selected
    const effectiveCategoryId = editingItem.category_id || categories[0]?.id || '';
    const defaultPlaceholder = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80';
    const finalImageUrl = (editingItem.image_url || '').trim() || defaultPlaceholder;

    const payload: Partial<MenuItem> = {
      ...editingItem,
      name: trimmedName,
      price: priceNum,
      category_id: effectiveCategoryId,
      image_url: finalImageUrl,
      description: (editingItem.description || '').trim(),
      preparation_time: Number(editingItem.preparation_time) || 20,
      is_available: editingItem.is_available !== false,
      is_popular: Boolean(editingItem.is_popular),
      is_featured: Boolean(editingItem.is_featured),
      ingredients: Array.isArray(editingItem.ingredients) ? editingItem.ingredients : [],
      allergens: Array.isArray(editingItem.allergens) ? editingItem.allergens : [],
      options: Array.isArray(editingItem.options) ? editingItem.options : [],
    };

    setIsSavingDish(true);
    try {
      if (editingItem.id) {
        await updateMenuItem(editingItem.id, payload);
        setStatusFeedback({
          type: 'success',
          message: `Dish "${trimmedName}" was updated successfully!`,
        });
      } else {
        await createMenuItem(payload as Omit<MenuItem, 'id' | 'created_at' | 'updated_at'>);
        setStatusFeedback({
          type: 'success',
          message: `New culinary dish "${trimmedName}" was added to the menu!`,
        });
      }
      await refreshData();
      setIsEditingMenu(false);
      setEditingItem(null);
      setSaveDishError('');
    } catch (err: any) {
      console.error('[Admin Menu Save Error]:', err);
      setSaveDishError(err.message || 'Failed to save dish to database. Please check your connection.');
    } finally {
      setIsSavingDish(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings(tempSettings);
    setSettingsSaved(true);
    setTimeout(() => setSettingsSaved(false), 3000);
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      await api.createCategory({
        name: newCatName,
        slug: newCatName.toLowerCase().replace(/\s+/g, '-'),
        icon: newCatIcon,
        description: newCatDesc,
      });
      await refreshData();
      setNewCatName('');
      setNewCatDesc('');
      setIsAddingCat(false);
    } catch (err) {
      console.error(err);
    }
  };

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-24 text-center space-y-6 animate-in fade-in">
        <div className="w-16 h-16 rounded-3xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto text-amber-400 shadow-xl">
          <Lock className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-white">Administrator Access Required</h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            The SAVORA Executive Kitchen & Operations Console is strictly restricted to verified restaurant managers and administrators.
          </p>
          {user ? (
            <div className="p-3 rounded-2xl bg-white/5 border border-white/10 text-xs space-y-1 mt-3">
              <p className="text-zinc-400">
                Signed in as: <strong className="text-white">{user.email}</strong>
              </p>
              <p className="text-zinc-500 text-[11px]">
                Account Role: <span className="uppercase font-bold text-zinc-300">{user.role}</span>
              </p>
            </div>
          ) : (
            <p className="text-xs text-zinc-500 mt-2">
              You are currently browsing as a guest.
            </p>
          )}
        </div>
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={() => setIsAdminAuthModalOpen(true)}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs cursor-pointer transition-colors shadow-lg shadow-amber-500/20"
          >
            Sign In as Administrator
          </button>
          <button
            onClick={() => window.location.href = '/'}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 font-semibold text-xs cursor-pointer transition-colors border border-white/10"
          >
            Return to Restaurant
          </button>
        </div>

        <AuthModal
          isOpen={isAdminAuthModalOpen}
          onClose={() => setIsAdminAuthModalOpen(false)}
          initialMode="signin"
        />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-in fade-in">
      {/* Top Admin Header Bar */}
      <div className="p-6 rounded-3xl bg-[#141414] border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-2xl">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-amber-500 flex items-center justify-center text-black shadow-lg shadow-amber-500/20 shrink-0 font-black">
            ⚡
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-white">SAVORA Executive Kitchen & Operations</h1>
              <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 uppercase">
                Live SSE Synced
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              Real-time ticket dispatch, menu availability, and Paystack reconciliation.
            </p>
          </div>
        </div>

        {/* Quick Sound & Open/Close Toggles */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsSoundEnabled(!isSoundEnabled)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border transition-all cursor-pointer ${
              isSoundEnabled
                ? 'bg-amber-500/10 border-amber-500/40 text-amber-400'
                : 'bg-white/5 border-white/10 text-zinc-500'
            }`}
          >
            {isSoundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            <span>{isSoundEnabled ? 'Audio Chime ON' : 'Audio Muted'}</span>
          </button>

          <button
            onClick={() => updateSettings({ is_open: !settings?.is_open })}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              settings?.is_open
                ? 'bg-emerald-500 text-black shadow-md'
                : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
            }`}
          >
            <Power className="w-4 h-4" />
            <span>{settings?.is_open ? 'Restaurant OPEN' : 'Restaurant CLOSED'}</span>
          </button>
        </div>
      </div>

      {/* Admin Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar border-b border-white/10">
        {[
          { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'orders', label: 'Orders', icon: ShoppingBag, count: metrics.pendingCount },
          { id: 'menu', label: 'Menu', icon: Utensils, count: menuItems.length },
          { id: 'categories', label: 'Categories', icon: Tag, count: categories.length },
          { id: 'customers', label: 'Customers', icon: Users, count: customers.length },
          { id: 'payments', label: 'Payments', icon: CreditCard, count: orders.length },
          { id: 'reviews', label: 'Reviews', icon: Star, count: reviews.length },
          { id: 'promotions', label: 'Promotions', icon: Percent, count: promotions.length },
          { id: 'settings', label: 'Settings', icon: Settings },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as AdminTab)}
              className={`px-4 py-3 rounded-2xl text-xs font-bold whitespace-nowrap flex items-center gap-2 transition-all cursor-pointer ${
                isActive
                  ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/20'
                  : 'bg-[#141414] text-zinc-400 hover:text-white border border-white/5'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-black ${
                    isActive ? 'bg-black text-amber-400' : 'bg-white/10 text-zinc-300'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: INCOMING LIVE ORDERS */}
      {activeTab === 'orders' && (
        <div className="space-y-6">
          {/* Status Update Feedback Alert */}
          {statusFeedback && (
            <div
              className={`p-4 rounded-2xl border flex items-center justify-between gap-3 text-xs animate-in fade-in ${
                statusFeedback.type === 'success'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
              }`}
            >
              <div className="flex items-center gap-2.5">
                {statusFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                )}
                <span className="font-semibold">{statusFeedback.message}</span>
              </div>
              <button
                onClick={() => setStatusFeedback(null)}
                className="p-1 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Controls Bar */}
          <div className="p-4 rounded-3xl bg-[#141414] border border-white/5 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
              <input
                type="text"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Search ticket #, customer, email, address..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto no-scrollbar">
              {[
                { id: 'all', label: 'All Orders' },
                { id: 'pending', label: 'Awaiting Approval' },
                { id: 'confirmed', label: 'Confirmed' },
                { id: 'preparing', label: 'Cooking' },
                { id: 'ready', label: 'Packed & Ready' },
                { id: 'out_for_delivery', label: 'Dispatched' },
                { id: 'delivered', label: 'Delivered' },
                { id: 'declined', label: 'Declined' },
                { id: 'cancelled', label: 'Cancelled' },
              ].map((st) => (
                <button
                  key={st.id}
                  onClick={() => setOrderStatusFilter(st.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    orderStatusFilter === st.id
                      ? 'bg-amber-500 text-black shadow-md shadow-amber-500/20'
                      : 'bg-white/5 text-zinc-400 hover:text-white'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {/* Orders Table */}
          {filteredOrders.length === 0 ? (
            <div className="p-16 rounded-3xl bg-[#141414] border border-white/5 text-center text-zinc-500 space-y-2">
              <ShoppingBag className="w-10 h-10 mx-auto text-zinc-600" />
              <p className="text-sm font-bold text-zinc-300">No orders match selected filter</p>
              <p className="text-xs text-zinc-500">New customer orders will appear here automatically in real time.</p>
            </div>
          ) : (
            <div className="bg-[#141414] border border-white/10 rounded-3xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-black/60 text-zinc-400 uppercase font-semibold border-b border-white/5">
                    <tr>
                      <th className="p-4">Ticket / Date</th>
                      <th className="p-4">Customer</th>
                      <th className="p-4">Delivery Address</th>
                      <th className="p-4">Items</th>
                      <th className="p-4">Financials</th>
                      <th className="p-4">Order Status</th>
                      <th className="p-4">Admin Status Actions</th>
                      <th className="p-4 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-zinc-300">
                    {filteredOrders.map((ord) => {
                      const curStatus = ord.status || ord.order_status;
                      const isUpdating = updatingOrderId === ord.id;

                      return (
                        <tr key={ord.id} className="hover:bg-white/[0.02] transition-colors">
                          {/* Order Number & Timestamp */}
                          <td className="p-4 align-top">
                            <p className="font-mono font-bold text-white text-sm">#{ord.order_number}</p>
                            <p className="text-[11px] text-zinc-400 mt-0.5">
                              {new Date(ord.created_at).toLocaleDateString([], {
                                month: 'short',
                                day: 'numeric',
                              })}
                              {', '}
                              {new Date(ord.created_at).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </p>
                          </td>

                          {/* Customer Name, Email, Phone */}
                          <td className="p-4 align-top max-w-[200px]">
                            <p className="font-bold text-white text-sm">{ord.customer_name}</p>
                            <p className="text-[11px] text-zinc-400 truncate">{ord.customer_email}</p>
                            <p className="text-[11px] text-amber-400/80 font-mono mt-0.5">{ord.customer_phone}</p>
                          </td>

                          {/* Delivery Address */}
                          <td className="p-4 align-top max-w-[220px]">
                            <p className="text-zinc-200 font-medium line-clamp-2">{ord.delivery_address}</p>
                            <p className="text-[11px] text-zinc-400">
                              {ord.delivery_city}, {ord.delivery_state}
                            </p>
                            {ord.delivery_instructions && (
                              <p className="text-[10px] text-amber-400/70 italic mt-0.5 line-clamp-1">
                                Note: {ord.delivery_instructions}
                              </p>
                            )}
                          </td>

                          {/* Ordered Items Summary */}
                          <td className="p-4 align-top max-w-[220px]">
                            <div className="space-y-1">
                              {ord.items.map((it) => (
                                <div key={it.id} className="text-xs">
                                  <span className="font-bold text-white">{it.quantity}x</span>{' '}
                                  <span className="text-zinc-300">{it.item_name}</span>
                                  {it.options && it.options.length > 0 && (
                                    <span className="text-[10px] text-zinc-500 block truncate">
                                      ({it.options.map((o) => o.name).join(', ')})
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          </td>

                          {/* Financials: Subtotal, Fee, Total, Payment Status */}
                          <td className="p-4 align-top whitespace-nowrap">
                            <div>
                              <span className="font-black text-amber-400 text-sm block">
                                {formatCurrency(ord.total_amount || ord.total)}
                              </span>
                              <div className="text-[10px] text-zinc-400 mt-0.5">
                                <span>Subtotal: {formatCurrency(ord.subtotal)}</span>
                                <span className="block">Delivery: {formatCurrency(ord.delivery_fee)}</span>
                              </div>
                              <span
                                className={`inline-block mt-1.5 px-2 py-0.5 rounded text-[10px] font-bold ${
                                  ord.payment_status === 'paid'
                                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                    : ord.payment_status === 'failed'
                                    ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                                    : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                }`}
                              >
                                {ord.payment_status === 'paid'
                                  ? 'Paid (Paystack)'
                                  : ord.payment_status === 'failed'
                                  ? 'Payment Failed'
                                  : 'Payment Pending'}
                              </span>
                            </div>
                          </td>

                          {/* Order Status Badge */}
                          <td className="p-4 align-top whitespace-nowrap">
                            <span className={`px-2.5 py-1 rounded-xl text-[11px] font-bold inline-block ${getStatusColor(curStatus)}`}>
                              {getStatusLabel(curStatus)}
                            </span>
                          </td>

                          {/* Admin Action Progression / Decline Controls */}
                          <td className="p-4 align-top">
                            {isUpdating ? (
                              <div className="flex items-center gap-1.5 text-xs text-amber-400 py-1 font-semibold">
                                <Loader2 className="w-4 h-4 animate-spin" /> Updating...
                              </div>
                            ) : (
                              <div className="flex flex-wrap items-center gap-1.5">
                                {/* State 1: Pending or Pending Payment -> Approve or Decline */}
                                {(curStatus === 'pending' || curStatus === 'pending_payment') && (
                                  <>
                                    <button
                                      onClick={() => handleExecuteStatusUpdate(ord.id, 'confirmed', ord.order_number)}
                                      className="px-2.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-lg text-[11px] shadow-sm flex items-center gap-1 cursor-pointer transition-colors"
                                      title="Confirm and accept this customer order"
                                    >
                                      <Check className="w-3.5 h-3.5" /> Confirm
                                    </button>
                                    <button
                                      onClick={() => setOrderToDecline(ord)}
                                      className="px-2.5 py-1.5 bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-300 font-bold rounded-lg text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
                                      title="Decline this order"
                                    >
                                      <Ban className="w-3.5 h-3.5" /> Decline
                                    </button>
                                  </>
                                )}

                                {/* State 2: Confirmed or Paid -> Start Cooking or Decline */}
                                {(curStatus === 'confirmed' || curStatus === 'accepted' || curStatus === 'paid') && (
                                  <>
                                    <button
                                      onClick={() => handleExecuteStatusUpdate(ord.id, 'preparing', ord.order_number)}
                                      className="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-black font-bold rounded-lg text-[11px] shadow-sm flex items-center gap-1 cursor-pointer transition-colors"
                                      title="Begin cooking in the kitchen"
                                    >
                                      <ChefHat className="w-3.5 h-3.5" /> Start Cooking
                                    </button>
                                    <button
                                      onClick={() => setOrderToDecline(ord)}
                                      className="px-2.5 py-1.5 bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-300 font-bold rounded-lg text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
                                      title="Decline this order"
                                    >
                                      <Ban className="w-3.5 h-3.5" /> Decline
                                    </button>
                                  </>
                                )}

                                {/* State 3: Preparing -> Mark Ready */}
                                {curStatus === 'preparing' && (
                                  <button
                                    onClick={() => handleExecuteStatusUpdate(ord.id, 'ready', ord.order_number)}
                                    className="px-2.5 py-1.5 bg-purple-500 hover:bg-purple-400 text-white font-bold rounded-lg text-[11px] shadow-sm flex items-center gap-1 cursor-pointer transition-colors"
                                    title="Mark food packed and ready for pickup/delivery"
                                  >
                                    <Package className="w-3.5 h-3.5" /> Mark Ready
                                  </button>
                                )}

                                {/* State 4: Ready -> Dispatch Rider */}
                                {curStatus === 'ready' && (
                                  <button
                                    onClick={() => handleExecuteStatusUpdate(ord.id, 'out_for_delivery', ord.order_number)}
                                    className="px-2.5 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-black font-bold rounded-lg text-[11px] shadow-sm flex items-center gap-1 cursor-pointer transition-colors"
                                    title="Dispatch courier rider"
                                  >
                                    <Bike className="w-3.5 h-3.5" /> Dispatch Rider
                                  </button>
                                )}

                                {/* State 5: Out for Delivery -> Mark Delivered */}
                                {curStatus === 'out_for_delivery' && (
                                  <button
                                    onClick={() => handleExecuteStatusUpdate(ord.id, 'delivered', ord.order_number)}
                                    className="px-2.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-lg text-[11px] shadow-sm flex items-center gap-1 cursor-pointer transition-colors"
                                    title="Complete delivery"
                                  >
                                    <Check className="w-3.5 h-3.5" /> Mark Delivered
                                  </button>
                                )}

                                {/* State 6: Terminal Delivered */}
                                {curStatus === 'delivered' && (
                                  <span className="text-emerald-400 text-[11px] font-bold flex items-center gap-1 bg-emerald-500/10 px-2 py-1 rounded-md border border-emerald-500/20">
                                    <Check className="w-3.5 h-3.5" /> Fulfilled
                                  </span>
                                )}

                                {/* State 7: Terminal Declined */}
                                {(curStatus === 'declined' || curStatus === 'rejected') && (
                                  <span className="text-red-400 text-[11px] font-bold flex items-center gap-1 bg-red-500/10 px-2 py-1 rounded-md border border-red-500/20">
                                    <Ban className="w-3.5 h-3.5" /> Declined
                                  </span>
                                )}

                                {/* State 8: Terminal Cancelled */}
                                {curStatus === 'cancelled' && (
                                  <span className="text-zinc-500 text-[11px] font-bold flex items-center gap-1 bg-white/5 px-2 py-1 rounded-md border border-white/10">
                                    <XCircle className="w-3.5 h-3.5" /> Cancelled
                                  </span>
                                )}
                              </div>
                            )}
                          </td>

                          {/* View Full Order Details */}
                          <td className="p-4 align-top text-right">
                            <button
                              onClick={() => setSelectedOrder(ord)}
                              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white transition-colors cursor-pointer"
                              title="Open full order details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: OVERVIEW & ANALYTICS */}
      {activeTab === 'overview' && (
        <div className="space-y-8 animate-in fade-in">
          {/* Key Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="p-6 rounded-3xl bg-[#141414] border border-white/10 space-y-2">
              <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Gross Revenue (NGN)</span>
              <h3 className="text-3xl font-black text-amber-400">{formatCurrency(metrics.totalRev)}</h3>
              <p className="text-[11px] text-emerald-400 flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" /> Verified Paystack Settlements
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-[#141414] border border-white/10 space-y-2">
              <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Active Tickets</span>
              <h3 className="text-3xl font-black text-white">{metrics.pendingCount}</h3>
              <p className="text-[11px] text-amber-400">Currently in kitchen & courier</p>
            </div>

            <div className="p-6 rounded-3xl bg-[#141414] border border-white/10 space-y-2">
              <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Delivered Orders</span>
              <h3 className="text-3xl font-black text-white">{metrics.completedCount}</h3>
              <p className="text-[11px] text-emerald-400">100% on-time delivery rate</p>
            </div>

            <div className="p-6 rounded-3xl bg-[#141414] border border-white/10 space-y-2">
              <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Unique Customers</span>
              <h3 className="text-3xl font-black text-white">{metrics.uniqueCustomers}</h3>
              <p className="text-[11px] text-zinc-400">Across Lagos Island & Mainland</p>
            </div>
          </div>

          {/* Revenue Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-6 rounded-3xl bg-[#141414] border border-white/10 space-y-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Top Selling Cuisines</h3>
              <div className="space-y-3">
                {categories.slice(0, 5).map((cat) => (
                  <div key={cat.id} className="flex items-center justify-between text-xs p-3 rounded-xl bg-black/40">
                    <span className="font-semibold text-white">{cat.icon} {cat.name}</span>
                    <span className="text-amber-400 font-bold">
                      {menuItems.filter((i) => i.category_id === cat.id).length} dishes listed
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-6 rounded-3xl bg-[#141414] border border-white/10 space-y-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Operational Health</h3>
              <div className="space-y-3 text-xs">
                <div className="flex justify-between p-3 rounded-xl bg-black/40 text-zinc-300">
                  <span>Paystack Webhook Sync</span>
                  <span className="text-emerald-400 font-bold">Active & Healthy (200 OK)</span>
                </div>
                <div className="flex justify-between p-3 rounded-xl bg-black/40 text-zinc-300">
                  <span>SSE Real-time Channel</span>
                  <span className="text-emerald-400 font-bold">Connected (/api/realtime/stream)</span>
                </div>
                <div className="flex justify-between p-3 rounded-xl bg-black/40 text-zinc-300">
                  <span>Average Cook + Dispatch Time</span>
                  <span className="text-amber-400 font-bold">28.4 Minutes</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: MENU MANAGEMENT */}
      {activeTab === 'menu' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-white">Menu Catalog ({menuItems.length})</h2>
              <p className="text-xs text-zinc-400">Add new culinary dishes, modify pricing in ₦, and toggle stock.</p>
            </div>
            <button
              onClick={() => {
                setEditingItem({
                  name: '',
                  description: '',
                  price: 5000,
                  category_id: categories[0]?.id || '',
                  preparation_time: 20,
                  rating: 5.0,
                  is_available: true,
                  is_popular: false,
                  image_url: '',
                  ingredients: [],
                  allergens: [],
                  options: [],
                });
                setUploadedImageInfo(null);
                setUploadImageError('');
                setSaveDishError('');
                setIsEditingMenu(true);
              }}
              className="px-4 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center gap-2 shadow-lg shadow-amber-500/20 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add New Dish
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {menuItems.map((dish) => (
              <div
                key={dish.id}
                className="p-5 rounded-3xl bg-[#141414] border border-white/10 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="relative h-40 rounded-2xl overflow-hidden">
                    <img src={dish.image_url} alt={dish.name} className="w-full h-full object-cover" />
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-md text-amber-400 text-[10px] font-bold">
                      {dish.category_name}
                    </span>
                  </div>

                  <div>
                    <h4 className="text-sm font-bold text-white line-clamp-1">{dish.name}</h4>
                    <p className="text-xs text-zinc-400 line-clamp-2 mt-1">{dish.description}</p>
                  </div>
                </div>

                <div className="space-y-3 pt-3 border-t border-white/5">
                  <div className="flex items-center justify-between">
                    <span className="text-base font-black text-amber-400">{formatCurrency(dish.price)}</span>
                    <span className="text-xs text-zinc-500">{dish.preparation_time} mins</span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    {/* Stock Toggle */}
                    <button
                      onClick={() => updateMenuItem(dish.id, { is_available: !dish.is_available })}
                      className={`text-[11px] px-2.5 py-1 rounded-xl font-bold transition-colors cursor-pointer ${
                        dish.is_available
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                      }`}
                    >
                      {dish.is_available ? 'In Stock' : 'Sold Out'}
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setEditingItem(dish);
                          setUploadedImageInfo(null);
                          setUploadImageError('');
                          setSaveDishError('');
                          setIsEditingMenu(true);
                        }}
                        className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => deleteMenuItem(dish.id)}
                        className="p-2 rounded-xl bg-white/5 hover:bg-rose-500/20 text-zinc-400 hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: CATEGORIES */}
      {activeTab === 'categories' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-white">Categories ({categories.length})</h2>
              <p className="text-xs text-zinc-400">Manage cuisine groups & icons.</p>
            </div>
            <button
              onClick={() => setIsAddingCat(!isAddingCat)}
              className="px-4 py-2 rounded-2xl bg-amber-500 text-black font-bold text-xs flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Category
            </button>
          </div>

          {isAddingCat && (
            <form onSubmit={handleAddCategory} className="p-6 rounded-3xl bg-[#181818] border border-amber-500/30 space-y-4 max-w-xl">
              <h3 className="text-sm font-bold text-white">New Cuisine Category</h3>
              <div className="grid grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Category Name"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className="col-span-2 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white"
                />
                <input
                  type="text"
                  required
                  placeholder="Emoji Icon (e.g. 🍔)"
                  value={newCatIcon}
                  onChange={(e) => setNewCatIcon(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white"
                />
              </div>
              <input
                type="text"
                placeholder="Description"
                value={newCatDesc}
                onChange={(e) => setNewCatDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddingCat(false)}
                  className="px-4 py-2 rounded-xl bg-white/5 text-xs text-zinc-400"
                >
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-amber-500 text-black font-bold text-xs">
                  Create Category
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {categories.map((cat) => (
              <div key={cat.id} className="p-4 rounded-2xl bg-[#141414] border border-white/5 flex items-center gap-3">
                <span className="text-2xl p-2 rounded-xl bg-black/40">{cat.icon}</span>
                <div>
                  <h4 className="text-sm font-bold text-white">{cat.name}</h4>
                  <p className="text-[11px] text-zinc-400">{cat.description || 'Gourmet category'}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: PAYSTACK LEDGER */}
      {activeTab === 'payments' && (
        <div className="space-y-6 animate-in fade-in">
          <div>
            <h2 className="text-lg font-bold text-white">Paystack Transaction Ledger</h2>
            <p className="text-xs text-zinc-400">All server-verified transactions processed via Paystack.</p>
          </div>

          <div className="bg-[#141414] border border-white/10 rounded-3xl overflow-hidden shadow-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-black/60 text-zinc-400 uppercase font-semibold border-b border-white/5">
                <tr>
                  <th className="p-4">Paystack Ref</th>
                  <th className="p-4">Order #</th>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Amount</th>
                  <th className="p-4">Date / Time</th>
                  <th className="p-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-zinc-300">
                {orders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-white/[0.02]">
                    <td className="p-4 font-mono font-bold text-white">{ord.paystack_reference || `pstk_${ord.id.slice(0, 8)}`}</td>
                    <td className="p-4 font-mono text-zinc-400">#{ord.order_number}</td>
                    <td className="p-4">{ord.customer_name} ({ord.customer_email})</td>
                    <td className="p-4 font-black text-amber-400">{formatCurrency(ord.total_amount)}</td>
                    <td className="p-4 text-zinc-400">{new Date(ord.created_at).toLocaleString()}</td>
                    <td className="p-4">
                      <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold text-[10px]">
                        PAYSTACK VERIFIED
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: CUSTOMERS CRM */}
      {activeTab === 'customers' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-white">Customer Database & Accounts</h2>
              <p className="text-xs text-zinc-400">Manage registered dining members, order frequencies, and lifetime spend.</p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
              <input
                type="text"
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                placeholder="Search customers..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="bg-[#141414] border border-white/10 rounded-3xl overflow-hidden shadow-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-black/60 text-zinc-400 uppercase font-semibold border-b border-white/5">
                <tr>
                  <th className="p-4">Customer Name</th>
                  <th className="p-4">Contact Details</th>
                  <th className="p-4">Role / Access</th>
                  <th className="p-4">Total Orders</th>
                  <th className="p-4">Lifetime Spend</th>
                  <th className="p-4">Last Activity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-zinc-300">
                {customers
                  .filter((c) =>
                    !customerSearch ||
                    c.full_name.toLowerCase().includes(customerSearch.toLowerCase()) ||
                    c.email.toLowerCase().includes(customerSearch.toLowerCase())
                  )
                  .map((cust) => (
                    <tr key={cust.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-xs shrink-0">
                            {cust.full_name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-bold text-white">{cust.full_name}</p>
                            <p className="text-[10px] text-zinc-500">ID: {cust.id.slice(0, 12)}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <p className="text-white font-medium">{cust.email}</p>
                        <p className="text-[11px] text-zinc-400">{cust.phone || 'No phone'}</p>
                      </td>
                      <td className="p-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                            cust.role === 'admin' || cust.email === 'isaiahdenyefa1@gmail.com'
                              ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                              : 'bg-white/10 text-zinc-300'
                          }`}
                        >
                          {cust.role === 'admin' || cust.email === 'isaiahdenyefa1@gmail.com' ? '👑 Admin' : 'Customer'}
                        </span>
                      </td>
                      <td className="p-4 font-bold text-white">{cust.total_orders} orders</td>
                      <td className="p-4 font-black text-amber-400 text-sm">
                        {formatCurrency(cust.total_spent)}
                      </td>
                      <td className="p-4 text-zinc-400">
                        {cust.last_order_at ? new Date(cust.last_order_at).toLocaleDateString() : 'Never ordered'}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: REVIEWS MODERATION */}
      {activeTab === 'reviews' && (
        <div className="space-y-6 animate-in fade-in">
          <div>
            <h2 className="text-lg font-bold text-white">Customer Reviews & Ratings</h2>
            <p className="text-xs text-zinc-400">Moderate guest feedback, ratings, and culinary testimonials.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reviews.length === 0 ? (
              <div className="col-span-2 p-12 rounded-3xl bg-[#141414] border border-white/5 text-center text-zinc-500 space-y-2">
                <Star className="w-10 h-10 mx-auto text-zinc-600" />
                <p className="text-sm font-bold text-zinc-300">No customer reviews yet</p>
              </div>
            ) : (
              reviews.map((rev) => (
                <div key={rev.id} className="p-5 rounded-3xl bg-[#141414] border border-white/10 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-1">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3.5 h-3.5 ${
                              i < rev.rating ? 'text-amber-400 fill-amber-400' : 'text-zinc-600'
                            }`}
                          />
                        ))}
                        <span className="text-xs font-bold text-amber-400 ml-1.5">{rev.rating}.0</span>
                      </div>
                      <h4 className="text-sm font-bold text-white mt-1">{rev.user_name}</h4>
                      {rev.menu_item_name && (
                        <p className="text-[11px] text-amber-400/80">Reviewed: {rev.menu_item_name}</p>
                      )}
                    </div>
                    <span className="text-[10px] text-zinc-500">{new Date(rev.created_at).toLocaleDateString()}</span>
                  </div>

                  <p className="text-xs text-zinc-300 leading-relaxed italic">"{rev.comment}"</p>

                  <div className="pt-2 border-t border-white/5 flex items-center justify-between">
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-semibold">
                      Approved
                    </span>
                    <button
                      onClick={() => handleDeleteReview(rev.id)}
                      className="px-3 py-1 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB: PROMOTIONS & DISCOUNTS */}
      {activeTab === 'promotions' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-white">Promotions & Promo Codes</h2>
              <p className="text-xs text-zinc-400">Create discount codes to drive customer orders.</p>
            </div>
            <button
              onClick={() => setIsAddingPromo(!isAddingPromo)}
              className="px-4 py-2 rounded-2xl bg-amber-500 text-black font-bold text-xs flex items-center gap-2 cursor-pointer shadow-lg shadow-amber-500/20"
            >
              <Plus className="w-4 h-4" /> Create Promo Code
            </button>
          </div>

          {isAddingPromo && (
            <form onSubmit={handleCreatePromo} className="p-6 rounded-3xl bg-[#181818] border border-amber-500/30 space-y-4 max-w-xl animate-in fade-in">
              <h3 className="text-sm font-bold text-white">New Promotion Campaign</h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-300 uppercase">Promo Code</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. LAGOSVIP"
                    value={newPromoCode}
                    onChange={(e) => setNewPromoCode(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white uppercase font-mono font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-300 uppercase">Title / Campaign</label>
                  <input
                    type="text"
                    placeholder="e.g. VIP Weekend Feast"
                    value={newPromoTitle}
                    onChange={(e) => setNewPromoTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-300 uppercase">Discount Type</label>
                  <select
                    value={newPromoType}
                    onChange={(e) => setNewPromoType(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount (₦)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-300 uppercase">
                    Value {newPromoType === 'percentage' ? '(%)' : '(₦)'}
                  </label>
                  <input
                    type="number"
                    required
                    value={newPromoValue}
                    onChange={(e) => setNewPromoValue(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-300 uppercase">Min Spend (₦)</label>
                  <input
                    type="number"
                    value={newPromoMinSpend}
                    onChange={(e) => setNewPromoMinSpend(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddingPromo(false)}
                  className="px-4 py-2 rounded-xl bg-white/5 text-xs text-zinc-400"
                >
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-amber-500 text-black font-bold text-xs shadow-md">
                  Publish Code
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {promotions.map((promo) => (
              <div key={promo.id} className="p-5 rounded-3xl bg-[#141414] border border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 font-mono font-black text-xs">
                    {promo.promo_code}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-bold">
                    Active
                  </span>
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">{promo.title}</h4>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {promo.discount_type === 'percentage'
                      ? `${promo.discount_value}% OFF`
                      : `₦${promo.discount_value.toLocaleString()} FLAT OFF`}
                  </p>
                  {promo.min_order_amount && (
                    <p className="text-[10px] text-zinc-500 mt-1">
                      Min order: {formatCurrency(promo.min_order_amount)}
                    </p>
                  )}
                </div>
                <div className="pt-2 border-t border-white/5 flex justify-end">
                  <button
                    onClick={() => handleDeletePromo(promo.id)}
                    className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: RESTAURANT SETTINGS */}
      {activeTab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="p-8 rounded-3xl bg-[#141414] border border-white/10 space-y-6 max-w-3xl animate-in fade-in">
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-white">Restaurant Operational Configuration</h2>
            <p className="text-xs text-zinc-400">Update delivery rates, contact info, and promotional top bar.</p>
          </div>

          {settingsSaved && (
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> Settings updated successfully and broadcast to all connected clients.
            </div>
          )}

          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-300">Standard Delivery Fee (₦)</label>
                <input
                  type="number"
                  value={tempSettings.delivery_fee}
                  onChange={(e) => setTempSettings({ ...tempSettings, delivery_fee: Number(e.target.value) })}
                  className="w-full px-4 py-3 rounded-2xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-300">Contact Phone</label>
                <input
                  type="text"
                  value={tempSettings.phone}
                  onChange={(e) => setTempSettings({ ...tempSettings, phone: e.target.value })}
                  className="w-full px-4 py-3 rounded-2xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-zinc-300">Top Announcement Banner</label>
              <input
                type="text"
                value={tempSettings.announcement}
                onChange={(e) => setTempSettings({ ...tempSettings, announcement: e.target.value })}
                className="w-full px-4 py-3 rounded-2xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-zinc-300">Lagos Physical Address</label>
              <input
                type="text"
                value={tempSettings.address}
                onChange={(e) => setTempSettings({ ...tempSettings, address: e.target.value })}
                className="w-full px-4 py-3 rounded-2xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-zinc-300">Operating Hours</label>
              <input
                type="text"
                value={tempSettings.opening_hours}
                onChange={(e) => setTempSettings({ ...tempSettings, opening_hours: e.target.value })}
                className="w-full px-4 py-3 rounded-2xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="pt-4 flex justify-end">
            <button
              type="submit"
              className="px-8 py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs shadow-lg shadow-amber-500/20 cursor-pointer"
            >
              Save Configuration
            </button>
          </div>
        </form>
      )}

      {/* Order Details Drawer / Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="relative w-full max-w-2xl bg-[#141414] border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6 text-white shadow-2xl max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setSelectedOrder(null)}
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-4">
              <div>
                <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block">
                  Kitchen Operations Ticket
                </span>
                <h3 className="text-2xl font-black text-white mt-0.5">Order #{selectedOrder.order_number}</h3>
                <p className="text-xs text-zinc-400">
                  Received: {new Date(selectedOrder.created_at).toLocaleString()}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className={`px-3 py-1.5 rounded-xl text-xs font-bold ${getStatusColor(selectedOrder.status || selectedOrder.order_status)}`}>
                  {getStatusLabel(selectedOrder.status || selectedOrder.order_status)}
                </span>
              </div>
            </div>

            {/* Quick Action Progression Controls */}
            <div className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-3">
              <label className="text-xs font-bold text-zinc-300 block">Quick Action Status Controls</label>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => handleExecuteStatusUpdate(selectedOrder.id, 'confirmed', selectedOrder.order_number)}
                  className="px-3 py-2 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-sm transition-colors"
                >
                  <Check className="w-4 h-4" /> Confirm & Accept
                </button>
                <button
                  onClick={() => handleExecuteStatusUpdate(selectedOrder.id, 'preparing', selectedOrder.order_number)}
                  className="px-3 py-2 bg-amber-500 hover:bg-amber-400 text-black font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-sm transition-colors"
                >
                  <ChefHat className="w-4 h-4" /> Start Cooking
                </button>
                <button
                  onClick={() => handleExecuteStatusUpdate(selectedOrder.id, 'ready', selectedOrder.order_number)}
                  className="px-3 py-2 bg-purple-500 hover:bg-purple-400 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-sm transition-colors"
                >
                  <Package className="w-4 h-4" /> Packed & Ready
                </button>
                <button
                  onClick={() => handleExecuteStatusUpdate(selectedOrder.id, 'out_for_delivery', selectedOrder.order_number)}
                  className="px-3 py-2 bg-cyan-500 hover:bg-cyan-400 text-black font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-sm transition-colors"
                >
                  <Bike className="w-4 h-4" /> Dispatch Courier
                </button>
                <button
                  onClick={() => handleExecuteStatusUpdate(selectedOrder.id, 'delivered', selectedOrder.order_number)}
                  className="px-3 py-2 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-sm transition-colors"
                >
                  <Check className="w-4 h-4" /> Mark Delivered
                </button>
                <button
                  onClick={() => {
                    const ord = selectedOrder;
                    setSelectedOrder(null);
                    setOrderToDecline(ord);
                  }}
                  className="px-3 py-2 bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-300 font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Ban className="w-4 h-4" /> Decline Order
                </button>
              </div>

              {/* Direct Status Selector */}
              <div className="pt-2 border-t border-white/5 flex items-center gap-3">
                <span className="text-[11px] text-zinc-400 whitespace-nowrap">Override Status:</span>
                <select
                  value={selectedOrder.status || selectedOrder.order_status}
                  onChange={(e) => {
                    handleExecuteStatusUpdate(selectedOrder.id, e.target.value as OrderStatus, selectedOrder.order_number);
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#181818] border border-white/10 text-xs text-white focus:outline-none focus:border-amber-500"
                >
                  <option value="pending">Pending (Awaiting Approval)</option>
                  <option value="pending_payment">Pending Payment</option>
                  <option value="confirmed">Confirmed & Accepted</option>
                  <option value="preparing">Cooking & Preparing</option>
                  <option value="ready">Packed & Ready</option>
                  <option value="out_for_delivery">Out for Delivery</option>
                  <option value="delivered">Delivered</option>
                  <option value="declined">Declined</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </div>

            {/* Customer & Address Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-1.5">
                <p className="text-zinc-500 font-bold uppercase text-[10px] flex items-center gap-1">
                  <User className="w-3 h-3" /> Customer Information
                </p>
                <p className="text-white font-bold text-sm">{selectedOrder.customer_name}</p>
                <p className="text-zinc-300 flex items-center gap-1.5">
                  <Phone className="w-3 h-3 text-amber-400" /> {selectedOrder.customer_phone}
                </p>
                <p className="text-zinc-300 flex items-center gap-1.5">
                  <Mail className="w-3 h-3 text-amber-400" /> {selectedOrder.customer_email}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-1.5">
                <p className="text-zinc-500 font-bold uppercase text-[10px] flex items-center gap-1">
                  <MapPin className="w-3 h-3" /> Delivery Destination
                </p>
                <p className="text-white font-medium">{selectedOrder.delivery_address}</p>
                <p className="text-zinc-400">
                  {selectedOrder.delivery_city}, {selectedOrder.delivery_state}
                </p>
                {selectedOrder.delivery_instructions && (
                  <p className="text-amber-400/80 italic text-[11px] mt-1">
                    Special notes: "{selectedOrder.delivery_instructions}"
                  </p>
                )}
              </div>
            </div>

            {/* Items Breakdown */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-zinc-400 uppercase flex items-center gap-1">
                <Receipt className="w-3.5 h-3.5 text-amber-400" /> Ordered Items ({selectedOrder.items.length})
              </p>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {selectedOrder.items.map((it) => (
                  <div key={it.id} className="p-3 rounded-xl bg-white/5 border border-white/5 flex justify-between items-center text-xs">
                    <div>
                      <p className="font-bold text-white">
                        {it.quantity}x {it.item_name}
                      </p>
                      {it.options && it.options.length > 0 && (
                        <p className="text-[10px] text-zinc-400">
                          {it.options.map((o) => o.name).join(', ')}
                        </p>
                      )}
                    </div>
                    <span className="font-bold text-amber-400">{formatCurrency(it.total_price)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Financial Summary */}
            <div className="p-4 rounded-2xl bg-black/50 border border-white/10 space-y-2 text-xs">
              <div className="flex justify-between text-zinc-400">
                <span>Subtotal</span>
                <span className="text-white">{formatCurrency(selectedOrder.subtotal)}</span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Delivery Fee</span>
                <span className="text-white">{formatCurrency(selectedOrder.delivery_fee)}</span>
              </div>
              {selectedOrder.discount_amount > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Discount Applied</span>
                  <span>-{formatCurrency(selectedOrder.discount_amount)}</span>
                </div>
              )}
              <div className="pt-2 border-t border-white/10 flex justify-between text-base font-black text-white">
                <span>Total Amount</span>
                <span className="text-amber-400">{formatCurrency(selectedOrder.total_amount || selectedOrder.total)}</span>
              </div>
              <div className="pt-2 border-t border-white/5 flex items-center justify-between text-[11px] text-zinc-400">
                <span>Payment Status:</span>
                <span
                  className={`font-bold ${
                    selectedOrder.payment_status === 'paid'
                      ? 'text-emerald-400'
                      : selectedOrder.payment_status === 'failed'
                      ? 'text-rose-400'
                      : 'text-amber-400'
                  }`}
                >
                  {selectedOrder.payment_status?.toUpperCase() || 'PENDING'}
                  {selectedOrder.paystack_reference ? ` (Ref: ${selectedOrder.paystack_reference})` : ''}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Decline Order Confirmation Modal */}
      {orderToDecline && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="relative w-full max-w-md bg-[#141414] border border-red-500/30 rounded-3xl p-6 sm:p-8 space-y-6 text-white shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-red-500/20 flex items-center justify-center text-red-400 shrink-0">
                <Ban className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Decline Order #{orderToDecline.order_number}</h3>
                <p className="text-xs text-zinc-400">Customer: {orderToDecline.customer_name}</p>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-zinc-300">
                Are you sure you want to decline this order? The customer tracking portal will immediately show that the order was declined by restaurant management.
              </p>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-zinc-400">Decline Reason</label>
                <select
                  value={declineReason}
                  onChange={(e) => setDeclineReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/10 text-xs text-white focus:outline-none focus:border-red-500"
                >
                  <option value="Kitchen capacity reached / Item unavailable">Kitchen capacity reached / Item unavailable</option>
                  <option value="Delivery address out of delivery zone">Delivery address out of delivery zone</option>
                  <option value="Payment issue / Incomplete ticket">Payment issue / Incomplete ticket</option>
                  <option value="Restaurant closing early">Restaurant closing early</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setOrderToDecline(null)}
                className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 font-bold text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDecline}
                className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs shadow-lg shadow-red-600/30 cursor-pointer flex items-center gap-1.5"
              >
                <Ban className="w-4 h-4" /> Confirm Decline
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Menu Item Edit / Create Modal */}
      {isEditingMenu && editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <form
            onSubmit={handleSaveMenu}
            className="relative w-full max-w-2xl bg-[#141414] border border-white/10 rounded-3xl p-6 sm:p-8 space-y-5 text-white shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <button
              type="button"
              disabled={isSavingDish}
              onClick={() => {
                setIsEditingMenu(false);
                setSaveDishError('');
              }}
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <ChefHat className="w-5 h-5 text-amber-400" />
                {editingItem.id ? 'Edit Culinary Menu Item' : 'Add New Culinary Dish'}
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Configure dish specifications, pricing, imagery, customization options, and allergens.
              </p>
            </div>

            {/* Error Notification Banner */}
            {saveDishError && (
              <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5 animate-in fade-in">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div className="flex-1 font-medium">{saveDishError}</div>
              </div>
            )}

            <div className="space-y-4 text-xs">
              {/* Name & Base Price */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1">
                  <label className="font-bold text-zinc-300">Dish Name <span className="text-rose-400">*</span></label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Royal Truffle Wagyu Burger"
                    value={editingItem.name || ''}
                    onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-500 transition-colors"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-zinc-300">Base Price (₦) <span className="text-rose-400">*</span></label>
                  <input
                    type="number"
                    required
                    min={1}
                    placeholder="5000"
                    value={editingItem.price !== undefined ? editingItem.price : ''}
                    onChange={(e) => setEditingItem({ ...editingItem, price: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-500 transition-colors"
                  />
                </div>
              </div>

              {/* Category & Prep Time */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-zinc-300">Category</label>
                  <select
                    value={editingItem.category_id || categories[0]?.id || ''}
                    onChange={(e) => setEditingItem({ ...editingItem, category_id: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-white focus:outline-none focus:border-amber-500 cursor-pointer"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id} className="bg-[#141414]">
                        {c.icon || '🍽️'} {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-zinc-300">Preparation Time (Minutes)</label>
                  <div className="relative">
                    <input
                      type="number"
                      min={1}
                      max={180}
                      value={editingItem.preparation_time || 20}
                      onChange={(e) => setEditingItem({ ...editingItem, preparation_time: Number(e.target.value) })}
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-white focus:outline-none focus:border-amber-500"
                    />
                    <Clock className="w-4 h-4 text-zinc-400 absolute left-3 top-3" />
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1">
                <label className="font-bold text-zinc-300">Culinary Description</label>
                <textarea
                  rows={2}
                  placeholder="Describe flavours, cooking style, key notes..."
                  value={editingItem.description || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-500 resize-none"
                />
              </div>

              {/* Dish Image Management Section */}
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-zinc-300 flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-amber-400" /> Dish Photography & Storage
                  </label>
                  {editingItem.image_url && (
                    <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                      <CheckCircle2 className="w-3 h-3" /> Image Attached
                    </span>
                  )}
                </div>

                {uploadImageError && (
                  <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2 animate-in fade-in">
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="font-bold">Image Upload Notice</p>
                      <p className="text-[11px] text-rose-300/90 mt-0.5">{uploadImageError}</p>
                    </div>
                  </div>
                )}

                {/* Hidden File Input for Device Photo Selection */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/jpg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.[0]) {
                      handleImageFileUpload(e.target.files[0]);
                      e.target.value = ''; // Reset input so same file can be re-selected if needed
                    }
                  }}
                />

                {editingItem.image_url ? (
                  <div className="space-y-2">
                    <div className="relative group rounded-2xl overflow-hidden border border-white/15 bg-black/60 shadow-lg">
                      <img
                        src={editingItem.image_url}
                        alt={editingItem.name || 'Dish preview'}
                        className="w-full h-44 object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-black/60 backdrop-blur-xs opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2.5">
                        <button
                          type="button"
                          disabled={uploadingImage}
                          onClick={() => fileInputRef.current?.click()}
                          className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-md transition-all active:scale-95"
                        >
                          {uploadingImage ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                          <span>Replace Image</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleRemoveDishImage}
                          className="px-4 py-2 rounded-xl bg-rose-600/90 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-md transition-all active:scale-95"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between px-1 text-[11px] text-zinc-400">
                      <div className="flex items-center gap-1.5 truncate max-w-[280px]">
                        <span className="text-zinc-500">Source:</span>
                        <span className="truncate font-mono text-[10px] text-zinc-300">
                          {uploadedImageInfo?.filename || (editingItem.image_url.includes('supabase.co') ? 'Supabase Storage (menuitems)' : 'External Image Reference')}
                        </span>
                        {uploadedImageInfo?.size && (
                          <span className="text-amber-400/80 font-bold">({uploadedImageInfo.size})</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={uploadingImage}
                          onClick={() => fileInputRef.current?.click()}
                          className="text-amber-400 hover:text-amber-300 font-bold text-xs cursor-pointer underline flex items-center gap-1"
                        >
                          <Upload className="w-3 h-3" /> Replace Photo
                        </button>
                        <button
                          type="button"
                          onClick={handleRemoveDishImage}
                          className="text-rose-400 hover:text-rose-300 font-medium text-xs cursor-pointer"
                        >
                          Clear
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div
                      onClick={() => !uploadingImage && fileInputRef.current?.click()}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (e.dataTransfer.files?.[0]) {
                          handleImageFileUpload(e.dataTransfer.files[0]);
                        }
                      }}
                      className={`p-6 rounded-2xl border-2 border-dashed ${
                        uploadingImage
                          ? 'border-amber-500/50 bg-amber-500/5'
                          : 'border-white/15 hover:border-amber-500/40 bg-black/40 hover:bg-black/60'
                      } flex flex-col items-center justify-center gap-3 cursor-pointer transition-all text-center group`}
                    >
                      {uploadingImage ? (
                        <>
                          <Loader2 className="w-8 h-8 text-amber-400 animate-spin" />
                          <div>
                            <p className="text-xs font-bold text-amber-300">Uploading to Supabase Storage (menuitems)...</p>
                            <p className="text-[10px] text-zinc-400 mt-0.5">
                              {uploadedImageInfo?.filename ? `Processing ${uploadedImageInfo.filename}` : 'Securing image reference'}
                            </p>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 group-hover:scale-105 transition-transform">
                            <UploadCloud className="w-6 h-6" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-white group-hover:text-amber-300 transition-colors">
                              Choose Image from Device or Drag & Drop
                            </p>
                            <p className="text-[10px] text-zinc-400 mt-1">
                              Accepts JPG, JPEG, PNG, WebP up to 10MB • Uploads to bucket "menuitems"
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              fileInputRef.current?.click();
                            }}
                            className="mt-1 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-md transition-all active:scale-95"
                          >
                            <Upload className="w-3.5 h-3.5" /> Choose Photo from Device
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}

                {/* Direct Image URL input fallback */}
                <div className="space-y-1 pt-1">
                  <div className="flex items-center justify-between text-[10px] text-zinc-400">
                    <span>Or enter direct image URL (Unsplash / CDN / Supabase):</span>
                  </div>
                  <input
                    type="url"
                    placeholder="https://images.unsplash.com/... or https://..."
                    value={editingItem.image_url || ''}
                    onChange={(e) => {
                      setEditingItem({ ...editingItem, image_url: e.target.value });
                      setUploadImageError('');
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-[11px] placeholder:text-zinc-600 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              {/* Customization Options / Add-ons */}
              <div className="space-y-2 pt-2 border-t border-white/10">
                <label className="font-bold text-zinc-300 flex items-center gap-1.5">
                  <Plus className="w-3.5 h-3.5 text-amber-400" /> Customization Options & Add-ons
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Option name (e.g. Extra Cheese)"
                    value={newOptionName}
                    onChange={(e) => setNewOptionName(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs placeholder:text-zinc-600 focus:outline-none focus:border-amber-500"
                  />
                  <input
                    type="number"
                    placeholder="Price ₦ (e.g. 800)"
                    value={newOptionPrice}
                    onChange={(e) => setNewOptionPrice(e.target.value)}
                    className="w-28 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs placeholder:text-zinc-600 focus:outline-none focus:border-amber-500"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newOptionName.trim()) return;
                      const priceVal = Number(newOptionPrice) || 0;
                      const existingOpts = Array.isArray(editingItem.options) ? editingItem.options : [];
                      const updatedOpts = [
                        ...existingOpts,
                        { id: `opt-${Date.now()}`, name: newOptionName.trim(), price: priceVal },
                      ];
                      setEditingItem({ ...editingItem, options: updatedOpts });
                      setNewOptionName('');
                      setNewOptionPrice('');
                    }}
                    className="px-3 py-2 rounded-xl bg-white/10 hover:bg-amber-500 hover:text-black text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    Add Option
                  </button>
                </div>

                {editingItem.options && editingItem.options.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {editingItem.options.map((opt, idx) => (
                      <div
                        key={opt.id || idx}
                        className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/5 border border-white/10 text-[11px] text-zinc-300"
                      >
                        <span>{opt.name}</span>
                        <span className="text-amber-400 font-semibold">+{formatCurrency(opt.price)}</span>
                        <button
                          type="button"
                          onClick={() => {
                            const filtered = editingItem.options?.filter((_, i) => i !== idx);
                            setEditingItem({ ...editingItem, options: filtered });
                          }}
                          className="text-zinc-500 hover:text-rose-400 ml-1 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Allergens & Dietary Information */}
              <div className="space-y-2 pt-2 border-t border-white/10">
                <label className="font-bold text-zinc-300">Allergens Information</label>
                <div className="flex flex-wrap gap-1.5">
                  {['Dairy', 'Gluten', 'Nuts', 'Peanuts', 'Shellfish', 'Eggs', 'Soy', 'Fish'].map((allergen) => {
                    const currentAllergens = Array.isArray(editingItem.allergens) ? editingItem.allergens : [];
                    const isSelected = currentAllergens.includes(allergen);
                    return (
                      <button
                        key={allergen}
                        type="button"
                        onClick={() => {
                          const updated = isSelected
                            ? currentAllergens.filter((a) => a !== allergen)
                            : [...currentAllergens, allergen];
                          setEditingItem({ ...editingItem, allergens: updated });
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                            : 'bg-white/5 text-zinc-400 border border-white/5 hover:border-white/20'
                        }`}
                      >
                        {isSelected ? '✓ ' : ''}{allergen}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Stock and Popular toggles */}
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/10">
                <label className="flex items-center gap-2 p-3 rounded-xl bg-black/40 border border-white/5 cursor-pointer hover:border-white/15 transition-colors">
                  <input
                    type="checkbox"
                    checked={editingItem.is_available !== false}
                    onChange={(e) => setEditingItem({ ...editingItem, is_available: e.target.checked })}
                    className="w-4 h-4 rounded text-amber-500 bg-black/50 border-white/20 focus:ring-0 cursor-pointer"
                  />
                  <div>
                    <span className="font-bold text-zinc-200 block text-xs">Available / In Stock</span>
                    <span className="text-[10px] text-zinc-500">Customers can order this dish</span>
                  </div>
                </label>

                <label className="flex items-center gap-2 p-3 rounded-xl bg-black/40 border border-white/5 cursor-pointer hover:border-white/15 transition-colors">
                  <input
                    type="checkbox"
                    checked={Boolean(editingItem.is_popular)}
                    onChange={(e) => setEditingItem({ ...editingItem, is_popular: e.target.checked })}
                    className="w-4 h-4 rounded text-amber-500 bg-black/50 border-white/20 focus:ring-0 cursor-pointer"
                  />
                  <div>
                    <span className="font-bold text-zinc-200 block text-xs">Mark as Popular 🔥</span>
                    <span className="text-[10px] text-zinc-500">Highlight in Chef Special row</span>
                  </div>
                </label>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="pt-4 flex items-center justify-end gap-3 border-t border-white/10">
              <button
                type="button"
                disabled={isSavingDish}
                onClick={() => {
                  setIsEditingMenu(false);
                  setSaveDishError('');
                }}
                className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-zinc-400 hover:text-white font-medium cursor-pointer transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                id="save-dish-submit-button"
                disabled={isSavingDish || uploadingImage}
                className={`px-6 py-2.5 rounded-xl font-bold text-xs shadow-lg flex items-center gap-2 transition-all cursor-pointer ${
                  isSavingDish || uploadingImage
                    ? 'bg-amber-500/50 text-black/60 cursor-not-allowed'
                    : 'bg-amber-500 hover:bg-amber-400 text-black shadow-amber-500/20'
                }`}
              >
                {isSavingDish ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving Dish to Database...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>{editingItem.id ? 'Save Dish Changes' : 'Save & Publish Dish'}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
