import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, BackHeader, Button, InlineMessage, Screen, TextField } from '../../ui';
import { useAuth } from '../auth-provider';
import { errorMessageKey } from '../errors';
import { useI18n } from '../../i18n';
import type { TranslationKey } from '../../i18n';
import { isSupabaseConfigured } from '../../lib';
import { spacing } from '../../theme';

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** Email sign-in / sign-up, step 1. A phone number is added right after (required). */
export function EmailScreen() {
  const { t } = useI18n();
  const { sendEmailOtp } = useAuth();
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [apiError, setApiError] = useState<TranslationKey | null>(null);

  const normalized = email.trim().toLowerCase();
  const valid = EMAIL_PATTERN.test(normalized);

  const submit = async () => {
    setSubmitted(true);
    setApiError(null);
    if (!valid || sending) return;
    if (!isSupabaseConfigured) {
      setApiError('errors.notConfigured');
      return;
    }
    setSending(true);
    try {
      await sendEmailOtp(normalized);
      router.push({ pathname: '/email-verify', params: { email: normalized } });
    } catch (error) {
      setApiError(errorMessageKey(error));
    } finally {
      setSending(false);
    }
  };

  return (
    <Screen
      header={<BackHeader />}
      footer={<Button label={t('email.sendCode')} onPress={submit} loading={sending} disabled={!normalized} />}>
      <View style={styles.content}>
        <View style={styles.heading}>
          <AppText variant="title">{t('email.title')}</AppText>
          <AppText color="textMuted">{t('email.subtitle')}</AppText>
        </View>
        <TextField
          label={t('email.label')}
          placeholder={t('profile.emailPlaceholder')}
          value={email}
          onChangeText={(next) => {
            setEmail(next);
            setApiError(null);
          }}
          error={submitted && !valid ? t('email.invalid') : null}
          forceLTR
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="send"
          maxLength={254}
          onSubmitEditing={submit}
          autoFocus
        />
        {apiError ? <InlineMessage tone="error" message={t(apiError)} /> : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.xl },
  heading: { gap: spacing.sm },
});
