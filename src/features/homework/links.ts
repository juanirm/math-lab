import { encode, type Assignment, type HomeworkResult } from '../../core/homework';

/** The app's own address, e.g. https://<user>.github.io/math-lab/ (ARCHITECTURE §5.2). */
const base = () => `${window.location.origin}${window.location.pathname}`;

export const homeworkLink = (a: Assignment) => `${base()}#/hw/${encode(a)}`;
export const resultLink = (r: HomeworkResult) => `${base()}#/results/${encode(r)}`;
