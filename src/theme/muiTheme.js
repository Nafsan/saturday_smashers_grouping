import { createTheme } from '@mui/material';
import { PALETTES, FONTS } from './tokens';

/** Builds the MUI theme for a resolved mode ('light' | 'dark') from the shared tokens. */
export const createAppTheme = (mode) => {
    const resolved = mode === 'dark' ? 'dark' : 'light';
    const p = PALETTES[resolved];
    return createTheme({
        palette: {
            mode: resolved,
            primary: { main: p.accent, contrastText: p.onAccent },
            secondary: { main: p.ball },
            success: { main: p.pos },
            error: { main: p.neg },
            warning: { main: p.ball },
            background: { default: p.bg, paper: p.surface },
            text: { primary: p.fg, secondary: p.muted },
            divider: p.line,
        },
        shape: { borderRadius: 12 },
        typography: {
            fontFamily: FONTS.body,
            h1: { fontFamily: FONTS.display, fontWeight: 700 },
            h2: { fontFamily: FONTS.display, fontWeight: 700 },
            h3: { fontFamily: FONTS.display, fontWeight: 700 },
            h4: { fontFamily: FONTS.display, fontWeight: 700 },
            h5: { fontFamily: FONTS.display, fontWeight: 600 },
            h6: { fontFamily: FONTS.display, fontWeight: 600, letterSpacing: '0.01em' },
        },
        components: {
            MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
            MuiDialog: {
                styleOverrides: {
                    paper: {
                        backgroundColor: p.surface,
                        backgroundImage: 'none',
                        borderRadius: 22,
                        border: `1px solid ${p.line}`,
                    },
                },
            },
            MuiDialogTitle: { styleOverrides: { root: { fontFamily: FONTS.display, fontWeight: 700, fontSize: '1.5rem' } } },
            MuiButton: {
                defaultProps: { disableElevation: true },
                styleOverrides: { root: { textTransform: 'none', borderRadius: 12, fontWeight: 600, minHeight: 40 } },
            },
            MuiOutlinedInput: { styleOverrides: { root: { borderRadius: 10, backgroundColor: p.surface } } },
            MuiTab: { styleOverrides: { root: { textTransform: 'none', fontWeight: 600 } } },
            MuiToggleButton: { styleOverrides: { root: { textTransform: 'none', fontWeight: 600 } } },
            MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
            MuiTableCell: { styleOverrides: { root: { borderColor: p.line }, head: { fontWeight: 700, color: p.muted } } },
        },
    });
};
