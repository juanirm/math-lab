import { CONFIG_MAX_BYTES } from '../codec/family';

/**
 * Fetching the family config the same way on the desktop ("Probar enlace")
 * and the tablet (FAMILY-SYNC §8): no cookies, no referrer, no cache, 10 s
 * at most, https redirects only, and the body cut off at 256 KB.
 */

export type Fetched =
  | { ok: true; text: string }
  | { ok: false; reason: 'network' | 'timeout' | 'status' | 'tooBig' | 'redirect' };

export async function fetchConfigText(
  url: string,
  opts: { timeoutMs?: number; fetchFn?: typeof fetch } = {},
): Promise<Fetched> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 10_000);
  try {
    const res = await (opts.fetchFn ?? fetch)(url, {
      method: 'GET',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      redirect: 'follow',
      signal: controller.signal,
    });
    if (res.url && !res.url.startsWith('https:')) return { ok: false, reason: 'redirect' };
    if (!res.ok) return { ok: false, reason: 'status' };
    const declared = Number(res.headers.get('content-length') ?? 0);
    if (declared > CONFIG_MAX_BYTES) return { ok: false, reason: 'tooBig' };
    if (!res.body) {
      const text = await res.text();
      return text.length > CONFIG_MAX_BYTES ? { ok: false, reason: 'tooBig' } : { ok: true, text };
    }
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > CONFIG_MAX_BYTES) {
        void reader.cancel();
        return { ok: false, reason: 'tooBig' };
      }
      chunks.push(value);
    }
    const all = new Uint8Array(size);
    let at = 0;
    for (const c of chunks) {
      all.set(c, at);
      at += c.length;
    }
    return { ok: true, text: new TextDecoder().decode(all) };
  } catch {
    return { ok: false, reason: controller.signal.aborted ? 'timeout' : 'network' };
  } finally {
    clearTimeout(timer);
  }
}
