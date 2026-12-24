// The prompt engineering course: which lessons are ticked off and which quizzes are passed, remembered in this browser
// (store.ts). Used by the course page (the plan and the certificate) and by every lesson (its quiz).
import { load, save } from './store';

const plan = document.querySelector<HTMLElement>('[data-plan]');
const lesson = document.querySelector<HTMLElement>('[data-lesson-page]');
/** The lessons that the certificate needs, in order: the plan's rows without the bonus, or the list on a lesson's page. */
const lessons = plan
  ? [...plan.querySelectorAll<HTMLElement>('[data-lesson]:not([data-bonus])')].map((row) => row.dataset.lesson ?? '')
  : (lesson?.dataset.lessons ?? '').split(' ');

let course = load().course ?? {};
/** False once the browser refuses to save (private mode): then what this page knows is all there is. */
let saves = true;
const has = (list: string[] | undefined, id: string) => list?.includes(id) ?? false;
/** Lessons that no longer exist don't count. */
const passedCount = () => lessons.filter((id) => has(course.passed, id)).length;
const allPassed = () => passedCount() === lessons.length;

function change(list: 'read' | 'passed', id: string, on: boolean): void {
  course = { ...load().course, ...(saves ? {} : course) }; // another tab may have saved since
  const rest = (course[list] ?? []).filter((x) => x !== id);
  course[list] = on ? [...rest, id] : rest;
  if (allPassed() && !course.done) {
    const d = new Date(), two = (n: number) => String(n).padStart(2, '0');
    course.done = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
  }
  saves = save({ course });
}

function showPlan(): void {
  if (!plan) return;
  const n = passedCount();
  plan.querySelectorAll<HTMLElement>('[data-lesson]').forEach((row) => {
    const id = row.dataset.lesson ?? '';
    const box = row.querySelector<HTMLInputElement>('input')!;
    box.checked = has(course.read, id);
    box.disabled = false;
    row.querySelector<HTMLElement>('[data-passed]')!.hidden = !has(course.passed, id);
  });
  plan.querySelectorAll('[data-count]').forEach((el) => { el.textContent = String(n); });
  plan.querySelector('progress')!.value = n;
  // The way on: the first lesson without a passed quiz.
  const next = lessons.find((id) => !has(course.passed, id));
  const go = plan.querySelector<HTMLAnchorElement>('[data-go]')!;
  const started = n > 0 || (course.read?.length ?? 0) > 0;
  go.href = next ? plan.querySelector<HTMLAnchorElement>(`[data-lesson="${next}"] a`)!.href : '#certificate';
  go.querySelectorAll<HTMLElement>('[data-say]').forEach((el) => { el.hidden = el.dataset.say !== (!next ? 'done' : started ? 'next' : 'start'); });
  const done = document.querySelector<HTMLElement>('[data-certificate]')!;
  done.hidden = !allPassed();
  document.querySelector<HTMLElement>('[data-locked]')!.hidden = allPassed();
  if (course.done) done.querySelector<HTMLElement>('.certificate')!.dataset.date = course.done;
}

function showLesson(): void {
  if (!lesson) return;
  const passed = has(course.passed, lesson.dataset.lessonPage ?? '');
  lesson.querySelectorAll<HTMLElement>('[data-quiz-passed]').forEach((el) => { el.hidden = !passed; });
  const last = lesson.querySelector<HTMLElement>('[data-quiz-last]'); // a bonus lesson has none
  if (last) last.hidden = !(passed && allPassed());
}

function show(): void { showPlan(); showLesson(); }

plan?.addEventListener('change', (e) => {
  const box = e.target as HTMLInputElement, id = box.closest<HTMLElement>('[data-lesson]')?.dataset.lesson;
  if (id) { change('read', id, box.checked); showPlan(); }
});
lesson?.addEventListener('quiz:pass', () => {
  const id = lesson.dataset.lessonPage ?? '';
  change('read', id, true);
  change('passed', id, true);
  showLesson();
});
// Back from a lesson (the browser may show the old page), or changed in another tab.
addEventListener('pageshow', (e) => { if (e.persisted) { course = load().course ?? course; show(); } });
addEventListener('storage', () => { course = load().course ?? {}; show(); });
show();
