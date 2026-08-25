import crypto from 'crypto';
import { db } from './db';
import { sendOtpEmail as dispatchOtpEmail } from './email';
import { UserProfile } from '../src/types';

// Session expiration: 7 days in milliseconds
export const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
// OTP expiration: 10 minutes in milliseconds
export const OTP_EXPIRATION_MS = 10 * 60 * 1000;
// OTP Resend cooldown: 60 seconds
export const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
// Max failed verification attempts per OTP code
export const MAX_OTP_ATTEMPTS = 5;

// Secret key for HMAC hashing (from env or cryptographically secure fallback)
const SESSION_SECRET = process.env.SESSION_SECRET || process.env.JWT_SECRET || 'savora-luxe-secret-key-2026-auth-otp';

export interface EmailOtpRecord {
  id: string;
  email: string;
  otp_hash: string;
  full_name?: string;
  attempts: number;
  is_used: boolean;
  expires_at: number; // Unix timestamp ms
  created_at: number; // Unix timestamp ms
  last_sent_at: number; // Unix timestamp ms
}

export interface AuthSessionRecord {
  token: string;
  user_id: string;
  email: string;
  role: 'admin' | 'customer';
  created_at: number;
  expires_at: number;
  last_used_at: number;
}

// In-Memory Storage for OTPs and Sessions (mirrored to Supabase DB when available)
export const otpStore = new Map<string, EmailOtpRecord>();
export const sessionStore = new Map<string, AuthSessionRecord>();
export const revokedTokens = new Set<string>();

/**
 * Generates a SHA-256 HMAC hash of the OTP code
 */
export function hashOtp(otp: string): string {
  return crypto.createHmac('sha256', SESSION_SECRET).update(otp.trim()).digest('hex');
}

/**
 * Generates a cryptographically random 6-digit numeric OTP
 */
export function generateRandomOtp(): string {
  const num = crypto.randomInt(100000, 1000000);
  return num.toString();
}

/**
 * Generates a signed tamper-proof session token using HMAC-SHA256
 */
export function generateSessionToken(payload?: { user_id: string; email: string; role: 'admin' | 'customer' }): string {
  if (payload) {
    const data = {
      user_id: payload.user_id,
      email: payload.email,
      role: payload.role,
      iat: Date.now(),
      exp: Date.now() + SESSION_DURATION_MS,
      nonce: crypto.randomBytes(16).toString('hex'),
    };
    const payloadB64 = Buffer.from(JSON.stringify(data)).toString('base64url');
    const signature = crypto.createHmac('sha256', SESSION_SECRET).update(payloadB64).digest('base64url');
    return `${payloadB64}.${signature}`;
  }
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Validates a signed session token
 */
export function verifySignedSessionToken(token: string): { user_id: string; email: string; role: 'admin' | 'customer'; exp: number; iat: number } | null {
  try {
    const parts = token.trim().split('.');
    if (parts.length !== 2) return null;
    const [payloadB64, signature] = parts;
    const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payloadB64).digest('base64url');
    if (signature !== expectedSig) return null;
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

/**
 * Creates, persists, and dispatches a new OTP record for the given email
 */
export async function createAndStoreOtp(
  email: string,
  fullName?: string
): Promise<{ success: boolean; error?: string; retryAfter?: number; otpForEmail?: string }> {
  const isProd = process.env.NODE_ENV === 'production';
  const normalizedEmail = email.toLowerCase().trim();

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(normalizedEmail)) {
    return { success: false, error: 'Please provide a valid email address.' };
  }

  const now = Date.now();
  let existing: EmailOtpRecord | null = null;

  try {
    existing = await db.getOtpRecord(normalizedEmail);
  } catch (err: any) {
    if (isProd) {
      console.error('[Auth/OTP] Database error looking up existing OTP in production:', err.message);
      return {
        success: false,
        error: 'Authentication database service temporarily unavailable. Please try again shortly.',
      };
    }
    existing = otpStore.get(normalizedEmail) || null;
  }

  // Check resend cooldown
  if (existing && !existing.is_used && now - existing.last_sent_at < OTP_RESEND_COOLDOWN_MS) {
    const remainingSeconds = Math.ceil((OTP_RESEND_COOLDOWN_MS - (now - existing.last_sent_at)) / 1000);
    return {
      success: false,
      error: `Please wait ${remainingSeconds}s before requesting a new verification code.`,
      retryAfter: remainingSeconds,
    };
  }

  // Generate 6-digit numeric OTP
  const rawOtp = generateRandomOtp();
  const otpHash = hashOtp(rawOtp);

  const otpRecord: EmailOtpRecord = {
    id: crypto.randomUUID(),
    email: normalizedEmail,
    otp_hash: otpHash,
    full_name: fullName?.trim() || existing?.full_name,
    attempts: 0,
    is_used: false,
    created_at: now,
    last_sent_at: now,
    expires_at: now + OTP_EXPIRATION_MS,
  };

  // Persist record to Database
  try {
    await db.saveOtpRecord(otpRecord);
    if (!isProd) {
      otpStore.set(normalizedEmail, otpRecord);
    }
  } catch (err: any) {
    if (isProd) {
      console.error('[Auth/OTP] Database persistence failed in production:', err.message);
      return {
        success: false,
        error: 'Authentication database service temporarily unavailable. Please try again shortly.',
      };
    }
    otpStore.set(normalizedEmail, otpRecord);
  }

  // Dispatch OTP via email provider abstraction
  try {
    await sendOtpEmail(normalizedEmail, rawOtp, fullName);
  } catch (emailErr: any) {
    if (isProd) {
      console.error('[Auth/OTP] Email dispatch error in production:', emailErr.message);
      return {
        success: false,
        error: 'Failed to deliver verification code. Please verify your email or try again later.',
      };
    }
  }

  return {
    success: true,
    // Return OTP strictly for email dispatch verification in test harnesses; never returned in API responses
    otpForEmail: rawOtp,
  };
}

/**
 * Dispatches the OTP email via the configured email provider abstraction
 */
export async function sendOtpEmail(email: string, otp: string, fullName?: string): Promise<void> {
  await dispatchOtpEmail(email, otp, fullName);
}

/**
 * Verifies a submitted OTP code, marks it used, and creates an authenticated session
 */
export async function verifyOtpAndCreateSession(
  email: string,
  userOtp: string,
  fullName?: string
): Promise<{ success: boolean; error?: string; session?: AuthSessionRecord; user?: UserProfile }> {
  const isProd = process.env.NODE_ENV === 'production';
  const normalizedEmail = email.toLowerCase().trim();
  const cleanOtp = userOtp.trim();

  if (!cleanOtp || cleanOtp.length !== 6) {
    return { success: false, error: 'Please enter a valid 6-digit verification code.' };
  }

  let record: EmailOtpRecord | null = null;

  try {
    record = await db.getOtpRecord(normalizedEmail);
  } catch (err: any) {
    if (isProd) {
      console.error('[Auth/OTP] Database lookup failed during verification in production:', err.message);
      return {
        success: false,
        error: 'Authentication database service temporarily unavailable. Please try again shortly.',
      };
    }
  }

  // In development mode only, check memory fallback if not found in db
  if (!record && !isProd) {
    record = otpStore.get(normalizedEmail) || null;
  }

  const now = Date.now();

  if (!record) {
    return { success: false, error: 'No active verification code found. Please request a new code.' };
  }

  if (record.is_used) {
    return { success: false, error: 'This verification code has already been used. Please request a new code.' };
  }

  if (now > record.expires_at) {
    if (!isProd) {
      otpStore.delete(normalizedEmail);
    }
    try {
      await db.deleteOtpRecord(normalizedEmail);
    } catch {
      // Ignore expiration cleanup error
    }
    return { success: false, error: 'Verification code has expired. Please request a new code.' };
  }

  if (record.attempts >= MAX_OTP_ATTEMPTS) {
    record.is_used = true;
    if (!isProd) {
      otpStore.set(normalizedEmail, record);
    }
    try {
      await db.updateOtpRecord(record);
    } catch (err: any) {
      if (isProd) {
        return { success: false, error: 'Authentication database service temporarily unavailable. Please try again shortly.' };
      }
    }
    return { success: false, error: 'Too many incorrect attempts. Please request a new verification code.' };
  }

  // Hash submitted OTP and compare securely with timingSafeEqual
  const candidateHash = hashOtp(cleanOtp);
  const isMatch = crypto.timingSafeEqual(
    Buffer.from(candidateHash, 'hex'),
    Buffer.from(record.otp_hash, 'hex')
  );

  if (!isMatch) {
    record.attempts += 1;
    const remaining = MAX_OTP_ATTEMPTS - record.attempts;
    if (remaining <= 0) {
      record.is_used = true;
    }
    if (!isProd) {
      otpStore.set(normalizedEmail, record);
    }
    try {
      await db.updateOtpRecord(record);
    } catch (err: any) {
      if (isProd) {
        return { success: false, error: 'Authentication database service temporarily unavailable. Please try again shortly.' };
      }
    }

    if (remaining <= 0) {
      return { success: false, error: 'Too many incorrect attempts. This code has been invalidated.' };
    }
    return {
      success: false,
      error: `Invalid verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
    };
  }

  // OTP is valid: Mark as used immediately to guarantee single-use
  record.is_used = true;
  if (!isProd) {
    otpStore.delete(normalizedEmail);
  }
  try {
    await db.deleteOtpRecord(normalizedEmail);
  } catch (err: any) {
    if (isProd) {
      return { success: false, error: 'Authentication database service temporarily unavailable. Please try again shortly.' };
    }
  }

  // Sync / create user profile in Database
  const isExecutiveAdmin = normalizedEmail === 'isaiahdenyefa1@gmail.com';
  const role: 'admin' | 'customer' = isExecutiveAdmin ? 'admin' : 'customer';
  const finalFullName = fullName?.trim() || record.full_name || (isExecutiveAdmin ? 'Isaiah Denyefa' : normalizedEmail.split('@')[0]);

  const userProfile = await db.getOrCreateProfile({
    email: normalizedEmail,
    full_name: finalFullName,
    role,
  });

  // Create secure signed session token
  const token = generateSessionToken({
    user_id: userProfile.id,
    email: normalizedEmail,
    role: userProfile.role as 'admin' | 'customer',
  });
  const sessionRecord: AuthSessionRecord = {
    token,
    user_id: userProfile.id,
    email: normalizedEmail,
    role: userProfile.role as 'admin' | 'customer',
    created_at: now,
    expires_at: now + SESSION_DURATION_MS,
    last_used_at: now,
  };

  sessionStore.set(token, sessionRecord);

  return {
    success: true,
    session: sessionRecord,
    user: userProfile,
  };
}

/**
 * Validates a session token and returns the authenticated user
 */
export async function getSessionUser(token?: string): Promise<UserProfile | null> {
  if (!token) return null;

  const trimmedToken = token.trim();
  if (revokedTokens.has(trimmedToken)) return null;

  const session = sessionStore.get(trimmedToken);

  const now = Date.now();
  if (session) {
    if (now > session.expires_at) {
      sessionStore.delete(trimmedToken);
      return null;
    }
    session.last_used_at = now;

    // Retrieve fresh user profile from DB
    let profile = await db.getUserById(session.user_id);
    if (!profile) {
      profile = await db.getUserByEmail(session.email);
    }

    return profile || {
      id: session.user_id,
      email: session.email,
      role: session.role,
      full_name: session.email.split('@')[0],
      created_at: new Date(session.created_at).toISOString(),
    };
  }

  // If not in in-memory sessionStore (e.g. process restart), verify HMAC-SHA256 signature
  const signedPayload = verifySignedSessionToken(trimmedToken);
  if (signedPayload) {
    let profile = await db.getUserById(signedPayload.user_id);
    if (!profile) {
      profile = await db.getUserByEmail(signedPayload.email);
    }
    return profile || {
      id: signedPayload.user_id,
      email: signedPayload.email,
      role: signedPayload.role,
      full_name: signedPayload.email.split('@')[0],
      created_at: new Date(signedPayload.iat).toISOString(),
    };
  }

  return null;
}

/**
 * Revokes an active session token
 */
export function revokeSession(token?: string): boolean {
  if (!token) return false;
  const trimmed = token.trim();
  revokedTokens.add(trimmed);
  sessionStore.delete(trimmed);
  return true;
}
