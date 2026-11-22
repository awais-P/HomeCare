# Sign-in with phone, Google or email

HomeCare signs people in like inDrive:

1. **Welcome** → *Continue with phone number*, **Google** or **Email**.
2. Phone: SMS code → done. Google / email: after signing in, **a phone number is required** — the app
   asks for it and texts a code (riders and ustaads call customers on it).
3. **About you** (once, everyone): name (filled in from Google), date of birth (18+) and CNIC
   (13 digits, one account per CNIC, cannot be changed later except by support). Optional email and
   the app language.

Date of birth and CNIC live in the private `identities` table: only the person and admins can read
them. Run [`supabase/SETUP_11_SIGNUP_AND_NEARBY.sql`](../supabase/SETUP_11_SIGNUP_AND_NEARBY.sql)
first. Phone sign-in works as before; Google and email need switching on once (below). Until then
the app says "This sign-in option isn't turned on yet" and people can use their phone number.

## Email (6-digit code, ~2 minutes)

1. Supabase dashboard → **Authentication → Sign In / Providers → Email**: enabled.
2. **Authentication → Emails → Templates → Magic Link**: put the code in the email, for example:

   ```html
   <h2>Your HomeCare code</h2>
   <p>Enter this code in the app: <strong>{{ .Token }}</strong></p>
   ```

   (The app asks for the code, it does not use links.) Do the same in the **Confirm signup**
   template, which is used the first time an address signs in.
3. Supabase's built-in email sender is limited to a few emails per hour — fine for testing. Before
   launch, add your own SMTP sender (Authentication → Emails → SMTP settings).

## Google (~10 minutes)

1. https://console.cloud.google.com → create (or pick) a project → **APIs & Services → OAuth consent
   screen**: app name HomeCare, your support email, "External". Add yourself as a test user while
   it is in testing mode.
2. **Credentials → Create credentials → OAuth client ID → Web application.**
   Authorized redirect URI: `https://<your-project-ref>.supabase.co/auth/v1/callback`
   (shown in Supabase under Authentication → Providers → Google as "Callback URL").
3. Supabase → **Authentication → Sign In / Providers → Google**: enable, paste the **Client ID** and
   **Client secret**.
4. Supabase → **Authentication → URL Configuration → Redirect URLs**: add
   `homecare://auth-callback` (the phone app). For the browser preview also add
   `http://localhost:8081/auth-callback`.
5. Rebuild the APK only if you changed the app; these settings take effect straight away.

## Phone numbers for testing

The Supabase test numbers (Authentication → Providers → Phone → "Test phone numbers and OTPs") work
for signing in and for the "add your phone" step after Google / email.

A number can belong to one account only: if someone signs in with Google and enters a number that
already has a HomeCare account, the app tells them to sign out and continue with that phone number.
