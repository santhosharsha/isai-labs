import { strFromU8, unzipSync } from 'fflate';
import type { Lesson, LessonArchive } from './lesson';

const sheetUrl =
  'https://docs.google.com/spreadsheets/d/1FOyjHsbZ1Xf_pgLooHjTWGKchwrTHloonSHV2c9OXms/export?format=ods&gid=0';
const tableNS = 'urn:oasis:names:tc:opendocument:xmlns:table:1.0';
const officeNS = 'urn:oasis:names:tc:opendocument:xmlns:office:1.0';
const textNS = 'urn:oasis:names:tc:opendocument:xmlns:text:1.0';
const linkNS = 'http://www.w3.org/1999/xlink';

export async function fetchSheetLessons(): Promise<LessonArchive> {
  const response = await fetch(sheetUrl, {
    credentials: 'omit',
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error('Could not load the class sheet.');
  return parseSheetLessons(new Uint8Array(await response.arrayBuffer()));
}

function cellText(cell?: Element): string {
  if (!cell) return '';
  return Array.from(cell.getElementsByTagNameNS(textNS, 'p'), (p) => p.textContent)
    .join('\n')
    .trim();
}

function rowCells(row: Element, limit: number): Element[] {
  const cells: Element[] = [];
  for (const cell of row.children) {
    if (!['table-cell', 'covered-table-cell'].includes(cell.localName)) continue;
    const repeated = Number(cell.getAttributeNS(tableNS, 'number-columns-repeated') ?? 1);
    for (let i = 0; i < repeated && cells.length < limit; i++) cells.push(cell);
    if (cells.length >= limit) break;
  }
  return cells;
}

function recordingUrl(cell?: Element): string | undefined {
  const anchor = cell?.getElementsByTagNameNS(textNS, 'a')[0];
  const link = anchor?.getAttributeNS(linkNS, 'href')?.trim() || cellText(cell);
  if (!/^https:\/\/[^\s]+$/i.test(link)) return undefined;
  try {
    return new URL(link).href;
  } catch {
    return undefined;
  }
}

export function parseSheetLessons(bytes: Uint8Array): LessonArchive {
  const xml = unzipSync(bytes, { filter: (entry) => entry.name === 'content.xml' })['content.xml'];
  if (!xml) throw new Error('Missing sheet content.');
  const document = new DOMParser().parseFromString(strFromU8(xml), 'application/xml');
  const sheets = Array.from(document.getElementsByTagNameNS(tableNS, 'table'));
  const sheet =
    sheets.find((table) => table.getAttributeNS(tableNS, 'name') === 'Sheet1') ?? sheets[0];
  const rows = Array.from(sheet?.getElementsByTagNameNS(tableNS, 'table-row') ?? []);
  if (!rows.length) throw new Error('Missing class sheet.');
  const headers = rowCells(rows[0], 16384);
  const fields = new Map<string, { label: string; index: number }>();
  headers.forEach((cell, index) => {
    const label = cellText(cell);
    const id = label.toLowerCase().replace(/\s+/g, '');
    if (id && !fields.has(id)) fields.set(id, { label, index });
  });
  const required = ['date', 'class#', 'link', 'recap', 'homework'];
  if (required.some((id) => !fields.has(id))) throw new Error('Unexpected class sheet format.');
  const width = Math.max(...Array.from(fields.values(), (f) => f.index)) + 1;
  const additional = [...fields].filter(([id]) => !required.includes(id));
  const lessons: Lesson[] = [];
  for (const row of rows.slice(1)) {
    const cells = rowCells(row, width);
    const field = (id: string) => cells[fields.get(id)!.index];
    const day = cellText(field('class#')).match(/^day\s+(\d+)$/i);
    const date = field('date')?.getAttributeNS(officeNS, 'date-value')?.split('T')[0];
    if (!day || !date) continue;
    lessons.push({
      day: Number(day[1]),
      date,
      recordingUrl: recordingUrl(field('link')),
      recap: cellText(field('recap')),
      homework: cellText(field('homework')),
      extra: Object.fromEntries(additional.map(([id, { index }]) => [id, cellText(cells[index])])),
    });
  }
  return { lessons, columns: additional.map(([id, { label }]) => ({ id, label })) };
}
