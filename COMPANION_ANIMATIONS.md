# COMPANION_ANIMATIONS.md — Universal Animation Controller

`CompanionMascot.tsx` drives 60fps native-thread Reanimated transforms (`translateY`, `scale`, `rotate`) with species-specific parameters:
- **Red Panda:** Playful breathing + celebratory tilt.
- **Capybara:** Slow, relaxed 2200ms breathing cycle.
- **Fox:** Energetic bounce & ear/tail energy.
- **Penguin:** Playful waddling rotation (`±5°`).
- **Rabbit:** Higher gentle hop amplitude (`-5px` to `-10px`).
- **Accessibility:** `reducedMotion` disables continuous loops immediately.
