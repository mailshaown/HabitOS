# MASCOT_ANIMATION.md — Milo Animation Architecture

## Character Identity: Milo

Milo is an original, adorable red panda with:
- Warm terracotta-rust fur (`#D96B43`), cream facial markings (`#FAF2E6`), deep espresso ears/paws/tail rings (`#3B2822`), and expressive dark eyes with warm highlights.
- Consistent proportions: rounded head, soft chubby torso, small paws, and a large striped tail.
- Non-punitive emotional design: Milo is always supportive, calm, or encouraging—never sick, hungry, or angry.

## Implementation Architecture

- **Renderer:** Layered vector artwork (`react-native-svg`) driven by `react-native-reanimated` shared values for 60fps native-thread transforms (breathing scale, ear wiggle, tail sway, eye blink, bounce, floating props).
- **State Machine:** `MascotState` enum covering all 25 required states:
  `idle`, `blinking`, `greeting`, `waving`, `walking`, `running`, `thinking`, `listening`, `reading`, `writing`, `studying`, `exercising`, `meditating`, `drinking_water`, `stretching`, `sleeping`, `waking_up`, `gardening`, `celebrating`, `dancing`, `encouraging`, `reflecting`, `focus_mode`, `calm_recovery`, `milestone_celebration`.
- **Ambient Loop:** Subtle breathing + periodic blinking + gentle tail sway.
- **Reduced Motion:** When `reducedMotion` is enabled (via OS setting or Bloomie accessibility toggle), continuous loops and bounces are disabled, rendering clean static poses with gentle opacity transitions.
- **Extensible Companion Registry:** `CompanionSpecies` (`milo_red_panda` active; `capybara`, `fox`, `owl`, `rabbit`, `penguin`, `koala`, `otter`, `cat` registered in schema/types for future releases).
