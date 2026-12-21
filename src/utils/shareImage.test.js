import { toPng, toBlob } from 'html-to-image';
import { downloadNodeImage, shareNodeImage, copyNodeImage } from './shareImage';

jest.mock('html-to-image', () => ({ toPng: jest.fn(), toBlob: jest.fn() }));

const node = document.createElement('div');
let clicked;

beforeEach(() => {
    toPng.mockResolvedValue('data:image/png;base64,AAA');
    toBlob.mockResolvedValue(new Blob(['x'], { type: 'image/png' }));
    clicked = [];
    jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function click() { clicked.push({ href: this.href, download: this.download }); });
});

afterEach(() => {
    delete navigator.share;
    delete navigator.canShare;
    delete navigator.clipboard;
    delete window.ClipboardItem;
});

test('downloads a high-resolution PNG with the given file name', async () => {
    await downloadNodeImage(node, 'Balances.png');
    expect(toPng).toHaveBeenCalledWith(node, expect.objectContaining({ pixelRatio: 3, cacheBust: true }));
    expect(clicked).toEqual([{ href: 'data:image/png;base64,AAA', download: 'Balances.png' }]);
});

test('shares through the phone share sheet when files can be shared', async () => {
    navigator.canShare = jest.fn(() => true);
    navigator.share = jest.fn().mockResolvedValue();
    const result = await shareNodeImage(node, 'Balances.png', { title: 'Balances', text: 'Fund balances' });
    expect(result).toBe('shared');
    expect(navigator.share).toHaveBeenCalledWith(expect.objectContaining({ title: 'Balances', text: 'Fund balances', files: [expect.any(File)] }));
    expect(clicked).toEqual([]);
});

test('falls back to a download when sharing files is not supported', async () => {
    const result = await shareNodeImage(node, 'Balances.png', { title: 'Balances' });
    expect(result).toBe('downloaded');
    expect(clicked).toHaveLength(1);
});

test('a cancelled share is not an error', async () => {
    navigator.canShare = () => true;
    navigator.share = jest.fn().mockRejectedValue(Object.assign(new Error('cancel'), { name: 'AbortError' }));
    expect(await shareNodeImage(node, 'B.png', {})).toBe('cancelled');
});

test('copies the image to the clipboard where supported', async () => {
    window.ClipboardItem = jest.fn(function item(data) { this.data = data; });
    navigator.clipboard = { write: jest.fn().mockResolvedValue() };
    expect(await copyNodeImage(node)).toBe(true);
    expect(navigator.clipboard.write).toHaveBeenCalledWith([expect.any(window.ClipboardItem)]);
});

test('reports when copying images is not supported', async () => {
    expect(await copyNodeImage(node)).toBe(false);
});
