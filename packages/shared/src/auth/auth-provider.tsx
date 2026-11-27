import type { Session } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { AppState } from 'react-native';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { useI18n } from '../i18n/i18n-provider';
import type { Profile, ProfileUpdate } from '../lib/database.types';
import { readJson, writeJson } from '../lib/storage';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

/**
 * Where the user is in the sign-in journey. The root layout uses this to decide which
 * route group (auth / onboarding / app) is reachable.
 */
export type AuthGate = 'loading' | 'signedOut' | 'needsPhone' | 'needsProfile' | 'ready' | 'profileError';

/** Signed-in sessions last two days; then the person signs in again (security). */
const SESSION_MAX_MS = 2 * 24 * 60 * 60 * 1000;
/** Email / Google accounts confirm their phone with an SMS code again every 15 days. */
export const PHONE_RECHECK_MS = 15 * 24 * 60 * 60 * 1000;

/** True when the phone was confirmed with a code within the last 15 days. */
export function phoneRecentlyVerified(verifiedAt: string | null | undefined, now = Date.now()) {
  return !!verifiedAt && now - new Date(verifiedAt).getTime() < PHONE_RECHECK_MS;
}

/** Where Google sends the user back to (a deep link into the app; see app/auth-callback.tsx). */
export const AUTH_CALLBACK_PATH = 'auth-callback';

type AuthContextValue = {
  gate: AuthGate;
  session: Session | null;
  profile: Profile | null;
  /** Sends an SMS code. Throws a Supabase error on failure. */
  sendOtp: (phoneE164: string) => Promise<void>;
  /** Verifies the SMS code and signs in. Throws a Supabase error on failure. */
  verifyOtp: (phoneE164: string, code: string) => Promise<void>;
  /** Emails a 6-digit sign-in code (creates the account if needed). */
  sendEmailOtp: (email: string) => Promise<void>;
  verifyEmailOtp: (email: string, code: string) => Promise<void>;
  /** Opens Google sign-in in the browser. Resolves false if the user closed it. */
  signInWithGoogle: () => Promise<boolean>;
  /** Email / Google accounts: texts a code to add a phone number (required). */
  sendLinkPhoneOtp: (phoneE164: string) => Promise<void>;
  verifyLinkPhoneOtp: (phoneE164: string, code: string) => Promise<void>;
  /** Saves the date of birth (once; CNIC is optional). Throws a Postgres error such as too_young. */
  saveIdentity: (dateOfBirth: string, cnic?: string) => Promise<void>;
  /** Phone already on the account: text a code to confirm it again (every 15 days for email / Google). */
  sendRecheckOtp: (phoneE164: string) => Promise<void>;
  verifyRecheckOtp: (phoneE164: string, code: string) => Promise<void>;
  /** Reloads the profile in the background (keeps showing the current one meanwhile). */
  refreshProfile: () => void;
  /** Updates the signed-in user's profile. Throws on failure. */
  updateProfile: (patch: ProfileUpdate) => Promise<Profile>;
  retryProfile: () => void;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const profileCacheKey = (userId: string) => `homecare.profile.${userId}`;

/** Result of the last profile load. Applies only while it matches the signed-in user. */
type ProfileResult =
  | { status: 'ready'; userId: string; profile: Profile }
  | { status: 'error'; userId: string };

const beforeSignOutHooks = new Set<() => Promise<void>>();

/** Runs `hook` (while still signed in) every time the user signs out. Returns a remover. */
export function addBeforeSignOut(hook: () => Promise<void>) {
  beforeSignOutHooks.add(hook);
  return () => {
    beforeSignOutHooks.delete(hook);
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { setLanguage } = useI18n();
  // Without Supabase settings there is no session to restore, so we are "loaded" immediately.
  const [sessionLoaded, setSessionLoaded] = useState(!isSupabaseConfigured);
  const [session, setSession] = useState<Session | null>(null);
  const [profileResult, setProfileResult] = useState<ProfileResult | null>(null);
  const [profileReloadToken, setProfileReloadToken] = useState(0);
  const languageSyncedFor = useRef<string | null>(null);

  // 1. Session: restore from storage, then follow sign-in / sign-out / token refresh events.
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (active) setSession(data.session);
      })
      .finally(() => {
        if (active) setSessionLoaded(true);
      });

    // Keep this callback synchronous: awaiting other Supabase calls inside it can deadlock.
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const userId = session?.user.id ?? null;

  // 2. Profile: load whenever the signed-in user changes. Falls back to a cached copy offline.
  useEffect(() => {
    if (!userId) return;
    let active = true;

    (async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();
      if (!active) return;

      if (data) {
        writeJson(profileCacheKey(userId), data);
        setProfileResult({ status: 'ready', userId, profile: data });
        return;
      }
      const cached = readJson<Profile>(profileCacheKey(userId));
      if (cached) {
        setProfileResult({ status: 'ready', userId, profile: cached });
        return;
      }
      if (__DEV__ && error) console.warn('[auth] profile load failed', error);
      setProfileResult({ status: 'error', userId });
    })();

    return () => {
      active = false;
    };
  }, [userId, profileReloadToken]);

  // Anything loaded for a previous user (or before sign-out) is ignored.
  const currentProfile = profileResult && profileResult.userId === userId ? profileResult : null;
  const profile = currentProfile?.status === 'ready' ? currentProfile.profile : null;

  // A returning user on a new phone gets the language saved on their profile (once per sign-in).
  useEffect(() => {
    if (!profile || !profile.full_name) return;
    if (languageSyncedFor.current === profile.id) return;
    languageSyncedFor.current = profile.id;
    setLanguage(profile.language);
  }, [profile, setLanguage]);

  const gate: AuthGate = useMemo(() => {
    if (!sessionLoaded) return 'loading';
    if (!session) return 'signedOut';
    // Everyone needs a verified phone (riders and ustaads call on it), like inDrive.
    if (!session.user.phone) return 'needsPhone';
    if (!currentProfile) return 'loading';
    if (currentProfile.status === 'error') return 'profileError';
    const p = currentProfile.profile;
    // Email / Google accounts confirm the number again every 15 days (phone sign-ins do it each time).
    if (!phoneRecentlyVerified(p.phone_verified_at)) return 'needsPhone';
    return p.full_name && p.identity_done && p.assistant_name ? 'ready' : 'needsProfile';
  }, [sessionLoaded, session, currentProfile]);

  const sendOtp = useCallback(async (phoneE164: string) => {
    const { error } = await supabase.auth.signInWithOtp({ phone: phoneE164 });
    if (error) throw error;
  }, []);

  const verifyOtp = useCallback(async (phoneE164: string, code: string) => {
    const { error } = await supabase.auth.verifyOtp({ phone: phoneE164, token: code, type: 'sms' });
    if (error) throw error;
    // Signing in with an SMS code also confirms the phone (for the 15-day check).
    await supabase.rpc('mark_phone_verified');
  }, []);

  const sendEmailOtp = useCallback(async (email: string) => {
    const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
    if (error) throw error;
  }, []);

  const verifyEmailOtp = useCallback(async (email: string, code: string) => {
    const { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'email' });
    if (error) throw error;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const redirectTo = Linking.createURL(AUTH_CALLBACK_PATH);
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo, skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } },
    });
    if (error) throw error;
    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (result.type !== 'success') return false;
    const { queryParams } = Linking.parse(result.url);
    const code = typeof queryParams?.code === 'string' ? queryParams.code : null;
    if (!code) throw new Error(String(queryParams?.error_description ?? 'google_failed'));
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
    if (exchangeError) throw exchangeError;
    return true;
  }, []);

  const sendLinkPhoneOtp = useCallback(async (phoneE164: string) => {
    const { error } = await supabase.auth.updateUser({ phone: phoneE164 });
    if (error) throw error;
  }, []);

  const verifyLinkPhoneOtp = useCallback(async (phoneE164: string, code: string) => {
    const { error } = await supabase.auth.verifyOtp({ phone: phoneE164, token: code, type: 'phone_change' });
    if (error) throw error;
    // The session now carries the phone; refresh so the gate sees it straight away, and reload the
    // profile (the database marked the new number as verified).
    await supabase.auth.refreshSession();
    setProfileReloadToken((n) => n + 1);
  }, []);

  const sendRecheckOtp = useCallback(async (phoneE164: string) => {
    const { error } = await supabase.auth.signInWithOtp({ phone: phoneE164, options: { shouldCreateUser: false } });
    if (error) throw error;
  }, []);

  const verifyRecheckOtp = useCallback(async (phoneE164: string, code: string) => {
    const { error } = await supabase.auth.verifyOtp({ phone: phoneE164, token: code, type: 'sms' });
    if (error) throw error;
    const { error: markError } = await supabase.rpc('mark_phone_verified');
    if (markError) throw markError;
    setProfileReloadToken((n) => n + 1);
  }, []);

  const refreshProfile = useCallback(() => setProfileReloadToken((n) => n + 1), []);

  const saveIdentity = useCallback(
    async (dateOfBirth: string, cnic?: string) => {
      if (!userId) throw new Error('Not signed in');
      const { error } = await supabase.rpc('save_identity', { p_date_of_birth: dateOfBirth, p_cnic: cnic ?? null });
      if (error) throw error;
      setProfileResult((prev) =>
        prev?.status === 'ready' && prev.userId === userId ? { ...prev, profile: { ...prev.profile, identity_done: true } } : prev,
      );
    },
    [userId],
  );

  const updateProfile = useCallback(
    async (patch: ProfileUpdate) => {
      if (!userId) throw new Error('Not signed in');
      const { data, error } = await supabase
        .from('profiles')
        .update(patch)
        .eq('id', userId)
        .select('*')
        .single();
      if (error) throw error;
      writeJson(profileCacheKey(userId), data);
      setProfileResult({ status: 'ready', userId, profile: data });
      return data;
    },
    [userId],
  );

  const retryProfile = useCallback(() => {
    setProfileResult(null); // back to 'loading' while we try again
    setProfileReloadToken((n) => n + 1);
  }, []);

  const signOut = useCallback(async () => {
    if (userId) writeJson(profileCacheKey(userId), null);
    languageSyncedFor.current = null;
    // e.g. stop push notifications for this phone (needs the session, so before signing out)
    for (const hook of beforeSignOutHooks) await hook().catch(() => undefined);
    // 'local' signs out this phone only; it also clears the session when offline.
    await supabase.auth.signOut({ scope: 'local' });
  }, [userId]);

  // Sessions last two days from the last sign-in; after that, sign in again.
  const lastSignIn = session?.user.last_sign_in_at;
  useEffect(() => {
    if (!lastSignIn) return;
    const check = () => {
      if (Date.now() - new Date(lastSignIn).getTime() >= SESSION_MAX_MS) void signOut();
    };
    check();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => sub.remove();
  }, [lastSignIn, signOut]);

  const value = useMemo<AuthContextValue>(
    () => ({
      gate,
      session,
      profile,
      sendOtp,
      verifyOtp,
      sendEmailOtp,
      verifyEmailOtp,
      signInWithGoogle,
      sendLinkPhoneOtp,
      verifyLinkPhoneOtp,
      saveIdentity,
      sendRecheckOtp,
      verifyRecheckOtp,
      refreshProfile,
      updateProfile,
      retryProfile,
      signOut,
    }),
    [
      sendRecheckOtp,
      verifyRecheckOtp,
      refreshProfile,
      gate,
      session,
      profile,
      sendOtp,
      verifyOtp,
      sendEmailOtp,
      verifyEmailOtp,
      signInWithGoogle,
      sendLinkPhoneOtp,
      verifyLinkPhoneOtp,
      saveIdentity,
      updateProfile,
      retryProfile,
      signOut,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
