import { toPng, toBlob } from 'html-to-image';

/** Export settings shared by every downloadable card (sharp on phones). */
const OPTIONS = { quality: 1, pixelRatio: 3, cacheBust: true };

export const downloadNodeImage = async (node, fileName, options = {}) => {
    const dataUrl = await toPng(node, { ...OPTIONS, ...options });
    const link = document.createElement('a');
    link.download = fileName;
    link.href = dataUrl;
    link.click();
};

/**
 * Opens the phone's share sheet with the card as a PNG; where files cannot be
 * shared, downloads it instead. Returns 'shared', 'downloaded' or 'cancelled'.
 */
export const shareNodeImage = async (node, fileName, { title, text, ...options } = {}) => {
    const blob = await toBlob(node, { ...OPTIONS, ...options });
    const file = new File([blob], fileName, { type: 'image/png' });
    if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
            await navigator.share({ files: [file], title, text });
            return 'shared';
        } catch (err) {
            if (err?.name === 'AbortError') return 'cancelled';
            throw err;
        }
    }
    await downloadNodeImage(node, fileName, options);
    return 'downloaded';
};

/** Copies the card to the clipboard as an image. Returns false where browsers do not allow it. */
export const copyNodeImage = async (node, options = {}) => {
    if (!navigator.clipboard?.write || typeof window.ClipboardItem !== 'function') return false;
    const blob = await toBlob(node, { ...OPTIONS, ...options });
    await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
    return true;
};
