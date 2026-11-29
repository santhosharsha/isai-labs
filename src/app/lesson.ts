export interface LessonColumn {
  readonly id: string;
  readonly label: string;
}

export interface LessonArchive {
  readonly columns: readonly LessonColumn[];
  readonly lessons: readonly Lesson[];
}

export interface Lesson {
  readonly day: number;
  /** A calendar date in YYYY-MM-DD form. */
  readonly date: string;
  readonly recordingUrl?: string;
  readonly recap?: string;
  readonly homework?: string;
  readonly extra?: Readonly<Record<string, string>>;
}

const lessonDateFormat = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

export function formatLessonDate(date: string): string {
  return lessonDateFormat.format(new Date(date));
}
