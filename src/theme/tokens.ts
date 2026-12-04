export type ThemeMode = 'light' | 'dark' | 'system';

export interface ColorPalette {
  mode: 'light' | 'dark';
  background: string;
  surface: string;
  surfaceAlt: string;
  surfaceElevated: string;
  primary: string;
  primaryText: string;
  secondary: string;
  accentPeach: string;
  accentLavender: string;
  accentBeige: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  success: string;
  warning: string;
  danger: string;
  cardShadow: string;
}

export const lightPalette: ColorPalette = {
  mode: 'light',
  background: '#FAF7F2',
  surface: '#FFFFFF',
  surfaceAlt: '#F2ECE1',
  surfaceElevated: '#FFFFFF',
  primary: '#36594A',
  primaryText: '#FAF7F2',
  secondary: '#A8C5A2',
  accentPeach: '#F5C7AD',
  accentLavender: '#D8D0EC',
  accentBeige: '#D9C6A5',
  textPrimary: '#29312E',
  textSecondary: '#54615C',
  textMuted: '#7E8A85',
  border: '#E6DFD3',
  success: '#3E7B5A',
  warning: '#C98548',
  danger: '#B8544E',
  cardShadow: 'rgba(41, 49, 46, 0.06)',
};

export const darkPalette: ColorPalette = {
  mode: 'dark',
  background: '#151C19',
  surface: '#202C26',
  surfaceAlt: '#1B2520',
  surfaceElevated: '#2B3931',
  primary: '#91B59B',
  primaryText: '#151C19',
  secondary: '#6B9177',
  accentPeach: '#DEA98D',
  accentLavender: '#B9ACD7',
  accentBeige: '#8E7F68',
  textPrimary: '#F4F1EA',
  textSecondary: '#BCC7C1',
  textMuted: '#86948D',
  border: '#2F3E36',
  success: '#7FC49A',
  warning: '#E2A76F',
  danger: '#E07A74',
  cardShadow: 'rgba(0, 0, 0, 0.28)',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radii = {
  sm: 10,
  md: 16,
  lg: 20,
  xl: 28,
  pill: 999,
} as const;

export const typography = {
  headingFont: 'Nunito_700Bold',
  headingSemiBold: 'Nunito_600SemiBold',
  bodyFont: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemiBold: 'Inter_600SemiBold',
  sizes: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 22,
    xxl: 28,
    hero: 32,
  },
} as const;
