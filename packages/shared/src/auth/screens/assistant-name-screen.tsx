import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Button, Chip, IconCircle, InlineMessage, Screen, TextField } from '../../ui';
import { useAuth } from '../auth-provider';
import { errorMessageKey } from '../errors';
import { useI18n, useRowDirection } from '../../i18n';
import type { TranslationKey } from '../../i18n';
import { spacing, useColors } from '../../theme';

const SUGGESTIONS = ['Jack', 'Ali', 'Sara', 'Dost'];

const CAN_DO: { icon: 'bag-handle' | 'construct' | 'time' | 'language'; key: TranslationKey }[] = [
  { icon: 'bag-handle', key: 'nameAssistant.canOrder' },
  { icon: 'construct', key: 'nameAssistant.canBook' },
  { icon: 'time', key: 'nameAssistant.canTrack' },
  { icon: 'language', key: 'nameAssistant.canLanguage' },
];

/** Last sign-up step: name the voice assistant, with a short note on what it does. */
export function AssistantNameScreen() {
  const { t } = useI18n();
  const colors = useColors();
  const row = useRowDirection();
  const { updateProfile } = useAuth();
  const [name, setName] = useState('Jack');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<TranslationKey | null>(null);

  const save = async (value: string) => {
    const trimmed = value.trim();
    if (trimmed.length < 2 || trimmed.length > 20) {
      setError('assistant.nameInvalid');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await updateProfile({ assistant_name: trimmed });
    } catch (e) {
      setError(errorMessageKey(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen footer={<Button label={t('nameAssistant.done')} icon="checkmark" loading={saving} onPress={() => void save(name)} />}>
      <View style={styles.content}>
        <View style={styles.heading}>
          <IconCircle icon="sparkles" size={64} />
          <AppText variant="title">{t('assistant.nameTitle')}</AppText>
          <AppText color="textMuted">{t('nameAssistant.subtitle')}</AppText>
        </View>

        <TextField label={t('assistant.nameLabel')} value={name} onChangeText={setName} maxLength={20} autoCapitalize="words" />
        <View style={[styles.chips, { flexDirection: row }]}>
          {SUGGESTIONS.map((s) => (
            <Button key={s} label={s} variant={s === name ? 'secondary' : 'outline'} size="md" fullWidth={false} onPress={() => setName(s)} />
          ))}
        </View>
        {error ? <InlineMessage tone="error" message={t(error)} /> : null}

        <View style={[styles.about, { backgroundColor: colors.surfaceAlt }]}>
          <AppText variant="label">{t('nameAssistant.whatTitle', { name: name.trim() || 'Jack' })}</AppText>
          {CAN_DO.map((item) => (
            <View key={item.key} style={[styles.canRow, { flexDirection: row }]}>
              <Ionicons name={item.icon} size={18} color={colors.primary} />
              <AppText variant="caption" color="textMuted" style={styles.flex}>
                {t(item.key)}
              </AppText>
            </View>
          ))}
          <Chip label={t('nameAssistant.example')} tint="surface" textColor="text" />
          <AppText variant="small" color="textSubtle">
            {t('nameAssistant.safety')}
          </AppText>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { gap: spacing.lg },
  heading: { gap: spacing.sm },
  chips: { flexWrap: 'wrap', gap: spacing.sm },
  about: { gap: spacing.sm, padding: spacing.lg, borderRadius: 16 },
  canRow: { alignItems: 'center', gap: spacing.sm },
});
