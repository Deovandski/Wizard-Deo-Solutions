// Loads a script of src/ the way a page does: it runs again for every page, with nothing left from the one before.
// Inside src/ files import each other without an extension (Astro adds it); Node needs it spelled out.
import { registerHooks } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const SRC = pathToFileURL(path.join(import.meta.dirname, '../../src') + path.sep).href;
registerHooks({
  resolve(name, context, next) {
    if (!name.startsWith('.') || !context.parentURL?.startsWith(SRC)) return next(name, context);
    const visit = new URL(context.parentURL).search; // what it imports is as new as itself
    return next((/\.\w+$/.test(name) ? name : `${name}.ts`) + visit, context);
  },
});

let visits = 0;
/** await load('scripts/course.ts') */
export const load = <T = unknown>(file: string): Promise<T> => import(`${SRC}${file}?visit=${++visits}`) as Promise<T>;
