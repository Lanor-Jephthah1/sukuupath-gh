import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { getJson, postJson } from '../utils/api';
import { getPyodideRuntime, runPythonWithTests } from '../utils/pyodideRunner';
import { useAppTheme } from '../hooks/useAppTheme';
import ThemeToggle from '../components/ThemeToggle';

const CONDITION_BADGES = {
  A: {
    name: 'Condition A',
    short: 'English-Only',
    pill: 'bg-zinc-100 text-zinc-700 border-zinc-300 dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700',
  },
  B: {
    name: 'Condition B',
    short: 'Strict Twi',
    pill: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
  },
  C: {
    name: 'Condition C',
    short: 'Fluid Code-Switching',
    pill: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
  },
};

function formatElapsed(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getParticipantFromStorage() {
  try {
    const raw = localStorage.getItem('userAccount');
    if (!raw) return { userId: null, name: 'Student' };
    const acc = JSON.parse(raw);
    const name = `${acc.first_name || acc.firstName || ''} ${acc.last_name || acc.lastName || ''}`.trim() || 'Student';
    return { userId: acc.id ? String(acc.id) : null, name };
  } catch {
    return { userId: null, name: 'Student' };
  }
}

const LikertRow = ({ label, lowHint, highHint, value, onChange }) => (
  <div className="space-y-2">
    <div className="flex items-center justify-between">
      <span className="text-[13px] font-medium text-zinc-900 dark:text-zinc-100">{label}</span>
      <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">{value} / 5</span>
    </div>
    <div className="grid grid-cols-5 gap-1.5">
      {[1, 2, 3, 4, 5].map((num) => {
        const active = value === num;
        return (
          <button
            key={num}
            type="button"
            onClick={() => onChange(num)}
            className={`h-9 rounded-md border text-xs font-mono font-medium transition-colors ${
              active
                ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-950 dark:border-white'
                : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400 dark:bg-zinc-900 dark:text-zinc-300 dark:border-zinc-800 dark:hover:border-zinc-600'
            }`}
          >
            {num}
          </button>
        );
      })}
    </div>
    <div className="flex justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
      <span>{lowHint}</span>
      <span>{highHint}</span>
    </div>
  </div>
);

const CodeLabIDEPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { theme, toggleTheme } = useAppTheme();

  const urlCondition = (searchParams.get('condition') || '').toUpperCase();
  const initialMode = ['A', 'B', 'C'].includes(urlCondition) ? urlCondition : 'auto';

  const [tasks, setTasks] = useState([]);
  const [activeTaskId, setActiveTaskId] = useState('');
  const [code, setCode] = useState('');

  const [session, setSession] = useState(null);
  const [conditionMode, setConditionMode] = useState(initialMode);
  const [showResearchControls, setShowResearchControls] = useState(false);
  const [revealCondition, setRevealCondition] = useState(initialMode !== 'auto');
  const [showTelemetryBadges, setShowTelemetryBadges] = useState(false);

  const [runtimeStatus, setRuntimeStatus] = useState('Python idle');
  const [running, setRunning] = useState(false);
  const [runResult, setRunResult] = useState(null);
  const [consoleTab, setConsoleTab] = useState('tests');
  const [mobilePane, setMobilePane] = useState('editor');
  const [showSpecPane, setShowSpecPane] = useState(true);

  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');
  const [includeContext, setIncludeContext] = useState(true);

  const [elapsedSec, setElapsedSec] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [turnCount, setTurnCount] = useState(0);

  const [showSurveyModal, setShowSurveyModal] = useState(false);
  const [surveySubmitted, setSurveySubmitted] = useState(false);
  const [surveySaving, setSurveySaving] = useState(false);
  const [surveyForm, setSurveyForm] = useState({
    cognitive_load: 3,
    frustration_level: 2,
    explanation_clarity: 4,
    naturalness_score: 4,
    notes: '',
  });

  const [bootError, setBootError] = useState('');
  const chatEndRef = useRef(null);
  const runHandlerRef = useRef(null);

  const activeTask = useMemo(
    () => tasks.find((t) => t.id === activeTaskId) || null,
    [tasks, activeTaskId]
  );

  // Elapsed timer
  useEffect(() => {
    if (!timerRunning) return undefined;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, chatLoading]);

  const startNewSession = useCallback(
    async (taskObj, requestedCondition = conditionMode) => {
      if (!taskObj) return;
      const { userId } = getParticipantFromStorage();
      setCode(taskObj.starter_code || '');
      setRunResult(null);
      setMessages([]);
      setChatError('');
      setTurnCount(0);
      setElapsedSec(0);
      setSurveySubmitted(false);
      setShowSurveyModal(false);

      try {
        const created = await postJson('/api/ide/sessions', {
          user_id: userId,
          task_id: taskObj.id,
          condition: requestedCondition,
          blind_mode: requestedCondition === 'auto',
        });
        setSession(created);
        setTimerRunning(true);
      } catch (err) {
        setBootError(err.message || 'Could not initialize study session.');
      }
    },
    [conditionMode]
  );

  // Initial load: fetch tasks + pre-warm Pyodide
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await getJson('/api/ide/tasks');
        if (!mounted) return;
        const list = data.tasks || [];
        setTasks(list);
        if (list.length > 0) {
          setActiveTaskId(list[0].id);
          await startNewSession(list[0], initialMode);
        }
      } catch (err) {
        if (mounted) setBootError(err.message || 'Failed to load Code Lab tasks.');
      }
    })();

    // Warm up Pyodide quietly in the background
    getPyodideRuntime((status) => {
      if (mounted) setRuntimeStatus(status);
    }).catch(() => {
      if (mounted) setRuntimeStatus('Runtime loads on run');
    });

    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleTaskChange = async (nextTaskId) => {
    const found = tasks.find((t) => t.id === nextTaskId);
    if (!found) return;
    setActiveTaskId(found.id);
    await startNewSession(found, conditionMode);
  };

  const handleConditionOverride = async (nextMode) => {
    setConditionMode(nextMode);
    setRevealCondition(nextMode !== 'auto');
    setShowResearchControls(false);
    if (activeTask) {
      await startNewSession(activeTask, nextMode);
    }
  };

  const handleRunTests = useCallback(async () => {
    if (!activeTask || running) return;
    setRunning(true);
    setConsoleTab('tests');
    try {
      const result = await runPythonWithTests(code, activeTask.test_code, (s) => setRuntimeStatus(s));
      setRunResult(result);

      if (session?.id) {
        try {
          const logged = await postJson('/api/ide/runs', {
            session_id: session.id,
            task_id: activeTask.id,
            code_snapshot: code,
            passed: result.passed,
            passed_tests: result.passedTests,
            total_tests: result.totalTests,
            stderr: result.stderr || null,
            duration_ms: result.durationMs,
          });
          if (result.passed) {
            setTimerRunning(false);
            setSession((prev) =>
              prev
                ? {
                    ...prev,
                    passed: true,
                    time_to_completion_sec: logged.time_to_completion_sec ?? prev.time_to_completion_sec,
                  }
                : prev
            );
            if (!surveySubmitted) {
              setTimeout(() => setShowSurveyModal(true), 450);
            }
          }
        } catch {
          // Non-blocking telemetry failure
        }
      }
    } finally {
      setRunning(false);
    }
  }, [activeTask, code, running, session?.id, surveySubmitted]);

  useEffect(() => {
    runHandlerRef.current = handleRunTests;
  }, [handleRunTests]);

  // Global Ctrl+Enter / Cmd+Enter shortcut to run tests
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        runHandlerRef.current?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSendChat = async (e) => {
    e?.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed || chatLoading || !session || !activeTask) return;

    const userMsg = { role: 'user', content: trimmed };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setChatInput('');
    setChatError('');
    setChatLoading(true);

    const consoleSummary = runResult
      ? [
          `Tests: ${runResult.passedTests}/${runResult.totalTests} passed`,
          ...(runResult.tests || [])
            .filter((t) => !t.passed)
            .map((t) => `FAIL [${t.name}]: ${t.error}`),
          runResult.stdout ? `STDOUT:\n${runResult.stdout}` : '',
          runResult.stderr ? `STDERR:\n${runResult.stderr}` : '',
        ]
          .filter(Boolean)
          .join('\n')
      : '';

    try {
      const res = await postJson('/api/ide/chat', {
        session_id: session.id,
        task_id: activeTask.id,
        condition: session.condition,
        messages: nextHistory.map((m) => ({ role: m.role, content: m.content })),
        code_snapshot: includeContext ? code : null,
        console_output: includeContext && consoleSummary ? consoleSummary : null,
        has_console_error: Boolean(runResult && (!runResult.passed || runResult.stderr)),
      });

      setTurnCount(res.turn_index);
      setMessages((prev) => {
        const updated = [...prev];
        // Attach telemetry analysis to the user turn that was just sent
        if (updated.length > 0 && updated[updated.length - 1].role === 'user') {
          updated[updated.length - 1] = {
            ...updated[updated.length - 1],
            analysis: res.analysis,
            timestamp: res.timestamp,
          };
        }
        return [
          ...updated,
          {
            role: 'assistant',
            content: res.reply,
            provider: res.provider,
            timestamp: res.timestamp,
          },
        ];
      });
    } catch (err) {
      setChatError(err.message || 'Assistant request failed.');
    } finally {
      setChatLoading(false);
    }
  };

  const handleSurveySubmit = async (e) => {
    e.preventDefault();
    if (!session || !activeTask || surveySaving) return;
    setSurveySaving(true);
    try {
      await postJson('/api/ide/surveys', {
        session_id: session.id,
        task_id: activeTask.id,
        condition: session.condition,
        ...surveyForm,
      });
      setSurveySubmitted(true);
      setShowSurveyModal(false);
    } catch (err) {
      setChatError(err.message || 'Failed to save reflection survey.');
    } finally {
      setSurveySaving(false);
    }
  };

  const condBadge = session?.condition ? CONDITION_BADGES[session.condition] : null;

  return (
    <div className="h-screen flex flex-col bg-white dark:bg-[#0B0F17] text-zinc-900 dark:text-zinc-100 font-body overflow-hidden select-none">
      {/* Top Workbench Bar (48px) */}
      <header className="h-12 shrink-0 border-b border-zinc-200 dark:border-zinc-800 bg-[#FAFAFA] dark:bg-[#0F1521] px-3 flex items-center justify-between gap-2 z-30">
        {/* Left: Brand + Task Selector */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={() => navigate('/student-dashboard')}
            className="flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
            title="Back to SukuuPath Dashboard"
          >
            <span className="material-symbols-outlined text-[18px] text-zinc-600 dark:text-zinc-400">arrow_back</span>
            <span className="font-headline font-bold text-[13px] tracking-tight text-zinc-900 dark:text-white hidden sm:inline">
              SukuuPath
            </span>
          </button>

          <span className="text-zinc-300 dark:text-zinc-700 hidden sm:inline">/</span>
          <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 hidden md:inline">Code Lab</span>

          <select
            value={activeTaskId}
            onChange={(e) => handleTaskChange(e.target.value)}
            className="ml-1 h-8 max-w-[200px] sm:max-w-[260px] rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 text-xs font-medium text-zinc-800 dark:text-zinc-100 focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-500 truncate"
          >
            {tasks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title} ({t.category})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowSpecPane((v) => !v)}
            className="hidden lg:inline-flex items-center justify-center h-8 w-8 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
            title={showSpecPane ? 'Hide problem specification' : 'Show problem specification'}
          >
            <span className="material-symbols-outlined text-[16px]">dock_to_right</span>
          </button>
        </div>

        {/* Center: Live Telemetry Strip */}
        <div className="hidden md:flex items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 font-mono tabular-nums text-zinc-700 dark:text-zinc-300">
            <span className={`w-1.5 h-1.5 rounded-full ${session?.passed ? 'bg-emerald-500' : 'bg-amber-500'}`} />
            <span>{formatElapsed(elapsedSec)}</span>
          </div>

          <div className="px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 font-mono tabular-nums text-zinc-600 dark:text-zinc-400">
            {turnCount} {turnCount === 1 ? 'turn' : 'turns'}
          </div>

          {session && (
            <span
              className={`px-2.5 py-1 rounded-md border text-[11px] font-medium ${
                revealCondition && condBadge
                  ? condBadge.pill
                  : 'bg-zinc-100 text-zinc-600 border-zinc-200 dark:bg-zinc-800/80 dark:text-zinc-300 dark:border-zinc-700'
              }`}
            >
              {revealCondition && condBadge ? `${condBadge.name} · ${condBadge.short}` : 'Blind Study Session'}
            </span>
          )}
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5 relative">
          {/* Study Controls Popover */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowResearchControls((v) => !v)}
              className="h-8 px-2.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 inline-flex items-center gap-1"
              title="Researcher A/B/C Study Controls"
            >
              <span className="material-symbols-outlined text-[15px]">tune</span>
              <span className="hidden xl:inline">Study Controls</span>
            </button>

            {showResearchControls && (
              <div className="absolute right-0 mt-1.5 w-72 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111827] shadow-xl p-3 z-50 space-y-3">
                <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-2">
                  <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">Experiment Controls</span>
                  <button
                    onClick={() => navigate('/ide-research')}
                    className="text-[11px] font-medium text-blue-600 dark:text-sky-400 hover:underline"
                  >
                    Telemetry Dashboard →
                  </button>
                </div>

                <div className="space-y-1">
                  <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Condition Assignment</p>
                  {[
                    { id: 'auto', label: 'Auto-Balance (Blind A/B/C)' },
                    { id: 'A', label: 'Condition A — English-Only' },
                    { id: 'B', label: 'Condition B — Strict Twi' },
                    { id: 'C', label: 'Condition C — Fluid Code-Switching' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleConditionOverride(opt.id)}
                      className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs transition-colors ${
                        conditionMode === opt.id
                          ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 font-medium'
                          : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 space-y-2">
                  <label className="flex items-center justify-between text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer">
                    <span>Reveal active condition</span>
                    <input
                      type="checkbox"
                      checked={revealCondition}
                      onChange={(e) => setRevealCondition(e.target.checked)}
                      className="rounded border-zinc-300 dark:border-zinc-700 text-zinc-900 focus:ring-0"
                    />
                  </label>
                  <label className="flex items-center justify-between text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer">
                    <span>Show code-switch tags</span>
                    <input
                      type="checkbox"
                      checked={showTelemetryBadges}
                      onChange={(e) => setShowTelemetryBadges(e.target.checked)}
                      className="rounded border-zinc-300 dark:border-zinc-700 text-zinc-900 focus:ring-0"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowSurveyModal(true)}
            className="h-8 px-2.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 hidden sm:inline-flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-[15px]">assignment_turned_in</span>
            <span>{surveySubmitted ? 'Survey Saved' : 'Reflect'}</span>
          </button>

          <ThemeToggle theme={theme} onToggle={toggleTheme} compact />

          <button
            type="button"
            onClick={handleRunTests}
            disabled={running || !activeTask}
            className="h-8 px-3 rounded-md bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-sm"
            title="Run Python code and tests (Ctrl+Enter)"
          >
            <span className="material-symbols-outlined text-[16px]">
              {running ? 'progress_activity' : 'play_arrow'}
            </span>
            <span>{running ? 'Running…' : 'Run Tests'}</span>
          </button>
        </div>
      </header>

      {/* Mobile Pane Switcher */}
      <div className="flex lg:hidden border-b border-zinc-200 dark:border-zinc-800 bg-[#FAFAFA] dark:bg-[#0F1521] text-xs font-medium">
        {[
          { id: 'spec', label: 'Task' },
          { id: 'editor', label: 'Editor & Tests' },
          { id: 'chat', label: 'Assistant' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setMobilePane(tab.id)}
            className={`flex-1 py-2 border-b-2 transition-colors ${
              mobilePane === tab.id
                ? 'border-zinc-900 dark:border-white text-zinc-900 dark:text-white'
                : 'border-transparent text-zinc-500 dark:text-zinc-400'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {bootError && (
        <div className="bg-red-50 dark:bg-red-950/50 border-b border-red-200 dark:border-red-900 px-4 py-2 text-xs text-red-700 dark:text-red-300 flex items-center justify-between">
          <span>{bootError}</span>
          <button onClick={() => setBootError('')} className="underline font-medium">
            Dismiss
          </button>
        </div>
      )}

      {/* Main 3-Pane IDE Workbench */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Pane 1: Problem Specification */}
        {showSpecPane && (
          <aside
            className={`${
              mobilePane === 'spec' ? 'flex w-full' : 'hidden lg:flex'
            } lg:w-[24%] lg:min-w-[260px] lg:max-w-[360px] flex-col border-r border-zinc-200 dark:border-zinc-800 bg-[#FAFAFA] dark:bg-[#0F1521] select-text`}
          >
            <div className="h-9 px-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Specification
              </span>
              {activeTask && (
                <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                  ~{activeTask.estimated_minutes} min
                </span>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 chat-scroll">
              {activeTask ? (
                <>
                  <div>
                    <div className="flex items-center gap-1.5 mb-2">
                      <span className="px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
                        {activeTask.category}
                      </span>
                      <span className="px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
                        {activeTask.difficulty}
                      </span>
                    </div>
                    <h1 className="font-headline font-bold text-base text-zinc-900 dark:text-white leading-snug">
                      {activeTask.title}
                    </h1>
                  </div>

                  <div className="prose prose-sm dark:prose-invert max-w-none text-[13px] leading-relaxed text-zinc-700 dark:text-zinc-300 [&_code]:font-mono [&_code]:text-[12px] [&_code]:bg-zinc-200/70 dark:[&_code]:bg-zinc-800 [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{activeTask.instructions}</ReactMarkdown>
                  </div>

                  {/* Test Checklist Summary */}
                  <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                        Verification Suite
                      </span>
                      {runResult && (
                        <span
                          className={`text-[11px] font-mono font-medium ${
                            runResult.passed ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {runResult.passedTests}/{runResult.totalTests} passed
                        </span>
                      )}
                    </div>

                    {runResult?.tests?.length ? (
                      <ul className="space-y-1.5">
                        {runResult.tests.map((t, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2 text-xs p-2 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70"
                          >
                            <span
                              className={`material-symbols-outlined text-[15px] mt-0.5 ${
                                t.passed ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'
                              }`}
                            >
                              {t.passed ? 'check_circle' : 'cancel'}
                            </span>
                            <div className="min-w-0">
                              <div className="font-medium text-zinc-800 dark:text-zinc-200">{t.name}</div>
                              {!t.passed && t.error && (
                                <div className="font-mono text-[11px] text-red-600 dark:text-red-400 mt-0.5 break-words">
                                  {t.error}
                                </div>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        Press <kbd className="px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 font-mono text-[11px]">Ctrl+Enter</kbd> or click <strong>Run Tests</strong> to verify your solution.
                      </p>
                    )}
                  </div>
                </>
              ) : (
                <p className="text-xs text-zinc-500">Loading task specification…</p>
              )}
            </div>

            {session && (
              <div className="px-3.5 py-2 border-t border-zinc-200 dark:border-zinc-800 text-[11px] font-mono text-zinc-500 dark:text-zinc-400 flex items-center justify-between">
                <span>ID: {session.participant_code}</span>
                <button
                  type="button"
                  onClick={() => activeTask && setCode(activeTask.starter_code)}
                  className="hover:text-zinc-900 dark:hover:text-white underline"
                >
                  Reset code
                </button>
              </div>
            )}
          </aside>
        )}

        {/* Pane 2: Monaco Editor + Output/Test Terminal */}
        <section
          className={`${
            mobilePane === 'editor' ? 'flex w-full' : 'hidden lg:flex'
          } flex-1 flex-col min-w-0 border-r border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0F17]`}
        >
          {/* Editor File Tab Bar */}
          <div className="h-9 shrink-0 px-3 border-b border-zinc-200 dark:border-zinc-800 bg-[#FAFAFA] dark:bg-[#0F1521] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-9 px-3 -ml-3 border-r border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0F17] flex items-center gap-2 text-xs font-mono font-medium text-zinc-800 dark:text-zinc-200">
                <span className="w-2 h-2 rounded-full bg-sky-500" />
                <span>main.py</span>
              </div>
            </div>
            <div className="flex items-center gap-2 text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
              <span>{runtimeStatus}</span>
            </div>
          </div>

          {/* Code Editor */}
          <div className="flex-1 min-h-0">
            <Editor
              height="100%"
              defaultLanguage="python"
              language="python"
              value={code}
              onChange={(val) => setCode(val ?? '')}
              theme={theme === 'dark' ? 'vs-dark' : 'vs'}
              options={{
                fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
                fontSize: 13.5,
                lineHeight: 22,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                tabSize: 4,
                insertSpaces: true,
                automaticLayout: true,
                padding: { top: 14, bottom: 14 },
                renderLineHighlight: 'line',
                smoothScrolling: true,
              }}
            />
          </div>

          {/* Bottom Console / Test Drawer */}
          <div className="h-52 shrink-0 border-t border-zinc-200 dark:border-zinc-800 bg-[#FAFAFA] dark:bg-[#0F1521] flex flex-col select-text">
            <div className="h-9 px-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <div className="flex items-center gap-1">
                {[
                  { id: 'tests', label: 'Test Results' },
                  { id: 'console', label: 'Console Output' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setConsoleTab(tab.id)}
                    className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                      consoleTab === tab.id
                        ? 'bg-zinc-200/80 dark:bg-zinc-800 text-zinc-900 dark:text-white'
                        : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {runResult && (
                <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums">
                  <span
                    className={`px-2 py-0.5 rounded font-semibold ${
                      runResult.passed
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                    }`}
                  >
                    {runResult.passed ? 'ALL TESTS PASSED' : `${runResult.passedTests}/${runResult.totalTests} PASSED`}
                  </span>
                  <span className="text-zinc-500 dark:text-zinc-400">{runResult.durationMs}ms</span>
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-3 font-mono text-xs chat-scroll">
              {!runResult ? (
                <div className="text-zinc-500 dark:text-zinc-400">
                  Ready. Click <span className="text-zinc-800 dark:text-zinc-200 font-semibold">Run Tests</span> or press{' '}
                  <span className="text-zinc-800 dark:text-zinc-200 font-semibold">Ctrl+Enter</span> to execute Python in-browser.
                </div>
              ) : consoleTab === 'tests' ? (
                <div className="space-y-1.5">
                  {runResult.stderr && (
                    <pre className="p-2.5 rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 whitespace-pre-wrap break-words">
                      {runResult.stderr}
                    </pre>
                  )}
                  {(runResult.tests || []).map((t, i) => (
                    <div
                      key={i}
                      className={`px-2.5 py-1.5 rounded border flex items-start justify-between gap-3 ${
                        t.passed
                          ? 'bg-emerald-50/60 border-emerald-200/80 text-emerald-900 dark:bg-emerald-950/20 dark:border-emerald-900/60 dark:text-emerald-200'
                          : 'bg-red-50/60 border-red-200/80 text-red-900 dark:bg-red-950/20 dark:border-red-900/60 dark:text-red-200'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="font-semibold">{t.passed ? 'PASS' : 'FAIL'}</span>{' '}
                        <span>{t.name}</span>
                        {t.error && <div className="text-[11px] opacity-90 mt-0.5 break-words">{t.error}</div>}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {runResult.stdout ? (
                    <pre className="whitespace-pre-wrap text-zinc-800 dark:text-zinc-200">{runResult.stdout}</pre>
                  ) : (
                    <span className="text-zinc-500">No stdout output.</span>
                  )}
                  {runResult.stderr && (
                    <pre className="whitespace-pre-wrap text-red-600 dark:text-red-400">{runResult.stderr}</pre>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Pane 3: AI Coding Assistant */}
        <aside
          className={`${
            mobilePane === 'chat' ? 'flex w-full' : 'hidden lg:flex'
          } lg:w-[31%] lg:min-w-[310px] lg:max-w-[440px] flex-col bg-[#FAFAFA] dark:bg-[#0F1521] select-text`}
        >
          <div className="h-9 shrink-0 px-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Coding Assistant
              </span>
              {revealCondition && condBadge && (
                <span className={`px-1.5 py-0.5 rounded border text-[10px] font-medium ${condBadge.pill}`}>
                  {condBadge.short}
                </span>
              )}
            </div>
            <label className="flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400 cursor-pointer">
              <input
                type="checkbox"
                checked={includeContext}
                onChange={(e) => setIncludeContext(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-zinc-300 dark:border-zinc-700 text-zinc-900 focus:ring-0"
              />
              <span>Share code</span>
            </label>
          </div>

          {/* Chat Thread */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 chat-scroll">
            {messages.length === 0 && (
              <div className="p-3.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 space-y-2">
                <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  Ask for debugging help or concept explanations
                </p>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Your current <code className="font-mono text-[11px]">main.py</code> code and latest test errors are automatically attached when <strong>Share code</strong> is enabled.
                </p>
              </div>
            )}

            {messages.map((msg, idx) => {
              const isUser = msg.role === 'user';
              return (
                <div key={idx} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[92%] rounded-lg px-3 py-2.5 text-[13px] leading-relaxed ${
                      isUser
                        ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                        : 'bg-white dark:bg-[#141B29] border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200'
                    }`}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    ) : (
                      <div className="prose prose-sm dark:prose-invert max-w-none [&_pre]:bg-zinc-950 [&_pre]:text-zinc-100 [&_pre]:p-2.5 [&_pre]:rounded-md [&_pre]:overflow-x-auto [&_code]:font-mono [&_code]:text-[12px]">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                      </div>
                    )}
                  </div>

                  {/* Optional Researcher Telemetry Tag */}
                  {isUser && showTelemetryBadges && msg.analysis && (
                    <div className="mt-1 flex items-center gap-1.5 text-[10px] font-mono text-zinc-500 dark:text-zinc-400">
                      <span className="px-1.5 py-0.5 rounded bg-zinc-200/70 dark:bg-zinc-800">
                        {msg.analysis.language_mode}
                      </span>
                      {msg.analysis.switch_event && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                          switch:{msg.analysis.switch_direction} · {msg.analysis.switch_trigger}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {chatLoading && (
              <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400 px-1">
                <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-pulse" />
                <span>Assistant is thinking…</span>
              </div>
            )}

            {chatError && (
              <div className="p-2.5 rounded-md border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
                {chatError}
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Chat Composer */}
          <form onSubmit={handleSendChat} className="p-3 border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0F17]">
            <div className="flex items-end gap-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-[#FAFAFA] dark:bg-[#0F1521] p-1.5 focus-within:border-zinc-500 dark:focus-within:border-zinc-500">
              <textarea
                rows={2}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendChat();
                  }
                }}
                placeholder="Ask a question about your code or error…"
                className="flex-1 resize-none bg-transparent border-0 px-2 py-1 text-[13px] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:ring-0 focus:outline-none"
              />
              <button
                type="submit"
                disabled={chatLoading || !chatInput.trim() || !session}
                className="h-8 w-8 shrink-0 rounded-md bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-950 disabled:opacity-40 inline-flex items-center justify-center transition-colors"
                title="Send message (Enter)"
              >
                <span className="material-symbols-outlined text-[16px]">arrow_upward</span>
              </button>
            </div>
          </form>
        </aside>
      </div>

      {/* Post-Task Cognitive Load & Qualitative Survey Modal */}
      {showSurveyModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0F1521] shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <div>
                <h2 className="font-headline font-bold text-base text-zinc-900 dark:text-white">
                  {session?.passed ? 'Task Completed — Quick Reflection' : 'Post-Task Cognitive Load Survey'}
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Your feedback helps measure cognitive load and assistant clarity across study conditions.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSurveyModal(false)}
                className="p-1 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <form onSubmit={handleSurveySubmit} className="p-5 space-y-4">
              <LikertRow
                label="Mental Effort / Cognitive Load"
                lowHint="1 · Very light"
                highHint="5 · Mentally exhausting"
                value={surveyForm.cognitive_load}
                onChange={(v) => setSurveyForm((f) => ({ ...f, cognitive_load: v }))}
              />
              <LikertRow
                label="Frustration Level"
                lowHint="1 · Calm & smooth"
                highHint="5 · Very frustrating"
                value={surveyForm.frustration_level}
                onChange={(v) => setSurveyForm((f) => ({ ...f, frustration_level: v }))}
              />
              <LikertRow
                label="Assistant Explanation Clarity"
                lowHint="1 · Confusing"
                highHint="5 · Crystal clear"
                value={surveyForm.explanation_clarity}
                onChange={(v) => setSurveyForm((f) => ({ ...f, explanation_clarity: v }))}
              />
              <LikertRow
                label="Language Naturalness"
                lowHint="1 · Awkward / forced"
                highHint="5 · Completely natural"
                value={surveyForm.naturalness_score}
                onChange={(v) => setSurveyForm((f) => ({ ...f, naturalness_score: v }))}
              />

              <div className="space-y-1.5">
                <label className="text-[13px] font-medium text-zinc-900 dark:text-zinc-100">
                  Qualitative Notes (optional)
                </label>
                <textarea
                  rows={3}
                  value={surveyForm.notes}
                  onChange={(e) => setSurveyForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="How did the assistant's language style affect your debugging flow?"
                  className="w-full rounded-md border border-zinc-200 dark:border-zinc-700 bg-[#FAFAFA] dark:bg-zinc-900 px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:border-zinc-500 focus:ring-0"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowSurveyModal(false)}
                  className="h-9 px-3.5 rounded-md border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  Skip for now
                </button>
                <button
                  type="submit"
                  disabled={surveySaving}
                  className="h-9 px-4 rounded-md bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-950 text-xs font-semibold disabled:opacity-50"
                >
                  {surveySaving ? 'Saving…' : 'Submit Reflection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CodeLabIDEPage;
