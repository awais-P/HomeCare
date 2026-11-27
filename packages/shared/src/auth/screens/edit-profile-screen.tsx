import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, StyleSheet, View } from 'react-native';

import { avatarUrl, supabase, type Profile } from '../../lib';
import { base64ToArrayBuffer, pickPhoto, photoExtension } from '../../media';
import { radius, spacing, useColors } from '../../theme';
import { AppText, Avatar, BackHeader, Button, InlineMessage, Screen, TextField } from '../../ui';
import { useAuth } from '../auth-provider';
import { errorMessageKey } from '../errors';
import { formatE164ForDisplay } from '../phone';
import { validateEmail, validateName } from '../profile-form';
import { useI18n, useRowDirection } from '../../i18n';
import type { TranslationKey } from '../../i18n';

type City = NonNullable<Profile['city']>;
const CITIES: { value: City; label: TranslationKey }[] = [
  { value: 'islamabad', label: 'city.islamabad' },
  { value: 'rawalpindi', label: 'city.rawalpindi' },
];

/** Profile: photo, name, email, city (dropdown) and phone (changed with an SMS code). */
export function EditProfileScreen() {
  const { t } = useI18n();
  const colors = useColors();
  const row = useRowDirection();
  const { profile, session, updateProfile } = useAuth();
  const [name, setName] = useState(profile?.full_name ?? '');
  const [email, setEmail] = useState(profile?.email ?? '');
  const [city, setCity] = useState<City | null>(profile?.city ?? null);
  const [cityOpen, setCityOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<TranslationKey | null>(null);

  const nameOk = validateName(name);
  const emailOk = validateEmail(email);

  const changePhoto = () =>
    Alert.alert(t('profile.photoChange'), undefined, [
      { text: t('profile.photoCamera'), onPress: () => void uploadPhoto('camera') },
      { text: t('profile.photoGallery'), onPress: () => void uploadPhoto('library') },
      { text: t('common.cancel'), style: 'cancel' },
    ]);

  const uploadPhoto = async (source: 'camera' | 'library') => {
    const userId = session?.user.id;
    if (!userId) return;
    const picked = await pickPhoto(source, { front: source === 'camera', allowsEditing: true });
    if (picked.status !== 'ok') {
      if (picked.status === 'denied') setError('profile.photoDenied');
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const path = `${userId}/${Date.now().toString(36)}.${photoExtension(picked.photo.mimeType)}`;
      const bucket = supabase.storage.from('avatars');
      const { error: upError } = await bucket.upload(path, base64ToArrayBuffer(picked.photo.base64), {
        contentType: picked.photo.mimeType,
      });
      if (upError) throw upError;
      const old = profile?.avatar_path;
      await updateProfile({ avatar_path: path });
      if (old && old !== path) void bucket.remove([old]);
    } catch {
      setError('profile.photoFailed');
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    setSubmitted(true);
    setError(null);
    if (!nameOk || !emailOk) return;
    setSaving(true);
    try {
      await updateProfile({
        full_name: name.trim().replace(/\s+/g, ' '),
        email: email.trim() === '' ? null : email.trim().toLowerCase(),
        city,
      });
      router.back();
    } catch (e) {
      setError(errorMessageKey(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen
      header={<BackHeader title={t('profile.editTitle')} />}
      footer={<Button label={t('common.save')} onPress={() => void save()} loading={saving} />}>
      <View style={styles.content}>
        <Pressable onPress={changePhoto} accessibilityRole="button" accessibilityLabel={t('profile.photoChange')} style={styles.photo}>
          <Avatar name={name} uri={avatarUrl(profile?.avatar_path)} size={104} />
          <View style={[styles.camera, { backgroundColor: colors.primary, borderColor: colors.background }]}>
            {uploading ? <ActivityIndicator color={colors.onPrimary} size="small" /> : <Ionicons name="camera" size={18} color={colors.onPrimary} />}
          </View>
          <AppText variant="label" color="primary">
            {t('profile.photoChange')}
          </AppText>
        </Pressable>

        <TextField
          label={t('profile.nameLabel')}
          value={name}
          onChangeText={setName}
          error={submitted && !nameOk ? t('profile.nameInvalid') : null}
          autoCapitalize="words"
          autoComplete="name"
          maxLength={60}
        />
        <TextField
          label={t('profile.emailLabel')}
          placeholder={t('profile.emailPlaceholder')}
          value={email}
          onChangeText={setEmail}
          error={submitted && !emailOk ? t('profile.emailInvalid') : null}
          forceLTR
          keyboardType="email-address"
          autoCapitalize="none"
          maxLength={254}
        />

        {/* City: a dropdown */}
        <View style={styles.field}>
          <AppText variant="label" color="textMuted">
            {t('profile.cityLabel')}
          </AppText>
          <Pressable
            onPress={() => setCityOpen(true)}
            accessibilityRole="button"
            style={[styles.select, { flexDirection: row, borderColor: colors.border, backgroundColor: colors.surface }]}>
            <Ionicons name="business-outline" size={20} color={colors.textMuted} />
            <AppText color={city ? 'text' : 'textSubtle'} style={styles.flex}>
              {city ? t(CITIES.find((c) => c.value === city)!.label) : t('profile.cityPlaceholder')}
            </AppText>
            <Ionicons name="chevron-down" size={20} color={colors.textMuted} />
          </Pressable>
        </View>

        {/* Phone: changed only with a code sent to the new number */}
        <View style={styles.field}>
          <AppText variant="label" color="textMuted">
            {t('profile.phoneLabel')}
          </AppText>
          <View style={[styles.select, { flexDirection: row, borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}>
            <Ionicons name="call-outline" size={20} color={colors.textMuted} />
            <AppText style={styles.flex}>{profile?.phone ? '⁦' + formatE164ForDisplay(profile.phone) + '⁩' : ''}</AppText>
            <Button label={t('profile.phoneChange')} variant="ghost" size="md" fullWidth={false} onPress={() => router.push('/change-phone')} />
          </View>
          <AppText variant="small" color="textSubtle">
            {t('profile.phoneChangeHint')}
          </AppText>
        </View>

        {error ? <InlineMessage tone="error" message={t(error)} /> : null}
      </View>

      <Modal visible={cityOpen} transparent animationType="fade" onRequestClose={() => setCityOpen(false)}>
        <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={() => setCityOpen(false)}>
          <View style={[styles.sheet, { backgroundColor: colors.surface }]}>
            <AppText variant="heading">{t('profile.cityLabel')}</AppText>
            {CITIES.map((c) => (
              <Pressable
                key={c.value}
                onPress={() => {
                  setCity(c.value);
                  setCityOpen(false);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: city === c.value }}
                style={[styles.option, { flexDirection: row, borderColor: city === c.value ? colors.primary : colors.border }]}>
                <AppText variant="bodyStrong" style={styles.flex}>
                  {t(c.label)}
                </AppText>
                {city === c.value ? <Ionicons name="checkmark-circle" size={22} color={colors.primary} /> : null}
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { gap: spacing.lg },
  photo: { alignItems: 'center', gap: spacing.sm, alignSelf: 'center' },
  camera: {
    position: 'absolute',
    top: 72,
    right: 0,
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  field: { gap: spacing.xs + 2 },
  select: { alignItems: 'center', gap: spacing.sm, minHeight: 52, paddingHorizontal: spacing.md, borderRadius: radius.md, borderWidth: 1 },
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  sheet: { gap: spacing.md, padding: spacing.xl, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl },
  option: { alignItems: 'center', minHeight: 56, paddingHorizontal: spacing.lg, borderRadius: radius.md, borderWidth: 1.5 },
});
