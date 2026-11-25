/**
 * Design Tokens Reference
 *
 * This file documents all design tokens used throughout the Aurved Admin application.
 * Extracted from tailwind.config.js and src/index.css for a single-source reference.
 *
 * Token Structure:
 * - Colors: Full palettes (50–950) for each color family
 * - Spacing: Named spacing scale (Tailwind defaults + custom)
 * - Typography: Font families, sizes, weights
 * - Shadows: Card, hover, and colored shadow definitions
 * - Borders: Border-radius and default border colors
 * - Animations: Animation names, timings, and keyframe references
 * - Accessibility: Focus styles, keyboard navigation, high-contrast support
 *
 * Note: This is a documentation file. Live values are sourced from tailwind.config.js
 * and tailwind utilities. When updating tokens, update the config first, then reflect changes here.
 */

// ============================================================================
// COLORS
// ============================================================================

export interface ColorPalette {
  50: string;
  100: string;
  200: string;
  300: string;
  400: string;
  500: string;
  600: string;
  700: string;
  800: string;
  900: string;
  950?: string;
}

export const colors = {
  /**
   * App Background
   * Soft beige page background for reduced eye strain.
   * Cards and sidebar remain white for content contrast.
   */
  app: '#f7f2ea',

  /**
   * Primary: Copper / Warm Brown
   * Brand color used for buttons, links, and key interactions.
   * primary-700 (#a05a3c) used for buttons to meet WCAG AA contrast (5.2:1) with white text.
   * primary-500 (#c08968) is the original brand copper for accents and logos.
   */
  primary: {
    50: '#fdf8f6',
    100: '#f2e8e5',
    200: '#eaddd7',
    300: '#e0cec7',
    400: '#d2bab0',
    500: '#c08968', // Main Copper
    600: '#b67554',
    700: '#a05a3c', // Button color (5.2:1 contrast)
    800: '#8b4513',
    900: '#5d2e0d',
  } as ColorPalette,

  /**
   * Secondary: Sky Blue
   * Alternative accent color for secondary actions and informational elements.
   */
  secondary: {
    50: '#f0f9ff',
    100: '#e0f2fe',
    200: '#bae6fd',
    300: '#7dd3fc',
    400: '#38bdf8',
    500: '#0ea5e9',
    600: '#0284c7',
    700: '#0369a1',
    800: '#075985',
    900: '#0c4a6e',
  } as ColorPalette,

  /**
   * Success: Green
   * Used for positive states, confirmations, and success messages.
   */
  success: {
    50: '#f0fdf4',
    100: '#dcfce7',
    200: '#bbf7d0',
    300: '#86efac',
    400: '#4ade80',
    500: '#22c55e',
    600: '#16a34a',
    700: '#15803d',
    800: '#166534',
    900: '#14532d',
  } as ColorPalette,

  /**
   * Warning: Amber
   * Used for warnings, cautions, and pending states.
   */
  warning: {
    50: '#fffbeb',
    100: '#fef3c7',
    200: '#fde68a',
    300: '#fcd34d',
    400: '#fbbf24',
    500: '#f59e0b',
    600: '#d97706',
    700: '#b45309',
    800: '#92400e',
    900: '#78350f',
  } as ColorPalette,

  /**
   * Danger: Red
   * Used for errors, destructive actions, and negative states.
   */
  danger: {
    50: '#fef2f2',
    100: '#fee2e2',
    200: '#fecaca',
    300: '#fca5a5',
    400: '#f87171',
    500: '#ef4444',
    600: '#dc2626',
    700: '#b91c1c',
    800: '#991b1b',
    900: '#7f1d1d',
  } as ColorPalette,

  /**
   * Charcoal: Dark Gray
   * Primary text and dark element color.
   */
  charcoal: {
    50: '#f6f6f6',
    100: '#e7e7e7',
    200: '#d1d1d1',
    300: '#b0b0b0',
    400: '#888888',
    500: '#6d6d6d',
    600: '#5d5d5d',
    700: '#4f4f4f',
    800: '#454545',
    900: '#3d3d3d',
    950: '#262626',
  } as ColorPalette,

  /**
   * Warm: Beige / Taupe
   * Subtle neutral for borders, dividers, and light backgrounds.
   */
  warm: {
    50: '#fafaf9',
    100: '#f5f5f4',
    200: '#e7e5e4', // Default border color
    300: '#d6d3d1', // Default input border color
    400: '#a8a29e',
    500: '#78716c',
  } as ColorPalette,

  /**
   * Neutral: Light Gray (alias for Warm, used in new components)
   * Flexible neutral for backgrounds, text, and borders.
   */
  neutral: {
    50: '#fafaf9',
    100: '#f5f5f4',
    200: '#e7e5e4',
    300: '#d6d3d1',
    400: '#a8a29e',
    500: '#78716c',
    600: '#57534e',
    700: '#44403c',
    800: '#292524',
    900: '#1c1917',
    950: '#0c0a09',
  } as ColorPalette,
};

// ============================================================================
// SPACING
// ============================================================================

export interface SpacingScale {
  xs: string;
  sm: string;
  md: string;
  lg: string;
  xl: string;
  '2xl': string;
  '3xl': string;
  '4xl': string;
  '5xl': string;
  '6xl': string;
  '7xl': string;
  '8xl': string;
  '9xl': string;
  '10xl': string;
  '12xl': string;
  '14xl': string;
  '16xl': string;
  '18': string; // Custom
  '88': string; // Custom
}

export const spacing: SpacingScale = {
  // Tailwind defaults (0.25rem = 4px base)
  xs: '0.5rem', // 8px
  sm: '1rem', // 16px
  md: '1.5rem', // 24px
  lg: '2rem', // 32px
  xl: '2.5rem', // 40px
  '2xl': '3rem', // 48px
  '3xl': '3.75rem', // 60px
  '4xl': '4.5rem', // 72px
  '5xl': '6rem', // 96px
  '6xl': '7.5rem', // 120px
  '7xl': '9rem', // 144px
  '8xl': '10.5rem', // 168px
  '9xl': '12rem', // 192px
  '10xl': '14rem', // 224px
  '12xl': '16rem', // 256px
  '14xl': '18rem', // 288px
  '16xl': '20rem', // 320px
  // Custom extensions
  '18': '4.5rem', // 72px
  '88': '22rem', // 352px
};

// ============================================================================
// TYPOGRAPHY
// ============================================================================

export interface FontSizeScale {
  xs: string;
  sm: string;
  base: string;
  lg: string;
  xl: string;
  '2xl': string;
  '3xl': string;
  '4xl': string;
  '5xl': string;
  '6xl': string;
  '7xl': string;
  '8xl': string;
  '9xl': string;
}

export interface FontWeightScale {
  thin: number;
  extralight: number;
  light: number;
  normal: number;
  medium: number;
  semibold: number;
  bold: number;
  extrabold: number;
  black: number;
}

export const fontSize: FontSizeScale = {
  xs: '0.75rem', // 12px
  sm: '0.875rem', // 14px
  base: '1rem', // 16px
  lg: '1.125rem', // 18px
  xl: '1.25rem', // 20px
  '2xl': '1.5rem', // 24px
  '3xl': '1.875rem', // 30px
  '4xl': '2.25rem', // 36px
  '5xl': '3rem', // 48px
  '6xl': '3.75rem', // 60px
  '7xl': '4.5rem', // 72px
  '8xl': '6rem', // 96px
  '9xl': '8rem', // 128px
};

export const fontWeight: FontWeightScale = {
  thin: 100,
  extralight: 200,
  light: 300,
  normal: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
  extrabold: 800,
  black: 900,
};

export const fontFamily = {
  sans: 'Inter, system-ui, -apple-system, sans-serif',
};

// ============================================================================
// SHADOWS
// ============================================================================

export interface ShadowTokens {
  card: string;
  'card-hover': string;
  'lg-colored': string;
}

export const shadows: ShadowTokens = {
  /**
   * Card shadow: Subtle elevation for card components
   */
  card: '0 2px 8px rgba(0, 0, 0, 0.08)',

  /**
   * Card hover shadow: Elevated shadow for interactive card hover state
   */
  'card-hover':
    '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',

  /**
   * Large colored shadow: Warm brown shadow for depth and brand presence
   * Uses primary color (copper) with transparency
   */
  'lg-colored': '0 10px 25px -5px rgba(192, 137, 104, 0.15)',
};

// ============================================================================
// BORDERS
// ============================================================================

export interface BorderTokens {
  radius: {
    lg: string;
    xl: string;
    '2xl': string;
  };
  colors: {
    default: string; // warm-200
    input: string; // warm-300
  };
}

export const border: BorderTokens = {
  radius: {
    lg: '12px',
    xl: '16px',
    '2xl': '20px',
  },
  colors: {
    default: colors.warm[200],
    input: colors.warm[300],
  },
};

// ============================================================================
// ANIMATIONS
// ============================================================================

export interface AnimationTokens {
  fadeIn: {
    name: string;
    duration: string;
    easing: string;
  };
  slideUp: {
    name: string;
    duration: string;
    easing: string;
  };
  slideDown: {
    name: string;
    duration: string;
    easing: string;
  };
  scaleIn: {
    name: string;
    duration: string;
    easing: string;
  };
}

export const animations: AnimationTokens = {
  /**
   * Fade In: Smooth opacity transition
   * Keyframes: 0% opacity 0 → 100% opacity 1
   */
  fadeIn: {
    name: 'fadeIn',
    duration: '0.3s',
    easing: 'ease-in-out',
  },

  /**
   * Slide Up: Entrance from bottom
   * Keyframes: 0% translateY(100%) → 100% translateY(0)
   */
  slideUp: {
    name: 'slideUp',
    duration: '0.3s',
    easing: 'ease-out',
  },

  /**
   * Slide Down: Entrance from top
   * Keyframes: 0% translateY(-100%) → 100% translateY(0)
   */
  slideDown: {
    name: 'slideDown',
    duration: '0.3s',
    easing: 'ease-out',
  },

  /**
   * Scale In: Entrance with scale and opacity
   * Keyframes: 0% scale(0.95) opacity 0 → 100% scale(1) opacity 1
   */
  scaleIn: {
    name: 'scaleIn',
    duration: '0.2s',
    easing: 'ease-out',
  },
};

// ============================================================================
// ACCESSIBILITY
// ============================================================================

export interface AccessibilityTokens {
  focus: {
    color: string;
    outlineWidth: string;
    outlineOffset: string;
  };
  skipLink: {
    color: string;
    backgroundColor: string;
    fontWeight: string;
    padding: string;
    borderRadius: string;
    boxShadow: string;
  };
  reducedMotion: {
    animationDuration: string;
    animationIterationCount: string;
    transitionDuration: string;
  };
  highContrast: {
    text: string;
    borders: string;
    focusOutlineWidth: string;
  };
}

export const accessibility: AccessibilityTokens = {
  /**
   * Focus Styles: Keyboard navigation indicator
   * Color: #a05a3c (primary-700, copper brown)
   * Provides 5.2:1 contrast against white backgrounds (WCAG AA)
   * 2px outline with 2px offset for clear visibility
   */
  focus: {
    color: '#a05a3c',
    outlineWidth: '2px',
    outlineOffset: '2px',
  },

  /**
   * Skip Link: Hidden link to bypass navigation
   * Visible on focus for keyboard users
   * White background with copper text, elevated shadow
   * Positioned at top-left corner on :focus
   */
  skipLink: {
    color: '#a05a3c',
    backgroundColor: '#ffffff',
    fontWeight: '600',
    padding: '0.5rem 1rem',
    borderRadius: '0.75rem',
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
  },

  /**
   * Reduced Motion: Respect prefers-reduced-motion media query
   * Applied when user has enabled reduced motion in OS settings
   * Used in components with animations, transitions, or scroll behavior
   */
  reducedMotion: {
    animationDuration: '0.01ms',
    animationIterationCount: '1',
    transitionDuration: '0.01ms',
  },

  /**
   * High Contrast Mode: Enhanced visibility for users with vision impairments
   * Activated via user Profile preferences (`.contrast-high` class)
   * - Gray text (#4f4f4f–#454545) → near black (#111)
   * - Subtle borders (warm-100/200/300) → medium gray (#555)
   * - Focus outline: 2px → 3px
   * - Links: underlined (except buttons)
   * WCAG AAA compliant when high contrast is enabled
   */
  highContrast: {
    text: '#111',
    borders: '#555',
    focusOutlineWidth: '3px',
  },
};

// ============================================================================
// EXPORTS FOR DIRECT USE
// ============================================================================

/**
 * Convenience exports for destructuring or direct access
 * Example: const { primary, secondary } = colors;
 */
export const colorFamilies = {
  app: colors.app,
  primary: colors.primary,
  secondary: colors.secondary,
  success: colors.success,
  warning: colors.warning,
  danger: colors.danger,
  charcoal: colors.charcoal,
  warm: colors.warm,
  neutral: colors.neutral,
};

export const design = {
  colors,
  spacing,
  fontSize,
  fontWeight,
  fontFamily,
  shadows,
  border,
  animations,
  accessibility,
};
