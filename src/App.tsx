import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Coffee,
  Lightbulb,
  MessageSquareQuote,
  Moon,
  MousePointerClick,
  Palette,
  Printer,
  RotateCcw,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  IsometricDeskScene,
  type HoveredItem,
  type InteractiveObjectId,
} from './components/IsometricDeskScene';
import { DeskModal } from './components/DeskModal';
import { DeskSceneBoundary } from './components/DeskSceneBoundary';
import { PrintableResume } from './components/PrintableResume';
import { RESUME_DATA } from './data/resumeData';
import { THEMES, getInitialTheme, saveTheme, type ThemeId } from './data/themes';
import { soundEngine } from './utils/soundEngine';

interface ToastMessage {
  id: number;
  tag: string;
  title: string;
  body: string;
}

const QUICK_NAV: { id: InteractiveObjectId; num: string; label: string }[] = [
  { id: 'projects', num: '01', label: 'Projects' },
  { id: 'terminal', num: '02', label: 'Terminal' },
  { id: 'experience', num: '03', label: 'Experience' },
  { id: 'education', num: '04', label: 'Education' },
  { id: 'skills', num: '05', label: 'Skills' },
  { id: 'about', num: '06', label: 'About' },
  { id: 'contact', num: '07', label: 'Contact' },
];

export function App() {
  const [activeModal, setActiveModal] = useState<InteractiveObjectId | null>(null);
  const [hovered, setHovered] = useState<HoveredItem | null>(null);
  const [lampOn, setLampOn] = useState(true);
  const [isNight, setIsNight] = useState(true);
  const [muted, setMuted] = useState(false);
  const [coffeeSips, setCoffeeSips] = useState(0);
  const [plantWatered, setPlantWatered] = useState(0);
  const [resetSignal, setResetSignal] = useState(0);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [theme, setTheme] = useState<ThemeId>(getInitialTheme);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const themeMenuRef = useRef<HTMLDivElement | null>(null);

  const showToast = useCallback((tag: string, title: string, body: string) => {
    const id = Date.now();
    setToast({ id, tag, title, body });
    setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 4200);
  }, []);

  const handleSelectObject = useCallback(
    (id: InteractiveObjectId) => {
      setHasInteracted(true);

      switch (id) {
        case 'lamp':
          soundEngine.playLampSwitch();
          setLampOn((prev) => {
            const next = !prev;
            showToast(
              'LAMP',
              next ? 'Desk lamp switched on' : 'Desk lamp switched off',
              next ? 'Warm studio spotlight active.' : 'Ambient room lighting only.'
            );
            return next;
          });
          break;

        case 'duck': {
          soundEngine.playDuckSqueak();
          const quote =
            RESUME_DATA.duckQuotes[
              Math.floor(Math.random() * RESUME_DATA.duckQuotes.length)
            ];
          showToast('DUCK', 'Rubber Duck', quote);
          break;
        }

        case 'coffee': {
          soundEngine.playChime();
          setCoffeeSips((s) => {
            const next = s + 1;
            const totalCups = RESUME_DATA.coffeeStats.cupsToday + Math.floor(next / 3);
            showToast(
              'BREW',
              RESUME_DATA.coffeeStats.favoriteDrink,
              `Sip #${next} · ${totalCups} cups today · Focus: ${RESUME_DATA.coffeeStats.currentHyperfixation}`
            );
            return next;
          });
          break;
        }

        case 'plant': {
          soundEngine.playChime();
          setPlantWatered((p) => {
            const next = p + 1;
            const msg =
              next === 1
                ? 'Freshly watered - leaves looking perkier already.'
                : next === 2
                  ? 'Watered again (2x) - looking healthy.'
                  : `Watered (${next}x) - thriving at maximum studio humidity.`;
            showToast('PLANT', 'Studio Plant', msg);
            return next;
          });
          break;
        }

        default:
          soundEngine.playClick();
          setActiveModal(id);
          break;
      }
    },
    [showToast]
  );

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const handleSelectTheme = (nextTheme: ThemeId) => {
    soundEngine.playClick();
    setTheme(nextTheme);
    saveTheme(nextTheme);
    setThemeMenuOpen(false);
    if (nextTheme === 'paper') {
      setIsNight(false);
    } else if (theme === 'paper') {
      setIsNight(true);
    }
    const def = THEMES.find((t) => t.id === nextTheme);
    if (def) {
      showToast('THEME', def.name, def.description);
    }
  };

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (
        themeMenuOpen &&
        themeMenuRef.current &&
        !themeMenuRef.current.contains(e.target as Node)
      ) {
        setThemeMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    return () => window.removeEventListener('mousedown', onPointerDown);
  }, [themeMenuOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveModal(null);
        setThemeMenuOpen(false);
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < QUICK_NAV.length) {
        handleSelectObject(QUICK_NAV[idx].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      soundEngine.dispose();
    };
  }, [handleSelectObject]);

  return (
    <>
      <PrintableResume />
      <div
        data-theme={theme}
        className="print:hidden relative w-screen h-[100dvh] overflow-hidden bg-[#141118] text-[#ede7de]"
      >
        {theme === 'crt' && (
          <div className="pointer-events-none fixed inset-0 z-10 crt-scanlines" />
        )}
        {theme === 'blueprint' && (
          <div className="pointer-events-none fixed inset-0 z-10 blueprint-grid opacity-60" />
        )}
        {theme === 'cogitator' && (
          <div className="pointer-events-none fixed inset-0 z-10 cogitator-overlay" />
        )}
        {/* 3D Isometric Room */}
        <main
          aria-label="Interactive 3D DevOps desk workspace"
          className="w-full h-full"
          onPointerDown={() => setHasInteracted(true)}
          onWheel={() => setHasInteracted(true)}
        >
          <DeskSceneBoundary onSelectSection={handleSelectObject}>
            <IsometricDeskScene
              lampOn={lampOn}
              isNight={isNight}
              coffeeSipCount={coffeeSips}
              plantWaterCount={plantWatered}
              resetSignal={resetSignal}
              focusedId={activeModal}
              onSelectObject={handleSelectObject}
              onHoverObject={setHovered}
            />
          </DeskSceneBoundary>
        </main>

        {/* Responsive Top Bar: stacks cleanly on mobile, side-by-side on desktop */}
        <div className="pointer-events-none fixed top-3 inset-x-3 sm:top-5 sm:inset-x-5 z-20 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <header className="flex flex-col gap-1.5 min-w-0">
            <div className="pointer-events-auto bg-[#171412]/90 border border-[#332d27] px-3 py-2 sm:px-4 sm:py-2.5 rounded-sm shadow-lg w-fit max-w-full overflow-hidden">
              {theme === 'winnt' && (
                <div className="winnt-titlebar -mx-3 -mt-2 sm:-mx-4 sm:-mt-2.5 mb-2 px-2 py-0.5 text-[11px] font-bold flex items-center justify-between gap-4">
                  <span>C:\WINNT\CV.EXE</span>
                  <span className="font-mono-tech text-[10px]">[_][□][×]</span>
                </div>
              )}
              {theme === 'blueprint' && (
                <div className="blueprint-chrome -mx-3 -mt-2 sm:-mx-4 sm:-mt-2.5 mb-2 px-2.5 py-1 font-mono-tech text-[10px] tracking-wider flex items-center justify-between gap-4">
                  <span>DWG NO: JTM-NET-01</span>
                  <span>REV 2.6</span>
                </div>
              )}
              {theme === 'cogitator' && (
                <div className="cogitator-chrome -mx-3 -mt-2 sm:-mx-4 sm:-mt-2.5 mb-2 px-2.5 py-1 font-mono-tech text-[10px] tracking-wider flex items-center justify-between gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="cogitator-seal w-2 h-2 rounded-full inline-block" />
                    <span>IMPERIAL COGITATOR // M42</span>
                  </span>
                  <span className="text-[#e09084]">[SANCTIONED]</span>
                </div>
              )}
              <h1 className="font-serif-display text-xl sm:text-2xl leading-none tracking-normal text-[#f5efe6] truncate">
                {RESUME_DATA.profile.name}
              </h1>
              <p className="font-mono-tech text-[10px] sm:text-[11px] text-[#a89f91] mt-1 truncate">
                {RESUME_DATA.profile.title}
              </p>
            </div>
            <div className="hidden sm:flex font-mono-tech text-[11px] text-[#8c8376] px-1 items-center gap-2">
              <span>{RESUME_DATA.profile.location}</span>
              <span className="text-[#d98a4e]">·</span>
              <span>Police NPPV3 &amp; SC Cleared</span>
            </div>
          </header>

          {/* Top-Right Studio Controls */}
          <div className="flex items-center justify-end gap-2">

            <div ref={themeMenuRef} className="pointer-events-auto relative">
              <div className="flex items-center bg-[#171412]/90 border border-[#332d27] rounded-sm shadow-lg divide-x divide-[#332d27]">
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setThemeMenuOpen((o) => !o);
                  }}
                  title="Switch Theme"
                  aria-label="Switch Theme"
                  aria-expanded={themeMenuOpen}
                  aria-haspopup="menu"
                  className={`p-2 sm:p-2.5 transition cursor-pointer ${
                    themeMenuOpen
                      ? 'text-[#e59a54] bg-[#241e18]'
                      : 'text-[#a89f91] hover:text-[#ede7de]'
                  }`}
                >
                  <Palette className="w-4 h-4" />
                </button>

                <button
                onClick={() => handleSelectObject('lamp')}
                title="Toggle Desk Lamp"
                aria-label="Toggle Desk Lamp"
                aria-pressed={lampOn}
                className={`p-2 sm:p-2.5 transition cursor-pointer ${
                  lampOn ? 'text-[#e59a54] bg-[#241e18]' : 'text-[#8c8376] hover:text-[#ede7de]'
                }`}
              >
                <Lightbulb className="w-4 h-4" />
              </button>

              <button
                onClick={() => {
                  soundEngine.playClick();
                  setIsNight((n) => !n);
                }}
                title={isNight ? 'Morning Light' : 'Evening Light'}
                aria-label={isNight ? 'Switch to Morning Light' : 'Switch to Evening Light'}
                className="p-2 sm:p-2.5 text-[#a89f91] hover:text-[#ede7de] transition cursor-pointer"
              >
                {isNight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-[#e59a54]" />}
              </button>

              <button
                onClick={toggleMute}
                title={muted ? 'Unmute Audio' : 'Mute Audio'}
                aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
                aria-pressed={muted}
                className="p-2 sm:p-2.5 text-[#a89f91] hover:text-[#ede7de] transition cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4 text-[#c96a5d]" /> : <Volume2 className="w-4 h-4" />}
              </button>

              <button
                onClick={() => {
                  soundEngine.playClick();
                  setResetSignal((s) => s + 1);
                }}
                title="Reset Camera"
                aria-label="Reset Camera"
                className="p-2 sm:p-2.5 text-[#a89f91] hover:text-[#ede7de] transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                onClick={() => {
                  soundEngine.playClick();
                  window.print();
                }}
                title="Print / Save Classic PDF CV"
                aria-label="Print or Save Classic PDF CV"
                className="p-2 sm:p-2.5 text-[#a89f91] hover:text-[#f5efe6] transition cursor-pointer"
              >
                <Printer className="w-4 h-4" />
              </button>

                <button
                  onClick={() => handleSelectObject('coffee')}
                  title="Sip Coffee"
                  aria-label="Sip Coffee"
                  className="sm:hidden p-2 text-[#a89f91] hover:text-[#e59a54] transition cursor-pointer"
                >
                  <Coffee className="w-4 h-4" />
                </button>
              </div>

              {themeMenuOpen && (
                <div
                  role="menu"
                  aria-label="Theme selector"
                  className="absolute right-0 mt-2 w-64 rounded-sm bg-[#171412]/95 border border-[#332d27] shadow-2xl overflow-hidden z-40 animate-fadeIn"
                >
                  {theme === 'winnt' && (
                    <div className="winnt-titlebar px-2 py-1 text-[11px] font-bold flex items-center justify-between">
                      <span>Display Properties</span>
                      <span className="font-mono-tech text-[10px]">[×]</span>
                    </div>
                  )}
                  <div className="px-3 py-2 border-b border-[#332d27] flex items-center justify-between">
                    <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#d98a4e]">
                      Display Theme
                    </span>
                    <span className="font-mono-tech text-[10px] text-[#8c8376]">
                      {THEMES.length} presets
                    </span>
                  </div>
                  <div className="py-1">
                    {THEMES.map((item) => {
                      const active = theme === item.id;
                      return (
                        <button
                          key={item.id}
                          role="menuitemradio"
                          aria-checked={active}
                          onClick={() => handleSelectTheme(item.id)}
                          className={`w-full px-3 py-2 text-left flex items-center gap-2.5 transition cursor-pointer ${
                            active
                              ? 'bg-[#241e18] text-[#f5efe6]'
                              : 'text-[#a89f91] hover:bg-[#211d19] hover:text-[#f5efe6]'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-sm border border-[#332d27] shrink-0 flex items-center justify-center"
                            style={{ backgroundColor: item.swatchBg }}
                          >
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: item.swatchAccent }}
                            />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-medium truncate">
                                {item.name}
                              </span>
                              <span className="font-mono-tech text-[9px] px-1 py-0.5 rounded-sm border border-[#332d27] text-[#8c8376]">
                                {item.badge}
                              </span>
                            </div>
                            <p className="text-[10px] text-[#8c8376] truncate">
                              {item.description}
                            </p>
                          </div>
                          {active && <Check className="w-3.5 h-3.5 text-[#d98a4e] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Floating Paper Tag Tooltip */}
        {hovered && !activeModal && (
          <div
            className="pointer-events-none fixed z-30 -translate-x-1/2 -translate-y-full pb-3"
            style={{ left: hovered.screenX, top: hovered.screenY }}
          >
            <div className="rounded-sm bg-[#f5efe6] text-[#1c1917] border border-[#cfc3b2] px-2.5 py-1 shadow-lg whitespace-nowrap">
              <div className="text-xs font-semibold leading-tight">{hovered.label}</div>
              <div className="font-mono-tech text-[10px] text-[#6b6257]">{hovered.hint}</div>
            </div>
          </div>
        )}

        {/* Minimalist Studio Note Toast */}
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="fixed bottom-24 sm:bottom-16 inset-x-3 sm:inset-x-auto sm:right-5 z-30 sm:max-w-sm"
        >
          {toast && (
            <div className="animate-fadeIn rounded-sm bg-[#171412]/95 border border-[#332d27] border-l-2 border-l-[#d98a4e] px-3.5 py-2.5 shadow-xl">
              <div className="flex items-center gap-2">
                <span className="font-mono-tech text-[10px] tracking-wider text-[#d98a4e]">
                  [{toast.tag}]
                </span>
                <span className="text-xs font-medium text-[#f5efe6]">{toast.title}</span>
              </div>
              <p className="text-xs text-[#a89f91] mt-1 leading-relaxed">{toast.body}</p>
            </div>
          )}
        </div>

        {/* First-Load Interaction Hint (fades out on first click/drag/scroll) */}
        <div
          aria-hidden={hasInteracted}
          className={`pointer-events-none fixed bottom-28 sm:bottom-20 left-1/2 -translate-x-1/2 z-20 max-w-[calc(100vw-1.5rem)] transition-opacity duration-500 ${
            hasInteracted ? 'opacity-0' : 'opacity-100'
          }`}
          style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
        >
          <div className="cv-first-hint px-4 py-2.5 sm:px-5 sm:py-3 rounded-sm flex items-center gap-3">
            <span className="cv-first-hint-badge w-7 h-7 rounded-sm flex items-center justify-center shrink-0">
              <MousePointerClick className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-semibold leading-tight">
                <span className="hidden sm:inline">Interactive 3D Desk</span>
                <span className="sm:hidden">Interactive Desk</span>
              </div>
              <div className="font-mono-tech text-[11px] sm:text-xs opacity-85 leading-snug mt-0.5">
                <span className="hidden sm:inline">
                  Click items on the desk to explore · Drag to orbit · Or use the menu below
                </span>
                <span className="sm:hidden">
                  Tap desk items to explore or use the menu below
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Editorial Index Bar: 2x4 grid on mobile, single centered bar on desktop */}
        <nav
          aria-label="Resume sections"
          className="fixed bottom-3 inset-x-3 sm:inset-x-auto sm:bottom-5 sm:left-1/2 sm:-translate-x-1/2 z-20 grid grid-cols-4 sm:flex sm:items-center bg-[#171412]/92 border border-[#332d27] rounded-sm shadow-xl sm:divide-x sm:divide-[#2a2520]"
          style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
        >
          {QUICK_NAV.map((item) => {
            const isActive = activeModal === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleSelectObject(item.id)}
                className={`inline-flex items-center justify-center sm:justify-start gap-1.5 px-2 py-2 sm:px-3.5 sm:py-2 text-xs border border-[#24201b] sm:border-0 transition whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[#2a231c] text-[#f5efe6]'
                    : 'text-[#a89f91] hover:bg-[#211d19] hover:text-[#f5efe6]'
                }`}
              >
                <span className="font-mono-tech text-[10px] text-[#d98a4e]">{item.num}</span>
                <span className="font-medium">{item.label}</span>
              </button>
            );
          })}
          <button
            onClick={() => handleSelectObject('duck')}
            title="Ask Rubber Duck"
            aria-label="Ask Rubber Duck for debugging quote"
            className="inline-flex items-center justify-center px-2 py-2 sm:px-3 text-[#a89f91] hover:text-[#e59a54] hover:bg-[#211d19] border border-[#24201b] sm:border-0 transition cursor-pointer"
          >
            <MessageSquareQuote className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => handleSelectObject('coffee')}
            title="Sip Coffee"
            aria-label="Sip Coffee"
            className="hidden sm:inline-flex items-center px-3 py-2 text-[#a89f91] hover:text-[#e59a54] hover:bg-[#211d19] transition cursor-pointer"
          >
            <Coffee className="w-3.5 h-3.5" />
          </button>
        </nav>

        {/* Content Modal */}
        <DeskModal
          activeId={activeModal}
          theme={theme}
          plantWatered={plantWatered}
          onWaterPlant={() => handleSelectObject('plant')}
          onClose={() => setActiveModal(null)}
          onSelectModal={handleSelectObject}
        />
      </div>
    </>
  );
}

export default App;
