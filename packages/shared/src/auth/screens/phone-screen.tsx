import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, BackHeader, Button, InlineMessage, PhoneInput, Screen } from '../../ui';
import { useAuth } from '../auth-provider';
import { errorMessageKey } from '../errors';
import { isValidNationalNumber, PK_COUNTRY_CODE, PK_NSN_LENGTH } from '../phone';
import { useI18n } from '../../i18n';
import type { TranslationKey } from '../../i18n';
import { isSupabaseConfigured } from '../../lib';
import { spacing } from '../../theme';

/**
 * Phone number step. `signIn`: sign in / sign up with the phone. `link`: an email or Google
 * account adds its (required) phone number.
 */
export function PhoneScreen({ mode = 'signIn' }: { mode?: 'signIn' | 'link' }) {
  const { t } = useI18n();
  const { sendOtp, sendLinkPhoneOtp, signOut } = useAuth();
  const linking = mode === 'link';
  const [digits, setDigits] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [apiError, setApiError] = useState<TranslationKey | null>(null);

  const valid = isValidNationalNumber(digits);
  const showInvalid = submitted && !valid;

  const submit = async () => {
    setSubmitted(true);
    setApiError(null);
    if (!valid || sending) return;
    if (!isSupabaseConfigured) {
      setApiError('errors.notConfigured');
      return;
    }
    const phone = `${PK_COUNTRY_CODE}${digits}`;
    setSending(true);
    try {
      if (linking) {
        await sendLinkPhoneOtp(phone);
        router.push({ pathname: '/link-verify', params: { phone } });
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

  return (
    <Screen
      header={linking ? undefined : <BackHeader />}
      footer={
        <Button
          label={t('phone.sendCode')}
          onPress={submit}
          loading={sending}
          disabled={digits.length < PK_NSN_LENGTH}
        />
      }>
      <View style={styles.content}>
        <View style={styles.heading}>
          <AppText variant="title">{t(linking ? 'link.title' : 'phone.title')}</AppText>
          <AppText color="textMuted">{t(linking ? 'link.subtitle' : 'phone.subtitle')}</AppText>
        </View>
        <PhoneInput
          label={t('phone.label')}
          placeholder={t('phone.placeholder')}
          value={digits}
          onChangeValue={(next) => {
            setDigits(next);
            setApiError(null);
          }}
          error={showInvalid ? t('phone.invalid') : null}
          onSubmitEditing={submit}
          autoFocus
        />
        {apiError ? <InlineMessage tone="error" message={t(apiError)} /> : null}
        <InlineMessage tone="info" message={t('phone.privacy')} />
        {linking ? <Button label={t('link.otherAccount')} variant="ghost" size="md" onPress={() => void signOut()} /> : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.xl },
  heading: { gap: spacing.sm },
});
