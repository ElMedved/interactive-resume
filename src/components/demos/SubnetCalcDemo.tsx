import React, { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { soundEngine } from '../../utils/soundEngine';
import { copyTextSafe } from '../../utils/clipboard';
import { calculateSubnet } from '../../utils/subnetMath';

const PRESETS = [
  { label: 'Azure VNet /16', value: '10.24.0.0/16' },
  { label: 'App Subnet /24', value: '10.24.1.0/24' },
  { label: 'Gateway /26', value: '10.24.1.64/26' },
  { label: 'P2P Link /30', value: '172.16.10.4/30' },
];

export const SubnetCalcDemo: React.FC = () => {
  const [cidrInput, setCidrInput] = useState('10.24.1.64/26');
  const [copied, setCopied] = useState(false);

  const result = useMemo(() => calculateSubnet(cidrInput), [cidrInput]);

  const copySummary = () => {
    if (!result.valid) return;
    const summary = `CIDR: ${result.network}/${result.cidr}\nMask: ${result.mask}\nRange: ${result.firstHost} - ${result.lastHost}\nBroadcast: ${result.broadcast}\nUsable Hosts: ${result.usableHosts}`;
    void copyTextSafe(summary);
    soundEngine.playChime();
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  return (
    <div className="mt-3 rounded-sm bg-[#141210] border border-[#332d27] p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#d98a4e]">
          Live Tool // IPv4 Subnet & CIDR
        </span>
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.value}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setCidrInput(p.value);
              }}
              className={`font-mono-tech text-[10px] px-2 py-0.5 rounded-sm border transition cursor-pointer ${
                cidrInput === p.value
                  ? 'bg-[#2a231c] border-[#d98a4e] text-[#f5efe6]'
                  : 'bg-[#1c1916] border-[#332d27] text-[#a89f91] hover:text-[#f5efe6]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          aria-label="IPv4 CIDR block"
          maxLength={32}
          value={cidrInput}
          onChange={(e) => setCidrInput(e.target.value)}
          placeholder="e.g. 10.24.0.0/24"
          className="flex-1 min-w-0 font-mono-tech text-base sm:text-sm bg-[#0f0e0c] border border-[#332d27] focus:border-[#d98a4e] rounded-sm px-3 py-1.5 text-[#f5efe6]"
        />
        {result.valid && (
          <button
            type="button"
            onClick={copySummary}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-[#241e18] border border-[#3d342b] hover:border-[#d98a4e] text-xs font-mono-tech text-[#ede7de] transition cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#7ab087]" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        )}
      </div>

      {!result.valid ? (
        <div className="font-mono-tech text-xs text-[#c96a5d] bg-[#241715] border border-[#4a2824] rounded-sm px-3 py-2">
          {result.error}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono-tech text-xs">
            <div className="bg-[#1a1714] border border-[#2c2722] rounded-sm p-2">
              <div className="text-[10px] text-[#8c8376]">NETWORK</div>
              <div className="text-[#f5efe6] mt-0.5">{result.network}</div>
            </div>
            <div className="bg-[#1a1714] border border-[#2c2722] rounded-sm p-2">
              <div className="text-[10px] text-[#8c8376]">BROADCAST</div>
              <div className="text-[#f5efe6] mt-0.5">{result.broadcast}</div>
            </div>
            <div className="bg-[#1a1714] border border-[#2c2722] rounded-sm p-2">
              <div className="text-[10px] text-[#8c8376]">SUBNET MASK</div>
              <div className="text-[#f5efe6] mt-0.5">{result.mask}</div>
            </div>
            <div className="bg-[#1a1714] border border-[#2c2722] rounded-sm p-2">
              <div className="text-[10px] text-[#8c8376]">WILDCARD MASK</div>
              <div className="text-[#f5efe6] mt-0.5">{result.wildcard}</div>
            </div>
            <div className="bg-[#1a1714] border border-[#2c2722] rounded-sm p-2">
              <div className="text-[10px] text-[#8c8376]">USABLE HOSTS</div>
              <div className="text-[#d98a4e] mt-0.5">{result.usableHosts.toLocaleString()}</div>
            </div>
            <div className="bg-[#1a1714] border border-[#2c2722] rounded-sm p-2">
              <div className="text-[10px] text-[#8c8376]">SCOPE</div>
              <div className="text-[#c7bfb3] mt-0.5">{result.scope}</div>
            </div>
            <div className="col-span-2 sm:col-span-3 bg-[#1a1714] border border-[#2c2722] rounded-sm p-2">
              <div className="text-[10px] text-[#8c8376]">USABLE HOST RANGE</div>
              <div className="text-[#7ab087] mt-0.5">
                {result.firstHost} — {result.lastHost}
              </div>
            </div>
          </div>

          {/* 32-bit Binary Split */}
          <div className="bg-[#0f0e0c] border border-[#2c2722] rounded-sm p-2.5">
            <div className="flex flex-wrap items-center justify-between gap-1 font-mono-tech text-[10px] text-[#8c8376] mb-1.5">
              <span>32-BIT SPLIT (/{result.cidr})</span>
              <span className="flex items-center gap-2">
                <span className="text-[#d98a4e]">■ Net ({result.cidr}b)</span>
                <span className="text-[#7ab087]">■ Host ({32 - result.cidr}b)</span>
              </span>
            </div>
            <div className="font-mono-tech text-[11px] sm:text-xs tracking-wider flex flex-wrap gap-1.5">
              {result.binaryOctets.map((octet, oIdx) => (
                <span key={oIdx} className="inline-flex">
                  {octet.split('').map((bit, bIdx) => {
                    const bitPos = oIdx * 8 + bIdx;
                    const isNetworkBit = bitPos < result.cidr;
                    return (
                      <span
                        key={bIdx}
                        className={isNetworkBit ? 'text-[#d98a4e]' : 'text-[#7ab087]'}
                      >
                        {bit}
                      </span>
                    );
                  })}
                  {oIdx < 3 && <span className="text-[#595147] ml-1">.</span>}
                </span>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
