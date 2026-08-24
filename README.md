# Learn Data Systems

An original, hands-on course on how data systems actually work — reliability and
scalability, data models and query languages, storage engines, and encoding and
schema evolution.

It is built the way [learn.nextjs.org](https://nextjs.org/learn) and
[learn-inference.com](https://learn-inference.com) are built: you read a short
lesson, turn a dial on a simulator until the idea clicks, then write real code
against a test suite that runs in your browser.

## What is in it

| Piece | What it does |
| --- | --- |
| **Lessons** | Short, sequenced MDX. Every lesson opens with what you will be able to do afterwards. |
| **Simulators** | Interactive models for the ideas that are faster to feel than to read — tail latency, write amplification, schema compatibility. |
| **Labs** | You implement the real thing (a hash index, an SSTable merge, a binary encoder) in an editor on the page. Tests run in a sandboxed Web Worker; nothing is uploaded. |
| **Practice** | Written exercises with worked answers, for the questions code cannot ask. |
| **Glossary** | Every term the course introduces, defined once. |

Progress is stored in `localStorage`. There are no accounts, no backend, and no
analytics — the whole site is static.

## Relationship to *Designing Data-Intensive Applications*

This course follows a similar intellectual arc to Martin Kleppmann's
*Designing Data-Intensive Applications*, and each module names the chapters it
pairs with so you can read them together.

It is **not** a summary, adaptation, or reproduction of that book. All prose,
diagrams, exercises, and code here are original work. Topics and the order they
are best learned in are not anyone's property; the book's text is. Buy it — it
is the best thing written on this subject.

## Running it

```bash
bun install
bun dev          # http://localhost:4321
bun run build    # static output in dist/
bun run check    # type-check content collections and components
```

Requires [Bun](https://bun.sh) 1.2+ (or Node 20+ with npm, if you prefer).

## Repository layout

```
src/
  content/          the curriculum, as data
    modules/        one file per module: title, order, outcomes
    lessons/        MDX lessons, numbered per module
    labs/           lab briefs (the code they run lives in src/labs/)
    assignments/    written practice questions
    glossary/       term definitions
  labs/<slug>/      starter.js, tests.js, solution.js for each lab
  components/
    sim/            interactive simulators
    lab/            the in-browser editor and test runner
    mdx/            components lessons can use inline
  lib/
    curriculum.ts   derives all navigation and ordering from the collections
    progress.ts     localStorage progress, drafts, and quiz answers
    lab/            the sandbox worker and its assertion library
```

The content collections are the source of truth: ordering, navigation,
prev/next, and progress keys are all derived from them, and the build fails if
two lessons claim the same position or a lab points at a module that does not
exist.

## Licence

Course content is © its authors. Site source is MIT — see `LICENSE`.
