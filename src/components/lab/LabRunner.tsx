import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { EditorState } from '@codemirror/state';
import { EditorView, keymap, lineNumbers, highlightActiveLine } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { bracketMatching, indentOnInput } from '@codemirror/language';
import { closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete';
import { javascript } from '@codemirror/lang-javascript';
import { labEditorTheme } from '../../lib/lab/editorTheme';
import { RUN_TIMEOUT_MS, type RunResponse, type TestResult } from '../../lib/lab/protocol';
import { clearDraft, getDraft, saveDraft, setComplete, isComplete } from '../../lib/progress';

interface Props {
  /** Progress key for this lab, e.g. `lab:storage/hash-index`. */
  labKey: string;
  starter: string;
  tests: string;
  solution: string;
}

type Status = 'idle' | 'running' | 'passed' | 'failed' | 'crashed' | 'timeout';

export default function LabRunner({ labKey, starter, tests, solution }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const worker = useRef<Worker | null>(null);
  const timer = useRef<number | null>(null);
  const saveTimer = useRef<number>(0);

  const [status, setStatus] = useState<Status>('idle');
  const [results, setResults] = useState<TestResult[]>([]);
  const [logs, setLogs] = useState<string[]>([]);
  const [crash, setCrash] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [alreadyDone, setAlreadyDone] = useState(false);

  /** Workers are disposable here: terminating one is how the timeout is enforced. */
  const disposeWorker = () => {
    worker.current?.terminate();
    worker.current = null;
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  };

  const run = useCallback(() => {
    disposeWorker();
    setStatus('running');
    setCrash(null);
    setResults([]);
    setLogs([]);

    const code = view.current?.state.doc.toString() ?? starter;
    saveDraft(labKey, code);

    const w = new Worker(new URL('../../lib/lab/worker.ts', import.meta.url), {
      type: 'module',
    });
    worker.current = w;

    w.onmessage = (event: MessageEvent<RunResponse>) => {
      const data = event.data;
      disposeWorker();
      setLogs(data.logs);
      if (data.type === 'crash') {
        setCrash(data.message);
        setStatus('crashed');
        return;
      }
      setResults(data.results);
      const allPassed = data.results.length > 0 && data.results.every((r) => r.passed);
      setStatus(allPassed ? 'passed' : 'failed');
      if (allPassed) setComplete(labKey, true);
    };

    w.onerror = (event) => {
      disposeWorker();
      setCrash(event.message || 'The sandbox failed to start.');
      setStatus('crashed');
    };

    timer.current = window.setTimeout(() => {
      disposeWorker();
      setStatus('timeout');
    }, RUN_TIMEOUT_MS);

    w.postMessage({ type: 'run', code, tests });
  }, [labKey, starter, tests]);

  const runRef = useRef(run);
  useEffect(() => {
    runRef.current = run;
  }, [run]);

  // Mount the editor once, seeded from any saved draft.
  useEffect(() => {
    if (!host.current || view.current) return;
    setAlreadyDone(isComplete(labKey));

    const instance = new EditorView({
      state: EditorState.create({
        doc: getDraft(labKey) ?? starter,
        extensions: [
          lineNumbers(),
          history(),
          highlightActiveLine(),
          bracketMatching(),
          closeBrackets(),
          indentOnInput(),
          javascript(),
          labEditorTheme,
          EditorView.lineWrapping,
          keymap.of([
            {
              key: 'Mod-Enter',
              preventDefault: true,
              run: () => {
                runRef.current();
                return true;
              },
            },
            ...closeBracketsKeymap,
            ...defaultKeymap,
            ...historyKeymap,
            indentWithTab,
          ]),
          EditorView.updateListener.of((update) => {
            if (!update.docChanged) return;
            // Cheap debounce: persist when typing pauses, not on every keystroke.
            window.clearTimeout(saveTimer.current);
            saveTimer.current = window.setTimeout(
              () => saveDraft(labKey, update.state.doc.toString()),
              600,
            );
          }),
        ],
      }),
      parent: host.current,
    });
    view.current = instance;

    return () => {
      instance.destroy();
      view.current = null;
      disposeWorker();
    };
    // Mount-only: a lab's identity never changes within a page.
  }, []);

  const replaceDoc = (text: string) => {
    const instance = view.current;
    if (!instance) return;
    instance.dispatch({
      changes: { from: 0, to: instance.state.doc.length, insert: text },
    });
  };

  const reset = () => {
    if (!window.confirm('Reset the editor to the starter code? Your current work is lost.')) return;
    replaceDoc(starter);
    clearDraft(labKey);
    setStatus('idle');
    setResults([]);
    setCrash(null);
  };

  const reveal = () => {
    if (
      !revealed &&
      !window.confirm(
        'Show the reference solution? Try running your attempt first — the failure messages are part of the lesson.',
      )
    ) {
      return;
    }
    setRevealed(true);
    replaceDoc(solution);
    setStatus('idle');
    setResults([]);
    setCrash(null);
  };

  const passCount = results.filter((r) => r.passed).length;

  return (
    <div class="border border-rule-strong">
      <div class="flex flex-wrap items-center justify-between gap-4 border-b border-rule bg-plate px-4 py-3">
        <div class="flex items-center gap-3">
          <span class="spec text-live">Your implementation</span>
          {alreadyDone && status === 'idle' && (
            <span class="spec border border-pass px-1.5 py-0.5 text-pass">done earlier</span>
          )}
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" class="btn btn-quiet" onClick={reset}>
            Reset
          </button>
          <button type="button" class="btn btn-quiet" onClick={reveal}>
            {revealed ? 'Solution shown' : 'Show solution'}
          </button>
          <button
            type="button"
            class="btn btn-live"
            onClick={run}
            disabled={status === 'running'}
          >
            {status === 'running' ? 'Running…' : 'Run tests'}
          </button>
        </div>
      </div>

      <div class="h-[26rem] overflow-hidden" ref={host} />

      <div class="space-y-3 border-t border-rule p-4" aria-live="polite">
        {status === 'idle' && (
          <p class="text-step--1 leading-relaxed text-ink-dim">
            Press <span class="font-mono text-ink-soft">Ctrl/⌘ + Enter</span> to run. Nothing is
            uploaded — your code executes in a sandboxed worker in this tab.
          </p>
        )}

        {status === 'timeout' && (
          <div class="border border-fail bg-plate p-4 text-step--1 leading-relaxed">
            <strong class="text-fail">Timed out after {RUN_TIMEOUT_MS / 1000}s.</strong>{' '}
            <span class="text-ink-soft">
              Something didn&rsquo;t terminate — check your loop conditions and whether every index
              actually advances.
            </span>
          </div>
        )}

        {crash && (
          <div class="border border-fail bg-plate p-4">
            <pre class="whitespace-pre-wrap font-mono text-[0.8rem] leading-relaxed text-ink-soft">
              {crash}
            </pre>
          </div>
        )}

        {results.length > 0 && (
          <>
            <p
              class={`spec border px-4 py-3 ${
                status === 'passed' ? 'border-pass text-pass' : 'border-fail text-fail'
              }`}
            >
              {status === 'passed'
                ? `all ${results.length} tests passed — lab complete`
                : `${passCount} of ${results.length} passing`}
            </p>

            <ol class="space-y-2">
              {results.map((result) => (
                <li key={result.name} class="flex gap-3 bg-plate p-3">
                  <span
                    class={`spec shrink-0 pt-0.5 ${result.passed ? 'text-pass' : 'text-fail'}`}
                    aria-hidden="true"
                  >
                    {result.passed ? '✓' : '✕'}
                  </span>
                  <div class="min-w-0 space-y-2">
                    <span
                      class={`block text-step--1 leading-relaxed ${
                        result.passed ? 'text-ink-dim' : 'text-ink'
                      }`}
                    >
                      {result.name}
                    </span>
                    {!result.passed && result.message && (
                      <pre class="whitespace-pre-wrap break-words bg-stock p-3 font-mono text-[0.8rem] leading-relaxed text-fail">
                        {result.message}
                      </pre>
                    )}
                    {!result.passed && result.hint && (
                      <p class="text-step--1 leading-relaxed text-ink-soft">
                        <span class="spec mr-2 text-live">hint</span>
                        {result.hint}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </>
        )}

        {logs.length > 0 && (
          <details>
            <summary class="spec cursor-pointer text-ink-dim">
              console output ({logs.length})
            </summary>
            <pre class="mt-2 max-h-56 overflow-y-auto whitespace-pre-wrap bg-plate p-3 font-mono text-[0.8rem] leading-relaxed text-ink-soft">
              {logs.join(String.fromCharCode(10))}
            </pre>
          </details>
        )}
      </div>
    </div>
  );
}
