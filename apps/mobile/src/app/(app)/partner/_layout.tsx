import { Stack } from 'expo-router';

import { PartnerProvider } from '@/features/partner/partner-provider';

/** Partner mode: application, documents, the jobs dashboard and active jobs. */
export default function PartnerLayout() {
  return (
    <PartnerProvider>
      <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="orders" />
        <Stack.Screen name="apply" />
        <Stack.Screen name="documents" />
        <Stack.Screen name="account" />
        <Stack.Screen name="delivery/[id]" />
        <Stack.Screen name="work/[id]" />
      </Stack>
    </PartnerProvider>
  );
}
