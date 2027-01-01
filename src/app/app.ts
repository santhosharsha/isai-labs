import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { formatLessonDate } from './lesson';
import { HissingPractice } from './hissing-practice';
import { LessonService } from './lesson.service';

import { VarisaiPractice } from './varisai-practice';
import { PitchPractice } from './pitch-practice';

const columnPreferenceKey = 'isaiLabs.visibleColumns';

function savedColumns(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(columnPreferenceKey) ?? '[]');
    return Array.isArray(value) ? value.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

@Component({
  selector: 'app-root',
  imports: [HissingPractice, PitchPractice, VarisaiPractice],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  private readonly lessonService = inject(LessonService);

  protected readonly query = signal('');
  protected readonly lessons = computed(() => this.lessonService.search(this.query()));
  protected readonly columns = this.lessonService.columns;
  protected readonly selectedColumns = signal(savedColumns());
  protected readonly visibleColumns = computed(() =>
    this.columns().filter(({ id }) => this.selectedColumns().includes(id)),
  );

  protected toggleColumn(id: string): void {
    this.selectedColumns.update((ids) =>
      ids.includes(id) ? ids.filter((existing) => existing !== id) : [...ids, id],
    );
    try {
      localStorage.setItem(columnPreferenceKey, JSON.stringify(this.selectedColumns()));
    } catch {
      // The selection still works when browser storage is unavailable.
    }
  }

  protected readonly showingSavedCopy = this.lessonService.showingSavedCopy;

  protected readonly refreshing = this.lessonService.refreshing;

  constructor() {
    this.refreshLessons();
  }

  protected refreshLessons(): void {
    void this.lessonService.refresh();
  }

  protected readonly formatDate = formatLessonDate;
}
