import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { formatLessonDate } from './lesson';
import { LessonService } from './lesson.service';

@Component({
  selector: 'app-root',
  imports: [],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  private readonly lessonService = inject(LessonService);

  protected readonly query = signal('');
  protected readonly lessons = computed(() => this.lessonService.search(this.query()));
  protected readonly showingSavedCopy = this.lessonService.showingSavedCopy;

  constructor() {
    void this.lessonService.refresh();
  }

  protected readonly formatDate = formatLessonDate;
}
