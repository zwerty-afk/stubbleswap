# StubbleSwap for Android

This companion opens the live StubbleSwap site in Android WebView. Sign-in, demo workspaces, language selection, and marketplace updates come from the deployed site. The app requests microphone or approximate location permission when StubbleSwap asks for it. An internet connection is required.

To build, install Android SDK Platform 36.1, Build Tools 36.1.0 and a JDK. Set `ANDROID_SDK_ROOT` and `JAVA_HOME`, then run `./build.sh`. On macOS the script also recognises the default Android Studio installation. It creates a locally signed debug APK in `build/`. The optional first argument selects a different output directory.

Install the APK on Android 8 or later. Keep Android System WebView updated. Some file downloads may need a full browser. For store distribution, use a dedicated release signing key and test on target devices.
