// Expo config plugin: makes the Android native (C++) build use a newer CMake.
//
// Why: React Native's C++ build nests the project's full path twice, so on Windows some object
// files get paths over 260 characters. CMake 3.22 (the Android default) ignores Windows' long-path
// setting and fails with "Filename longer than 260 characters"; CMake 3.30+ handles long paths when
// LongPathsEnabled is on.
//
// The version is the newest CMake 3.30+ installed in the Android SDK (Android Studio → SDK Manager →
// SDK Tools → "Show Package Details" → CMake), falling back to 3.31.6.
// Used by apps/mobile (app.json → plugins). Runs on every `expo prebuild`;
// scripts/build-apk.mjs also re-checks it before each build.
const fs = require('node:fs');
const path = require('node:path');
const { withAppBuildGradle } = require('expo/config-plugins');

const MARKER = '// homecare: cmake version';
const FALLBACK = '3.31.6';

const parse = (v) => v.split('.').map((n) => Number.parseInt(n, 10) || 0);
const newer = (a, b) => {
  const [x, y] = [parse(a), parse(b)];
  for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0);
  return false;
};

/** Newest CMake >= 3.30 in the Android SDK, or null. */
function installedCmake(sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT) {
  if (!sdk) return null;
  const dir = path.join(sdk, 'cmake');
  if (!fs.existsSync(dir)) return null;
  return fs
    .readdirSync(dir)
    .filter((v) => /^\d+\.\d+\.\d+$/.test(v) && !newer('3.30.0', v))
    .reduce((best, v) => (!best || newer(v, best) ? v : best), null);
}

/** Adds or updates `externalNativeBuild { cmake { version } }` in android/app/build.gradle. */
function setCmakeVersion(contents, version) {
  if (contents.includes(MARKER)) {
    return contents.replace(/(\/\/ homecare: cmake version\s*externalNativeBuild\s*\{\s*cmake\s*\{\s*version\s*")[^"]+(")/, `$1${version}$2`);
  }
  return contents.replace(
    /android\s*\{/,
    (match) => `${match}\n    ${MARKER}\n    externalNativeBuild {\n        cmake {\n            version "${version}"\n        }\n    }\n`,
  );
}

module.exports = function withAndroidCmake(config, props = {}) {
  const version = props.version ?? installedCmake() ?? FALLBACK;
  return withAppBuildGradle(config, (c) => {
    c.modResults.contents = setCmakeVersion(c.modResults.contents, version);
    return c;
  });
};

module.exports.setCmakeVersion = setCmakeVersion;
module.exports.installedCmake = installedCmake;
module.exports.FALLBACK = FALLBACK;
