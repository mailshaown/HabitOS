import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '@/theme';
import { typography } from '@/theme/tokens';

interface BloomieLogoProps {
  size?: number;
  showWordmark?: boolean;
}

export function BloomieLogo({
  size = 36,
  showWordmark = true,
}: BloomieLogoProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Circle cx="32" cy="32" r="30" fill={colors.primary} />
        {/* Stylized sprout + Milo ear silhouette */}
        <Path
          d="M32 48 C32 34, 32 28, 32 22"
          stroke={colors.primaryText}
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <Path
          d="M32 32 C22 30, 17 22, 22 16 C29 16, 33 23, 32 32 Z"
          fill={colors.secondary}
        />
        <Path
          d="M32 28 C42 26, 47 18, 42 12 C35 12, 31 19, 32 28 Z"
          fill={colors.accentPeach}
        />
      </Svg>
      {showWordmark && (
        <Text
          style={[
            styles.wordmark,
            { color: colors.textPrimary, fontFamily: typography.headingFont },
          ]}
        >
          bloomie.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  wordmark: {
    fontSize: 24,
    letterSpacing: -0.5,
  },
});
