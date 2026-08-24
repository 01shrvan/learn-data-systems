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
    <div class="lab" data-status={status}>
      <div class="lab__toolbar">
        <div class="lab__title">
          <span class="eyebrow">Your implementation</span>
          {alreadyDone && status === 'idle' && (
            <span class="lab__badge">Completed earlier</span>
          )}
        </div>
        <div class="lab__actions">
          <button type="button" class="btn btn--ghost" onClick={reset}>
            Reset
          </button>
          <button type="button" class="btn btn--ghost" onClick={reveal}>
            {revealed ? 'Solution shown' : 'Show solution'}
          </button>
          <button
            type="button"
            class="btn btn--primary"
            onClick={run}
            disabled={status === 'running'}
          >
            {status === 'running' ? 'Running…' : 'Run tests'}
          </button>
        </div>
      </div>

      <div class="lab__editor" ref={host} />

      <div class="lab__results" aria-live="polite">
        {status === 'idle' && (
          <p class="lab__hint">
            Press <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>Enter</kbd> to run. Nothing is uploaded — your
            code executes in a sandboxed worker in this tab.
          </p>
        )}

        {status === 'timeout' && (
          <div class="lab__banner lab__banner--fail">
            <strong>Timed out after {RUN_TIMEOUT_MS / 1000}s.</strong> Something didn&rsquo;t
            terminate — check your loop conditions and whether every index actually advances.
          </div>
        )}

        {crash && (
          <div class="lab__banner lab__banner--fail">
            <pre>{crash}</pre>
          </div>
        )}

        {results.length > 0 && (
          <>
            <div
              class={`lab__banner ${
                status === 'passed' ? 'lab__banner--pass' : 'lab__banner--fail'
              }`}
            >
              {status === 'passed' ? (
                <strong>All {results.length} tests passed. Lab complete.</strong>
              ) : (
                <strong>
                  {passCount} of {results.length} passing.
                </strong>
              )}
            </div>
            <ol class="lab__list">
              {results.map((result) => (
                <li key={result.name} class={`lab__case ${result.passed ? 'is-pass' : 'is-fail'}`}>
                  <span class="lab__marker" aria-hidden="true">
                    {result.passed ? '✓' : '✕'}
                  </span>
                  <div class="lab__case-body">
                    <span class="lab__case-name">{result.name}</span>
                    {!result.passed && result.message && (
                      <pre class="lab__message">{result.message}</pre>
                    )}
                    {!result.passed && result.hint && (
                      <p class="lab__tip">
                        <span class="eyebrow">Hint</span> {result.hint}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </>
        )}

        {logs.length > 0 && (
          <details class="lab__logs">
            <summary>console output ({logs.length})</summary>
            <pre>{logs.join('\n')}</pre>
          </details>
        )}
      </div>
    </div>
  );
}
