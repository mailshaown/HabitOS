import React from 'react';
import { StyleSheet, View, ViewProps } from 'react-native';
import { radii, spacing, useTheme } from '@/theme';

interface CardProps extends ViewProps {
  elevated?: boolean;
  padding?: keyof typeof spacing;
}

export function Card({
  elevated = false,
  padding = 'lg',
  style,
  children,
  ...rest
}: CardProps) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: elevated ? colors.surfaceElevated : colors.surface,
          borderColor: colors.border,
          padding: spacing[padding],
          shadowColor: colors.cardShadow,
        },
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.lg,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 2,
  },
});
