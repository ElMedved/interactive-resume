import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Ban, CheckCircle2, Play, RotateCcw, Undo2 } from 'lucide-react';
import { soundEngine } from '../../utils/soundEngine';

type StageStatus = 'idle' | 'running' | 'passed' | 'failed' | 'rolled_back' | 'blocked';

interface PipelineStage {
  id: string;
  name: string;
  durationMs: number;
  log: string;
}

const STAGES: PipelineStage[] = [
  {
    id: 'build',
    name: 'Master Build',
    durationMs: 520,
    log: '✓ Pulled master #418 · Built release installer artifact',
  },
  {
    id: 'deploy-vms',
    name: 'Deploy 3 VMs',
    durationMs: 650,
    log: '✓ Deployed to App, Processing & Storage VMs · Reimaged Client & Wall',
  },
  {
    id: 'ranorex',
    name: 'Ranorex Suite',
    durationMs: 680,
    log: '✓ 48/48 automated UI & stream export checks passed',
  },
  {
    id: 'release',
    name: 'Release Gate',
    durationMs: 540,
    log: '✓ Promoted build #418 to Verified Release channel',
  },
];

export const PipelineDemo: React.FC = () => {
  const [statuses, setStatuses] = useState<StageStatus[]>(STAGES.map(() => 'idle'));
  const [injectFault, setInjectFault] = useState(false);
  const [logs, setLogs] = useState<string[]>([
    'Ready. Click "Run Pipeline" to trigger automated multi-VM test & release.',
  ]);
  const [running, setRunning] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const runPipeline = () => {
    if (running) return;
    soundEngine.playClick();
    setRunning(true);
    setStatuses(STAGES.map(() => 'idle'));
    setLogs(['[azure-pipelines] Queued multi-VM E2E test & release run #418...']);

    const executeStage = (idx: number) => {
      if (idx >= STAGES.length) {
        soundEngine.playChime();
        setLogs((prev) => [...prev, '✓ Run #418 succeeded · All gates green.']);
        setRunning(false);
        return;
      }

      setStatuses((prev) => prev.map((s, i) => (i === idx ? 'running' : s)));
      setLogs((prev) => [...prev, `→ Running stage: ${STAGES[idx].name}...`]);

      timerRef.current = window.setTimeout(() => {
        if (injectFault && idx === 2) {
          soundEngine.playLampSwitch();
          // Build artifact (0) remains passed; VM deployment (1) rolls back snapshot;
          // Ranorex test (2) fails; Release Gate (3) is blocked.
          setStatuses(['passed', 'rolled_back', 'failed', 'blocked']);
          setLogs((prev) => [
            ...prev,
            '✗ Ranorex check failed: video stream export timeout',
            '↺ Reverted 3 Hyper-V test VMs to clean baseline snapshot · Release gate blocked.',
          ]);
          setRunning(false);
          return;
        }

        setStatuses((prev) => prev.map((s, i) => (i === idx ? 'passed' : s)));
        setLogs((prev) => [...prev, STAGES[idx].log]);
        executeStage(idx + 1);
      }, STAGES[idx].durationMs);
    };

    executeStage(0);
  };

  const reset = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    soundEngine.playClick();
    setRunning(false);
    setStatuses(STAGES.map(() => 'idle'));
    setLogs(['Ready. Click "Run Pipeline" to trigger automated multi-VM test & release.']);
  };

  return (
    <div className="mt-3 rounded-sm bg-[#141210] border border-[#332d27] p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#d98a4e]">
          Live Sim // Multi-VM & Ranorex E2E Pipeline
        </span>
        <div className="flex items-center gap-2">
          <label className="inline-flex items-center gap-1.5 font-mono-tech text-[10px] text-[#a89f91] cursor-pointer">
            <input
              type="checkbox"
              checked={injectFault}
              onChange={(e) => setInjectFault(e.target.checked)}
              disabled={running}
              className="accent-[#c96a5d]"
            />
            Inject Test Regression
          </label>
          <button
            type="button"
            onClick={runPipeline}
            disabled={running}
            className="inline-flex items-center gap-1 font-mono-tech text-[11px] px-2.5 py-1 rounded-sm bg-[#1f2922] border border-[#324537] text-[#a7d4b1] hover:border-[#7ab087] disabled:opacity-45 transition cursor-pointer"
          >
            <Play className="w-3 h-3" />
            {running ? 'Running...' : 'Run Pipeline'}
          </button>
          <button
            type="button"
            onClick={reset}
            className="p-1 rounded-sm bg-[#1c1916] border border-[#332d27] text-[#a89f91] hover:text-[#f5efe6] transition cursor-pointer"
            title="Reset"
            aria-label="Reset pipeline simulation"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Stages */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {STAGES.map((stage, idx) => {
          const st = statuses[idx];
          return (
            <div
              key={stage.id}
              className={`rounded-sm border p-2 font-mono-tech text-[11px] transition ${
                st === 'passed'
                  ? 'bg-[#17211a] border-[#324537] text-[#9ec9a8]'
                  : st === 'running'
                  ? 'bg-[#262018] border-[#d98a4e] text-[#f5efe6]'
                  : st === 'failed'
                  ? 'bg-[#241514] border-[#6e3530] text-[#e09084]'
                  : st === 'rolled_back'
                  ? 'bg-[#211c15] border-[#6b5335] text-[#e3b982]'
                  : st === 'blocked'
                  ? 'bg-[#1a1615] border-[#3d302c] text-[#8c7a73]'
                  : 'bg-[#1a1714] border-[#2c2722] text-[#8c8376]'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="truncate">{stage.name}</span>
                {st === 'passed' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[#7ab087]" />}
                {st === 'failed' && <AlertCircle className="w-3.5 h-3.5 shrink-0 text-[#c96a5d]" />}
                {st === 'rolled_back' && <Undo2 className="w-3.5 h-3.5 shrink-0 text-[#d98a4e]" />}
                {st === 'blocked' && <Ban className="w-3.5 h-3.5 shrink-0 text-[#8c7a73]" />}
              </div>
              <div className="text-[9px] uppercase mt-1 opacity-80">{st.replace('_', ' ')}</div>
            </div>
          );
        })}
      </div>

      {/* Stage Logs */}
      <div className="bg-[#0f0e0c] border border-[#2c2722] rounded-sm p-2.5 font-mono-tech text-[11px] text-[#b8afa2] space-y-1 max-h-28 overflow-y-auto">
        {logs.map((line, i) => (
          <div
            key={i}
            className={
              line.startsWith('✗')
                ? 'text-[#c96a5d]'
                : line.startsWith('↺')
                ? 'text-[#d98a4e]'
                : line.startsWith('✓')
                ? 'text-[#7ab087]'
                : 'text-[#b8afa2]'
            }
          >
            {line}
          </div>
        ))}
      </div>
    </div>
  );
};
