import React, { useState } from 'react';
import { AlertTriangle, Plus, RotateCcw } from 'lucide-react';
import { soundEngine } from '../../utils/soundEngine';

type ClusterMode = 'k8s' | 'vm';

interface NodeState {
  id: string;
  healthy: boolean;
  workloads: string[];
}

const INITIAL_K8S_NODES: NodeState[] = [
  { id: 'node-01', healthy: true, workloads: ['api-gw', 'auth'] },
  { id: 'node-02', healthy: true, workloads: ['worker-1', 'cache'] },
  { id: 'node-03', healthy: true, workloads: ['metrics'] },
];

const INITIAL_VM_NODES: NodeState[] = [
  { id: 'host-01', healthy: true, workloads: ['vm-api-os'] },
  { id: 'host-02', healthy: true, workloads: ['vm-worker-os'] },
  { id: 'host-03', healthy: true, workloads: ['vm-db-os'] },
];

export const K8sSimDemo: React.FC = () => {
  const [mode, setMode] = useState<ClusterMode>('k8s');
  const [nodes, setNodes] = useState<NodeState[]>(INITIAL_K8S_NODES);
  const [counter, setCounter] = useState(2);
  const [eventLog, setEventLog] = useState<string>(
    'Cluster healthy · 3 nodes ready · Pod scheduling active'
  );

  const switchMode = (next: ClusterMode) => {
    soundEngine.playClick();
    setMode(next);
    setCounter(2);
    if (next === 'k8s') {
      setNodes(INITIAL_K8S_NODES.map((n) => ({ ...n, workloads: [...n.workloads] })));
      setEventLog('Switched to Kubernetes · Shared kernel · Auto-rescheduling enabled');
    } else {
      setNodes(INITIAL_VM_NODES.map((n) => ({ ...n, workloads: [...n.workloads] })));
      setEventLog('Switched to Traditional VMs · Full guest OS per workload');
    }
  };

  const addWorkload = () => {
    soundEngine.playClick();
    const healthyNodes = nodes.filter((n) => n.healthy);
    if (healthyNodes.length === 0) return;

    const maxPerNode = mode === 'k8s' ? 5 : 2;
    const target = [...healthyNodes].sort(
      (a, b) => a.workloads.length - b.workloads.length
    )[0];

    if (target.workloads.length >= maxPerNode) {
      setEventLog(
        mode === 'vm'
          ? 'Host RAM saturated — VMs require ~20% guest OS overhead per instance'
          : 'Cluster pod limit reached — scale out nodes to schedule more'
      );
      return;
    }

    const name = mode === 'k8s' ? `svc-${counter}` : `vm-app-${counter}`;
    setCounter((c) => c + 1);
    setNodes((prev) =>
      prev.map((n) =>
        n.id === target.id ? { ...n, workloads: [...n.workloads, name] } : n
      )
    );
    setEventLog(
      mode === 'k8s'
        ? `Scheduled pod "${name}" onto ${target.id} (<1s)`
        : `Provisioned "${name}" with guest OS onto ${target.id}`
    );
  };

  const simulateFailure = () => {
    const targetIdx = 1;
    if (!nodes[targetIdx].healthy) return;

    soundEngine.playLampSwitch();
    const displaced = nodes[targetIdx].workloads;

    if (mode === 'k8s') {
      const healthyTargets = nodes.filter((_, idx) => idx !== targetIdx && _.healthy);
      const updated = nodes.map((n, idx) =>
        idx === targetIdx ? { ...n, healthy: false, workloads: [] } : { ...n, workloads: [...n.workloads] }
      );
      displaced.forEach((w, i) => {
        const dest = healthyTargets[i % healthyTargets.length];
        if (dest) {
          const match = updated.find((u) => u.id === dest.id);
          match?.workloads.push(w);
        }
      });
      setNodes(updated);
      setEventLog(
        `node-02 lost · Kubernetes automatically rescheduled ${displaced.length} pod(s) to healthy nodes`
      );
    } else {
      setNodes((prev) =>
        prev.map((n, idx) => (idx === targetIdx ? { ...n, healthy: false } : n))
      );
      setEventLog(
        `host-02 offline · ${displaced.length} VM(s) down — manual intervention or HA failover required`
      );
    }
  };

  const resetCluster = () => {
    soundEngine.playClick();
    switchMode(mode);
  };

  const totalWorkloads = nodes.reduce((sum, n) => sum + n.workloads.length, 0);
  const healthyCount = nodes.filter((n) => n.healthy).length;
  const overheadPct =
    mode === 'k8s' ? Math.min(95, totalWorkloads * 6) : Math.min(98, totalWorkloads * 22);

  return (
    <div className="mt-3 rounded-sm bg-[#141210] border border-[#332d27] p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#d98a4e]">
          Live Sim // Kubernetes vs. VMs
        </span>
        <div className="inline-flex rounded-sm border border-[#332d27] bg-[#0f0e0c] p-0.5">
          <button
            type="button"
            onClick={() => switchMode('k8s')}
            className={`font-mono-tech text-[10px] px-2.5 py-1 rounded-sm transition cursor-pointer ${
              mode === 'k8s'
                ? 'bg-[#2a231c] text-[#f5efe6]'
                : 'text-[#8c8376] hover:text-[#f5efe6]'
            }`}
          >
            Kubernetes
          </button>
          <button
            type="button"
            onClick={() => switchMode('vm')}
            className={`font-mono-tech text-[10px] px-2.5 py-1 rounded-sm transition cursor-pointer ${
              mode === 'vm'
                ? 'bg-[#2a231c] text-[#f5efe6]'
                : 'text-[#8c8376] hover:text-[#f5efe6]'
            }`}
          >
            Traditional VMs
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={addWorkload}
          className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] px-2.5 py-1 rounded-sm bg-[#1f2922] border border-[#324537] text-[#a7d4b1] hover:border-[#7ab087] transition cursor-pointer"
        >
          <Plus className="w-3 h-3" />
          Add {mode === 'k8s' ? 'Pod' : 'VM'}
        </button>
        <button
          type="button"
          onClick={simulateFailure}
          disabled={!nodes[1].healthy}
          className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] px-2.5 py-1 rounded-sm bg-[#291b19] border border-[#4a2c27] text-[#e09084] hover:border-[#c96a5d] disabled:opacity-40 transition cursor-pointer"
        >
          <AlertTriangle className="w-3 h-3" />
          Fail {nodes[1].id}
        </button>
        <button
          type="button"
          onClick={resetCluster}
          className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] px-2.5 py-1 rounded-sm bg-[#1c1916] border border-[#332d27] text-[#a89f91] hover:text-[#f5efe6] transition cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          Reset
        </button>
      </div>

      {/* 3-Node Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {nodes.map((node) => (
          <div
            key={node.id}
            className={`rounded-sm border p-2.5 sm:min-h-[96px] transition ${
              node.healthy
                ? 'bg-[#1a1714] border-[#2e2924]'
                : 'bg-[#211514] border-[#592c27]'
            }`}
          >
            <div className="flex items-center justify-between font-mono-tech text-[10px] mb-2">
              <span className={node.healthy ? 'text-[#ede7de]' : 'text-[#c96a5d]'}>
                {node.id}
              </span>
              <span className={node.healthy ? 'text-[#7ab087]' : 'text-[#c96a5d]'}>
                {node.healthy ? 'READY' : 'DOWN'}
              </span>
            </div>
            <div className="flex flex-wrap gap-1">
              {node.workloads.map((w) => (
                <span
                  key={w}
                  className={`font-mono-tech text-[10px] px-1.5 py-0.5 rounded-sm border ${
                    !node.healthy
                      ? 'bg-[#361d1b] border-[#6e3530] text-[#e09084]'
                      : mode === 'k8s'
                      ? 'bg-[#1c261f] border-[#2e4033] text-[#9ec9a8]'
                      : 'bg-[#26201a] border-[#42362a] text-[#d9b38c]'
                  }`}
                >
                  {w}
                </span>
              ))}
              {node.workloads.length === 0 && (
                <span className="font-mono-tech text-[10px] text-[#6b6257]">
                  {node.healthy ? 'idle' : 'drained'}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Footer Metrics + Event Log */}
      <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tech text-[10px] text-[#8c8376] bg-[#0f0e0c] border border-[#2c2722] rounded-sm px-2.5 py-1.5">
        <span>{eventLog}</span>
        <span className="text-[#d98a4e]">
          {healthyCount}/3 nodes · ~{overheadPct}% mem overhead
        </span>
      </div>
    </div>
  );
};
