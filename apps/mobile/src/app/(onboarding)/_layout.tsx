import { Stack } from 'expo-router';

import { useAuth } from '@homecare/shared/auth';

/** After signing in: add a phone (email / Google accounts), then name, date of birth and CNIC. */
export default function OnboardingLayout() {
  const { gate } = useAuth();
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Protected guard={gate === 'needsPhone'} redirectTo="/profile-setup">
        <Stack.Screen name="link-phone" />
        <Stack.Screen name="link-verify" />
      </Stack.Protected>
      <Stack.Protected guard={gate === 'needsProfile'} redirectTo="/link-phone">
        <Stack.Screen name="profile-setup" />
      </Stack.Protected>
    </Stack>
  );
}
