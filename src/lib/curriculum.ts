import { getCollection, type CollectionEntry } from 'astro:content';

/**
 * Builds the single ordered view of the course that every nav element,
 * prev/next control and progress calculation reads from.
 *
 * Content ids carry numeric sort prefixes (`01-foundations/03-percentiles`)
 * so the files sort naturally on disk, but URLs shouldn't inherit them.
 * `unprefix` is the one place that translation happens.
 */

export type Module = CollectionEntry<'modules'>;
export type Lesson = CollectionEntry<'lessons'>;
export type Lab = CollectionEntry<'labs'>;
export type Assignment = CollectionEntry<'assignments'>;

/** `03-percentiles` -> `percentiles`; applied per path segment. */
export function unprefix(id: string): string {
  return id
    .split('/')
    .map((segment) => segment.replace(/^\d+[-_]/, ''))
    .join('/');
}

export function moduleHref(mod: Module): string {
  return `/learn/${unprefix(mod.id)}`;
}

export function lessonHref(lesson: Lesson): string {
  // Lesson ids are `<moduleId>/<lessonId>`, which maps 1:1 onto the URL.
  return `/learn/${unprefix(lesson.id)}`;
}

export function labHref(lab: Lab): string {
  return `/labs/${unprefix(lab.id)}`;
}

export function practiceHref(mod: Module): string {
  return `/learn/${unprefix(mod.id)}/practice`;
}

/** Stable key used for localStorage progress records. Never change casually. */
export function progressKey(kind: 'lesson' | 'lab', id: string): string {
  return `${kind}:${unprefix(id)}`;
}

export interface ModuleNode {
  module: Module;
  href: string;
  lessons: Lesson[];
  labs: Lab[];
  assignments: Assignment[];
  /** Reading + lab minutes, for the "about N hours" line. */
  minutes: number;
}

/** Every trackable unit, in the order a learner meets it. */
export interface FlatStep {
  kind: 'lesson' | 'lab';
  id: string;
  title: string;
  href: string;
  moduleId: string;
}

export interface Curriculum {
  modules: ModuleNode[];
  steps: FlatStep[];
  totalMinutes: number;
}

function byOrder<T extends { data: { order: number } }>(a: T, b: T) {
  return a.data.order - b.data.order;
}

/**
 * Fails the build on a duplicate slot rather than letting two lessons
 * silently fight over position 3 and render in filesystem order.
 */
function assertUniqueOrder(
  label: string,
  entries: { id: string; data: { order: number } }[],
) {
  const seen = new Map<number, string>();
  for (const entry of entries) {
    const clash = seen.get(entry.data.order);
    if (clash) {
      throw new Error(
        `Duplicate order ${entry.data.order} in ${label}: "${clash}" and "${entry.id}". ` +
          `Each item needs a unique position.`,
      );
    }
    seen.set(entry.data.order, entry.id);
  }
}

let cached: Curriculum | null = null;

export async function getCurriculum(): Promise<Curriculum> {
  if (cached) return cached;

  const isProd = import.meta.env.PROD;
  const modules = (await getCollection('modules')).sort(byOrder);
  const lessons = (await getCollection('lessons', (l) => !(isProd && l.data.draft))).sort(byOrder);
  const labs = (await getCollection('labs')).sort(byOrder);
  const assignments = (await getCollection('assignments')).sort(byOrder);

  assertUniqueOrder('modules', modules);

  const nodes: ModuleNode[] = modules.map((mod) => {
    const ownLessons = lessons.filter((l) => l.data.module.id === mod.id);
    const ownLabs = labs.filter((l) => l.data.module.id === mod.id);
    const ownAssignments = assignments.filter((a) => a.data.module.id === mod.id);

    assertUniqueOrder(`lessons of ${mod.id}`, ownLessons);
    assertUniqueOrder(`labs of ${mod.id}`, ownLabs);
    assertUniqueOrder(`assignments of ${mod.id}`, ownAssignments);

    return {
      module: mod,
      href: moduleHref(mod),
      lessons: ownLessons,
      labs: ownLabs,
      assignments: ownAssignments,
      minutes:
        ownLessons.reduce((sum, l) => sum + l.data.minutes, 0) +
        ownLabs.reduce((sum, l) => sum + l.data.minutes, 0),
    };
  });

  // Labs sit after the lesson they follow on from; unattached labs sit at the
  // end of their module. This is the order the prev/next controls walk.
  const steps: FlatStep[] = [];
  for (const node of nodes) {
    const trailing = node.labs.filter((lab) => !lab.data.after);
    for (const lesson of node.lessons) {
      steps.push({
        kind: 'lesson',
        id: lesson.id,
        title: lesson.data.title,
        href: lessonHref(lesson),
        moduleId: node.module.id,
      });
      for (const lab of node.labs.filter((lab) => lab.data.after?.id === lesson.id)) {
        steps.push({
          kind: 'lab',
          id: lab.id,
          title: lab.data.title,
          href: labHref(lab),
          moduleId: node.module.id,
        });
      }
    }
    for (const lab of trailing) {
      steps.push({
        kind: 'lab',
        id: lab.id,
        title: lab.data.title,
        href: labHref(lab),
        moduleId: node.module.id,
      });
    }
  }

  cached = {
    modules: nodes,
    steps,
    totalMinutes: nodes.reduce((sum, n) => sum + n.minutes, 0),
  };
  return cached;
}

/** Previous and next trackable step around `id`, for the footer pager. */
export async function getNeighbours(id: string) {
  const { steps } = await getCurriculum();
  const index = steps.findIndex((s) => s.id === id);
  return {
    prev: index > 0 ? steps[index - 1] : null,
    next: index >= 0 && index < steps.length - 1 ? steps[index + 1] : null,
    index,
    total: steps.length,
  };
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!rest) return `${hours} hr`;
  return `${hours} hr ${rest} min`;
}
