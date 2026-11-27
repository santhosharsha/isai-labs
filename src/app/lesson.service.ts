import { Injectable, InjectionToken, computed, inject, signal } from '@angular/core';
import { fetchSheetLessons } from './sheet-lessons';
import { classLessons } from './class-lessons';
import { formatLessonDate, type Lesson } from './lesson';

export const LESSONS = new InjectionToken<readonly Lesson[]>('isaiLabs lessons', {
  providedIn: 'root',
  factory: () => classLessons,
});

@Injectable({ providedIn: 'root' })
export class LessonService {
  private readonly fallback = inject(LESSONS);
  private readonly source = signal(this.fallback);
  readonly showingSavedCopy = signal(false);

  async refresh(): Promise<void> {
    try {
      this.source.set(await fetchSheetLessons(this.fallback));
      this.showingSavedCopy.set(false);
    } catch {
      this.showingSavedCopy.set(true);
    }
  }

  private readonly lessons = computed(() =>
    [...this.source()]
      .sort((first, second) => second.date.localeCompare(first.date) || second.day - first.day)
      .map((lesson) => ({
        lesson,
        searchText: [
          `day ${lesson.day}`,
          lesson.date,
          formatLessonDate(lesson.date),
          lesson.recap,
          lesson.homework,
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
