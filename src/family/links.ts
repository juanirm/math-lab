import { decodeAssignment } from '../codec/homework';
import { encode, type Assignment } from '../core/homework';
import { getAuthor, getReader, saveReader } from '../storage';
import { signCode, verifyCode } from './crypto';

/**
 * Signed homework links (FAMILY-SYNC §10). On the parents' computer a link's
 * code gets `~<signature>`; a linked tablet can then refuse links that weren't
 * made there («Aceptar solo deberes firmados», on unless the parent turns it off).
 */

const SEP = '~';

/** The code for `#/hw/<code>`, signed when this device holds the family keys. */
export async function homeworkCode(a: Assignment): Promise<string> {
  const code = encode(a);
  const author = await getAuthor();
  if (!author) return code;
  return `${code}${SEP}${await signCode(author.privateKey, code)}`;
}

export type HomeworkCheck =
  | { ok: true; assignment: Assignment; signed: boolean }
  | { ok: false; reason: 'bad' | 'unsigned' | 'badSignature' };

/** Reads a homework link on this device, applying the signed-only rule when linked. */
export async function checkHomeworkCode(full: string): Promise<HomeworkCheck> {
  const at = full.indexOf(SEP);
  const code = at < 0 ? full : full.slice(0, at);
  const sig = at < 0 ? null : full.slice(at + 1);
  const assignment = decodeAssignment(code);
  if (!assignment) return { ok: false, reason: 'bad' };
  const reader = await getReader();
  const signed = !!(reader && sig && (await verifyCode(reader.pairing.pub, code, sig)));
  if (reader && onlySigned(reader) && !signed) {
    return { ok: false, reason: sig ? 'badSignature' : 'unsigned' };
  }
  return { ok: true, assignment, signed };
}

export const onlySigned = (r: { onlySigned?: boolean }) => r.onlySigned !== false;

export async function setOnlySigned(on: boolean): Promise<void> {
  const reader = await getReader();
  if (reader) await saveReader({ ...reader, onlySigned: on });
}
