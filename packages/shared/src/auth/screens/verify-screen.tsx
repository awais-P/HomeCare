import { Redirect, useLocalSearchParams } from 'expo-router';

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

/** Email accounts without a phone, step 2: the SMS code that adds the number. */
export function LinkVerifyScreen() {
  const params = useLocalSearchParams<{ phone?: string }>();
  const { t } = useI18n();
  const { verifyLinkPhoneOtp, sendLinkPhoneOtp } = useAuth();
  const phone = normalizePakistaniMobile(params.phone ?? '');
  if (!phone) return <Redirect href="/link-phone" />;
  return (
    <CodeForm
      subtitle={t('verify.subtitle', { phone: '⁦' + formatE164ForDisplay(phone) + '⁩' })}
      changeLabel="verify.changeNumber"
      onVerify={(code) => verifyLinkPhoneOtp(phone, code)}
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
