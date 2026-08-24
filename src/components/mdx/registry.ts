import Callout from './Callout.astro';
import Figure from './Figure.astro';
import KeyIdea from './KeyIdea.astro';
import Reveal from './Reveal.astro';

/**
 * Components every MDX file can use without importing them.
 *
 * Only static components live here. Anything that hydrates — the quiz, the
 * simulators — must be imported by the lesson itself, because a client
 * directive has to be attached at the import site to be picked up by the
 * build.
 */
export const mdxComponents = { Callout, Figure, KeyIdea, Reveal };
