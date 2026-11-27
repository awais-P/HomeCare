// Builds the standalone release APK of the HomeCare app (customers and partners), without a
// phone or emulator:   node scripts/build-apk.mjs   (or: npm run apk)
//   add --clean to regenerate the native project, --all-abis to include 32-bit/emulator CPUs
// 1. expo prebuild --platform android  → apps/<app>/android (generated, not committed)
// 2. Gradle assembleRelease            → apps/<app>/android/app/build/outputs/apk/release/app-release.apk
// Gradle is called by its full path, so it also works where Windows won't run programs from the
// current folder by name (NoDefaultCurrentDirectoryInExePath).
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const app = 'mobile';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const appDir = join(root, 'apps', app);
const androidDir = join(appDir, 'android');
const windows = process.platform === 'win32';

const run = (command, args, cwd, hint) => {
  console.log(`\n> ${command} ${args.join(' ')}   (in ${cwd})`);
  // CMake 4 refuses project files written for CMake < 3.5 unless told a minimum policy version.
  const env = { ...process.env, CMAKE_POLICY_VERSION_MINIMUM: process.env.CMAKE_POLICY_VERSION_MINIMUM ?? '3.5' };
  const result = spawnSync(command, args, { cwd, stdio: 'inherit', shell: windows, env });
  if (result.status !== 0) {
    if (hint) console.error(`\n${hint}`);
    process.exit(result.status ?? 1);
  }
};

if (!process.env.ANDROID_HOME && !process.env.ANDROID_SDK_ROOT) {
  console.warn('Warning: ANDROID_HOME is not set. Set it to your Android SDK folder (Android Studio → SDK Manager → "Android SDK Location").');
}

// Regenerate the native project only when it is missing or the app config changed since the last
// prebuild (or with --clean). Regenerating deletes the folder, which fails if anything has it open.
const stamp = join(androidDir, '.prebuild-stamp');
const newest = Math.max(
  ...['app.json', 'app.config.js', 'package.json']
    .map((f) => join(appDir, f))
    .filter((f) => existsSync(f))
    .map((f) => statSync(f).mtimeMs),
);
const stale = !existsSync(stamp) || statSync(stamp).mtimeMs < newest;
if (process.argv.includes('--clean') || !existsSync(join(androidDir, 'build.gradle')) || stale) {
  run(
    'npx',
    ['expo', 'prebuild', '--platform', 'android', '--clean'],
    appDir,
    `If it says EBUSY / "resource busy or locked": something has apps/${app}/android open. Close Android Studio,\n` +
      'any Explorer window or terminal inside that folder, run "adb kill-server", and if needed close VS Code; then try again.',
  );
  writeFileSync(stamp, new Date().toISOString());
} else {
  console.log('\nNative project is up to date (use --clean to regenerate it).');
}

// Use the newest CMake 3.30+ installed in the SDK (long Windows paths; see plugins/with-android-cmake.js).
const cmakePlugin = createRequire(import.meta.url)('../plugins/with-android-cmake.js');
const cmake = cmakePlugin.installedCmake();
if (!cmake) {
  console.error(
    '\nCMake 3.30 or newer is not installed in the Android SDK. In Android Studio: Settings → Languages & Frameworks →\n' +
      'Android SDK → "SDK Tools" tab → tick "Show Package Details" → under CMake tick the newest 3.31.x (or newer) → Apply.\n' +
      'Then run this again.',
  );
  process.exit(1);
}
const appGradle = join(androidDir, 'app', 'build.gradle');
const gradleText = readFileSync(appGradle, 'utf8');
const pinned = cmakePlugin.setCmakeVersion(gradleText, cmake);
if (pinned !== gradleText) writeFileSync(appGradle, pinned);
console.log(`\nUsing CMake ${cmake}`);

// Gradle only re-bundles the JavaScript when source files change, not when .env does (EXPO_PUBLIC_*
// values are baked into the bundle). Removing the previous bundle output makes it rebuild every time.
for (const dir of ['generated/assets/react', 'generated/res/react', 'generated/sourcemaps/react', 'intermediates/sourcemaps/react']) {
  rmSync(join(androidDir, 'app', 'build', dir), { recursive: true, force: true });
}

const gradlew = join(androidDir, windows ? 'gradlew.bat' : 'gradlew');
if (!existsSync(gradlew)) {
  console.error(`Gradle wrapper not found at ${gradlew}`);
  process.exit(1);
}
// Test builds: 64-bit ARM only (practically every Android phone of recent years) — about four
// times less C++ to compile. Pass --all-abis for a build that also runs on old 32-bit phones and emulators.
const abis = process.argv.includes('--all-abis') ? 'armeabi-v7a,arm64-v8a,x86,x86_64' : 'arm64-v8a';
run(windows ? `"${gradlew}"` : gradlew, ['assembleRelease', `-PreactNativeArchitectures=${abis}`], androidDir);

const apk = join(androidDir, 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk');
console.log(existsSync(apk) ? `\nAPK ready: ${apk}` : '\nBuild finished, but the APK was not found where expected.');
