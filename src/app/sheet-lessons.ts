import type { Lesson } from './lesson';

const sheetUrl =
  'https://docs.google.com/spreadsheets/d/1FOyjHsbZ1Xf_pgLooHjTWGKchwrTHloonSHV2c9OXms/gviz/tq?gid=0&headers=1&tqx=out:json';

interface SheetTable {
  status?: string;
  table?: {
    cols?: { label?: string }[];
    rows?: { c?: ({ v?: unknown } | null)[] }[];
  };
}

export async function fetchSheetLessons(fallback: readonly Lesson[]): Promise<readonly Lesson[]> {
  const response = await fetch(sheetUrl, {
    credentials: 'omit',
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    throw new Error('Could not load the class sheet.');
  }

  return parseSheetLessons(await response.text(), fallback);
}

export function parseSheetLessons(response: string, fallback: readonly Lesson[]): Lesson[] {
  // Parse the response as data. The public endpoint wraps its JSON in a function call.
  const json = response.match(
    /^\s*(?:\/\*O_o\*\/\s*)?google\.visualization\.Query\.setResponse\(([\s\S]*)\);\s*$/,
  )?.[1];
  const result: SheetTable = JSON.parse(json ?? 'null');
  const columns = result?.table?.cols?.map(({ label }) => label?.trim().toLowerCase());
  const rows = result?.table?.rows;
  if (
    result?.status !== 'ok' ||
    columns?.join('|') !== 'date|class #|link|recap|home work' ||
    !Array.isArray(rows)
  ) {
    throw new Error('Unexpected class sheet format.');
  }

  const recordings = new Map(
    fallback.map((lesson) => [lesson.day + ':' + lesson.date, lesson.recordingUrl]),
  );
  const lessons: Lesson[] = [];
  for (const row of rows) {
    const [dateValue, dayValue, recording, recap, homework] = (row.c ?? []).map((cell) => cell?.v);
    const matchDay = typeof dayValue === 'string' ? dayValue.trim().match(/^day\s+(\d+)$/i) : null;
    const matchDate =
      typeof dateValue === 'string'
        ? dateValue.match(/^Date\((\d{4}),(\d{1,2}),(\d{1,2})\)$/)
        : null;
    if (!matchDay || !matchDate) continue;

    const [, year, month, dayOfMonth] = matchDate;
    const date = [
      year,
      String(Number(month) + 1).padStart(2, '0'),
      dayOfMonth.padStart(2, '0'),
    ].join('-');
    const day = Number(matchDay[1]);
    const link = typeof recording === 'string' ? recording.trim() : '';
    lessons.push({
      day,
      date,
      recordingUrl: /^https:\/\/[^\s]+$/i.test(link) ? link : recordings.get(day + ':' + date),
      recap: typeof recap === 'string' ? recap.trim() : undefined,
      homework: typeof homework === 'string' ? homework.trim() : undefined,
    });
  }
  return lessons;
}
