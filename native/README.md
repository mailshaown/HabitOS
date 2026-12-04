# Native Widgets & Smartwatch Companions

**Status:** `Requires native validation`

These native templates implement the UI and data contracts for:
- **iOS WidgetKit** (`native/ios-widget/BloomieWidget.swift`) — Today's Progress & Next Daily Bloom
- **Android Glance** (`native/android-widget/BloomieGlanceWidget.kt`) — Today's Progress & Quick Water Log
- **Apple Watch (SwiftUI + WatchConnectivity)** (`native/watchos/BloomieWatchView.swift`) — Daily Progress, Habit Completion, Water Log, Focus Toggle
- **Wear OS (Kotlin + Data Layer)** (`native/wearos/BloomieWearActivity.kt`) — Daily Progress & Quick Habit Completion

## Platform Requirements & Limitations
- Building and testing iOS WidgetKit and Apple Watch targets requires **macOS + Xcode 16+** and `npx expo prebuild --platform ios`.
- Building and testing Android Glance and Wear OS targets requires **Android Studio / Android SDK** and `npx expo prebuild --platform android`.
- Cross-device events must include an `idempotency_key` (`deviceId + habitId + eventDate`) so Watch/Phone sync never creates duplicate completions or Bloom Seeds.
