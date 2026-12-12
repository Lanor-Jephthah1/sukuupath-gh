import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import StudentLayout from '../components/StudentLayout';
import { getJson } from '../utils/api';

const TRIGGER_LABELS = {
  debugging_frustration: 'Debugging / Frustration',
  syntax_structure: 'Syntax & Structure',
  concept_explanation: 'Concept Explanation',
  verification: 'Solution Verification',
  general: 'General Conversation',
};

const DIRECTION_LABELS = {
  en_to_twi: 'English → Twi',
  twi_to_en: 'Twi → English',
  intra_sentential: 'Intra-Sentential Mix',
  none: 'No Switch',
};

function formatDuration(sec) {
  if (sec === null || sec === undefined) return '—';
  const rounded = Math.round(sec);
  const mins = Math.floor(rounded / 60);
  const rem = rounded % 60;
  return mins > 0 ? `${mins}m ${rem}s` : `${rem}s`;
}

function formatScore(val) {
  if (val === null || val === undefined) return '—';
  return `${Number(val).toFixed(2)} / 5`;
}

const IdeTelemetryDashboard = () => {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [conditionFilter, setConditionFilter] = useState('ALL');

  const fetchSummary = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getJson('/api/ide/telemetry/summary');
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load IDE telemetry.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  const handleExport = (format) => {
    window.open(`/api/ide/telemetry/export?format=${format}`, '_blank', 'noopener,noreferrer');
  };

  const totals = data?.totals || {
    sessions: 0,
    completed_sessions: 0,
    total_turns: 0,
    total_switch_events: 0,
    total_surveys: 0,
  };

  const completionPct = totals.sessions
    ? ((totals.completed_sessions / totals.sessions) * 100).toFixed(1)
    : '0.0';

  const conditionRows = ['A', 'B', 'C'].map((code) => data?.by_condition?.[code]).filter(Boolean);

  const filteredEvents = (data?.recent_switch_events || []).filter((ev) =>
    conditionFilter === 'ALL' ? true : ev.condition === conditionFilter
  );

  const triggerEntries = Object.entries(data?.switch_triggers || {}).sort((a, b) => b[1] - a[1]);
  const directionEntries = Object.entries(data?.switch_directions || {}).sort((a, b) => b[1] - a[1]);
  const maxTriggerCount = Math.max(1, ...triggerEntries.map(([, c]) => c));

  return (
    <StudentLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-5 border-b border-zinc-200 dark:border-zinc-800">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-zinc-500 dark:text-zinc-400 mb-1">
              <span>RESEARCH TELEMETRY</span>
              <span>/</span>
              <span>A·B·C EMPIRICAL STUDY</span>
            </div>
            <h1 className="font-headline font-bold text-2xl tracking-tight text-zinc-900 dark:text-white">
              Code-Switching IDE Analytics
            </h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
              Quantitative execution telemetry and post-task cognitive load metrics across English-Only, Strict Twi, and Fluid Code-Switching.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={fetchSummary}
              className="h-9 px-3 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]">refresh</span>
              Refresh
            </button>
            <button
              type="button"
              onClick={() => handleExport('csv')}
              className="h-9 px-3 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]">download</span>
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => handleExport('json')}
              className="h-9 px-3 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]">data_object</span>
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => navigate('/code-lab')}
              className="h-9 px-3.5 rounded-md bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-950 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]">terminal</span>
              Launch Code Lab
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        {/* KPI Row */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          {[
            { label: 'Total Sessions', value: totals.sessions, sub: `${totals.completed_sessions} completed` },
            { label: 'Completion Rate', value: `${completionPct}%`, sub: 'All unit tests passed' },
            { label: 'Assistant Turns', value: totals.total_turns, sub: 'Logged prompt-reply pairs' },
            { label: 'Code-Switch Events', value: totals.total_switch_events, sub: 'Timestamped transitions' },
            { label: 'Post-Task Surveys', value: totals.total_surveys, sub: 'Cognitive load responses' },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0F1521] p-4"
            >
              <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {kpi.label}
              </div>
              <div className="mt-1.5 font-mono font-semibold text-2xl tabular-nums text-zinc-900 dark:text-white">
                {loading ? '—' : kpi.value}
              </div>
              <div className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">{kpi.sub}</div>
            </div>
          ))}
        </div>

        {/* A/B/C Condition Comparison Table */}
        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0F1521] overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
              Condition Comparison (A vs. B vs. C)
            </h2>
            <div className="flex items-center gap-1.5 text-[11px]">
              {['A', 'B', 'C'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => navigate(`/code-lab?condition=${c}`)}
                  className="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 font-mono text-zinc-700 dark:text-zinc-300"
                >
                  Test {c} ↗
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  <th className="py-2.5 px-4">Condition</th>
                  <th className="py-2.5 px-3 text-right">Sessions</th>
                  <th className="py-2.5 px-3 text-right">Pass Rate</th>
                  <th className="py-2.5 px-3 text-right">Avg Time</th>
                  <th className="py-2.5 px-3 text-right">Avg Turns</th>
                  <th className="py-2.5 px-3 text-right">Switches</th>
                  <th className="py-2.5 px-3 text-right">Cognitive Load</th>
                  <th className="py-2.5 px-3 text-right">Frustration</th>
                  <th className="py-2.5 px-4 text-right">Naturalness</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80 font-mono tabular-nums">
                {conditionRows.map((row) => (
                  <tr key={row.condition} className="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30">
                    <td className="py-3 px-4 font-body font-medium text-zinc-900 dark:text-zinc-100">
                      <span className="inline-flex items-center gap-2">
                        <span className="w-5 h-5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 font-mono text-[11px] font-semibold inline-flex items-center justify-center">
                          {row.condition}
                        </span>
                        <span>{row.short_label}</span>
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right text-zinc-700 dark:text-zinc-300">{row.sessions}</td>
                    <td className="py-3 px-3 text-right text-zinc-700 dark:text-zinc-300">{row.completion_rate}%</td>
                    <td className="py-3 px-3 text-right text-zinc-900 dark:text-white font-semibold">
                      {formatDuration(row.avg_time_to_completion_sec)}
                    </td>
                    <td className="py-3 px-3 text-right text-zinc-700 dark:text-zinc-300">{row.avg_turns}</td>
                    <td className="py-3 px-3 text-right text-zinc-700 dark:text-zinc-300">{row.total_code_switches}</td>
                    <td className="py-3 px-3 text-right text-zinc-700 dark:text-zinc-300">{formatScore(row.avg_cognitive_load)}</td>
                    <td className="py-3 px-3 text-right text-zinc-700 dark:text-zinc-300">{formatScore(row.avg_frustration)}</td>
                    <td className="py-3 px-4 text-right text-zinc-700 dark:text-zinc-300">{formatScore(row.avg_naturalness)}</td>
                  </tr>
                ))}
                {!loading && conditionRows.length === 0 && (
                  <tr>
                    <td colSpan={9} className="py-8 text-center font-body text-zinc-500">
                      No sessions logged yet. Launch Code Lab to run your first trial.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Triggers & Switch Directions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0F1521] p-4 space-y-3">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">Code-Switching Triggers</h3>
            {triggerEntries.length === 0 ? (
              <p className="text-xs text-zinc-500 dark:text-zinc-400">No code-switching events detected yet.</p>
            ) : (
              <div className="space-y-2.5">
                {triggerEntries.map(([trigger, count]) => (
                  <div key={trigger} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-zinc-700 dark:text-zinc-300">{TRIGGER_LABELS[trigger] || trigger}</span>
                      <span className="font-mono tabular-nums text-zinc-500 dark:text-zinc-400">{count}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-zinc-900 dark:bg-zinc-200"
                        style={{ width: `${Math.round((count / maxTriggerCount) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0F1521] p-4 space-y-3">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">Switch Direction Distribution</h3>
            {directionEntries.length === 0 ? (
              <p className="text-xs text-zinc-500 dark:text-zinc-400">No transition directions recorded yet.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {directionEntries.map(([dir, count]) => (
                  <div
                    key={dir}
                    className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 p-3"
                  >
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      {DIRECTION_LABELS[dir] || dir}
                    </div>
                    <div className="mt-1 font-mono font-semibold text-xl tabular-nums text-zinc-900 dark:text-white">
                      {count}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Timestamped Code-Switching Audit Log */}
        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0F1521] overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
              Timestamped Code-Switching Event Log
            </h2>
            <div className="flex items-center gap-1 text-xs">
              {['ALL', 'A', 'B', 'C'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setConditionFilter(c)}
                  className={`px-2.5 py-1 rounded font-mono text-[11px] transition-colors ${
                    conditionFilter === c
                      ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 font-semibold'
                      : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  {c === 'ALL' ? 'All' : `Cond ${c}`}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  <th className="py-2.5 px-4">Timestamp</th>
                  <th className="py-2.5 px-3">Participant</th>
                  <th className="py-2.5 px-3">Cond</th>
                  <th className="py-2.5 px-3">Direction</th>
                  <th className="py-2.5 px-3">Trigger</th>
                  <th className="py-2.5 px-4">Message Preview</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                {filteredEvents.map((ev) => (
                  <tr key={ev.id} className="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30">
                    <td className="py-2.5 px-4 font-mono text-[11px] text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                      {ev.timestamp ? new Date(ev.timestamp).toLocaleString() : '—'}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-zinc-700 dark:text-zinc-300">
                      {ev.participant_code}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-zinc-900 dark:text-white">
                      {ev.condition}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-zinc-700 dark:text-zinc-300">
                      {DIRECTION_LABELS[ev.switch_direction] || ev.switch_direction}
                    </td>
                    <td className="py-2.5 px-3 text-zinc-700 dark:text-zinc-300">
                      {TRIGGER_LABELS[ev.switch_trigger] || ev.switch_trigger}
                    </td>
                    <td className="py-2.5 px-4 text-zinc-700 dark:text-zinc-300 max-w-md truncate">
                      {ev.message_preview}
                    </td>
                  </tr>
                ))}
                {!loading && filteredEvents.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-zinc-500">
                      No code-switching events recorded for this filter yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </StudentLayout>
  );
};

export default IdeTelemetryDashboard;
