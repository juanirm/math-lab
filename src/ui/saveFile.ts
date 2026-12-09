/**
 * Hands a file to the parent: Android's share sheet when the browser can
 * share files ("Guardar en Drive", email…), else a plain download.
 */
export async function saveFile(
  name: string,
  data: BlobPart,
  type: string,
): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = new File([data], name, { type });
  const nav = typeof navigator !== 'undefined' ? navigator : undefined;
  if (nav?.canShare?.({ files: [file] }) && typeof nav.share === 'function') {
    try {
      await nav.share({ files: [file], title: name });
      return 'shared';
    } catch (e) {
      // The parent closed the sheet: nothing to do. Anything else: fall back to a download.
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled';
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return 'downloaded';
}
