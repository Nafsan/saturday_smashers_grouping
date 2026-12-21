import { renderHook, act } from '@testing-library/react';
import { useResolvedTheme } from './useResolvedTheme';

const mockMatchMedia = (initial) => {
    const listeners = new Set();
    const mql = {
        matches: initial,
        addEventListener: jest.fn((_, cb) => listeners.add(cb)),
        removeEventListener: jest.fn((_, cb) => listeners.delete(cb)),
    };
    window.matchMedia = jest.fn(() => mql);
    return { mql, emit: (matches) => { mql.matches = matches; listeners.forEach(cb => cb({ matches })); } };
};

const originalMatchMedia = window.matchMedia;
afterEach(() => { window.matchMedia = originalMatchMedia; });

test('follows the device setting for the system preference and reacts to changes', () => {
    const { mql, emit } = mockMatchMedia(true);
    const { result, unmount } = renderHook(() => useResolvedTheme('system'));
    expect(result.current).toBe('dark');
    act(() => emit(false));
    expect(result.current).toBe('light');
    unmount();
    expect(mql.removeEventListener).toHaveBeenCalled();
});

test('an explicit preference ignores the device setting', () => {
    mockMatchMedia(true);
    const { result } = renderHook(() => useResolvedTheme('light'));
    expect(result.current).toBe('light');
});

test('falls back to light when the browser has no matchMedia', () => {
    window.matchMedia = undefined;
    const { result } = renderHook(() => useResolvedTheme('system'));
    expect(result.current).toBe('light');
});
