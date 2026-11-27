import { Stack, type Href } from 'expo-router';

import { usePushNotifications, type PushData } from '@homecare/shared/push';

import { AddressesProvider } from '@/features/addresses/addresses-provider';
import { MenuProvider } from '@/features/menu/side-menu';
import { setAppMode, useAppMode } from '@/features/mode/app-mode';

/** Where a tapped notification leads. `data.app` says which side it is for. */
function routeForPush(data: PushData): Href | null {
  const thread = data.job_id ? { kind: 'job', id: data.job_id } : data.order_id ? { kind: 'order', id: data.order_id } : null;
  if (data.app === 'partner') {
    setAppMode('partner');
    if (data.kind === 'dispute_update' && thread) return { pathname: '/report/[kind]/[id]', params: thread };
    if (data.kind === 'chat_message' && thread) return { pathname: '/chat/[kind]/[id]', params: { ...thread, as: 'partner' } };
    if (data.kind === 'new_offer' || data.kind === 'new_job_offer') return '/partner';
    if (data.job_id) return { pathname: '/partner/work/[id]', params: { id: data.job_id } };
    if (data.order_id) return { pathname: '/partner/delivery/[id]', params: { id: data.order_id } };
    return '/partner';
  }
  if (data.kind === 'dispute_update' && thread) return { pathname: '/report/[kind]/[id]', params: thread };
  if (data.kind === 'chat_message' && thread) return { pathname: '/chat/[kind]/[id]', params: thread };
  // Admin alerts (SOS, disputes) have no customer screen; the admin dashboard handles them.
  if (data.kind === 'sos_alert' || data.kind === 'dispute_raised') return null;
  if (data.job_id) return { pathname: '/job/[id]', params: { id: data.job_id } };
  if (data.order_id) return { pathname: '/order/[id]', params: { id: data.order_id } };
  return null;
}

export default function AppLayout() {
  const mode = useAppMode();
  // One registration per phone; notifications for both modes arrive on it.
  usePushNotifications('customer', routeForPush);

  return (
    <AddressesProvider>
      <MenuProvider>
      <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
        {/* Customer mode */}
        <Stack.Protected guard={mode === 'customer'} redirectTo="/partner">
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="order/new" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="order/[id]" />
          <Stack.Screen name="job/new" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="job/[id]" />
          <Stack.Screen name="assistant" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="addresses" />
          <Stack.Screen name="address/pick" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="address/details" />
        </Stack.Protected>
        {/* Partner mode (riders and ustaads) */}
        <Stack.Protected guard={mode === 'partner'} redirectTo="/">
          <Stack.Screen name="partner" />
        </Stack.Protected>
        {/* Both modes */}
        <Stack.Screen name="edit-profile" />
        <Stack.Screen name="change-phone" />
        <Stack.Screen name="change-phone-verify" />
        <Stack.Screen name="delete-account" />
        <Stack.Screen name="chat/[kind]/[id]" />
        <Stack.Screen name="sos" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="report/[kind]/[id]" />
      </Stack>
      </MenuProvider>
    </AddressesProvider>
  );
}
