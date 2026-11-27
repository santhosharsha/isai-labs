export interface Lesson {
  readonly day: number;
  /** A calendar date in YYYY-MM-DD form. */
  readonly date: string;
  readonly recordingUrl?: string;
  readonly recap?: string;
  readonly homework?: string;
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
