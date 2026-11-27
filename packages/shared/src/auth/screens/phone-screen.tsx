import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, BackHeader, Button, Card, InlineMessage, PhoneInput, Screen } from '../../ui';
import { useAuth } from '../auth-provider';
import { errorMessageKey } from '../errors';
import { formatE164ForDisplay, isValidNationalNumber, normalizePakistaniMobile, PK_COUNTRY_CODE, PK_NSN_LENGTH } from '../phone';
import { useI18n } from '../../i18n';
import type { TranslationKey } from '../../i18n';
import { isSupabaseConfigured } from '../../lib';
import { spacing } from '../../theme';

export type PhoneScreenMode = 'signIn' | 'link' | 'change';

/**
 * Phone number step.
 *   signIn: sign in / sign up with the phone.
 *   link:   an email or Google account adds its (required) phone, or — when it already has one —
 *           confirms it again with a code (every 15 days).
 *   change: a new number from the profile screen (confirmed with a code).
 */
export function PhoneScreen({ mode = 'signIn' }: { mode?: PhoneScreenMode }) {
  const { t } = useI18n();
  const { session, sendOtp, sendLinkPhoneOtp, sendRecheckOtp, signOut } = useAuth();
  const existing = mode === 'link' ? normalizePakistaniMobile(session?.user.phone ?? '') : null;
  const [recheck, setRecheck] = useState(Boolean(existing));
  const [digits, setDigits] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [apiError, setApiError] = useState<TranslationKey | null>(null);

  const valid = isValidNationalNumber(digits);
  const showInvalid = submitted && !valid;

  const send = async (phone: string, kind: 'signIn' | 'link' | 'recheck' | 'change') => {
    setSending(true);
    try {
      if (kind === 'recheck') {
        await sendRecheckOtp(phone);
        router.push({ pathname: '/link-verify', params: { phone, recheck: '1' } });
      } else if (kind === 'link') {
        await sendLinkPhoneOtp(phone);
        router.push({ pathname: '/link-verify', params: { phone } });
      } else if (kind === 'change') {
        await sendLinkPhoneOtp(phone);
        router.push({ pathname: '/change-phone-verify', params: { phone } });
      } else {
        await sendOtp(phone);
        router.push({ pathname: '/verify', params: { phone } });
      }
    } catch (error) {
      setApiError(errorMessageKey(error));
    } finally {
      setSending(false);
    }
  };

  const submit = async () => {
    setApiError(null);
    if (recheck && existing) {
      await send(existing, 'recheck');
      return;
    }
    setSubmitted(true);
    if (!valid || sending) return;
    if (!isSupabaseConfigured) {
      setApiError('errors.notConfigured');
      return;
    }
    await send(`${PK_COUNTRY_CODE}${digits}`, mode === 'link' ? 'link' : mode === 'change' ? 'change' : 'signIn');
  };

  const title: TranslationKey = recheck ? 'recheck.title' : mode === 'link' ? 'link.title' : mode === 'change' ? 'change.title' : 'phone.title';
  const subtitle: TranslationKey = recheck ? 'recheck.subtitle' : mode === 'link' ? 'link.subtitle' : mode === 'change' ? 'change.subtitle' : 'phone.subtitle';

  return (
    <Screen
      header={mode === 'link' ? undefined : <BackHeader />}
      footer={
        <Button
          label={t('phone.sendCode')}
          onPress={() => void submit()}
          loading={sending}
          disabled={!recheck && digits.length < PK_NSN_LENGTH}
        />
      }>
      <View style={styles.content}>
        <View style={styles.heading}>
          <AppText variant="title">{t(title)}</AppText>
          <AppText color="textMuted">{t(subtitle)}</AppText>
        </View>
        {recheck && existing ? (
          <Card>
            <AppText variant="caption" color="textMuted">
              {t('phone.label')}
            </AppText>
            <AppText variant="heading">{'⁦' + formatE164ForDisplay(existing) + '⁩'}</AppText>
          </Card>
        ) : (
          <PhoneInput
            label={t('phone.label')}
            placeholder={t('phone.placeholder')}
            value={digits}
            onChangeValue={(next) => {
              setDigits(next);
              setApiError(null);
            }}
            error={showInvalid ? t('phone.invalid') : null}
            onSubmitEditing={() => void submit()}
            autoFocus
          />
        )}
        {apiError ? <InlineMessage tone="error" message={t(apiError)} /> : null}
        {mode !== 'change' ? <InlineMessage tone="info" message={t('phone.privacy')} /> : null}
        {recheck ? (
          <Button label={t('recheck.other')} variant="ghost" size="md" onPress={() => setRecheck(false)} />
        ) : null}
        {mode === 'link' ? <Button label={t('link.otherAccount')} variant="ghost" size="md" onPress={() => void signOut()} /> : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.xl },
  heading: { gap: spacing.sm },
});
