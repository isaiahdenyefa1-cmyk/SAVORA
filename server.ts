import express, { NextFunction, Request, Response } from 'express';
import path from 'path';
import cookieParser from 'cookie-parser';
import { createServer as createViteServer } from 'vite';
import { db } from './server/db';
import {
  createAndStoreOtp,
  getSessionUser,
  revokeSession,
  verifyOtpAndCreateSession,
  SESSION_DURATION_MS,
} from './server/auth';
import { handleInitializePayment, handlePaystackWebhook, handleVerifyPayment } from './server/paystack';
import { deleteFoodImage, uploadFoodImage } from './server/storage';
import { UserProfile } from './src/types';

// Extend Express Request to hold authenticated user
declare global {
  namespace Express {
    interface Request {
      user?: UserProfile;
    }
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // CORS & Preflight Handling Middleware for browser environments & iframes
  app.use((req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin;
    if (origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
    } else {
      res.setHeader('Access-Control-Allow-Origin', '*');
    }
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS, HEAD');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Origin, X-Requested-With, Content-Type, Accept, Authorization, x-session-token, x-user-id, x-user-email'
    );
    if (req.method === 'OPTIONS') {
      return res.status(204).end();
    }
    next();
  });

  // JSON Body Parser with high limit for base64 image uploads
  app.use(express.json({ limit: '20mb' }));
  app.use(express.urlencoded({ extended: true, limit: '20mb' }));
  app.use(cookieParser());

  // Authorization Middleware: Extracts session token from Cookie or Bearer Header
  const getAuthenticatedUser = async (req: Request): Promise<UserProfile | null> => {
    // 1. Try HTTP-only session cookie
    const cookieToken = req.cookies?.['savora_session_token'];
    // 2. Try Authorization: Bearer <token>
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.substring(7).trim() : null;
    // 3. Try custom session token header
    const customHeaderToken = (req.headers['x-session-token'] as string)?.trim();

    const token = cookieToken || bearerToken || customHeaderToken;

    if (token) {
      const sessionUser = await getSessionUser(token);
      if (sessionUser) return sessionUser;
    }

    return null;
  };

  // Attach authenticated user to request if present
  app.use(async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const user = await getAuthenticatedUser(req);
      if (user) {
        req.user = user;
      }
    } catch {
      // Continue
    }
    next();
  });

  const requireAuth = (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'Unauthorized: Authentication required to access this resource. Please sign in with your email verification code.',
      });
    }
    next();
  };

  const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'Unauthorized: Administrator authentication required.',
      });
    }
    const isExecutive = req.user.email?.toLowerCase().trim() === 'isaiahdenyefa1@gmail.com';
    if (req.user.role !== 'admin' && !isExecutive) {
      return res.status(403).json({
        error: 'Access Denied: Administrator credentials required for this operation.',
      });
    }
    next();
  };

  // --- HEALTH CHECK ---
  app.get('/api/health', (req: Request, res: Response) => {
    res.json({ status: 'ok', restaurant: 'SAVORA', timestamp: new Date().toISOString() });
  });

  // =========================================================================
  // 1. SERVER-SIDE EMAIL OTP AUTHENTICATION & SESSION ROUTES
  // =========================================================================

  /**
   * Request Email OTP
   * Generates single-use 6-digit numeric OTP, hashes it, applies rate limits, and sends email
   */
  app.post('/api/auth/send-otp', async (req: Request, res: Response) => {
    try {
      const { email, full_name } = req.body;
      if (!email) {
        return res.status(400).json({ error: 'Email address is required.' });
      }

      const result = await createAndStoreOtp(email, full_name);
      if (!result.success) {
        if (result.retryAfter) {
          return res.status(429).json({ error: result.error, retryAfter: result.retryAfter });
        }
        const statusCode = result.error?.includes('unavailable') ? 503 : 400;
        return res.status(statusCode).json({ error: result.error || 'Failed to send verification code.' });
      }

      // Security: never return raw OTP to client
      res.json({
        success: true,
        message: 'Verification code sent to your email. Please check your inbox.',
      });
    } catch (err: any) {
      console.error('[Auth API] Send OTP error:', err);
      res.status(500).json({ error: 'Failed to send verification code. Please try again later.' });
    }
  });

  /**
   * Resend Email OTP (with cooldown check)
   */
  app.post('/api/auth/resend-otp', async (req: Request, res: Response) => {
    try {
      const { email } = req.body;
      if (!email) {
        return res.status(400).json({ error: 'Email address is required.' });
      }

      const result = await createAndStoreOtp(email);
      if (!result.success) {
        if (result.retryAfter) {
          return res.status(429).json({ error: result.error, retryAfter: result.retryAfter });
        }
        const statusCode = result.error?.includes('unavailable') ? 503 : 400;
        return res.status(statusCode).json({ error: result.error || 'Failed to resend verification code.' });
      }

      res.json({
        success: true,
        message: 'A fresh verification code has been sent to your email.',
      });
    } catch (err: any) {
      console.error('[Auth API] Resend OTP error:', err);
      res.status(500).json({ error: 'Failed to resend verification code. Please try again.' });
    }
  });

  /**
   * Verify Email OTP
   * Validates OTP hash, marks used, creates user profile, and sets HTTP-only session cookie
   */
  app.post('/api/auth/verify-otp', async (req: Request, res: Response) => {
    try {
      const { email, otp, full_name } = req.body;
      if (!email || !otp) {
        return res.status(400).json({ error: 'Email and verification code are required.' });
      }

      const result = await verifyOtpAndCreateSession(email, otp, full_name);
      if (!result.success || !result.session || !result.user) {
        const statusCode = result.error?.includes('unavailable') ? 503 : 400;
        return res.status(statusCode).json({ error: result.error || 'Verification failed.' });
      }

      // Set secure HTTP-only cookie for session persistence
      res.cookie('savora_session_token', result.session.token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: SESSION_DURATION_MS,
      });

      // Return user profile and session token for dual cookie + Authorization header support
      res.json({
        success: true,
        user: result.user,
        token: result.session.token,
      });
    } catch (err: any) {
      console.error('[Auth API] Verify OTP error:', err);
      res.status(500).json({ error: 'Verification failed. Please try again.' });
    }
  });

  // =========================================================================
  // 1.1 CUSTOMER CART & ORDER-SESSION ISOLATION ROUTES
  // =========================================================================

  /**
   * Get Active Customer Cart Session
   * Server derives authenticated user strictly from verified session (savora_session_token).
   * Customer A only sees Customer A's cart. Customer B only sees Customer B's cart.
   * Admins only see their own cart, never customer private carts.
   */
  app.get('/api/cart', requireAuth, async (req: Request, res: Response) => {
    try {
      const authUser = req.user!;
      const cart = await db.getCart(authUser.id);
      res.json(cart);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to retrieve cart session' });
    }
  });

  /**
   * Save / Sync Active Customer Cart Session
   * Strictly derives owner from req.user.id - completely rejects / ignores any client-supplied userId
   */
  app.put('/api/cart', requireAuth, async (req: Request, res: Response) => {
    try {
      const authUser = req.user!;
      // Security: If client sends a user_id or customer_id that conflicts with session user, reject with 403
      if (req.body.user_id && req.body.user_id !== authUser.id) {
        return res.status(403).json({ error: 'Forbidden: You cannot modify another user’s cart session.' });
      }
      const updatedCart = await db.saveCart(authUser.id, req.body);
      res.json({ success: true, cart: updatedCart });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to update cart session' });
    }
  });

  app.post('/api/cart', requireAuth, async (req: Request, res: Response) => {
    try {
      const authUser = req.user!;
      if (req.body.user_id && req.body.user_id !== authUser.id) {
        return res.status(403).json({ error: 'Forbidden: You cannot modify another user’s cart session.' });
      }
      const updatedCart = await db.saveCart(authUser.id, req.body);
      res.json({ success: true, cart: updatedCart });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to update cart session' });
    }
  });

  /**
   * Clear Active Customer Cart Session
   */
  app.delete('/api/cart', requireAuth, async (req: Request, res: Response) => {
    try {
      const authUser = req.user!;
      await db.clearCart(authUser.id);
      res.json({ success: true, message: 'Cart session cleared.' });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to clear cart session' });
    }
  });

  /**
   * Get Active Session User
   */
  app.get('/api/auth/session', async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({ user: null });
      }
      res.json({ user: req.user });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  /**
   * Log Out & Revoke Session
   */
  app.post('/api/auth/logout', async (req: Request, res: Response) => {
    try {
      const cookieToken = req.cookies?.['savora_session_token'];
      const authHeader = req.headers.authorization;
      const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.substring(7).trim() : null;
      const token = cookieToken || bearerToken;

      if (token) {
        revokeSession(token);
      }

      res.clearCookie('savora_session_token', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
      });

      res.json({ success: true, message: 'Logged out successfully.' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  /**
   * User Profile
   */
  app.get('/api/auth/profile', requireAuth, async (req: Request, res: Response) => {
    try {
      const authUser = req.user!;
      const isExecutive = authUser.email.toLowerCase() === 'isaiahdenyefa1@gmail.com';
      const isAdmin = authUser.role === 'admin' || isExecutive;

      const requestedEmail = (req.query.email as string)?.toLowerCase().trim();
      const requestedId = req.query.id as string;

      // Regular customer can only access their own profile
      if (!isAdmin) {
        let profile = await db.getUserByEmail(authUser.email);
        if (!profile && authUser.id) profile = await db.getUserById(authUser.id);
        if (!profile) {
          profile = await db.getOrCreateProfile({ email: authUser.email, id: authUser.id });
        }
        return res.json(profile);
      }

      // Admin can query specified user or their own profile
      const targetEmail = requestedEmail || authUser.email;
      const targetId = requestedId || authUser.id;

      let profile = null;
      if (targetEmail) profile = await db.getUserByEmail(targetEmail);
      if (!profile && targetId) profile = await db.getUserById(targetId);
      if (!profile && targetEmail) {
        profile = await db.getOrCreateProfile({ email: targetEmail, id: targetId });
      }

      if (!profile) return res.status(404).json({ error: 'Profile not found' });
      res.json(profile);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/auth/profile', async (req: Request, res: Response) => {
    try {
      const { email, full_name, id, phone } = req.body;
      if (!email) return res.status(400).json({ error: 'Email is required' });

      // Check if claiming admin role - strictly prevent unless verified executive admin
      const isExecutive = email.toLowerCase().trim() === 'isaiahdenyefa1@gmail.com';
      const role = isExecutive ? 'admin' : (req.user?.role === 'admin' && req.body.role === 'admin' ? 'admin' : 'customer');

      const profile = await db.getOrCreateProfile({ email, full_name, id, phone, role });
      res.json(profile);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // =========================================================================
  // 2. ADMIN IMAGE STORAGE ROUTES (PRODUCTION-SAFE EXTERNAL STORAGE)
  // =========================================================================

  /**
   * Upload food image to production-safe external object storage
   * Only accessible to verified administrators
   */
  app.post('/api/admin/upload-image', requireAdmin, async (req: Request, res: Response) => {
    try {
      const { image, data, filename, contentType } = req.body;
      const imageData = image || data;
      if (!imageData) {
        return res.status(400).json({ error: 'Image data is required for upload.' });
      }

      const result = await uploadFoodImage(imageData, filename, contentType);
      if (!result.success) {
        return res.status(500).json({ error: result.error || 'Image upload failed.' });
      }

      res.json({
        success: true,
        url: result.url,
        key: result.key,
      });
    } catch (err: any) {
      console.error('[Admin Storage API] Upload error:', err);
      res.status(500).json({ error: err?.message || 'Failed to upload image.' });
    }
  });

  /**
   * Delete food image reference
   */
  app.delete('/api/admin/delete-image', requireAdmin, async (req: Request, res: Response) => {
    try {
      const { url } = req.body;
      if (!url) return res.status(400).json({ error: 'Image URL is required' });

      await deleteFoodImage(url);
      res.json({ success: true, message: 'Image deleted.' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // =========================================================================
  // 3. RESTAURANT SETTINGS & CATEGORIES
  // =========================================================================

  app.get('/api/settings', async (req: Request, res: Response) => {
    try {
      const settings = await db.getSettings();
      res.json(settings);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/settings', requireAdmin, async (req: Request, res: Response) => {
    try {
      const updated = await db.updateSettings(req.body);
      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/categories', async (req: Request, res: Response) => {
    try {
      const categories = await db.getCategories();
      res.json(categories);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/categories', requireAdmin, async (req: Request, res: Response) => {
    try {
      const newCat = await db.createCategory(req.body);
      res.status(201).json(newCat);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // =========================================================================
  // 4. MENU ITEMS CATALOG (PUBLIC READ / STRICT ADMIN WRITE)
  // =========================================================================

  app.get('/api/menu', async (req: Request, res: Response) => {
    try {
      const items = await db.getMenuItems();
      res.json(items);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/menu/:id', async (req: Request, res: Response) => {
    try {
      const item = await db.getMenuItemById(req.params.id);
      if (!item) return res.status(404).json({ error: 'Menu item not found' });
      res.json(item);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/menu', requireAdmin, async (req: Request, res: Response) => {
    try {
      const newItem = await db.createMenuItem(req.body);
      res.status(201).json(newItem);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/menu/:id', requireAdmin, async (req: Request, res: Response) => {
    try {
      const updated = await db.updateMenuItem(req.params.id, req.body);
      if (!updated) return res.status(404).json({ error: 'Menu item not found' });
      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/menu/:id', requireAdmin, async (req: Request, res: Response) => {
    try {
      const success = await db.deleteMenuItem(req.params.id);
      if (!success) return res.status(404).json({ error: 'Menu item not found' });
      res.json({ success: true, message: 'Item deleted' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.patch('/api/menu/:id/toggle-availability', requireAdmin, async (req: Request, res: Response) => {
    try {
      const item = await db.getMenuItemById(req.params.id);
      if (!item) return res.status(404).json({ error: 'Menu item not found' });
      const updated = await db.updateMenuItem(req.params.id, { is_available: !item.is_available });
      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // =========================================================================
  // 5. ORDERS & CUSTOMER DATA PROTECTION
  // =========================================================================

  /**
   * Returns all orders ONLY for Admin. Regular customers strictly retrieve ONLY their own orders.
   */
  app.get('/api/orders', requireAuth, async (req: Request, res: Response) => {
    try {
      const authUser = req.user!;
      const isExecutive = authUser.email.toLowerCase() === 'isaiahdenyefa1@gmail.com';
      const isAdmin = authUser.role === 'admin' || isExecutive;

      // Admin requesting full order log (or optionally filtered)
      if (isAdmin) {
        const userIdFilter = (req.query.user_id as string) || '';
        const userEmailFilter = (req.query.email as string) || '';
        if (userIdFilter || userEmailFilter) {
          const filtered = await db.getOrdersByUser(userIdFilter || userEmailFilter);
          return res.json(filtered);
        }
        const allOrders = await db.getOrders();
        return res.json(allOrders);
      }

      // Regular customer - strictly query by verified session identity only
      const userOrders = await db.getOrdersByUser(authUser.id || authUser.email);
      return res.json(userOrders);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/orders/:id', requireAuth, async (req: Request, res: Response) => {
    try {
      const authUser = req.user!;
      const isExecutive = authUser.email.toLowerCase() === 'isaiahdenyefa1@gmail.com';
      const isAdmin = authUser.role === 'admin' || isExecutive;

      const order = await db.getOrderById(req.params.id);
      if (!order) {
        return res.status(404).json({ error: 'Order not found' });
      }

      if (isAdmin) {
        return res.json(order);
      }

      // Strict ownership check: Must match authenticated session ID or email
      const isOwner =
        (authUser.id && order.user_id === authUser.id) ||
        (authUser.email && order.customer_email.toLowerCase() === authUser.email.toLowerCase());

      if (isOwner) {
        return res.json(order);
      }

      return res.status(403).json({ error: 'Access Denied: You do not have permission to view this order.' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Updating order status is strictly restricted to Admins
  const handleUpdateOrderStatus = async (req: Request, res: Response) => {
    try {
      const status = req.body.status || req.body.order_status;
      if (!status) return res.status(400).json({ error: 'Status is required' });
      const order = await db.updateOrderStatus(req.params.id, status);
      if (!order) return res.status(404).json({ error: 'Order not found' });
      res.json(order);
    } catch (err: any) {
      console.error('[API] Error updating order status:', err);
      res.status(500).json({ error: err.message || 'Failed to update order status' });
    }
  };

  app.patch('/api/orders/:id/status', requireAdmin, handleUpdateOrderStatus);
  app.put('/api/orders/:id/status', requireAdmin, handleUpdateOrderStatus);
  app.post('/api/orders/:id/status', requireAdmin, handleUpdateOrderStatus);
  app.patch('/api/orders/:id', requireAdmin, handleUpdateOrderStatus);
  app.put('/api/orders/:id', requireAdmin, handleUpdateOrderStatus);

  // =========================================================================
  // 6. PAYSTACK PAYMENTS & ORDER CREATION (PROTECTED BY AUTH)
  // =========================================================================

  app.post('/api/paystack/initialize', requireAuth, handleInitializePayment);
  app.post('/api/orders', requireAuth, handleInitializePayment);
  app.post('/api/paystack/verify', handleVerifyPayment);
  app.get('/api/paystack/verify/:reference', handleVerifyPayment);
  app.post('/api/paystack/webhook', handlePaystackWebhook);

  // Admin CRM & Ledger
  app.get('/api/admin/customers', requireAdmin, async (req: Request, res: Response) => {
    try {
      const customers = await db.getCustomers();
      res.json(customers);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/payments', requireAdmin, async (req: Request, res: Response) => {
    try {
      res.json(db.payments);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Promotions
  app.get('/api/promotions', async (req: Request, res: Response) => {
    try {
      const promos = await db.getPromotions();
      res.json(promos);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/promotions', requireAdmin, async (req: Request, res: Response) => {
    try {
      const { title, description, promo_code, discount_type, discount_value, min_order_amount, is_active } = req.body;
      if (!promo_code || !discount_value) {
        return res.status(400).json({ error: 'Promo code and discount value are required' });
      }
      const newPromo = await db.createPromotion({
        title: title || `${promo_code} Special`,
        description: description || `Save on your order with code ${promo_code}`,
        promo_code: promo_code.toUpperCase().trim(),
        discount_type: discount_type || 'percentage',
        discount_value: Number(discount_value),
        min_order_amount: Number(min_order_amount) || 0,
        is_active: is_active !== false,
      });
      res.status(201).json(newPromo);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/promotions/:id', requireAdmin, async (req: Request, res: Response) => {
    try {
      const success = await db.deletePromotion(req.params.id);
      if (!success) return res.status(404).json({ error: 'Promotion not found' });
      res.json({ success: true, message: 'Promotion deleted' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/promotions/validate', async (req: Request, res: Response) => {
    try {
      const { code, subtotal } = req.body;
      if (!code) return res.status(400).json({ valid: false, message: 'Code is required' });
      const result = await db.validatePromoCode(code, Number(subtotal) || 0);
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Reviews
  app.get('/api/reviews', async (req: Request, res: Response) => {
    try {
      const reviews = await db.getReviews();
      res.json(reviews);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.patch('/api/reviews/:id/approve', requireAdmin, async (req: Request, res: Response) => {
    try {
      const rev = await db.approveReview(req.params.id);
      if (!rev) return res.status(404).json({ error: 'Review not found' });
      res.json(rev);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/reviews/:id', requireAdmin, async (req: Request, res: Response) => {
    try {
      const success = await db.deleteReview(req.params.id);
      if (!success) return res.status(404).json({ error: 'Review not found' });
      res.json({ success: true, message: 'Review deleted' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/reviews', requireAuth, async (req: Request, res: Response) => {
    try {
      const authUser = req.user!;
      const { user_name, menu_item_id, menu_item_name, rating, comment, order_id } = req.body;
      if (!user_name || !menu_item_id || !rating || !comment) {
        return res.status(400).json({ error: 'Missing required review fields' });
      }
      const review = await db.createReview({
        user_name: authUser.full_name || user_name,
        menu_item_id,
        menu_item_name,
        rating: Number(rating),
        comment,
        user_id: authUser.id,
        order_id,
        is_approved: true,
      });
      res.status(201).json(review);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- REAL-TIME SSE STREAM ---
  app.get('/api/realtime/stream', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    res.write(`data: ${JSON.stringify({ type: 'connected', timestamp: new Date().toISOString() })}\n\n`);

    const unsubscribe = db.subscribe((event) => {
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    });

    req.on('close', () => {
      unsubscribe();
    });
  });

  // --- VITE MIDDLEWARE (DEV) & STATIC SERVING (PROD) ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[SAVORA Server] Listening on port ${PORT}`);
  });
}

startServer();
