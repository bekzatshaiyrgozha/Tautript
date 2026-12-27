// Colors follow the Figma design: deep green accent on a soft green-grey background.
export const colors = {
  background: '#F1F5F2',
  card: '#FFFFFF',
  primary: '#3C7A6B',
  primaryDark: '#1F4D40',
  primarySoft: '#E3EEE9',
  accent: '#D4572A',
  text: '#15231D',
  muted: '#5F6B66',
  border: '#DDE5E0',
  inputBorder: '#8C8C8C',
  placeholder: '#9B9B9B',
  disabled: '#A9A9A9',
  codeBox: '#E3E3E3',
  error: '#C62828',
  heart: '#E0475B',
  warning: '#FFF3D2',
  warningText: '#7A5200',
  link: '#2F6FDE',
  overlay: 'rgba(0,0,0,0.35)',
};

export const radius = { sm: 8, md: 12, lg: 16, pill: 999 };

/**
 * JUZ40 font family (Regular / Medium / Bold), loaded in app/_layout.tsx.
 * Custom fonts don't follow fontWeight on iOS, so pick the weight with fontFamily instead.
 */
export const fonts = {
  regular: 'Juz40-Regular',
  medium: 'Juz40-Medium',
  bold: 'Juz40-Bold',
};

/** Bottom space a tab screen leaves so the floating tab bar doesn't cover its last item. */
export const TAB_BAR_SPACE = 100;
