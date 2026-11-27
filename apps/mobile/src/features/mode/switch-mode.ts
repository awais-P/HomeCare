import { router } from 'expo-router';

import { addBeforeSignOut } from '@homecare/shared/auth';
import { supabase } from '@homecare/shared/lib';

import { stopBackgroundSharing } from '@/features/partner/background-location';

import { setAppMode } from './app-mode';

/** Customer → partner mode (apply, go online, take jobs). */
export function switchToPartnerMode() {
  setAppMode('partner');
  // The mode guard in (app)/_layout moves the screen; this makes sure we land on partner home.
  setTimeout(() => router.replace('/partner'), 0);
}

/**
 * Partner → customer mode. Goes offline first and stops background location sharing, so a
 * partner is never offered jobs while using the app as a customer.
 */
export async function switchToCustomerMode(isOnline: boolean) {
  if (isOnline) await supabase.rpc('set_partner_online', { p_online: false });
  await stopBackgroundSharing().catch(() => undefined);
  setAppMode('customer');
  setTimeout(() => router.replace('/'), 0);
}

/**
 * Signing out ends rider mode: offline, no location sharing, and the next person to sign in on
 * this phone starts in customer mode (nothing is tracked until they go online themselves).
 */
addBeforeSignOut(async () => {
  await supabase.rpc('set_partner_online', { p_online: false });
  await stopBackgroundSharing().catch(() => undefined);
  setAppMode('customer');
});
