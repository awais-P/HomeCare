import { isAuthError, isAuthRetryableFetchError } from '@supabase/supabase-js';

import type { TranslationKey } from '../i18n/strings';

/** Maps any error from Supabase Auth / PostgREST to a user-facing message key. */
export function errorMessageKey(error: unknown): TranslationKey {
  if (isAuthRetryableFetchError(error)) return 'errors.network';

  if (isAuthError(error)) {
    switch (error.code) {
      case 'otp_expired':
      case 'invalid_credentials':
        return 'errors.otpInvalid';
      case 'over_sms_send_rate_limit':
      case 'over_email_send_rate_limit':
      case 'over_request_rate_limit':
        return 'errors.rateLimited';
      case 'sms_send_failed':
        return 'errors.smsFailed';
      case 'phone_provider_disabled':
      case 'otp_disabled':
      case 'signup_disabled':
        return 'errors.phoneDisabled';
      case 'email_provider_disabled':
      case 'provider_disabled':
      case 'oauth_provider_not_supported':
        return 'errors.providerDisabled';
      case 'phone_exists':
        return 'errors.phoneTaken';
      case 'email_address_invalid':
        return 'errors.emailInvalid';
    }
    if (error.status === 429) return 'errors.rateLimited';
    if (error.status === 403) return 'errors.otpInvalid';
    if (error.status === 0) return 'errors.network';
    return 'errors.generic';
  }

  // Postgres errors raised by our database functions (e.g. save_identity).
  const message =
    error instanceof Error ? error.message : typeof error === 'object' && error && 'message' in error ? String(error.message) : String(error ?? '');
  if (message.includes('order_finished')) return 'errors.orderFinished';
  if (message.includes('JWT expired') || message.includes('invalid JWT')) return 'errors.sessionExpired';
  if (message.includes('cnic_taken')) return 'errors.cnicTaken';
  if (message.includes('cnic_invalid')) return 'errors.cnicInvalid';
  if (message.includes('too_young')) return 'errors.tooYoung';
  if (message.includes('identity_locked')) return 'errors.identityLocked';
  if (message.includes('provider is not enabled') || message.includes('Unsupported provider')) return 'errors.providerDisabled';
  if (/network request failed|failed to fetch|network/i.test(message)) return 'errors.network';
  return 'errors.generic';
}

/** A short technical hint shown after "Something went wrong" while testing (e.g. "P0001 order_finished"). */
export function errorDetail(error: unknown): string {
  if (!error || typeof error !== 'object') return '';
  const e = error as { code?: unknown; message?: unknown };
  const code = typeof e.code === 'string' ? e.code : '';
  const message = typeof e.message === 'string' ? e.message.slice(0, 80) : '';
  return [code, message].filter(Boolean).join(' ');
}
