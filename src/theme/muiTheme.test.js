import { createAppTheme } from './muiTheme';
import { PALETTES, FONTS } from './tokens';

test.each(['light', 'dark'])('builds the %s MUI theme from the shared tokens', (mode) => {
    const theme = createAppTheme(mode);
    const p = PALETTES[mode];
    expect(theme.palette.mode).toBe(mode);
    expect(theme.palette.primary.main).toBe(p.accent);
    expect(theme.palette.background.default).toBe(p.bg);
    expect(theme.palette.background.paper).toBe(p.surface);
    expect(theme.palette.text.primary).toBe(p.fg);
    expect(theme.palette.text.secondary).toBe(p.muted);
    expect(theme.palette.success.main).toBe(p.pos);
    expect(theme.palette.error.main).toBe(p.neg);
    expect(theme.palette.divider).toBe(p.line);
    expect(theme.typography.fontFamily).toBe(FONTS.body);
});

test('styles buttons, dialogs and inputs to match the design system', () => {
    const theme = createAppTheme('light');
    expect(theme.components.MuiButton.styleOverrides.root).toMatchObject({ textTransform: 'none', borderRadius: 12, fontWeight: 600 });
    expect(theme.components.MuiDialog.styleOverrides.paper).toMatchObject({ borderRadius: 22, backgroundImage: 'none' });
    expect(theme.components.MuiOutlinedInput.styleOverrides.root).toMatchObject({ borderRadius: 10 });
    expect(theme.components.MuiToggleButton.styleOverrides.root).toMatchObject({ textTransform: 'none', fontWeight: 600 });
    expect(theme.shape.borderRadius).toBe(12);
});

test('falls back to the light theme for an unknown mode', () => {
    expect(createAppTheme('sepia').palette.mode).toBe('light');
});
