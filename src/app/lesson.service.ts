import { Injectable, InjectionToken, computed, inject, signal } from '@angular/core';
import { fetchSheetLessons } from './sheet-lessons';
import { classLessons } from './class-lessons';
import { formatLessonDate, type Lesson, type LessonArchive } from './lesson';

export const LESSONS = new InjectionToken<readonly Lesson[]>('isaiLabs lessons', {
  providedIn: 'root',
  factory: () => classLessons,
});

@Injectable({ providedIn: 'root' })
export class LessonService {
  private readonly fallback = inject(LESSONS);
  private readonly source = signal<LessonArchive>({ lessons: this.fallback, columns: [] });
  readonly columns = computed(() => this.source().columns);
  readonly showingSavedCopy = signal(false);

  private readonly loading = signal(false);
  readonly refreshing = this.loading.asReadonly();

  async refresh(): Promise<void> {
    if (this.loading()) return;
    this.loading.set(true);
    try {
      this.source.set(await fetchSheetLessons(this.fallback));
      this.showingSavedCopy.set(false);
    } catch {
      this.showingSavedCopy.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  private readonly lessons = computed(() =>
    [...this.source().lessons]
      .sort((first, second) => second.date.localeCompare(first.date) || second.day - first.day)
      .map((lesson) => ({
        lesson,
        searchText: [
          `day ${lesson.day}`,
          lesson.date,
          formatLessonDate(lesson.date),
          lesson.recap,
          lesson.homework,
          ...Object.values(lesson.extra ?? {}),
          lesson.recordingUrl ? 'watch recording' : 'recording unavailable',
        ]
          .join(' ')
          .toLowerCase(),
      })),
  );

  search(query: string): readonly Lesson[] {
    const terms =
      query
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .match(/\bday \d+\b|\S+/g) ?? [];
    return this.lessons()
      .filter(({ lesson, searchText }) =>
        terms.every((term) =>
          term.startsWith('day ') ? term === `day ${lesson.day}` : searchText.includes(term),
        ),
      )
      .map(({ lesson }) => lesson);
  }
}
