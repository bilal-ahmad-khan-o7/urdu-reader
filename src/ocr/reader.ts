// The text reader the extension uses. To swap it: write a file like pg.ts that fulfils ReaderKind,
// name it here, list its files in files.json, and update THIRD_PARTY_NOTICES.md. Nothing else refers to a particular reader.
export { pgOcr as reader } from './pg.ts';
