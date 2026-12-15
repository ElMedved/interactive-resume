import React, { useEffect, useRef, useState } from 'react';
import { RESUME_DATA } from '../../data/resumeData';
import { soundEngine } from '../../utils/soundEngine';
import { calculateSubnet } from '../../utils/subnetMath';

interface TerminalLine {
  type: 'input' | 'output' | 'accent';
  text: string;
}

const INITIAL_LINES: TerminalLine[] = [
  { type: 'accent', text: 'Welcome to jack_os v2.6 — Interactive Resume Shell' },
  { type: 'output', text: 'Type "help" or click a command below to explore.' },
];

const IPV4_REGEX = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;

function resolveHostIp(host: string): string {
  const clean = host.trim().toLowerCase();
  if (IPV4_REGEX.test(clean)) return clean;
  if (clean === 'localhost') return '127.0.0.1';
  if (clean.includes('github')) return '140.82.121.4';
  if (clean.includes('linkedin')) return '108.174.10.10';
  if (clean.includes('azure') || clean.includes('microsoft')) return '20.112.250.133';
  if (clean.includes('google') || clean === 'dns') return '8.8.8.8';
  return '10.24.1.10';
}

export const TerminalModal: React.FC = () => {
  const [lines, setLines] = useState<TerminalLine[]>(INITIAL_LINES);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (window.matchMedia('(pointer: fine)').matches) {
      inputRef.current?.focus();
    }
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [lines]);

  const runCommand = (raw: string) => {
    const trimmed = raw.trim();
    const parts = trimmed.split(/\s+/);
    const cmd = (parts[0] ?? '').toLowerCase();
    const arg = parts.slice(1).join(' ');
    const fullLower = trimmed.toLowerCase();
    if (!cmd) return;
    soundEngine.playClick();
    setHistory((prev) => [trimmed, ...prev].slice(0, 30));
    setHistoryIdx(-1);

    const next: TerminalLine[] = [{ type: 'input', text: `$ ${raw}` }];

    if (fullLower === 'cat secret.txt') {
      soundEngine.playChime();
      next.push({
        type: 'accent',
        text: 'EASTER EGG UNLOCKED: "Mention code COZY-DESK-26 when reaching out for a flat white chat."',
      });
      setLines((prev) => [...prev, ...next]);
      return;
    }

    switch (cmd) {
      case 'help':
        next.push(
          { type: 'accent', text: 'Available commands:' },
          { type: 'output', text: '  whoami              — Bio & availability' },
          { type: 'output', text: '  experience          — Work history summary' },
          { type: 'output', text: '  skills              — Tech stack' },
          { type: 'output', text: '  projects            — Featured builds' },
          { type: 'output', text: '  clearances          — Active clearances' },
          { type: 'output', text: '  subnet <ip/cidr>    — IPv4 subnet breakdown' },
          { type: 'output', text: '  ping <host>         — Simulated ICMP echo check' },
          { type: 'output', text: '  nslookup <domain>   — Simulated DNS lookup' },
          { type: 'output', text: '  k8s                 — Cluster status check' },
          { type: 'output', text: '  contact             — Email, GitHub & LinkedIn' },
          { type: 'output', text: '  cat secret.txt      — ???' },
          { type: 'output', text: '  quack               — Talk to the rubber duck' },
          { type: 'output', text: '  clear               — Clear terminal' }
        );
        break;
      case 'whoami':
        next.push(
          { type: 'accent', text: `${RESUME_DATA.profile.name} — ${RESUME_DATA.profile.title}` },
          { type: 'output', text: `Location: ${RESUME_DATA.profile.location}` },
          { type: 'output', text: `Status:   ${RESUME_DATA.profile.availability}` },
          { type: 'output', text: RESUME_DATA.profile.bio }
        );
        break;
      case 'experience':
        RESUME_DATA.experience.forEach((exp) => {
          next.push({ type: 'accent', text: `[${exp.period}] ${exp.role} @ ${exp.company}` });
          next.push({ type: 'output', text: `  ${exp.summary}` });
        });
        break;
      case 'skills':
        RESUME_DATA.skills.forEach((cat) => {
          next.push({
            type: 'output',
            text: `${cat.name}: ${cat.items.map((i) => i.name).join(', ')}`,
          });
        });
        break;
      case 'projects':
        RESUME_DATA.projects.forEach((p) => {
          next.push({ type: 'accent', text: `* ${p.title} (${p.year}) — ${p.tagline}` });
        });
        break;
      case 'contact':
        next.push(
          { type: 'output', text: `Email:  ${RESUME_DATA.profile.email}` },
          { type: 'output', text: `GitHub: ${RESUME_DATA.profile.github}` }
        );
        if (RESUME_DATA.profile.linkedin) {
          next.push({ type: 'output', text: `LinkedIn: ${RESUME_DATA.profile.linkedin}` });
        }
        break;
      case 'subnet': {
        const target = arg || '10.24.1.64/26';
        const res = calculateSubnet(target);
        if (!res.valid) {
          next.push({ type: 'output', text: `Error: ${res.error}` });
        } else {
          next.push(
            { type: 'accent', text: `Subnet breakdown for ${res.network}/${res.cidr} (${res.scope}):` },
            { type: 'output', text: `  Mask / Wildcard : ${res.mask} / ${res.wildcard}` },
            { type: 'output', text: `  Usable Range    : ${res.firstHost} - ${res.lastHost} (${res.usableHosts.toLocaleString()} hosts)` },
            { type: 'output', text: `  Broadcast       : ${res.broadcast}` }
          );
        }
        break;
      }
      case 'ping': {
        const host = arg || '10.24.1.1';
        const ip = resolveHostIp(host);
        next.push(
          { type: 'accent', text: `PING ${host} (${ip}) 56(84) bytes of data.` },
          { type: 'output', text: `64 bytes from ${ip}: icmp_seq=1 ttl=64 time=1.14 ms` },
          { type: 'output', text: `64 bytes from ${ip}: icmp_seq=2 ttl=64 time=0.98 ms` },
          { type: 'output', text: `64 bytes from ${ip}: icmp_seq=3 ttl=64 time=1.06 ms` },
          { type: 'output', text: `--- ${host} ping statistics: 3 packets transmitted, 3 received, 0% packet loss ---` }
        );
        break;
      }
      case 'nslookup': {
        const domain = arg || 'github.com';
        const resolved = resolveHostIp(domain);
        next.push(
          { type: 'output', text: 'Server:   10.24.0.2' },
          { type: 'output', text: 'Address:  10.24.0.2#53' },
          { type: 'accent', text: `Name:     ${domain}` },
          { type: 'output', text: `Address:  ${resolved}` }
        );
        break;
      }
      case 'quack': {
        soundEngine.playDuckSqueak();
        const quote =
          RESUME_DATA.duckQuotes[Math.floor(Math.random() * RESUME_DATA.duckQuotes.length)];
        next.push({ type: 'accent', text: quote });
        break;
      }
      case 'clearances':
        next.push(
          { type: 'accent', text: 'Active Clearances & Credentials:' },
          { type: 'output', text: '  • Police NPPV3 Clearance' },
          { type: 'output', text: '  • SC (Security Check) Clearance' },
          { type: 'output', text: '  • Full UK Driving Licence' }
        );
        break;
      case 'k8s':
        next.push({
          type: 'accent',
          text: 'kubectl get nodes -> node-01 Ready, node-02 Ready, node-03 Ready (5 pods running)',
        });
        break;
      case 'clear':
        setLines([]);
        return;
      default:
        next.push({
          type: 'output',
          text: `Command not found: "${cmd}". Type "help" for options.`,
        });
    }

    setLines((prev) => [...prev, ...next]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runCommand(input);
    setInput('');
  };

  return (
    <div
      className="rounded-sm bg-[#0f0e0c] border border-[#332d27] p-4 font-mono-tech text-xs text-[#9ec9a8]"
      onClick={() => inputRef.current?.focus()}
    >
      <div className="flex flex-wrap gap-1.5 mb-3 pb-2.5 border-b border-[#292520]">
        {[
          'whoami',
          'subnet 10.24.1.64/26',
          'ping 10.24.1.1',
          'nslookup github.com',
          'k8s',
          'clearances',
          'clear',
        ].map((quick) => (
          <button
            key={quick}
            type="button"
            onClick={() => runCommand(quick)}
            className="px-2 py-0.5 rounded-sm bg-[#1c1a17] hover:bg-[#2a2520] border border-[#332d27] text-[#c7bfb3] hover:text-[#f5efe6] text-[11px] transition cursor-pointer"
          >
            {quick}
          </button>
        ))}
      </div>

      <div className="h-48 sm:h-64 overflow-y-auto space-y-1.5 pr-1">
        {lines.map((line, i) => (
          <div
            key={i}
            className={
              line.type === 'input'
                ? 'text-[#d98a4e] font-semibold'
                : line.type === 'accent'
                ? 'text-[#f5efe6]'
                : 'text-[#8db897]'
            }
          >
            {line.text}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSubmit} className="mt-3 flex items-center gap-2 border-t border-[#292520] pt-2.5">
        <span className="text-[#d98a4e] font-bold">$</span>
        <input
          ref={inputRef}
          aria-label="Terminal command input"
          maxLength={120}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp' && history.length > 0) {
              e.preventDefault();
              const nextIdx = Math.min(historyIdx + 1, history.length - 1);
              setHistoryIdx(nextIdx);
              setInput(history[nextIdx]);
            } else if (e.key === 'ArrowDown') {
              e.preventDefault();
              const nextIdx = historyIdx - 1;
              if (nextIdx < 0) {
                setHistoryIdx(-1);
                setInput('');
              } else {
                setHistoryIdx(nextIdx);
                setInput(history[nextIdx]);
              }
            }
          }}
          placeholder="type a command..."
          className="flex-1 bg-transparent outline-none text-base sm:text-xs text-[#f5efe6] placeholder:text-[#5c554d]"
        />
      </form>
    </div>
  );
};
