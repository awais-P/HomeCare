import { Stack } from 'expo-router';

import { useAuth } from '@homecare/shared/auth';

/**
 * After signing in: add / confirm a phone (email and Google accounts), then name and date of birth,
 * then name the assistant.
 */
export default function OnboardingLayout() {
  const { gate, profile } = useAuth();
  const detailsDone = Boolean(profile?.full_name && profile.identity_done);
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Protected guard={gate === 'needsPhone'} redirectTo="/profile-setup">
        <Stack.Screen name="link-phone" />
        <Stack.Screen name="link-verify" />
      </Stack.Protected>
      <Stack.Protected guard={gate === 'needsProfile' && !detailsDone} redirectTo={gate === 'needsPhone' ? '/link-phone' : '/assistant-name'}>
        <Stack.Screen name="profile-setup" />
      </Stack.Protected>
      <Stack.Protected guard={gate === 'needsProfile' && detailsDone} redirectTo={gate === 'needsPhone' ? '/link-phone' : '/profile-setup'}>
        <Stack.Screen name="assistant-name" />
      </Stack.Protected>
    </Stack>
  );
}
