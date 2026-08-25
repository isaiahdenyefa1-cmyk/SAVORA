import React, { useState, useEffect, useRef } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChefHat,
  Clock,
  KeyRound,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  initialMode?: 'signin' | 'signup';
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialMode = 'signin',
}) => {
  const { user, sendOtp, verifyOtp, resendOtp } = useAuth();
  
  // Step: 'input' (enter email/name) -> 'otp' (enter 6-digit code)
  const [step, setStep] = useState<'input' | 'otp'>('input');
  const [isRegister, setIsRegister] = useState(initialMode === 'signup');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Resend cooldown timer
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendLoading, setResendLoading] = useState(false);

  const digitInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (isOpen) {
      setStep('input');
      setIsRegister(initialMode === 'signup');
      setErrorMsg('');
      setSuccessMsg('');
      setOtpDigits(['', '', '', '', '', '']);
    }
  }, [isOpen, initialMode]);

  // Close modal if user becomes authenticated
  useEffect(() => {
    if (user && isOpen) {
      onClose();
      if (onSuccess) {
        onSuccess();
      }
    }
  }, [user, isOpen, onClose, onSuccess]);

  // Cooldown countdown timer for resend OTP
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const interval = setInterval(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCooldown]);

  if (!isOpen) return null;

  // Focus first OTP input when transitioning to OTP step
  const handleTransitionToOtp = () => {
    setStep('otp');
    setOtpDigits(['', '', '', '', '', '']);
    setErrorMsg('');
    setTimeout(() => {
      digitInputRefs.current[0]?.focus();
    }, 150);
  };

  /**
   * Handle Step 1: Send OTP to email
   */
  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.toLowerCase().trim();
    if (!cleanEmail) {
      setErrorMsg('Please enter your email address.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const res = await sendOtp(cleanEmail, fullName.trim() || undefined);
      if (res.success) {
        setResendCooldown(60);
        handleTransitionToOtp();
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to send verification code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Handle Step 2: Verify submitted 6-digit OTP
   */
  const handleVerifyOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const fullOtp = otpDigits.join('').trim();
    if (fullOtp.length !== 6) {
      setErrorMsg('Please enter all 6 digits of your verification code.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      await verifyOtp(email.toLowerCase().trim(), fullOtp, fullName.trim() || undefined);
      setSuccessMsg('Verification successful! Welcome to SAVORA.');
      setTimeout(() => {
        onClose();
        if (onSuccess) onSuccess();
      }, 500);
    } catch (err: any) {
      setErrorMsg(err.message || 'Invalid or expired verification code.');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Handle Resend OTP Code
   */
  const handleResend = async () => {
    if (resendCooldown > 0 || resendLoading) return;
    setResendLoading(true);
    setErrorMsg('');
    try {
      const res = await resendOtp(email.toLowerCase().trim());
      if (res.success) {
        setSuccessMsg('A new 6-digit code was sent to your email.');
        setResendCooldown(60);
        setOtpDigits(['', '', '', '', '', '']);
        digitInputRefs.current[0]?.focus();
        setTimeout(() => setSuccessMsg(''), 4000);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to resend code. Please wait a moment.');
    } finally {
      setResendLoading(false);
    }
  };

  /**
   * Handle OTP digit keystrokes and auto-focus next box
   */
  const handleDigitChange = (index: number, value: string) => {
    const cleanValue = value.replace(/[^0-9]/g, '');

    // If pasted full 6 digit string
    if (cleanValue.length >= 6) {
      const newDigits = cleanValue.slice(0, 6).split('');
      setOtpDigits(newDigits);
      digitInputRefs.current[5]?.focus();
      return;
    }

    const singleDigit = cleanValue.slice(-1);
    const updated = [...otpDigits];
    updated[index] = singleDigit;
    setOtpDigits(updated);

    if (singleDigit && index < 5) {
      digitInputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      digitInputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasteData = e.clipboardData.getData('text').replace(/[^0-9]/g, '');
    if (pasteData.length > 0) {
      const newDigits = [...otpDigits];
      for (let i = 0; i < 6; i++) {
        newDigits[i] = pasteData[i] || '';
      }
      setOtpDigits(newDigits);
      const nextFocus = Math.min(pasteData.length, 5);
      digitInputRefs.current[nextFocus]?.focus();
    }
  };

  return (
    <div
      id="savora-auth-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in"
    >
      <div
        id="savora-auth-card"
        className="relative w-full max-w-md bg-[#121212] border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6 text-white shadow-2xl overflow-hidden"
      >
        {/* Ambient Top Glow */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-amber-600/10 rounded-full blur-3xl pointer-events-none" />

        {/* Close Button */}
        <button
          id="btn-close-auth-modal"
          onClick={onClose}
          className="absolute top-5 right-5 w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* STEP 1: EMAIL & NAME INPUT */}
        {step === 'input' && (
          <form onSubmit={handleSendOtp} className="space-y-5 animate-in fade-in">
            <div className="text-center space-y-2">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 mb-1">
                <ChefHat className="w-6 h-6" />
              </div>
              <h3 className="text-2xl font-black tracking-tight text-white font-serif">
                {isRegister ? 'Join SAVORA Club' : 'Welcome to SAVORA'}
              </h3>
              <p className="text-xs text-zinc-400 max-w-xs mx-auto">
                {isRegister
                  ? 'Create your personal dining account with instant email verification.'
                  : 'Enter your email to receive a secure single-use login code.'}
              </p>
            </div>

            {errorMsg && (
              <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="space-y-3.5">
              {isRegister && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-zinc-300 block">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                    <input
                      id="input-auth-name"
                      type="text"
                      required={isRegister}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Babajide Adeleke"
                      className="w-full pl-11 pr-4 py-3 rounded-2xl bg-black/50 border border-white/10 text-white text-xs placeholder:text-zinc-600 focus:outline-none focus:border-amber-500/70 focus:ring-1 focus:ring-amber-500/30 transition-all"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-zinc-300 block">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  <input
                    id="input-auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full pl-11 pr-4 py-3 rounded-2xl bg-black/50 border border-white/10 text-white text-xs placeholder:text-zinc-600 focus:outline-none focus:border-amber-500/70 focus:ring-1 focus:ring-amber-500/30 transition-all"
                  />
                </div>
              </div>
            </div>

            <button
              id="btn-submit-send-otp"
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs uppercase tracking-wider shadow-lg shadow-amber-500/20 disabled:opacity-50 transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Sending Verification Code...</span>
                </>
              ) : (
                <>
                  <KeyRound className="w-4 h-4" />
                  <span>{isRegister ? 'Create Account & Send Code' : 'Send Verification Code'}</span>
                </>
              )}
            </button>

            {/* Switch Signin / Signup */}
            <div className="text-center pt-1 border-t border-white/5">
              <button
                type="button"
                onClick={() => {
                  setIsRegister(!isRegister);
                  setErrorMsg('');
                }}
                className="text-xs text-zinc-400 hover:text-amber-400 transition-colors cursor-pointer"
              >
                {isRegister ? (
                  <span>Already have an account? <strong className="text-amber-400 font-bold">Sign In</strong></span>
                ) : (
                  <span>New to SAVORA? <strong className="text-amber-400 font-bold">Create an Account</strong></span>
                )}
              </button>
            </div>

            <div className="flex items-center justify-center gap-2 text-[11px] text-zinc-500">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Passwordless Security • 100% Encrypted OTP</span>
            </div>
          </form>
        )}

        {/* STEP 2: 6-DIGIT OTP VERIFICATION SCREEN */}
        {step === 'otp' && (
          <div className="space-y-5 animate-in fade-in">
            <button
              type="button"
              onClick={() => {
                setStep('input');
                setErrorMsg('');
                setSuccessMsg('');
              }}
              className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to edit email
            </button>

            <div className="text-center space-y-1.5">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 mb-1">
                <Mail className="w-6 h-6" />
              </div>
              <h3 className="text-2xl font-black tracking-tight text-white font-serif">Check Your Inbox</h3>
              <p className="text-xs text-zinc-300">
                We sent a 6-digit code to{' '}
                <strong className="text-amber-400 font-mono">{email}</strong>
              </p>
              <p className="text-[11px] text-zinc-500 flex items-center justify-center gap-1">
                <Clock className="w-3 h-3 text-amber-500" /> Code expires in 10 minutes
              </p>
            </div>

            {errorMsg && (
              <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* 6 Digit OTP Inputs */}
            <div className="space-y-3">
              <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 block text-center">
                Enter 6-Digit Verification Code
              </label>
              <div className="flex justify-center gap-2 sm:gap-2.5" onPaste={handlePaste}>
                {otpDigits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => (digitInputRefs.current[idx] = el)}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(idx, e)}
                    className="w-11 h-13 sm:w-12 sm:h-14 text-center text-xl sm:text-2xl font-mono font-black bg-black/60 border border-white/15 rounded-2xl text-amber-400 focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/30 transition-all shadow-inner"
                  />
                ))}
              </div>
            </div>

            {/* Verify Button */}
            <button
              id="btn-verify-otp"
              type="button"
              disabled={loading || otpDigits.join('').length !== 6}
              onClick={() => handleVerifyOtp()}
              className="w-full py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs uppercase tracking-wider shadow-lg shadow-amber-500/20 disabled:opacity-40 transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Verifying Code...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Verify & Sign In</span>
                </>
              )}
            </button>

            {/* Resend Actions */}
            <div className="pt-2 border-t border-white/5 text-center space-y-2">
              <p className="text-xs text-zinc-400">Didn't receive the email?</p>
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={resendCooldown > 0 || resendLoading}
                  onClick={handleResend}
                  className="text-xs font-bold text-amber-400 hover:text-amber-300 disabled:text-zinc-600 transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${resendLoading ? 'animate-spin' : ''}`} />
                  {resendCooldown > 0 ? `Resend Code in ${resendCooldown}s` : 'Resend Verification Code'}
                </button>
              </div>
              <p className="text-[10px] text-zinc-500">
                Please check your Spam/Junk folder if the message does not appear in your inbox.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
