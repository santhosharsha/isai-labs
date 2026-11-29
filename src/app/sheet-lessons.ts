import type { Lesson, LessonArchive } from './lesson';

const sheetUrl =
  'https://docs.google.com/spreadsheets/d/1FOyjHsbZ1Xf_pgLooHjTWGKchwrTHloonSHV2c9OXms/gviz/tq?gid=0&headers=1&tqx=out:json';

interface SheetTable {
  status?: string;
  table?: {
    cols?: { label?: string }[];
    rows?: { c?: ({ v?: unknown; f?: string } | null)[] }[];
  };
}

export async function fetchSheetLessons(fallback: readonly Lesson[]): Promise<LessonArchive> {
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

export function parseSheetLessons(response: string, fallback: readonly Lesson[]): LessonArchive {
  // Parse the response as data. The public endpoint wraps its JSON in a function call.
  const json = response.match(
    /^\s*(?:\/\*O_o\*\/\s*)?google\.visualization\.Query\.setResponse\(([\s\S]*)\);\s*$/,
  )?.[1];
  const result: SheetTable = JSON.parse(json ?? 'null');
  const columns = new Map<string, { label: string; index: number }>();
  result?.table?.cols?.forEach(({ label }, index) => {
    const name = label?.trim();
    if (!name) return;
    const id = name.toLowerCase().replace(/\s+/g, '');
    if (!columns.has(id)) columns.set(id, { label: name, index });
  });
  const required = ['date', 'class#', 'link', 'recap', 'homework'];
  const rows = result?.table?.rows;
  if (result?.status !== 'ok' || required.some((id) => !columns.has(id)) || !Array.isArray(rows)) {
    throw new Error('Unexpected class sheet format.');
  }

  const additional = [...columns]
    .filter(([id]) => !required.includes(id))
    .map(([id, column]) => ({ id, ...column }));
  const recordings = new Map(
    fallback.map((lesson) => [lesson.day + ':' + lesson.date, lesson.recordingUrl]),
  );
  const lessons: Lesson[] = [];
  for (const row of rows) {
    const value = (id: string) => row.c?.[columns.get(id)!.index]?.v;
    const dateValue = value('date');
    const dayValue = value('class#');
    const recording = value('link');
    const recap = value('recap');
    const homework = value('homework');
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
      extra: Object.fromEntries(
        additional.map(({ id, index }) => {
          const cell = row.c?.[index];
          const value = cell?.f ?? cell?.v;
          return [id, value == null ? '' : String(value).trim()];
        }),
      ),
    });
  }
  return { lessons, columns: additional.map(({ id, label }) => ({ id, label })) };
}
