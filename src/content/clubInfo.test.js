import { CLUB, LINKS, LEGAL } from './clubInfo';

test('club links are absolute https URLs or contact schemes', () => {
    Object.values(LINKS).forEach(url => expect(url).toMatch(/^(https:\/\/|mailto:|tel:)/));
    expect(LINKS.youtube).toContain('youtube.com/@saturday_smashers');
});

test('legal notices keep the wording members already agreed to', () => {
    expect(LEGAL.privacy.title).toBe('Privacy Policy');
    expect(LEGAL.privacy.body).toMatch(/not shared externally/);
    expect(LEGAL.terms.title).toBe('Terms of Service');
    expect(LEGAL.terms.body).toMatch(/members only/);
    expect(CLUB.tagline).toMatch(/table tennis/i);
});
