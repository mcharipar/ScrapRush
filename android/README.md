## Android tablet test build

Install ScrapRush.apk on Android 8 or newer with an up-to-date Android System WebView and hardware WebGL. Play in landscape. Drag left to move and right to look. Hold and drag Fire to shoot while aiming. Aim toggles zoom. Double-tap Jump or Dash for an air jump or slide. Touch Auto hides controls when a gamepad takes over. Saves stay on the device.

This offline port uses three music tracks and browser gamepad support. The Windows native mixer and DualSense driver are PC-only.

To build on Windows, run build.ps1 first, then run python android/build.py with Pillow installed, JAVA_HOME pointing to JDK 17 and ANDROID_HOME pointing to an SDK with platform 35 and build tools 35.0.0. Back up the private signing files in %LOCALAPPDATA%/ScrapRushBuild securely for future updates. Never commit them.
## Tablet controls in 0.12.2

Choose Touch Layout from the title or pause menu. Drag buttons and the movement stick, adjust size, opacity and aim speed, and tap Save. Reset restores defaults for preview. Cancel discards the edits.

Press a controller button to activate native Android input. Test Damage in Settings checks vibration. The app requests vibration from the active controller first and falls back to the tablet if Android reports no controller vibrator. The Feedback toggle controls both. Hardware support varies.

## Motion, vibration and AYN Thor in 0.12.4

Start the game on the main display with the lower screen enabled. Settings and Controls > Motion + Haptics adjusts gyro speed (25–300%) and vibration strength (10–100%). Tap or select a value repeatedly to cycle. Auto tries the controller first. Tablet selects the handheld itself. Controller requires the controller to expose that feature to Android. Use Test Damage to check routing.

The optional lower monitor uses an Android Presentation on a compatible secondary display. It shows relative enemy positions, health, round, wave and ammunition, with Swap, Reload and Grenade touch targets. If unavailable, the main screen still has all controls. Controller sensors and multi-motor output depend on Android and device firmware.
