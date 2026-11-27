import { Redirect, router, useLocalSearchParams } from 'expo-router';

import { useAuth } from '../auth-provider';
import { CodeForm } from '../code-form';
import { formatE164ForDisplay, normalizePakistaniMobile } from '../phone';
import { useI18n } from '../../i18n';

/** Phone sign-in, step 2: the SMS code. */
export function VerifyScreen() {
  const params = useLocalSearchParams<{ phone?: string }>();
  const { t } = useI18n();
  const { verifyOtp, sendOtp } = useAuth();
  const phone = normalizePakistaniMobile(params.phone ?? '');
  if (!phone) return <Redirect href="/phone" />;
  return (
    <CodeForm
      subtitle={t('verify.subtitle', { phone: '⁦' + formatE164ForDisplay(phone) + '⁩' })}
      changeLabel="verify.changeNumber"
      onVerify={(code) => verifyOtp(phone, code)}
      onResend={() => sendOtp(phone)}
    />
  );
}

/**
 * Email / Google accounts, step 2: the SMS code that adds the number, or (recheck=1) confirms the
 * number already on the account (every 15 days).
 */
export function LinkVerifyScreen() {
  const params = useLocalSearchParams<{ phone?: string; recheck?: string }>();
  const { t } = useI18n();
  const { verifyLinkPhoneOtp, sendLinkPhoneOtp, verifyRecheckOtp, sendRecheckOtp } = useAuth();
  const phone = normalizePakistaniMobile(params.phone ?? '');
  const recheck = params.recheck === '1';
  if (!phone) return <Redirect href="/link-phone" />;
  return (
    <CodeForm
      subtitle={t('verify.subtitle', { phone: '⁦' + formatE164ForDisplay(phone) + '⁩' })}
      changeLabel="verify.changeNumber"
      onVerify={(code) => (recheck ? verifyRecheckOtp(phone, code) : verifyLinkPhoneOtp(phone, code))}
      onResend={() => (recheck ? sendRecheckOtp(phone) : sendLinkPhoneOtp(phone))}
    />
  );
}

/** Profile → change phone number, step 2: the code sent to the new number. */
export function ChangePhoneVerifyScreen() {
  const params = useLocalSearchParams<{ phone?: string }>();
  const { t } = useI18n();
  const { verifyLinkPhoneOtp, sendLinkPhoneOtp } = useAuth();
  const phone = normalizePakistaniMobile(params.phone ?? '');
  if (!phone) return <Redirect href="/edit-profile" />;
  return (
    <CodeForm
      subtitle={t('verify.subtitle', { phone: '⁦' + formatE164ForDisplay(phone) + '⁩' })}
      changeLabel="verify.changeNumber"
      onVerify={async (code) => {
        await verifyLinkPhoneOtp(phone, code);
        // Back to the profile, which now shows the new number.
        router.dismissTo('/edit-profile');
      }}
      onResend={() => sendLinkPhoneOtp(phone)}
    />
  );
}

/** Email sign-in, step 2: the emailed code. */
export function EmailVerifyScreen() {
  const params = useLocalSearchParams<{ email?: string }>();
  const { t } = useI18n();
  const { verifyEmailOtp, sendEmailOtp } = useAuth();
  const email = (params.email ?? '').trim().toLowerCase();
  if (!email) return <Redirect href="/email" />;
  return (
    <CodeForm
      subtitle={t('email.verifySubtitle', { email: '⁦' + email + '⁩' })}
      changeLabel="email.change"
      onVerify={(code) => verifyEmailOtp(email, code)}
      onResend={() => sendEmailOtp(email)}
    />
  );
}
