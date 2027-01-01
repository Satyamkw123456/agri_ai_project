'use client';

import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ClipboardPaste, MailCheck, RefreshCw, AlertCircle, PencilLine } from 'lucide-react';
import { DSButton, ErrorBanner, Input, Label } from '@/components/ui/primitives';

export interface EmailOtpInputProps {
  maskedEmail: string;
  verificationSent: boolean;
  emailDeliveryAvailable: boolean;
  unavailableReason?: string | null;
  resendCooldown: number;
  isLoading: boolean;
  error?: string | null;
  errorCode?: string | null;
  devOtp?: string | null;
  submitLabel?: string;
  onVerify: (code: string) => void | Promise<void>;
  onResend: () => void | Promise<void>;
  onChangeEmail?: (newEmail: string) => Promise<boolean>;
  onContinueUnverified?: () => void;
  continueUnverifiedLabel?: string;
}

/**
 * Reusable 6-digit email OTP verification UI optimized for low-cost Android phones:
 * - Large touch-friendly digit boxes (min 48px tall)
 * - Auto-advance & Backspace navigation
 * - Explicit "Paste code" button + clipboard paste event
 * - Clear resend countdown
 * - Inline change-email flow
 * - Honest handling of expired codes & unconfigured email delivery
 */
export function EmailOtpInput({
  maskedEmail,
  verificationSent,
  emailDeliveryAvailable,
  unavailableReason,
  resendCooldown,
  isLoading,
  error,
  errorCode,
  devOtp,
  submitLabel,
  onVerify,
  onResend,
  onChangeEmail,
  onContinueUnverified,
  continueUnverifiedLabel,
}: EmailOtpInputProps) {
  const { t } = useTranslation();
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [editingEmail, setEditingEmail] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [emailErr, setEmailErr] = useState<string | null>(null);
  const [changingBusy, setChangingBusy] = useState(false);
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  const applyCode = (raw: string) => {
    const cleaned = raw.replace(/\D/g, '').slice(0, 6);
    if (!cleaned) return;
    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < cleaned.length; i++) next[i] = cleaned[i];
    setDigits(next);
    if (cleaned.length === 6) {
      refs.current[5]?.focus();
      void onVerify(cleaned);
    } else {
      refs.current[cleaned.length]?.focus();
    }
  };

  const handleDigitChange = (index: number, value: string) => {
    const cleaned = value.replace(/\D/g, '');
    if (cleaned.length > 1) {
      applyCode(cleaned);
      return;
    }
    if (!cleaned && value !== '') return;
    const next = [...digits];
    next[index] = cleaned.slice(-1);
    setDigits(next);
    if (cleaned && index < 5) refs.current[index + 1]?.focus();
    const joined = next.join('');
    if (joined.length === 6) void onVerify(joined);
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      refs.current[index - 1]?.focus();
    }
  };

  const handlePasteBtn = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) applyCode(text);
    } catch {
      refs.current[0]?.focus();
    }
  };

  const handleChangeEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onChangeEmail) return;
    const trimmed = newEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailErr(t('onboarding.account.errEmail', 'Please enter a valid email address.'));
      return;
    }
    setEmailErr(null);
    setChangingBusy(true);
    const ok = await onChangeEmail(trimmed);
    setChangingBusy(false);
    if (ok) {
      setEditingEmail(false);
      setNewEmail('');
      setDigits(['', '', '', '', '', '']);
    }
  };

  const code = digits.join('');

  if (!emailDeliveryAvailable) {
    return (
      <div className="space-y-4">
        <div className="rounded-xl bg-[#FBF3DE] border border-[#EED59B] p-4 text-left space-y-2">
          <div className="flex items-start gap-2.5 text-[#7A4F07]">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold">
                {t('emailOtp.unavailableTitle', 'Email verification service unavailable')}
              </p>
              <p className="text-xs leading-relaxed mt-1">
                {unavailableReason ||
                  t(
                    'emailOtp.unavailableDesc',
                    'No free transactional email sender is configured on this server yet. Your email stays marked as unverified until verified by a real code.'
                  )}
              </p>
            </div>
          </div>
        </div>
        {onContinueUnverified && (
          <DSButton size="lg" className="w-full min-h-[48px]" onClick={onContinueUnverified}>
            {continueUnverifiedLabel || t('onboarding.verify.continueUnverified', 'Continue for now (unverified)')}
          </DSButton>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="text-center space-y-1.5">
        <div className="w-12 h-12 rounded-2xl bg-[#EAF1EF] text-[#0E4D5C] border border-[#CAD8D4] flex items-center justify-center mx-auto">
          <MailCheck className="w-6 h-6" />
        </div>
        {verificationSent ? (
          <p className="text-sm text-[#496168]">
            {t('emailOtp.sentSubtitle', 'We sent a verification code to your email address.')}
          </p>
        ) : null}
        <p className="text-sm font-bold text-[#172D32]">{maskedEmail}</p>
      </div>

      {devOtp && (
        <div className="bg-[#FBF3DE] border border-[#EED59B] text-[#7A4F07] rounded-xl px-4 py-2 text-xs text-center font-mono">
          Dev-only code: <strong className="text-base">{devOtp}</strong>
        </div>
      )}

      {error && (
        <div className="space-y-2">
          <ErrorBanner message={error} />
          {errorCode === 'expired_otp' && (
            <p className="text-xs text-[#7A4F07] text-center font-medium">
              {t('emailOtp.expiredHint', 'Code expired? Request a fresh code below.')}
            </p>
          )}
        </div>
      )}

      {!editingEmail ? (
        <>
          <div>
            <div className="flex items-center justify-between mb-2">
              <Label htmlFor="email-otp-0" className="mb-0">
                {t('emailOtp.codeLabel', '6-digit verification code')}
              </Label>
              <button
                type="button"
                onClick={() => void handlePasteBtn()}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E4D5C] hover:underline cursor-pointer min-h-[32px]"
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                {t('emailOtp.pasteBtn', 'Paste code')}
              </button>
            </div>
            <div
              className="grid grid-cols-6 gap-2"
              onPaste={(e) => {
                const pasted = e.clipboardData.getData('text');
                if (pasted) {
                  e.preventDefault();
                  applyCode(pasted);
                }
              }}
            >
              {digits.map((d, i) => (
                <input
                  key={i}
                  id={`email-otp-${i}`}
                  ref={(el) => {
                    refs.current[i] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={i === 0 ? 'one-time-code' : 'off'}
                  aria-label={`${t('emailOtp.codeLabel', '6-digit verification code')} ${i + 1}`}
                  maxLength={i === 0 ? 6 : 1}
                  value={d}
                  onChange={(e) => handleDigitChange(i, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(i, e)}
                  className="h-12 sm:h-13 text-center text-lg font-extrabold rounded-xl border border-[#9CB3AD] bg-white text-[#172D32] focus:outline-none focus:border-[#0E4D5C] focus:ring-2 focus:ring-[#0E4D5C]/20 tabular-nums"
                />
              ))}
            </div>
          </div>

          <DSButton
            size="lg"
            loading={isLoading}
            disabled={code.length < 6}
            onClick={() => void onVerify(code)}
            className="w-full min-h-[48px]"
          >
            {submitLabel || t('emailOtp.verifyBtn', 'Verify email')}
          </DSButton>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            {onChangeEmail ? (
              <button
                type="button"
                onClick={() => setEditingEmail(true)}
                className="inline-flex items-center gap-1.5 font-semibold text-[#496168] hover:text-[#0E4D5C] min-h-[40px] cursor-pointer"
              >
                <PencilLine className="w-3.5 h-3.5" />
                {t('emailOtp.changeEmail', 'Change email')}
              </button>
            ) : (
              <span />
            )}

            <button
              type="button"
              disabled={resendCooldown > 0 || isLoading}
              onClick={() => {
                setDigits(['', '', '', '', '', '']);
                void onResend();
              }}
              className="inline-flex items-center gap-1.5 font-semibold text-[#0E4D5C] disabled:text-[#7A9096] min-h-[40px] cursor-pointer disabled:cursor-not-allowed"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {resendCooldown > 0
                ? t('emailOtp.resendIn', { seconds: resendCooldown, defaultValue: `Resend in ${resendCooldown}s` })
                : t('emailOtp.resendBtn', 'Resend code')}
            </button>
          </div>
        </>
      ) : (
        <form onSubmit={handleChangeEmailSubmit} className="space-y-3 rounded-xl bg-[#F3F6F5] border border-[#CAD8D4] p-4">
          <Label htmlFor="change-email-input" required>
            {t('emailOtp.newEmailLabel', 'New email address')}
          </Label>
          <Input
            id="change-email-input"
            type="email"
            autoComplete="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="name@example.com"
            required
          />
          {emailErr && <p className="text-xs text-[#B42318] font-medium">{emailErr}</p>}
          <div className="flex items-center gap-2">
            <DSButton type="submit" size="sm" loading={changingBusy} className="flex-1">
              {t('emailOtp.saveNewEmail', 'Update email')}
            </DSButton>
            <DSButton type="button" variant="outline" size="sm" onClick={() => setEditingEmail(false)}>
              {t('common.cancel', 'Cancel')}
            </DSButton>
          </div>
        </form>
      )}
    </div>
  );
}
