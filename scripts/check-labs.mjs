/**
 * Runs every lab's solution against its own tests, the same way the in-browser
 * worker does: concatenate solution and tests into one function body, with
 * `test` and `assert` injected.
 *
 * A lab whose reference solution does not pass is a broken lab, and that is not
 * something to discover from a learner's bug report.
 *
 *   node scripts/check-labs.mjs
 */
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const labsDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'labs');

class AssertionError extends Error {
  constructor(message) {
    super(message);
    this.name = 'AssertionError';
  }
}

const show = (value) => {
  if (typeof value === 'string') return JSON.stringify(value);
  if (value instanceof Map) return `Map(${show([...value.entries()])})`;
  if (value instanceof Set) return `Set(${show([...value])})`;
  try {
    const out = JSON.stringify(value);
    return out === undefined ? String(value) : out;
  } catch {
    return String(value);
  }
};

function sameValue(a, b) {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (a instanceof Map || b instanceof Map) {
    if (!(a instanceof Map) || !(b instanceof Map) || a.size !== b.size) return false;
    for (const [k, v] of a) if (!b.has(k) || !sameValue(v, b.get(k))) return false;
    return true;
  }
  if (a instanceof Set || b instanceof Set) {
    if (!(a instanceof Set) || !(b instanceof Set) || a.size !== b.size) return false;
    return [...a].every((v) => b.has(v));
  }
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => Object.hasOwn(b, k) && sameValue(a[k], b[k]));
}

const assert = {
  ok(value, message = 'Expected a truthy value') {
    if (!value) throw new AssertionError(`${message}, got ${show(value)}`);
  },
  equal(actual, expected, message) {
    if (!Object.is(actual, expected)) {
      throw new AssertionError(message ?? `Expected ${show(expected)}, got ${show(actual)}`);
    }
  },
  notEqual(actual, expected, message) {
    if (Object.is(actual, expected)) {
      throw new AssertionError(message ?? `Expected something other than ${show(expected)}`);
    }
  },
  deepEqual(actual, expected, message) {
    if (!sameValue(actual, expected)) {
      throw new AssertionError(message ?? `Expected ${show(expected)}, got ${show(actual)}`);
    }
  },
  close(actual, expected, tolerance = 1e-6, message) {
    if (typeof actual !== 'number' || Number.isNaN(actual)) {
      throw new AssertionError(message ?? `Expected a number, got ${show(actual)}`);
    }
    if (Math.abs(actual - expected) > tolerance) {
      throw new AssertionError(message ?? `Expected ${expected} ± ${tolerance}, got ${actual}`);
    }
  },
  throws(fn, message = 'Expected the call to throw') {
    try {
      fn();
    } catch {
      return;
    }
    throw new AssertionError(message);
  },
  fail(message = 'assert.fail() was reached') {
    throw new AssertionError(message);
  },
};

let failures = 0;
let totalCases = 0;

const labs = readdirSync(labsDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

if (labs.length === 0) {
  console.error('No labs found under src/labs');
  process.exit(1);
}

for (const lab of labs) {
  const dir = join(labsDir, lab);
  const missing = ['starter.js', 'tests.js', 'solution.js'].filter(
    (name) => !existsSync(join(dir, name)),
  );
  if (missing.length > 0) {
    console.error(`✕ ${lab}: missing ${missing.join(', ')}`);
    failures += 1;
    continue;
  }

  const solution = readFileSync(join(dir, 'solution.js'), 'utf8');
  const tests = readFileSync(join(dir, 'tests.js'), 'utf8');

  const registered = [];
  const register = (name, fn, options) => registered.push({ name, fn, options });

  try {
    // eslint-disable-next-line no-new-func
    new Function('test', 'assert', 'console', `"use strict";\n${solution}\n;\n${tests}\n`)(
      register,
      assert,
      console,
    );
  } catch (error) {
    console.error(`✕ ${lab}: solution or tests threw before any case ran`);
    console.error(`  ${error.message}`);
    failures += 1;
    continue;
  }

  let labFailures = 0;
  for (const item of registered) {
    totalCases += 1;
    try {
      item.fn();
    } catch (error) {
      labFailures += 1;
      failures += 1;
      console.error(`✕ ${lab} › ${item.name}`);
      console.error(`  ${error.message.split('\n').join('\n  ')}`);
    }
  }

  if (labFailures === 0) {
    console.log(`✓ ${lab} — ${registered.length} cases`);
  }
}

console.log(
  `\n${labs.length} labs, ${totalCases} cases, ${failures} failure${failures === 1 ? '' : 's'}`,
);
process.exit(failures === 0 ? 0 : 1);
