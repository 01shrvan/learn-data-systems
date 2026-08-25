export interface RunRequest {
  type: 'run';

  code: string;

  tests: string;
}

export interface TestResult {
  name: string;
  passed: boolean;

  message?: string;

  hint?: string;
  durationMs: number;
}

export type RunResponse =
  | { type: 'done'; results: TestResult[]; logs: string[] }

  | { type: 'crash'; message: string; logs: string[] };

export const RUN_TIMEOUT_MS = 4000;
