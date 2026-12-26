## Android tablet test build

Install ScrapRush.apk on Android 8 or newer with an up-to-date Android System WebView and hardware WebGL. Play in landscape. Drag left to move and right to look. Hold and drag Fire to shoot while aiming. Aim toggles zoom. Double-tap Jump or Dash for an air jump or slide. Touch Auto hides controls when a gamepad takes over. Saves stay on the device.

This offline port uses three music tracks and browser gamepad support. The Windows native mixer and DualSense driver are PC-only.

To build on Windows, run build.ps1 first, then run python android/build.py with Pillow installed, JAVA_HOME pointing to JDK 17 and ANDROID_HOME pointing to an SDK with platform 35 and build tools 35.0.0. Back up the private signing files in %LOCALAPPDATA%/ScrapRushBuild securely for future updates. Never commit them.
