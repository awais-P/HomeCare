import { useRef, useState } from 'react';
import { StyleSheet, View, type TextInputInstance } from 'react-native';

import { AppText, Button, IconCircle, InlineMessage, Screen, SegmentedControl, TextField } from '../../ui';
import { useAuth } from '../auth-provider';
import { errorMessageKey } from '../errors';
import { formatCnicInput, formatDobInput, isValidCnic, parseDob } from '../identity';
import { formatE164ForDisplay } from '../phone';
import { validateEmail, validateName } from '../profile-form';
import { useI18n } from '../../i18n';
import type { TranslationKey } from '../../i18n';
import type { AppLanguage } from '../../lib/database.types';
import { spacing } from '../../theme';

/**
 * Last sign-up step, like inDrive: name, date of birth and CNIC (once), plus optional email and
 * the app language. Google accounts arrive with their name filled in.
 */
export function ProfileSetupScreen() {
  const { t, language, setLanguage } = useI18n();
  const { profile, session, saveIdentity, updateProfile, signOut } = useAuth();
  const dobRef = useRef<TextInputInstance>(null);
  const cnicRef = useRef<TextInputInstance>(null);

  const meta = session?.user.user_metadata ?? {};
  const googleName = typeof meta.full_name === 'string' ? meta.full_name : typeof meta.name === 'string' ? meta.name : '';
  const needsIdentity = !profile?.identity_done;

  const [name, setName] = useState(profile?.full_name ?? googleName);
  const [email, setEmail] = useState(profile?.email ?? session?.user.email ?? '');
  const [dob, setDob] = useState('');
  const [cnic, setCnic] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [apiError, setApiError] = useState<TranslationKey | null>(null);

  const dobIso = parseDob(dob);
  const nameOk = validateName(name);
  const emailOk = validateEmail(email);
  const identityOk = !needsIdentity || (dobIso !== null && isValidCnic(cnic));

  const submit = async () => {
    setSubmitted(true);
    setApiError(null);
    if (!nameOk || !emailOk || !identityOk || saving) return;
    setSaving(true);
    try {
      // Identity first: it is the step that can be refused (e.g. CNIC already used).
      if (needsIdentity && dobIso) await saveIdentity(dobIso, cnic);
      await updateProfile({
        full_name: name.trim().replace(/\s+/g, ' '),
        email: email.trim() === '' ? null : email.trim().toLowerCase(),
        language,
      });
    } catch (error) {
      setApiError(errorMessageKey(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen footer={<Button label={t('profile.finish')} onPress={submit} loading={saving} />}>
      <View style={styles.content}>
        <View style={styles.heading}>
          <IconCircle icon="person" size={56} />
          <AppText variant="title">{t('identity.title')}</AppText>
          <AppText color="textMuted">{t('identity.subtitle')}</AppText>
          {profile?.phone ? (
            <AppText variant="caption" color="textSubtle">
              {'⁦' + formatE164ForDisplay(profile.phone) + '⁩'}
            </AppText>
          ) : null}
        </View>

        {googleName && !profile?.full_name ? <InlineMessage tone="info" message={t('identity.fromGoogle')} /> : null}

        <View style={styles.form}>
          <TextField
            label={t('profile.nameLabel')}
            placeholder={t('profile.namePlaceholder')}
            value={name}
            onChangeText={setName}
            error={submitted && !nameOk ? t('profile.nameInvalid') : null}
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
            returnKeyType="next"
            maxLength={60}
            onSubmitEditing={() => dobRef.current?.focus()}
            submitBehavior="submit"
          />
          {needsIdentity ? (
            <>
              <TextField
                ref={dobRef}
                label={t('identity.dobLabel')}
                placeholder={t('identity.dobPlaceholder')}
                value={dob}
                onChangeText={(text) => setDob(formatDobInput(text))}
                error={submitted && !dobIso ? t('identity.dobInvalid') : null}
                keyboardType="number-pad"
                forceLTR
                autoComplete="birthdate-full"
                maxLength={10}
                returnKeyType="next"
                onSubmitEditing={() => cnicRef.current?.focus()}
                submitBehavior="submit"
              />
              <TextField
                ref={cnicRef}
                label={t('identity.cnicLabel')}
                placeholder={t('identity.cnicPlaceholder')}
                hint={t('identity.cnicHint')}
                value={cnic}
                onChangeText={(text) => setCnic(formatCnicInput(text))}
                error={submitted && !isValidCnic(cnic) ? t('identity.cnicInvalid') : null}
                keyboardType="number-pad"
                forceLTR
                maxLength={15}
              />
            </>
          ) : null}
          <TextField
            label={t('profile.emailLabel')}
            placeholder={t('profile.emailPlaceholder')}
            hint={t('profile.emailHint')}
            value={email}
            onChangeText={setEmail}
            error={submitted && !emailOk ? t('profile.emailInvalid') : null}
            forceLTR
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
            maxLength={254}
          />
          <View style={styles.language}>
            <AppText variant="label" color="textMuted">
              {t('profile.languageLabel')}
            </AppText>
            <SegmentedControl<AppLanguage>
              accessibilityLabel={t('profile.languageLabel')}
              value={language}
              onChange={setLanguage}
              options={[
                { value: 'en', label: t('lang.en') },
                { value: 'ur', label: t('lang.ur') },
              ]}
            />
          </View>
          {apiError ? <InlineMessage tone="error" message={t(apiError)} /> : null}
        </View>

        <Button label={t('link.otherAccount')} variant="ghost" size="md" onPress={() => void signOut()} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.xl },
  heading: { gap: spacing.sm },
  form: { gap: spacing.lg },
  language: { gap: spacing.xs + 2 },
});
