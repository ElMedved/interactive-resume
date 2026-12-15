import React from 'react';
import { MonitorOff, Printer } from 'lucide-react';
import type { InteractiveObjectId } from './IsometricDeskScene';

function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

interface DeskSceneBoundaryProps {
  children: React.ReactNode;
  onSelectSection: (id: InteractiveObjectId) => void;
}

interface DeskSceneBoundaryState {
  hasError: boolean;
}

export class DeskSceneBoundary extends React.Component<
  DeskSceneBoundaryProps,
  DeskSceneBoundaryState
> {
  state: DeskSceneBoundaryState = { hasError: !isWebGLAvailable() };

  static getDerivedStateFromError(): DeskSceneBoundaryState {
    return { hasError: true };
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="absolute inset-0 flex items-center justify-center p-6 bg-[#141118]">
        <div className="max-w-md w-full rounded-sm bg-[#171412] border border-[#332d27] p-6 text-center shadow-2xl">
          <div className="mx-auto w-10 h-10 rounded-sm bg-[#241e18] border border-[#332d27] flex items-center justify-center text-[#d98a4e] mb-3">
            <MonitorOff className="w-5 h-5" />
          </div>
          <h2 className="font-serif-display text-2xl text-[#f5efe6]">
            3D Desk Unavailable
          </h2>
          <p className="text-xs text-[#a89f91] mt-2 leading-relaxed">
            WebGL is disabled or unsupported in this browser. You can still browse every section
            using the navigation bar below, or export the classic PDF CV directly.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <button
              onClick={() => this.props.onSelectSection('experience')}
              className="px-3.5 py-2 rounded-sm bg-[#2a231c] hover:bg-[#352c23] border border-[#3d342b] text-xs font-medium text-[#f5efe6] transition cursor-pointer"
            >
              View Experience
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-[#d98a4e] hover:bg-[#e59a54] text-xs font-semibold text-[#171412] transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF CV
            </button>
          </div>
        </div>
      </div>
    );
  }
}
