/** Message shapes exchanged between the lab UI and its sandbox worker. */

export interface RunRequest {
  type: 'run';
  /** The learner's editor buffer. */
  code: string;
  /** The lab's assertions, concatenated into the same scope as `code`. */
  tests: string;
}

export interface TestResult {
  name: string;
  passed: boolean;
  /** Failure detail, written to be read by someone who is stuck. */
  message?: string;
  /** Author-supplied nudge, shown only on failure. */
  hint?: string;
  durationMs: number;
}

export type RunResponse =
  | { type: 'done'; results: TestResult[]; logs: string[] }
  /** The learner's code threw before any test ran — usually a syntax error. */
  | { type: 'crash'; message: string; logs: string[] };

export const RUN_TIMEOUT_MS = 4000;
