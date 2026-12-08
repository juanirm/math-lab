import { encode, type HomeworkResult } from '../../core/homework';

/** The app's own address, e.g. https://<user>.github.io/math-lab/ (ARCHITECTURE §5.2). */
const base = () => `${window.location.origin}${window.location.pathname}`;

/** `code` from family/links homeworkCode: signed on the parents' computer. */
export const homeworkLink = (code: string) => `${base()}#/hw/${code}`;
export const resultLink = (r: HomeworkResult) => `${base()}#/results/${encode(r)}`;
