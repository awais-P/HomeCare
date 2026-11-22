import { Redirect } from 'expo-router';

/**
 * Google sign-in returns to homecare://auth-callback. The sign-in screen finishes the login itself;
 * this route only makes sure the deep link lands somewhere, and the auth gate takes it from there.
 */
export default function AuthCallbackRoute() {
  return <Redirect href="/" />;
}
