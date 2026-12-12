/**
 * In-browser Python execution runtime powered by Pyodide (WebAssembly).
 * Runs student Python code and task unit tests safely client-side with zero backend RCE risk.
 */

const PYODIDE_INDEX_URL = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';
const PYODIDE_SCRIPT_URL = `${PYODIDE_INDEX_URL}pyodide.js`;

let pyodidePromise = null;

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Python WebAssembly runtime (Pyodide).'));
    document.head.appendChild(script);
  });
}

export async function getPyodideRuntime(onStatus) {
  if (!pyodidePromise) {
    pyodidePromise = (async () => {
      onStatus?.('Loading Python runtime...');
      await loadScript(PYODIDE_SCRIPT_URL);
      if (typeof window.loadPyodide !== 'function') {
        throw new Error('Pyodide loader not available on window.');
      }
      onStatus?.('Initializing Python 3.12...');
      const pyodide = await window.loadPyodide({ indexURL: PYODIDE_INDEX_URL });
      onStatus?.('Python 3.12 ready');
      return pyodide;
    })().catch((err) => {
      pyodidePromise = null;
      throw err;
    });
  }
  return pyodidePromise;
}

export async function runPythonWithTests(userCode, testCode, onStatus) {
  const start = performance.now();
  const pyodide = await getPyodideRuntime(onStatus);

  pyodide.globals.set('_USER_CODE', userCode || '');
  pyodide.globals.set('_TEST_CODE', testCode || '');

  const harness = `
import io
import json
import contextlib
import traceback

_stdout_buf = io.StringIO()
_stderr_buf = io.StringIO()
_namespace = {"__name__": "__main__"}
_test_results = []
_compile_error = None

with contextlib.redirect_stdout(_stdout_buf), contextlib.redirect_stderr(_stderr_buf):
    try:
        exec(compile(_USER_CODE, "main.py", "exec"), _namespace)
    except Exception:
        _compile_error = traceback.format_exc()

if _compile_error is None and _TEST_CODE.strip():
    try:
        exec(compile(_TEST_CODE, "tests.py", "exec"), _namespace)
        if "_run_tests" in _namespace:
            _test_results = _namespace["_run_tests"]()
    except Exception:
        _compile_error = traceback.format_exc()

json.dumps({
    "stdout": _stdout_buf.getvalue(),
    "stderr": _stderr_buf.getvalue() + (_compile_error or ""),
    "tests": _test_results,
    "has_error": bool(_compile_error),
})
`;

  try {
    const rawJson = await pyodide.runPythonAsync(harness);
    const parsed = JSON.parse(rawJson);
    const durationMs = Math.round(performance.now() - start);
    const tests = Array.isArray(parsed.tests) ? parsed.tests : [];
    const passedCount = tests.filter((t) => t.passed).length;
    const totalCount = tests.length;
    const allPassed = !parsed.has_error && totalCount > 0 && passedCount === totalCount;

    return {
      passed: allPassed,
      passedTests: passedCount,
      totalTests: totalCount,
      tests,
      stdout: parsed.stdout || '',
      stderr: parsed.stderr || '',
      durationMs,
    };
  } catch (err) {
    return {
      passed: false,
      passedTests: 0,
      totalTests: 0,
      tests: [],
      stdout: '',
      stderr: err?.message || String(err),
      durationMs: Math.round(performance.now() - start),
    };
  }
}
