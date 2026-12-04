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
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import {
  ActiveAnimalSpecies,
  normalizeSpecies,
} from '@/features/companion/companionCatalog';
import { CompanionSpecies, MascotState } from '@/types/domain';

export interface CompanionMascotProps {
  species?: CompanionSpecies;
  companionName?: string;
  state?: MascotState;
  size?: number;
  reducedMotion?: boolean;
  hapticsEnabled?: boolean;
  equippedOutfit?: string | null;
  equippedAccessory?: string | null;
  onTap?: () => void;
  onPet?: () => void;
}

export function CompanionMascot({
  species = 'red_panda',
  companionName = 'Milo',
  state = 'idle',
  size = 140,
  reducedMotion = false,
  hapticsEnabled = true,
  equippedOutfit = null,
  equippedAccessory = null,
  onTap,
  onPet,
}: CompanionMascotProps) {
  const activeSpecies = normalizeSpecies(species);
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

    // Species-specific motion personality
    const bounceAmp =
      activeSpecies === 'rabbit'
        ? isEnergetic
          ? -10
          : -5
        : activeSpecies === 'capybara'
          ? -2
          : isEnergetic
            ? -7
            : -3.5;

    const duration =
      activeSpecies === 'capybara'
        ? 2200
        : isEnergetic
          ? 450
          : 1500;

    breathY.value = withRepeat(
      withSequence(
        withTiming(bounceAmp, { duration, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      false,
    );

    if (
      activeSpecies === 'penguin' ||
      state === 'waving' ||
      state === 'encouraging' ||
      state === 'dancing'
    ) {
      const angle = activeSpecies === 'penguin' ? 5 : 4;
      tiltDeg.value = withRepeat(
        withSequence(
          withTiming(-angle, { duration: 650, easing: Easing.inOut(Easing.ease) }),
          withTiming(angle, { duration: 650, easing: Easing.inOut(Easing.ease) }),
        ),
        -1,
        true,
      );
    } else {
      tiltDeg.value = withTiming(0, { duration: 300 });
    }
  }, [activeSpecies, state, reducedMotion, breathY, scale, tiltDeg]);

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
      accessibilityLabel={`${companionName} the ${activeSpecies.replace('_', ' ')}, currently ${state.replace(/_/g, ' ')}`}
      accessibilityHint={`Tap to interact with ${companionName}, or press and hold to pet`}
      style={styles.pressable}
    >
      <Animated.View style={[animatedStyle, { width: size, height: size }]}>
        <Svg width={size} height={size} viewBox="0 0 200 200">
          <Ellipse cx="100" cy="182" rx="52" ry="10" fill="rgba(41,49,46,0.12)" />

          {renderSpeciesArtwork(
            activeSpecies,
            isEyesClosed,
            isCelebrating,
            state,
            equippedOutfit,
            equippedAccessory,
          )}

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

function renderSpeciesArtwork(
  species: ActiveAnimalSpecies,
  isEyesClosed: boolean,
  isCelebrating: boolean,
  state: MascotState,
  equippedOutfit: string | null,
  equippedAccessory: string | null,
) {
  if (species === 'capybara') {
    return (
      <G>
        <Ellipse cx="98" cy="138" rx="46" ry="38" fill="#A67C52" />
        <Ellipse cx="98" cy="144" rx="28" ry="24" fill="#EBD9C3" />
        <Ellipse cx="72" cy="172" rx="12" ry="8" fill="#6E4E32" />
        <Ellipse cx="122" cy="172" rx="12" ry="8" fill="#6E4E32" />
        <Ellipse cx="62" cy="58" rx="9" ry="11" fill="#8C6440" />
        <Ellipse cx="132" cy="58" rx="9" ry="11" fill="#8C6440" />
        <Ellipse cx="98" cy="88" rx="44" ry="35" fill="#A67C52" />
        <Ellipse cx="98" cy="99" rx="24" ry="16" fill="#C49A71" />
        <Ellipse cx="66" cy="98" rx="7" ry="4" fill="#F5C7AD" opacity="0.7" />
        <Ellipse cx="130" cy="98" rx="7" ry="4" fill="#F5C7AD" opacity="0.7" />
        {renderEyes(78, 118, 82, isEyesClosed, '#29312E')}
        <Ellipse cx="98" cy="95" rx="6" ry="4" fill="#4A3423" />
        <Path d="M91 104 Q98 109 105 104" stroke="#4A3423" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        {renderExtras(equippedOutfit, equippedAccessory, 78, 118, 82)}
      </G>
    );
  }

  if (species === 'fox') {
    return (
      <G>
        <Path d="M126 146 C168 140, 184 112, 174 88 C166 72, 144 82, 134 108 Z" fill="#E0703C" />
        <Circle cx="170" cy="92" r="10" fill="#FFF5E9" />
        <Ellipse cx="96" cy="140" rx="38" ry="35" fill="#E0703C" />
        <Ellipse cx="96" cy="144" rx="22" ry="23" fill="#FFF5E9" />
        <Ellipse cx="76" cy="172" rx="11" ry="7" fill="#3B2822" />
        <Ellipse cx="116" cy="172" rx="11" ry="7" fill="#3B2822" />
        <Path d="M54 74 L46 30 L82 56 Z" fill="#E0703C" />
        <Path d="M58 66 L52 40 L74 56 Z" fill="#3B2822" />
        <Path d="M138 74 L146 30 L110 56 Z" fill="#E0703C" />
        <Path d="M134 66 L140 40 L118 56 Z" fill="#3B2822" />
        <Ellipse cx="96" cy="86" rx="44" ry="35" fill="#E0703C" />
        <Path d="M54 90 Q96 120 138 90 Q120 116 96 116 Q72 116 54 90 Z" fill="#FFF5E9" />
        {renderEyes(76, 116, 84, isEyesClosed, '#29312E')}
        <Ellipse cx="96" cy="95" rx="5.5" ry="4" fill="#3B2822" />
        <Path d="M89 103 Q96 108 103 103" stroke="#3B2822" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        {renderExtras(equippedOutfit, equippedAccessory, 76, 116, 84)}
      </G>
    );
  }

  if (species === 'penguin') {
    return (
      <G>
        <Ellipse cx="98" cy="134" rx="44" ry="42" fill="#2F3A42" />
        <Ellipse cx="98" cy="138" rx="30" ry="32" fill="#F7F9FA" />
        <Ellipse
          cx="52"
          cy={isCelebrating || state === 'waving' ? '114' : '132'}
          rx="11"
          ry="22"
          transform={isCelebrating || state === 'waving' ? 'rotate(-35 52 114)' : 'rotate(18 52 132)'}
          fill="#2F3A42"
        />
        <Ellipse
          cx="144"
          cy={isCelebrating ? '114' : '132'}
          rx="11"
          ry="22"
          transform={isCelebrating ? 'rotate(35 144 114)' : 'rotate(-18 144 132)'}
          fill="#2F3A42"
        />
        <Ellipse cx="78" cy="174" rx="14" ry="7" fill="#E89B48" />
        <Ellipse cx="118" cy="174" rx="14" ry="7" fill="#E89B48" />
        <Circle cx="98" cy="82" r="38" fill="#2F3A42" />
        <Ellipse cx="82" cy="86" rx="16" ry="18" fill="#F7F9FA" />
        <Ellipse cx="114" cy="86" rx="16" ry="18" fill="#F7F9FA" />
        <Ellipse cx="70" cy="94" rx="6" ry="3.5" fill="#F5C7AD" opacity="0.8" />
        <Ellipse cx="126" cy="94" rx="6" ry="3.5" fill="#F5C7AD" opacity="0.8" />
        {renderEyes(81, 115, 82, isEyesClosed, '#29312E')}
        <Path d="M90 92 L106 92 L98 102 Z" fill="#E89B48" />
        {renderExtras(equippedOutfit, equippedAccessory, 81, 115, 82)}
      </G>
    );
  }

  if (species === 'rabbit') {
    return (
      <G>
        <Ellipse cx="76" cy="38" rx="11" ry="30" transform="rotate(-8 76 38)" fill="#E8DDD2" />
        <Ellipse cx="76" cy="40" rx="5.5" ry="20" transform="rotate(-8 76 40)" fill="#F7C9C9" />
        <Ellipse cx="118" cy="38" rx="11" ry="30" transform="rotate(8 118 38)" fill="#E8DDD2" />
        <Ellipse cx="118" cy="40" rx="5.5" ry="20" transform="rotate(8 118 40)" fill="#F7C9C9" />
        <Ellipse cx="97" cy="140" rx="40" ry="35" fill="#E8DDD2" />
        <Ellipse cx="97" cy="144" rx="24" ry="23" fill="#FAF7F2" />
        <Ellipse cx="76" cy="172" rx="12" ry="7" fill="#D4C5B6" />
        <Ellipse cx="118" cy="172" rx="12" ry="7" fill="#D4C5B6" />
        <Ellipse cx="97" cy="88" rx="42" ry="35" fill="#E8DDD2" />
        <Ellipse cx="70" cy="96" rx="7" ry="4" fill="#F7C9C9" opacity="0.85" />
        <Ellipse cx="124" cy="96" rx="7" ry="4" fill="#F7C9C9" opacity="0.85" />
        {renderEyes(78, 116, 86, isEyesClosed, '#29312E')}
        <Ellipse cx="97" cy="94" rx="4.5" ry="3.5" fill="#E5989B" />
        <Path d="M91 101 Q97 106 103 101" stroke="#5C4D42" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        {renderExtras(equippedOutfit, equippedAccessory, 78, 116, 86)}
      </G>
    );
  }

  // Default: Red Panda (Milo)
  return (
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
      <Circle cx="172" cy="95" r="7" fill="#3B2822" />
      <Ellipse cx="96" cy="140" rx="42" ry="36" fill="#D96B43" />
      <Ellipse cx="96" cy="144" rx="25" ry="24" fill="#FAF2E6" />
      <Ellipse cx="74" cy="172" rx="13" ry="8" fill="#3B2822" />
      <Ellipse cx="118" cy="172" rx="13" ry="8" fill="#3B2822" />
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
      <Path d="M52 72 L44 38 L76 54 Z" fill="#D96B43" />
      <Path d="M55 66 L50 45 L70 55 Z" fill="#FAF2E6" />
      <Path d="M140 72 L148 38 L116 54 Z" fill="#D96B43" />
      <Path d="M137 66 L142 45 L122 55 Z" fill="#FAF2E6" />
      <Ellipse cx="96" cy="84" rx="46" ry="38" fill="#D96B43" />
      <Ellipse cx="76" cy="68" rx="9" ry="5" fill="#FAF2E6" />
      <Ellipse cx="116" cy="68" rx="9" ry="5" fill="#FAF2E6" />
      <Ellipse cx="68" cy="96" rx="14" ry="11" fill="#FAF2E6" />
      <Ellipse cx="124" cy="96" rx="14" ry="11" fill="#FAF2E6" />
      <Ellipse cx="96" cy="98" rx="18" ry="14" fill="#FAF2E6" />
      <Ellipse cx="66" cy="95" rx="7" ry="4" fill="#F5C7AD" opacity="0.85" />
      <Ellipse cx="126" cy="95" rx="7" ry="4" fill="#F5C7AD" opacity="0.85" />
      {renderEyes(76, 116, 83, isEyesClosed, '#29312E')}
      <Ellipse cx="96" cy="93" rx="5.5" ry="4" fill="#3B2822" />
      <Path d="M89 101 Q96 107 103 101" stroke="#3B2822" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      {renderExtras(equippedOutfit, equippedAccessory, 76, 116, 83)}
    </G>
  );
}

function renderEyes(
  leftX: number,
  rightX: number,
  y: number,
  closed: boolean,
  color: string,
) {
  if (closed) {
    return (
      <G>
        <Path
          d={`M${leftX - 7} ${y} Q${leftX} ${y + 6} ${leftX + 7} ${y}`}
          stroke={color}
          strokeWidth="3.2"
          strokeLinecap="round"
          fill="none"
        />
        <Path
          d={`M${rightX - 7} ${y} Q${rightX} ${y + 6} ${rightX + 7} ${y}`}
          stroke={color}
          strokeWidth="3.2"
          strokeLinecap="round"
          fill="none"
        />
      </G>
    );
  }
  return (
    <G>
      <Circle cx={leftX} cy={y} r="6" fill={color} />
      <Circle cx={leftX + 2} cy={y - 2.2} r="2" fill="#FFFFFF" />
      <Circle cx={rightX} cy={y} r="6" fill={color} />
      <Circle cx={rightX + 2} cy={y - 2.2} r="2" fill="#FFFFFF" />
    </G>
  );
}

function renderExtras(
  equippedOutfit: string | null,
  equippedAccessory: string | null,
  leftEyeX: number,
  rightEyeX: number,
  eyeY: number,
) {
  return (
    <G>
      {equippedOutfit === 'outfit_gardener' && (
        <G>
          <Path
            d="M66 135 Q96 142 126 135 L122 168 Q96 176 70 168 Z"
            fill="#36594A"
          />
          <Rect x="76" y="122" width="8" height="18" rx="4" fill="#36594A" />
          <Rect x="108" y="122" width="8" height="18" rx="4" fill="#36594A" />
        </G>
      )}
      {equippedAccessory === 'scarf_sage' && (
        <G>
          <Path
            d="M64 114 Q96 128 128 114 Q130 124 124 126 Q96 138 68 126 Z"
            fill="#A8C5A2"
          />
          <Rect x="105" y="120" width="13" height="24" rx="6" fill="#8FB388" />
        </G>
      )}
      {equippedAccessory === 'glasses_round' && (
        <G>
          <Circle cx={leftEyeX} cy={eyeY} r="10.5" stroke="#36594A" strokeWidth="2.5" fill="none" />
          <Circle cx={rightEyeX} cy={eyeY} r="10.5" stroke="#36594A" strokeWidth="2.5" fill="none" />
          <Path d={`M${leftEyeX + 10.5} ${eyeY} L${rightEyeX - 10.5} ${eyeY}`} stroke="#36594A" strokeWidth="2.5" />
        </G>
      )}
    </G>
  );
}

const styles = StyleSheet.create({
  pressable: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
