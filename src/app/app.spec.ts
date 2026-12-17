import { TestBed } from '@angular/core/testing';
import { strToU8, zipSync } from 'fflate';
import { vi } from 'vitest';
import { App } from './app';
import { LESSONS, LessonService } from './lesson.service';

describe('LessonService', () => {
  it('sorts classes from newest to oldest and accepts a blank search', () => {
    expect(
      TestBed.inject(LessonService)
        .search('  ')
        .map(({ day }) => day),
    ).toEqual([5, 4, 3, 2, 1]);
  });

  it.each([
    ['  DAY   4  ', 4],
    ['2026-11-21', 3],
    ['22 November 2026', 4],
    ['Shruthi & Thalam', 2],
    ['Voice Production', 1],
    ['Mosquito frequency', 1],
    ['day 2 tanpura daily', 2],
  ])('finds a class for %s', (query, day) => {
    expect(
      TestBed.inject(LessonService)
        .search(query)
        .map((lesson) => lesson.day),
    ).toEqual([day]);
  });
});

describe('App', () => {
  beforeEach(() => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Offline'));
  });
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.removeItem('isaiLabs.visibleColumns');
  });

  it('reads a new day’s Drive chip from the sheet and lets users choose an optional column', async () => {
    const recording = 'https://drive.google.com/file/d/synthetic-new-file/view';
    const cell = (content: string) => `<t:table-cell><p:p>${content}</p:p></t:table-cell>`;
    const xml = `<t:table xmlns:t="urn:oasis:names:tc:opendocument:xmlns:table:1.0"
      xmlns:o="urn:oasis:names:tc:opendocument:xmlns:office:1.0"
      xmlns:p="urn:oasis:names:tc:opendocument:xmlns:text:1.0"
      xmlns:x="http://www.w3.org/1999/xlink" t:name="Sheet1">
      <t:table-row>${['Date', 'Class #', 'Link', 'Additional notes', 'Recap', 'Home work'].map(cell).join('')}</t:table-row>
      <t:table-row><t:table-cell o:date-value="2026-12-20"/>
        ${cell('Day 42')}${cell(`<p:a x:href="${recording}">Video filename</p:a>`)}
        ${cell('Practice slowly')}${cell('')}${cell('Updated pitch practice')}
      </t:table-row></t:table>`;
    vi.mocked(fetch).mockResolvedValue(
      new Response(new Uint8Array(zipSync({ 'content.xml': new Uint8Array(strToU8(xml)) }))),
    );
    const { fixture, root } = render();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(root.textContent).toContain('Updated pitch practice');
    });
    expect(root.querySelector('li a')?.getAttribute('href')).toBe(recording);
    expect(root.textContent).not.toContain('Practice slowly');
    const checkbox = root.querySelector<HTMLInputElement>('details input')!;
    checkbox.click();
    fixture.detectChanges();
    expect(root.textContent).toContain('Practice slowly');
    expect(JSON.parse(localStorage.getItem('isaiLabs.visibleColumns')!)).toEqual([
      'additionalnotes',
    ]);
    checkbox.click();
    fixture.detectChanges();
    expect(root.textContent).not.toContain('Practice slowly');
    expect(root.querySelectorAll('li')).toHaveLength(1);
  });
  function render() {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    return { fixture, root: fixture.nativeElement as HTMLElement };
  }

  it('shows recording, recap, and homework together', () => {
    const { root } = render();
    const newest = root.querySelectorAll('li')[1];
    expect(newest.textContent).toContain('Day 4');
    expect(newest.textContent).toContain('22 November 2026');
    expect(newest.textContent).toContain('guitar tuna app');
    expect(newest.textContent).toContain('Pitch blending');
    expect(root.textContent).toContain('Homework not added yet.');
    const secondDay = root.querySelectorAll('li')[3];
    expect(secondDay.textContent).toContain('Shruthi & Thalam');
    expect(secondDay.textContent).toContain('Listen to Tanpura droid');
  });

  it('links all five recordings to distinct Drive videos', () => {
    const { root } = render();
    const links = Array.from(root.querySelectorAll<HTMLAnchorElement>('li a'));
    expect(links).toHaveLength(5);
    expect(new Set(links.map(({ href }) => href)).size).toBe(5);
    for (const link of links) {
      expect(link.href).toMatch(/^https:\/\/drive\.google\.com\/file\/d\/[^/]+\/view$/);
      expect(link.target).toBe('_blank');
    }
  });

  it('refreshes the sheet from the header without clearing search', async () => {
    const { fixture, root } = render();
    const search = root.querySelector<HTMLInputElement>('input[type=search]')!;
    search.value = 'Day 5';
    search.dispatchEvent(new Event('input'));
    const refresh = root.querySelector<HTMLButtonElement>('[aria-label="Refresh classes"]')!;
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(refresh.disabled).toBe(false);
    });
    refresh.click();
    fixture.detectChanges();
    expect(refresh.disabled).toBe(true);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(search.value).toBe('Day 5');
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(refresh.disabled).toBe(false);
    });
  });

  it('shows an empty result and restores the list when search is cleared', () => {
    const { fixture, root } = render();
    const search = root.querySelector<HTMLInputElement>('input[type=search]')!;
    search.value = 'no matching term';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(root.textContent).toContain('No matching classes');
    expect(root.querySelectorAll('li')).toHaveLength(0);

    root.querySelector<HTMLButtonElement>('search button')!.click();
    fixture.detectChanges();
    expect(search.value).toBe('');
    expect(root.querySelectorAll('li')).toHaveLength(5);
  });

  it('shows a separate message when the archive has no lessons', () => {
    TestBed.configureTestingModule({ providers: [{ provide: LESSONS, useValue: [] }] });
    const { root } = render();
    expect(root.textContent).toContain('No classes yet');
  });
});
