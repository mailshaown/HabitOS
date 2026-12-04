import React, { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Ellipse,
  G,
  Path,
  Rect,
} from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { MascotState } from '@/types/domain';

interface MiloMascotProps {
  state?: MascotState;
  size?: number;
  reducedMotion?: boolean;
  hapticsEnabled?: boolean;
  equippedOutfit?: string | null;
  equippedAccessory?: string | null;
  onTap?: () => void;
  onPet?: () => void;
}

export function MiloMascot({
  state = 'idle',
  size = 140,
  reducedMotion = false,
  hapticsEnabled = true,
  equippedOutfit = null,
  equippedAccessory = null,
  onTap,
  onPet,
}: MiloMascotProps) {
  const breathY = useSharedValue(0);
  const scale = useSharedValue(1);
  const tiltDeg = useSharedValue(0);

  useEffect(() => {
    cancelAnimation(breathY);
    cancelAnimation(scale);
    cancelAnimation(tiltDeg);

    if (reducedMotion) {
      breathY.value = 0;
      scale.value = 1;
      tiltDeg.value = 0;
      return;
    }

    const isEnergetic =
      state === 'celebrating' ||
      state === 'dancing' ||
      state === 'milestone_celebration' ||
      state === 'running';

    const bounceAmp = isEnergetic ? -7 : -3;
    const duration = isEnergetic ? 450 : 1600;

    breathY.value = withRepeat(
      withSequence(
        withTiming(bounceAmp, {
          duration,
          easing: Easing.inOut(Easing.ease),
        }),
        withTiming(0, { duration, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      false,
    );

    if (state === 'waving' || state === 'encouraging' || state === 'dancing') {
      tiltDeg.value = withRepeat(
        withSequence(
          withTiming(-4, { duration: 600, easing: Easing.inOut(Easing.ease) }),
          withTiming(4, { duration: 600, easing: Easing.inOut(Easing.ease) }),
        ),
        -1,
        true,
      );
    } else {
      tiltDeg.value = withTiming(0, { duration: 300 });
    }
  }, [state, reducedMotion, breathY, scale, tiltDeg]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: breathY.value },
      { scale: scale.value },
      { rotate: `${tiltDeg.value}deg` },
    ],
  }));

  const handlePress = () => {
    if (hapticsEnabled) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    if (!reducedMotion) {
      scale.set(
        withSequence(
          withTiming(1.07, { duration: 110 }),
          withTiming(1, { duration: 150 }),
        ),
      );
    }
    onTap?.();
  };

  const handleLongPress = () => {
    if (hapticsEnabled) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {},
      );
    }
    onPet?.();
  };

  const isEyesClosed =
    state === 'sleeping' ||
    state === 'meditating' ||
    state === 'calm_recovery' ||
    state === 'blinking';

  const isCelebrating =
    state === 'celebrating' ||
    state === 'dancing' ||
    state === 'milestone_celebration';

  const isReadingOrStudying =
    state === 'reading' || state === 'studying' || state === 'writing';

  return (
    <Pressable
      onPress={handlePress}
      onLongPress={handleLongPress}
      accessibilityRole="button"
      accessibilityLabel={`Milo the red panda, currently ${state.replace(/_/g, ' ')}`}
      accessibilityHint="Tap to interact with Milo, or press and hold to pet Milo"
      style={styles.pressable}
    >
      <Animated.View style={[animatedStyle, { width: size, height: size }]}>
        <Svg width={size} height={size} viewBox="0 0 200 200">
          {/* Soft ground shadow */}
          <Ellipse cx="100" cy="182" rx="52" ry="10" fill="rgba(41,49,46,0.12)" />

          {/* Large Striped Red Panda Tail */}
          <G>
            <Path
              d="M128 145 C165 142, 182 118, 174 96 C167 78, 144 85, 134 110 Z"
              fill="#D96B43"
            />
            <Path
              d="M150 132 C162 128, 170 118, 168 109"
              stroke="#3B2822"
              strokeWidth="9"
              strokeLinecap="round"
              fill="none"
            />
            <Path
              d="M162 104 C169 98, 173 92, 171 88"
              stroke="#3B2822"
              strokeWidth="8"
              strokeLinecap="round"
              fill="none"
            />
            <Circle cx="172" cy="95" r="7" fill="#3B2822" />
          </G>

          {/* Rounded Body */}
          <Ellipse cx="96" cy="140" rx="42" ry="36" fill="#D96B43" />
          {/* Cream Belly Patch */}
          <Ellipse cx="96" cy="144" rx="25" ry="24" fill="#FAF2E6" />

          {/* Optional Gardener Overalls */}
          {equippedOutfit === 'outfit_gardener' && (
            <G>
              <Path
                d="M66 135 Q96 142 126 135 L122 168 Q96 176 70 168 Z"
                fill="#36594A"
              />
              <Rect x="76" y="122" width="8" height="18" rx="4" fill="#36594A" />
              <Rect x="108" y="122" width="8" height="18" rx="4" fill="#36594A" />
              <Circle cx="80" cy="136" r="2.5" fill="#D9C6A5" />
              <Circle cx="112" cy="136" r="2.5" fill="#D9C6A5" />
            </G>
          )}

          {/* Small Paws / Feet */}
          <Ellipse cx="74" cy="172" rx="13" ry="8" fill="#3B2822" />
          <Ellipse cx="118" cy="172" rx="13" ry="8" fill="#3B2822" />

          {/* Arms */}
          <Ellipse
            cx="57"
            cy={isCelebrating || state === 'waving' ? '114' : '134'}
            rx="11"
            ry="16"
            transform={
              isCelebrating || state === 'waving'
                ? 'rotate(-35 57 114)'
                : 'rotate(20 57 134)'
            }
            fill="#3B2822"
          />
          <Ellipse
            cx="135"
            cy={isCelebrating ? '114' : '134'}
            rx="11"
            ry="16"
            transform={
              isCelebrating ? 'rotate(35 135 114)' : 'rotate(-20 135 134)'
            }
            fill="#3B2822"
          />

          {/* Optional Cozy Sage Scarf */}
          {equippedAccessory === 'scarf_sage' && (
            <G>
              <Path
                d="M64 114 Q96 128 128 114 Q130 124 124 126 Q96 138 68 126 Z"
                fill="#A8C5A2"
              />
              <Rect
                x="105"
                y="120"
                width="13"
                height="24"
                rx="6"
                fill="#8FB388"
              />
            </G>
          )}

          {/* Ears */}
          <Path d="M52 72 L44 38 L76 54 Z" fill="#D96B43" />
          <Path d="M55 66 L50 45 L70 55 Z" fill="#FAF2E6" />
          <Path d="M140 72 L148 38 L116 54 Z" fill="#D96B43" />
          <Path d="M137 66 L142 45 L122 55 Z" fill="#FAF2E6" />

          {/* Head */}
          <Ellipse cx="96" cy="84" rx="46" ry="38" fill="#D96B43" />

          {/* Cream Eyebrow Spots */}
          <Ellipse cx="76" cy="68" rx="9" ry="5" fill="#FAF2E6" />
          <Ellipse cx="116" cy="68" rx="9" ry="5" fill="#FAF2E6" />

          {/* Cream Cheek & Muzzle Markings */}
          <Ellipse cx="68" cy="96" rx="14" ry="11" fill="#FAF2E6" />
          <Ellipse cx="124" cy="96" rx="14" ry="11" fill="#FAF2E6" />
          <Ellipse cx="96" cy="98" rx="18" ry="14" fill="#FAF2E6" />

          {/* Rosy Cheeks */}
          <Ellipse cx="66" cy="95" rx="7" ry="4" fill="#F5C7AD" opacity="0.85" />
          <Ellipse cx="126" cy="95" rx="7" ry="4" fill="#F5C7AD" opacity="0.85" />

          {/* Expressive Eyes */}
          {isEyesClosed ? (
            <G>
              <Path
                d="M69 83 Q76 89 83 83"
                stroke="#29312E"
                strokeWidth="3.2"
                strokeLinecap="round"
                fill="none"
              />
              <Path
                d="M109 83 Q116 89 123 83"
                stroke="#29312E"
                strokeWidth="3.2"
                strokeLinecap="round"
                fill="none"
              />
            </G>
          ) : (
            <G>
              <Circle cx="76" cy="83" r="6.5" fill="#29312E" />
              <Circle cx="78" cy="80.5" r="2.2" fill="#FFFFFF" />
              <Circle cx="116" cy="83" r="6.5" fill="#29312E" />
              <Circle cx="118" cy="80.5" r="2.2" fill="#FFFFFF" />
            </G>
          )}

          {/* Optional Reading Glasses */}
          {equippedAccessory === 'glasses_round' && (
            <G>
              <Circle
                cx="76"
                cy="83"
                r="11"
                stroke="#36594A"
                strokeWidth="2.5"
                fill="none"
              />
              <Circle
                cx="116"
                cy="83"
                r="11"
                stroke="#36594A"
                strokeWidth="2.5"
                fill="none"
              />
              <Path d="M87 83 L105 83" stroke="#36594A" strokeWidth="2.5" />
            </G>
          )}

          {/* Nose & Warm Smile */}
          <Ellipse cx="96" cy="93" rx="5.5" ry="4" fill="#3B2822" />
          <Path
            d="M89 101 Q96 107 103 101"
            stroke="#3B2822"
            strokeWidth="2.6"
            strokeLinecap="round"
            fill="none"
          />

          {/* State-Specific Props */}
          {isReadingOrStudying && (
            <G>
              <Rect
                x="72"
                y="134"
                width="48"
                height="28"
                rx="4"
                fill="#FFFFFF"
                stroke="#36594A"
                strokeWidth="2.5"
              />
              <Path d="M96 134 L96 162" stroke="#36594A" strokeWidth="2" />
            </G>
          )}

          {state === 'drinking_water' && (
            <Path
              d="M146 66 C146 66 154 78 154 83 A8 8 0 1 1 138 83 C138 78 146 66 146 66 Z"
              fill="#7FC4E8"
            />
          )}

          {isCelebrating && (
            <G>
              <Circle cx="36" cy="48" r="4" fill="#F5C7AD" />
              <Circle cx="162" cy="44" r="5" fill="#A8C5A2" />
              <Circle cx="152" cy="28" r="3.5" fill="#D8D0EC" />
            </G>
          )}
        </Svg>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressable: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
