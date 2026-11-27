import Ionicons from '@expo/vector-icons/Ionicons';
import { router, type Href } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ComponentProps, type ReactNode } from 'react';
import { Animated, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatE164ForDisplay, useAuth } from '@homecare/shared/auth';
import { useI18n, useRowDirection, type TranslationKey } from '@homecare/shared/i18n';
import { avatarUrl } from '@homecare/shared/lib';
import { radius, setThemePreference, spacing, useColors, useColorSchemeName, type ColorScheme } from '@homecare/shared/theme';
import { AppText, Avatar, Button, Divider, SegmentedControl } from '@homecare/shared/ui';

import { useAppMode } from '@/features/mode/app-mode';
import { switchToCustomerMode, switchToPartnerMode } from '@/features/mode/switch-mode';

type IconName = ComponentProps<typeof Ionicons>['name'];
type Item = { icon: IconName; label: TranslationKey; href?: Href; disabled?: boolean };

const MenuContext = createContext<{ open: () => void } | null>(null);

/** Opens the side menu (the ☰ button on each main screen). */
export function useMenu() {
  const ctx = useContext(MenuContext);
  if (!ctx) throw new Error('useMenu must be used inside MenuProvider');
  return ctx;
}

/** Round ☰ button for the top-left corner of a main screen. */
export function MenuButton({ floating = false }: { floating?: boolean }) {
  const { t } = useI18n();
  const colors = useColors();
  const { open } = useMenu();
  return (
    <Pressable
      onPress={open}
      accessibilityRole="button"
      accessibilityLabel={t('menu.open')}
      hitSlop={8}
      style={({ pressed }) => [
        styles.menuButton,
        floating && styles.menuButtonFloating,
        { backgroundColor: pressed ? colors.surfaceAlt : colors.surface, borderColor: colors.border },
      ]}>
      <Ionicons name="menu" size={24} color={colors.text} />
    </Pressable>
  );
}

/**
 * Side menu like inDrive: profile at the top, the main places, theme, and a big button at the
 * bottom to switch between customer mode and rider mode.
 */
export function MenuProvider({ children }: { children: ReactNode }) {
  const [visible, setVisible] = useState(false);
  const { width } = useWindowDimensions();
  const panelWidth = Math.min(340, Math.round(width * 0.84));
  // An Animated.Value made once (state, not a ref, so it can be read while rendering).
  const [slide] = useState(() => new Animated.Value(0));

  const open = useCallback(() => setVisible(true), []);
  useEffect(() => {
    if (visible) Animated.timing(slide, { toValue: 1, duration: 220, useNativeDriver: true }).start();
  }, [visible, slide]);
  const close = useCallback(
    (then?: () => void) => {
      Animated.timing(slide, { toValue: 0, duration: 180, useNativeDriver: true }).start(() => {
        setVisible(false);
        then?.();
      });
    },
    [slide],
  );

  const value = useMemo(() => ({ open }), [open]);

  return (
    <MenuContext.Provider value={value}>
      {children}
      <Modal visible={visible} transparent animationType="none" onRequestClose={() => close()} statusBarTranslucent>
        <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: slide }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => close()} accessibilityLabel="Close menu" />
        </Animated.View>
        <Animated.View
          style={[
            styles.panel,
            { width: panelWidth, transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [-panelWidth, 0] }) }] },
          ]}>
          <MenuContent onNavigate={(href) => close(() => router.navigate(href))} onAction={(fn) => close(fn)} onClose={() => close()} />
        </Animated.View>
      </Modal>
    </MenuContext.Provider>
  );
}

function MenuContent({
  onNavigate,
  onAction,
  onClose,
}: {
  onNavigate: (href: Href) => void;
  onAction: (fn: () => void) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const colors = useColors();
  const row = useRowDirection();
  const insets = useSafeAreaInsets();
  const scheme = useColorSchemeName();
  const { profile } = useAuth();
  const mode = useAppMode();
  const partnerMode = mode === 'partner';

  const items: Item[] = partnerMode
    ? [
        { icon: 'speedometer-outline', label: 'menu.partnerHome', href: '/partner' },
        { icon: 'receipt-outline', label: 'riderOrders.title', href: '/partner/orders' },
        { icon: 'settings-outline', label: 'menu.settings', href: '/partner/account' },
        { icon: 'help-circle-outline', label: 'account.help', disabled: true },
      ]
    : [
        { icon: 'home-outline', label: 'menu.home', href: '/' },
        { icon: 'receipt-outline', label: 'menu.orders', href: '/orders' },
        { icon: 'location-outline', label: 'account.addresses', href: '/addresses' },
        { icon: 'mic-outline', label: 'menu.assistant', href: '/assistant' },
        { icon: 'settings-outline', label: 'menu.settings', href: '/account' },
        { icon: 'help-circle-outline', label: 'account.help', disabled: true },
      ];

  return (
    <View style={[styles.content, { backgroundColor: colors.background }]}>
      {/* Profile */}
      <Pressable
        onPress={() => onNavigate('/edit-profile')}
        accessibilityRole="button"
        accessibilityLabel={t('menu.profile')}
        style={[styles.header, { paddingTop: insets.top + spacing.lg, backgroundColor: colors.brand, flexDirection: row }]}>
        <Avatar name={profile?.full_name} uri={avatarUrl(profile?.avatar_path)} size={56} />
        <View style={styles.flex}>
          <AppText variant="heading" color="onBrand" numberOfLines={1}>
            {profile?.full_name ?? ''}
          </AppText>
          {profile?.phone ? (
            <AppText variant="caption" color="onBrand" style={styles.dim}>
              {'⁦' + formatE164ForDisplay(profile.phone) + '⁩'}
            </AppText>
          ) : null}
          <AppText variant="small" color="onBrand" style={styles.dim}>
            {t('menu.profile')} ›
          </AppText>
        </View>
        <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('common.back')}>
          <Ionicons name="close" size={24} color={colors.onBrand} />
        </Pressable>
      </Pressable>

      <ScrollView style={styles.flex} contentContainerStyle={styles.list}>
        {items.map((item) => (
          <Pressable
            key={item.label}
            disabled={item.disabled || !item.href}
            onPress={() => item.href && onNavigate(item.href)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.item, { flexDirection: row }, pressed && { backgroundColor: colors.surfaceAlt }, item.disabled && styles.disabled]}>
            <Ionicons name={item.icon} size={22} color={colors.text} />
            <AppText variant="bodyStrong" style={styles.flex}>
              {item.label === 'menu.assistant' ? t('assistant.ask', { name: profile?.assistant_name ?? 'Jack' }) : t(item.label)}
            </AppText>
            {item.disabled ? (
              <AppText variant="small" color="textSubtle">
                {t('common.comingSoon')}
              </AppText>
            ) : null}
          </Pressable>
        ))}

        <Divider />
        <View style={styles.theme}>
          <AppText variant="label" color="textMuted">
            {t('menu.theme')}
          </AppText>
          <SegmentedControl<ColorScheme>
            accessibilityLabel={t('menu.theme')}
            value={scheme}
            onChange={setThemePreference}
            options={[
              { value: 'light', label: t('menu.light') },
              { value: 'dark', label: t('menu.dark') },
            ]}
          />
        </View>
      </ScrollView>

      {/* The big mode switch, like inDrive's "Driver mode" */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.lg, borderTopColor: colors.border }]}>
        <Button
          label={t(partnerMode ? 'menu.customerMode' : 'menu.riderMode')}
          icon={partnerMode ? 'person' : 'bicycle'}
          onPress={() => onAction(() => (partnerMode ? void switchToCustomerMode(true) : switchToPartnerMode()))}
        />
        <AppText variant="small" color="textSubtle" align="center">
          {t(partnerMode ? 'menu.customerModeHint' : 'menu.riderModeHint')}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  dim: { opacity: 0.85 },
  backdrop: { backgroundColor: 'rgba(0,0,0,0.45)' },
  panel: { position: 'absolute', top: 0, bottom: 0, left: 0 },
  content: { flex: 1, borderTopRightRadius: radius.xl, borderBottomRightRadius: radius.xl, overflow: 'hidden' },
  header: { alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingBottom: spacing.lg },
  list: { paddingVertical: spacing.sm },
  item: { alignItems: 'center', gap: spacing.lg, paddingHorizontal: spacing.xl, minHeight: 52 },
  disabled: { opacity: 0.5 },
  theme: { gap: spacing.sm, paddingHorizontal: spacing.xl, paddingVertical: spacing.lg },
  footer: { gap: spacing.sm, padding: spacing.lg, borderTopWidth: 1 },
  menuButton: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  menuButtonFloating: {
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
});
