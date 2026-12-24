import { createTheme } from '@mui/material/styles';

export const DESIGN_TOKENS = {
  paper: '#f8f7f3',
  headerBg: '#fcfbf8',
  surface: '#ffffff',
  ink: '#242621',
  muted: '#615e55',
  line: '#e6e2d9',
  lineHover: '#c8bdb0',
  rust: '#a4371d',
  rustHover: '#852b16',
  rustTint: '#faebe3',
  heroBg: '#f7d9ca',
  heroBorder: '#edc6b6',
  heroEyebrow: '#87331e',
  heroHeading: '#39241d',
  heroText: '#653f33',
  successText: '#3b5835',
  fontSans: "'Golos Text', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  fontMono: "'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
} as const;

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: DESIGN_TOKENS.rust,
      dark: DESIGN_TOKENS.rustHover,
      contrastText: '#ffffff',
    },
    secondary: {
      main: DESIGN_TOKENS.ink,
    },
    error: {
      main: DESIGN_TOKENS.rust,
    },
    success: {
      main: DESIGN_TOKENS.successText,
    },
    background: {
      default: DESIGN_TOKENS.paper,
      paper: DESIGN_TOKENS.surface,
    },
    text: {
      primary: DESIGN_TOKENS.ink,
      secondary: DESIGN_TOKENS.muted,
    },
    divider: DESIGN_TOKENS.line,
  },
  spacing: 8,
  shape: {
    borderRadius: 12,
  },
  typography: {
    fontFamily: DESIGN_TOKENS.fontSans,
    h1: {
      fontWeight: 800,
      letterSpacing: '-0.055em',
      lineHeight: 1.04,
    },
    h5: {
      fontWeight: 700,
      letterSpacing: '-0.02em',
    },
    h6: {
      fontWeight: 700,
      letterSpacing: '-0.015em',
    },
    subtitle1: {
      fontWeight: 700,
    },
    body2: {
      color: DESIGN_TOKENS.muted,
    },
    button: {
      textTransform: 'none',
      fontWeight: 600,
    },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: DESIGN_TOKENS.paper,
          color: DESIGN_TOKENS.ink,
          WebkitFontSmoothing: 'antialiased',
          MozOsxFontSmoothing: 'grayscale',
        },
        '@media (prefers-reduced-motion: reduce)': {
          '*, *::before, *::after': {
            animationDuration: '0.01ms !important',
            animationIterationCount: '1 !important',
            scrollBehavior: 'auto !important',
            transitionDuration: '0.01ms !important',
          },
        },
      },
    },
    MuiButtonBase: {
      styleOverrides: {
        root: {
          '&:focus-visible': {
            outline: `2px solid ${DESIGN_TOKENS.rust}`,
            outlineOffset: '2px',
          },
        },
      },
    },
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
      styleOverrides: {
        root: {
          minHeight: 44,
          borderRadius: 8,
          paddingInline: 16,
        },
        outlined: {
          borderColor: DESIGN_TOKENS.line,
          color: DESIGN_TOKENS.ink,
          '&:hover': {
            borderColor: DESIGN_TOKENS.lineHover,
            backgroundColor: DESIGN_TOKENS.paper,
          },
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          backgroundColor: DESIGN_TOKENS.paper,
          '& .MuiOutlinedInput-notchedOutline': {
            borderColor: DESIGN_TOKENS.line,
          },
          '&:hover .MuiOutlinedInput-notchedOutline': {
            borderColor: DESIGN_TOKENS.lineHover,
          },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
            borderColor: DESIGN_TOKENS.rust,
            borderWidth: 2,
          },
        },
      },
    },
    MuiPaper: {
      defaultProps: {
        elevation: 0,
      },
      styleOverrides: {
        root: {
          border: `1px solid ${DESIGN_TOKENS.line}`,
          borderRadius: 16,
        },
      },
    },
    MuiCard: {
      defaultProps: {
        elevation: 0,
      },
      styleOverrides: {
        root: {
          border: `1px solid ${DESIGN_TOKENS.line}`,
          borderRadius: 16,
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: 16,
          border: `1px solid ${DESIGN_TOKENS.line}`,
        },
      },
    },
  },
});
