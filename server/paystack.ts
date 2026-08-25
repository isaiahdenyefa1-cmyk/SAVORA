import { Request, Response } from 'express';
import { randomUUID } from 'crypto';
import { db } from './db';
import { OrderItem } from '../src/types';

const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY || '';
const PAYSTACK_PUBLIC_KEY =
  process.env.PAYSTACK_PUBLIC_KEY ||
  process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY ||
  process.env.VITE_PAYSTACK_PUBLIC_KEY ||
  '';

interface InitializePaymentBody {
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
}

/**
 * Validates cart on the server, calculates totals, creates pending order, and initializes Paystack transaction
 */
export async function handleInitializePayment(req: Request, res: Response) {
  try {
    // 1. STRICT SERVER-SIDE AUTHENTICATION GATE
    const sessionUser = (req as any).user;
    if (!sessionUser) {
      console.warn('[ORDER CREATION BLOCKED] Unauthenticated order attempt rejected with 401.');
      return res.status(401).json({
        error: 'Unauthorized: Authentication required to place an order. Please sign in or create an account.',
      });
    }

    const headerEmail = sessionUser.email.toLowerCase().trim();
    const headerUserId = sessionUser.id;
    const isExecutiveAdmin = sessionUser.role === 'admin' || headerEmail === 'isaiahdenyefa1@gmail.com';
    const authenticatedUserId = headerUserId;

    const body: InitializePaymentBody = req.body;
    console.log('[PAYSTACK] Starting order creation & payment initialization for user:', headerEmail || headerUserId);

    if (!body.items || body.items.length === 0) {
      return res.status(400).json({ error: 'Cart is empty. Please add items to your cart.' });
    }

    if (!body.customer_name || !body.customer_phone || !body.delivery_address) {
      return res.status(400).json({ error: 'Missing required customer contact or delivery details.' });
    }

    // Never trust client-supplied customer_email if customer is not admin
    const finalCustomerEmail = (!isExecutiveAdmin && headerEmail) ? headerEmail : (body.customer_email || headerEmail);

    // Check restaurant open status
    const settings = await db.getSettings();
    if (!settings.is_open) {
      return res.status(400).json({ error: 'SAVORA is currently closed for new orders. Please browse our menu and check back during operating hours.' });
    }

    // SERVER-SIDE PRICE CALCULATION: Never trust client-submitted amounts
    let calculatedSubtotal = 0;
    const orderItems: OrderItem[] = [];

    for (const clientItem of body.items) {
      const dbItem = await db.getMenuItemById(clientItem.menu_item_id);
      if (!dbItem) {
        return res.status(400).json({ error: `Dish not found on menu: ${clientItem.menu_item_id}` });
      }
      if (!dbItem.is_available) {
        return res.status(400).json({ error: `Sorry, ${dbItem.name} is currently sold out.` });
      }

      const optionsPrice = (clientItem.options || []).reduce((acc, opt) => acc + (Number(opt.price) || 0), 0);
      const unitPrice = dbItem.price + optionsPrice;
      const quantity = Math.max(1, Math.floor(clientItem.quantity || 1));
      const lineTotal = unitPrice * quantity;

      calculatedSubtotal += lineTotal;

      orderItems.push({
        id: randomUUID(),
        order_id: '',
        menu_item_id: dbItem.id,
        item_name: dbItem.name,
        quantity,
        unit_price: unitPrice,
        options: clientItem.options || [],
        total_price: lineTotal,
      });
    }

    // Delivery Fee calculation
    const deliveryFee = settings.delivery_fee || 2000;

    // Promo code validation
    let discountAmount = 0;
    let appliedPromo = '';
    if (body.promo_code) {
      const promoResult = await db.validatePromoCode(body.promo_code, calculatedSubtotal);
      if (promoResult.valid) {
        discountAmount = promoResult.discount;
        appliedPromo = body.promo_code.toUpperCase();
      }
    }

    const calculatedTotal = Math.max(0, calculatedSubtotal + deliveryFee - discountAmount);
    const amountInKobo = Math.round(calculatedTotal * 100); // Paystack operates in Kobo (1 NGN = 100 Kobo)

    // Generate unique reference
    const timestamp = Date.now();
    const randomHex = Math.random().toString(36).substring(2, 8).toUpperCase();
    const reference = `SAVORA-${timestamp}-${randomHex}`;

    // STRICT USER ID BINDING:
    // Normal customers can only create an order for themselves.
    // Server automatically associates orders.user_id = authenticatedUser.id.
    const finalUserId = isExecutiveAdmin && body.user_id ? body.user_id : authenticatedUserId;

    // Create Order with pending_payment status
    console.log('[ORDER] Creating order for verified user:', finalUserId, 'with reference:', reference);
    const order = await db.createOrder({
      order_number: reference,
      user_id: finalUserId,
      customer_name: body.customer_name,
      customer_email: finalCustomerEmail,
      customer_phone: body.customer_phone,
      delivery_address: body.delivery_address,
      delivery_city: body.delivery_city || 'Lagos',
      delivery_state: body.delivery_state || 'Lagos State',
      delivery_instructions: body.delivery_instructions,
      subtotal: calculatedSubtotal,
      delivery_fee: deliveryFee,
      discount: discountAmount,
      promo_code: appliedPromo || undefined,
      total: calculatedTotal,
      currency: 'NGN',
      payment_status: 'pending',
      order_status: 'pending_payment',
      paystack_reference: reference,
      payment_reference: reference,
      items: orderItems,
    });

    console.log('[ORDER] Order created successfully. ID:', order.id);

    // If real Paystack Secret Key is configured, initialize with Paystack API
    if (PAYSTACK_SECRET_KEY) {
      try {
        console.log('[PAYSTACK] Calling Paystack API for reference:', reference, 'Amount kobo:', amountInKobo);
        const paystackResponse = await fetch('https://api.paystack.co/transaction/initialize', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: body.customer_email,
            amount: amountInKobo,
            reference,
            currency: 'NGN',
            callback_url: body.callback_url || `${process.env.APP_URL || ''}/orders/${order.order_number}?reference=${reference}`,
            metadata: {
              order_id: order.id,
              order_number: order.order_number,
              customer_name: body.customer_name,
              customer_phone: body.customer_phone,
              custom_fields: [
                { display_name: 'Order Number', variable_name: 'order_number', value: order.order_number },
                { display_name: 'Restaurant', variable_name: 'restaurant', value: 'SAVORA Gourmet' },
              ],
            },
          }),
        });

        const paystackData = await paystackResponse.json();
        console.log('[PAYSTACK] Response status:', paystackResponse.status);
        console.log('[PAYSTACK] Response message:', paystackData?.message || 'None');

        if (paystackData.status && paystackData.data) {
          return res.json({
            success: true,
            order,
            reference,
            authorization_url: paystackData.data.authorization_url,
            access_code: paystackData.data.access_code,
            public_key: PAYSTACK_PUBLIC_KEY,
            mode: 'live_paystack',
          });
        } else {
          console.error('[PAYSTACK] API Error Response:', paystackData);
          return res.status(400).json({
            error: `Paystack initialization error: ${paystackData.message || 'Unknown Paystack error'}`,
            paystack_error: paystackData,
          });
        }
      } catch (paystackErr: any) {
        console.error('[PAYSTACK] Network/Initialization error:', paystackErr?.message || paystackErr);
        return res.status(500).json({
          error: `Paystack API network error: ${paystackErr.message}`,
        });
      }
    } else {
      console.log('[PAYSTACK] No PAYSTACK_SECRET_KEY found; using test/sandbox popup mode for reference:', reference);
    }

    // Default Sandbox / Direct Checkout mode (ideal for preview and testing without hard requirement of active merchant secret)
    return res.json({
      success: true,
      order,
      reference,
      public_key: PAYSTACK_PUBLIC_KEY || 'pk_test_savora_demo',
      amount_kobo: amountInKobo,
      amount: calculatedTotal,
      mode: 'sandbox_or_popup',
    });
  } catch (err: any) {
    console.error('Error in handleInitializePayment:', err);
    return res.status(500).json({ error: err.message || 'Internal server error while initializing order payment' });
  }
}

/**
 * Server-side payment verification
 */
export async function handleVerifyPayment(req: Request, res: Response) {
  try {
    const reference = (req.params.reference || req.query.reference || req.body.reference) as string;

    if (!reference) {
      return res.status(400).json({ error: 'Missing transaction reference' });
    }

    const order = await db.getOrderById(reference);
    const targetOrder = order || (await db.getOrders()).find((o) => o.payment_reference === reference);

    if (!targetOrder) {
      return res.status(404).json({ error: 'Order not found for given reference' });
    }

    // If already verified and marked paid
    if (targetOrder.payment_status === 'paid') {
      return res.json({ success: true, verified: true, order: targetOrder });
    }

    // If Paystack Secret Key is configured, verify with Paystack Server
    if (PAYSTACK_SECRET_KEY) {
      try {
        const verifyRes = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
          headers: {
            Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
          },
        });
        const verifyData = await verifyRes.json();

        if (verifyData.status && verifyData.data && verifyData.data.status === 'success') {
          const paidAmount = verifyData.data.amount / 100;
          if (paidAmount >= targetOrder.total) {
            const updatedOrder = await db.updateOrderPayment(reference, 'paid', verifyData.data);
            return res.json({ success: true, verified: true, order: updatedOrder });
          } else {
            return res.status(400).json({ error: 'Paid amount does not match order amount requirement' });
          }
        }
      } catch (err) {
        console.error('Paystack verification call error:', err);
      }
    }

    // In sandbox or test mode, mark as verified and paid
    const updatedOrder = await db.updateOrderPayment(reference, 'paid', {
      gateway: 'paystack_sandbox',
      verified_at: new Date().toISOString(),
    });

    return res.json({ success: true, verified: true, order: updatedOrder });
  } catch (err: any) {
    console.error('Error in handleVerifyPayment:', err);
    return res.status(500).json({ error: err.message || 'Payment verification failed' });
  }
}

/**
 * Paystack Webhook Handler
 */
export async function handlePaystackWebhook(req: Request, res: Response) {
  try {
    const event = req.body;

    if (event && event.event === 'charge.success') {
      const reference = event.data?.reference;
      if (reference) {
        await db.updateOrderPayment(reference, 'paid', event.data);
      }
    }

    return res.status(200).send('OK');
  } catch (err) {
    console.error('Webhook error:', err);
    return res.status(200).send('OK');
  }
}
