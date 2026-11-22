# Testing on phones (standalone APKs)

We build **standalone release APKs** on the laptop with the Android SDK and copy them to phones.
A release APK contains all the app code, so it runs anywhere with internet and talks to Supabase
directly. (A dev build from `npm run android` instead loads its code from the laptop.)

**One app, one APK** (like inDrive): customers order and book; riders and ustaads use the same app
and switch to **partner mode** (Account → *Earn with HomeCare*; back with the ⇄ button on partner home).

| App | Package | Build command (repo root) | APK file afterwards |
| --- | --- | --- | --- |
| HomeCare | `pk.homecare.app` | `npm run apk` | `apps/mobile/android/app/build/outputs/apk/release/app-release.apk` |

If a phone still has the old separate *HomeCare Partner* app (`pk.homecare.partner`), uninstall it.

## One-time laptop setup

1. Install **Android Studio** (https://developer.android.com/studio). On first start let it
   install the Android SDK, Platform-Tools and an SDK Platform.
2. Set environment variables (Windows: *Edit the system environment variables*):
   - `ANDROID_HOME` = `%LOCALAPPDATA%\Android\Sdk`
   - add `%ANDROID_HOME%\platform-tools` to `Path`
   - `JAVA_HOME` = the JDK 17 folder (already installed under `%LOCALAPPDATA%\Programs\Java`), or
     Android Studio's own `jbr` folder.
3. Open a new terminal and check: `adb --version` and `java -version` (17).

## Before building

- `apps/mobile/.env` must have the Supabase URL and publishable key
  (they are baked into the APK when it is built; change them → rebuild).
- Optional, for push notifications: `apps/mobile/google-services.json`
  (`docs/PUSH_NOTIFICATIONS.md`).
- Supabase: run `SETUP_01` … `SETUP_10` in order (`docs/SUPABASE_SETUP.md`), add test phone numbers,
  make yourself an admin. For the voice assistant also deploy its function (`docs/VOICE_ASSISTANT.md`).

## Build and install

```bash
npm run apk
```

It generates the native project (`apps/mobile/android`, not committed) and runs Gradle's
`assembleRelease`. No phone or emulator is needed. The first build takes 10–20+ minutes (Gradle
downloads); later ones a few minutes.

Copy `app-release.apk` to the phone (USB, Google Drive, WhatsApp to yourself), open it, and allow
*Install unknown apps* for the app you opened it from. With a phone on USB (*USB debugging* on) you
can also install directly: `adb install -r apps\mobile\android\app\build\outputs\apk\release\app-release.apk`.

**Android SDK somewhere else (e.g. installed on D:)?** Point `ANDROID_HOME` at that folder (the
"Android SDK Location" in Android Studio → SDK Manager), add its `platform-tools` to `Path`, then
open a new terminal.

**Low on space on C:?** Gradle keeps several GB of downloads in `C:\Users\<you>\.gradle`. Set the
user environment variable `GRADLE_USER_HOME` to a folder on another drive (e.g. `D:\.gradle`) and
move the existing folder there. The SDK (NDK, build tools) goes to `ANDROID_HOME`, and build output
stays in the project folder.

These APKs are signed with the debug key: fine for testing, not for the Play Store (that needs an
upload key, Phase 8).

## A test errand on two phones

1. Phone A: HomeCare → sign in with a test number → Account → **Earn with HomeCare** (partner mode) → apply as a rider (documents) → admin panel
   (`npm run admin` on the laptop) → approve → back on phone A go **Online**.
2. Phone B: HomeCare (customer mode) → sign in with another test number → address inside a pilot zone →
   **Sauda Run** → type a list or record a voice note → place the order.
3. Phone A gets the offer within a few seconds (30 s to accept) → accept → **I'm at the shop** →
   try **Item not available?** → phone B answers yes/no → bill amount + photo → on the way →
   delivered.
4. Phone B watches the status and the rider on the map, then rates the rider.

**An ustaad job:** on phone A apply as an ustaad instead (pick a trade, e.g. plumber), get approved, go
online. On phone B tap **Ustaad** → plumber → describe the problem → **Come now** → book. Phone A
accepts the offer → on my way → arrived → sends a price → phone B approves → phone A marks the
work done. Phone B rates the ustaad and can save them as a favourite; within 7 days it can book a
free revisit with **Problem came back?**

**Chat:** once a rider or ustaad has accepted, both phones show a **Chat** button on the order
or booking (with the number of new messages). Riders and ustaads have one-tap replies ("I'm at the
shop", "I'm at your door"). The admin panel shows each chat and can reply as support.

**Location while locked:** when a partner goes online, the app asks to share location while the phone
is locked. On Android 11+ this opens Settings: choose **Allow all the time**. A notification ("you
are online") stays while sharing; going offline stops it. Some phones (Xiaomi, Oppo, Vivo, Huawei)
also need HomeCare set to "No restrictions" for battery, or they stop it after a while.

**Safety:** on an active order or booking both modes show **SOS** (call 15 / 1122 or alert the team,
which appears in admin → Safety) and **Report a problem** (also up to 7 days after). The customer
also gets **Share trip with family** once `EXPO_PUBLIC_SITE_URL` points at the hosted website. In
Account, "Prefer a woman rider or ustaad" asks women partners first.

Both phones need location on. The rider must be within 5 km of the delivery address
(`dispatch_radius_km` in admin → Settings) for offers.

## Not tested yet on real phones

Native map (MapLibre), GPS, camera, microphone and notifications have only been checked in the
browser preview and by the type checker. Also new since the last APKs: the one-app partner mode, the
blue brand (icons, splash, fonts) — check the mode switch both ways and Urdu text on the phone. Expect small fixes after the first install.
