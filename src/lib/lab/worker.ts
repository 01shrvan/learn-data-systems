/// <reference lib="webworker" />
import type { RunRequest, RunResponse, TestResult } from './protocol';

/**
 * Sandbox for learner code.
 *
 * Running in a worker buys two things a same-thread `new Function` cannot:
 * an infinite loop in a compaction routine freezes only the worker (the page
 * terminates it and reports a timeout), and the learner's code has no handle
 * on the DOM to accidentally clobber.
 *
 * Learner code and test code are concatenated into one function body rather
 * than wired together through imports. Labs are single-file exercises, so
 * `class SSTable {}` in the editor is simply in scope for the assertions —
 * no export ceremony for the learner to get wrong.
 */

class AssertionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AssertionError';
  }
}

function show(value: unknown): string {
  if (typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'bigint') return `${value}n`;
  if (value instanceof Map) return `Map(${show([...value.entries()])})`;
  if (value instanceof Set) return `Set(${show([...value])})`;
  try {
    const out = JSON.stringify(value);
    return out === undefined ? String(value) : out;
  } catch {
    return String(value);
  }
}

function sameValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) {
    return false;
  }
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (a instanceof Map || b instanceof Map) {
    if (!(a instanceof Map) || !(b instanceof Map) || a.size !== b.size) return false;
    for (const [k, v] of a) {
      if (!b.has(k) || !sameValue(v, b.get(k))) return false;
    }
    return true;
  }
  if (a instanceof Set || b instanceof Set) {
    if (!(a instanceof Set) || !(b instanceof Set) || a.size !== b.size) return false;
    return [...a].every((v) => b.has(v));
  }
  const ka = Object.keys(a as object);
  const kb = Object.keys(b as object);
  if (ka.length !== kb.length) return false;
  return ka.every(
    (k) =>
      Object.prototype.hasOwnProperty.call(b, k) &&
      sameValue((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]),
  );
}

const assert = {
  ok(value: unknown, message = 'Expected a truthy value') {
    if (!value) throw new AssertionError(`${message}, got ${show(value)}`);
  },
  equal(actual: unknown, expected: unknown, message?: string) {
    if (!Object.is(actual, expected)) {
      throw new AssertionError(
        message ?? `Expected ${show(expected)}, got ${show(actual)}`,
      );
    }
  },
  notEqual(actual: unknown, expected: unknown, message?: string) {
    if (Object.is(actual, expected)) {
      throw new AssertionError(message ?? `Expected something other than ${show(expected)}`);
    }
  },
  deepEqual(actual: unknown, expected: unknown, message?: string) {
    if (!sameValue(actual, expected)) {
      throw new AssertionError(
        message ?? `Expected ${show(expected)},\n     got ${show(actual)}`,
      );
    }
  },
  close(actual: number, expected: number, tolerance = 1e-6, message?: string) {
    if (typeof actual !== 'number' || Number.isNaN(actual)) {
      throw new AssertionError(message ?? `Expected a number, got ${show(actual)}`);
    }
    if (Math.abs(actual - expected) > tolerance) {
      throw new AssertionError(
        message ?? `Expected ${expected} ± ${tolerance}, got ${actual}`,
      );
    }
  },
  throws(fn: () => unknown, message = 'Expected the call to throw') {
    try {
      fn();
    } catch {
      return;
    }
    throw new AssertionError(message);
  },
  /** Fails a test outright — useful inside a branch that should be unreachable. */
  fail(message = 'assert.fail() was reached') {
    throw new AssertionError(message);
  },
};

interface Registered {
  name: string;
  fn: () => unknown;
  hint?: string;
}

self.onmessage = async (event: MessageEvent<RunRequest>) => {
  const { code, tests } = event.data;
  const logs: string[] = [];
  const registered: Registered[] = [];

  const test = (name: string, fn: () => unknown, options?: { hint?: string }) => {
    registered.push({ name, fn, hint: options?.hint });
  };

  const sandboxConsole = {
    log: (...args: unknown[]) => {
      // Keep a lid on it: a console.log inside a hot loop shouldn't be able to
      // exhaust memory before the timeout fires.
      if (logs.length < 200) logs.push(args.map((a) => show(a)).join(' '));
    },
  };
  Object.assign(sandboxConsole, {
    info: sandboxConsole.log,
    warn: sandboxConsole.log,
    error: sandboxConsole.log,
    debug: sandboxConsole.log,
  });

  const reply = (response: RunResponse) => self.postMessage(response);

  let body: (t: typeof test, a: typeof assert, c: unknown) => void;
  try {
    // eslint-disable-next-line no-new-func
    body = new Function(
      'test',
      'assert',
      'console',
      `"use strict";\n${code}\n;\n${tests}\n`,
    ) as typeof body;
  } catch (error) {
    reply({
      type: 'crash',
      message: `Your code didn't parse.\n${(error as Error).message}`,
      logs,
    });
    return;
  }

  try {
    body(test, assert, sandboxConsole);
  } catch (error) {
    reply({
      type: 'crash',
      message: `Your code threw before any test could run.\n${
        (error as Error).message ?? String(error)
      }`,
      logs,
    });
    return;
  }

  const results: TestResult[] = [];
  for (const item of registered) {
    const started = performance.now();
    try {
      await item.fn();
      results.push({ name: item.name, passed: true, durationMs: performance.now() - started });
    } catch (error) {
      const err = error as Error;
      results.push({
        name: item.name,
        passed: false,
        message:
          err?.name === 'AssertionError'
            ? err.message
            : `${err?.name ?? 'Error'}: ${err?.message ?? String(error)}`,
        hint: item.hint,
        durationMs: performance.now() - started,
      });
    }
  }

  reply({ type: 'done', results, logs });
};
