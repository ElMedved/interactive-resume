import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Box,
  Compass,
  Eye,
  Layers,
  RefreshCw,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { createVultureModel } from '../../three/vultureModel';
import { soundEngine } from '../../utils/soundEngine';

type PresetId = 'quarter' | 'side' | 'front' | 'top' | 'underside' | 'custom';

interface PresetConfig {
  id: Exclude<PresetId, 'custom'>;
  label: string;
  azimuth: number;
  elevation: number;
  ortho?: boolean;
}

const PRESETS: PresetConfig[] = [
  { id: 'quarter', label: '3/4 View', azimuth: -0.68, elevation: 0.4 },
  { id: 'side', label: 'Side', azimuth: -Math.PI / 2, elevation: 0, ortho: true },
  { id: 'front', label: 'Front', azimuth: 0, elevation: 0.08 },
  { id: 'top', label: 'Top', azimuth: -Math.PI / 2, elevation: Math.PI / 2 - 0.015, ortho: true },
  { id: 'underside', label: 'Underside', azimuth: -0.82, elevation: -1.12 },
];

interface InspectorControls {
  applyPreset: (az: number, elev: number) => void;
  nudgeZoom: (factor: number) => void;
  resetAll: () => void;
}

interface VultureInspectorProps {
  onOpenAbout: () => void;
}

export const VultureInspector: React.FC<VultureInspectorProps> = ({ onOpenAbout }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<InspectorControls | null>(null);

  const [activePreset, setActivePreset] = useState<PresetId>('quarter');
  const [showSchematic, setShowSchematic] = useState(false);
  const [schematicOpacity, setSchematicOpacity] = useState(0.7);
  const [isOrtho, setIsOrtho] = useState(false);
  const [autoSpin, setAutoSpin] = useState(false);

  const uiStateRef = useRef({
    showSchematic,
    schematicOpacity,
    isOrtho,
    autoSpin,
  });

  useEffect(() => {
    uiStateRef.current = {
      showSchematic,
      schematicOpacity,
      isOrtho,
      autoSpin,
    };
  }, [showSchematic, schematicOpacity, isOrtho, autoSpin]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#110f0d');

    const initW = Math.max(container.clientWidth, 280);
    const initH = Math.max(container.clientHeight, 260);
    const initAspect = initW / initH;

    const FOV_DEG = 26;
    const BASE_DIST = 1.78;

    const perspCam = new THREE.PerspectiveCamera(FOV_DEG, initAspect, 0.04, 16);
    const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.04, 16);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(initW, initH);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    // --- Studio Workbench Lighting (even coverage from top, flanks, and underside) ---
    const hemiLight = new THREE.HemisphereLight('#f6efe4', '#7a6d5f', 1.2);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff4e2', 1.9);
    keyLight.position.set(-2.2, 3.1, 2.5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#cbd5e1', 1.15);
    rimLight.position.set(2.6, 1.5, -2.4);
    scene.add(rimLight);

    const underBounce = new THREE.DirectionalLight('#e59a54', 0.8);
    underBounce.position.set(0.3, -2.6, 1.4);
    scene.add(underBounce);

    // --- Vulture Gunship Model ---
    const vulture = createVultureModel();
    scene.add(vulture);

    // --- Subtle Workbench Turntable Reticle at Ground Skid Plane (y = -0.073) ---
    const GROUND_Y = -0.073;
    const reticleGroup = new THREE.Group();
    reticleGroup.position.y = GROUND_Y;

    const reticleMat = new THREE.MeshBasicMaterial({
      color: '#574b3f',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.45,
    });
    const noseTickMat = new THREE.MeshBasicMaterial({
      color: '#d98a4e',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75,
    });

    const outerRing = new THREE.Mesh(new THREE.RingGeometry(0.495, 0.502, 64), reticleMat);
    outerRing.rotation.x = -Math.PI / 2;
    reticleGroup.add(outerRing);

    const innerRing = new THREE.Mesh(new THREE.RingGeometry(0.26, 0.265, 48), reticleMat);
    innerRing.rotation.x = -Math.PI / 2;
    reticleGroup.add(innerRing);

    const axisZ = new THREE.Mesh(new THREE.PlaneGeometry(0.003, 1.04), reticleMat);
    axisZ.rotation.x = -Math.PI / 2;
    reticleGroup.add(axisZ);

    const axisX = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 0.003), reticleMat);
    axisX.rotation.x = -Math.PI / 2;
    reticleGroup.add(axisX);

    // Forward (+Z nose) chevron marker on the turntable ring
    const noseMarker = new THREE.Mesh(new THREE.CircleGeometry(0.016, 3), noseTickMat);
    noseMarker.rotation.x = -Math.PI / 2;
    noseMarker.rotation.z = -Math.PI / 2;
    noseMarker.position.set(0, 0.001, 0.525);
    reticleGroup.add(noseMarker);

    scene.add(reticleGroup);

    // --- 1:1 World-Space Side Schematic Plane (aligned to nose +0.385, tail -0.495, skids -0.070, fin +0.210) ---
    const schematicMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthTest: false,
      depthWrite: false,
    });
    const schematicPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.9148, 0.3377),
      schematicMat
    );
    schematicPlane.position.set(0, 0.0519, -0.0483);
    schematicPlane.rotation.y = -Math.PI / 2; // local +X -> world +Z (nose), front normal -> -X
    schematicPlane.renderOrder = 10;
    schematicPlane.visible = false;
    scene.add(schematicPlane);

    let schematicTex: THREE.CanvasTexture | null = null;
    let isDisposed = false;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (isDisposed) return;
      const c = document.createElement('canvas');
      c.width = img.naturalWidth || 1024;
      c.height = img.naturalHeight || 378;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, c.width, c.height);
      const imgData = ctx.getImageData(0, 0, c.width, c.height);
      const data = imgData.data;
      // Convert white background to transparent and dark ink lines to crisp amber blueprint lines
      for (let i = 0; i < data.length; i += 4) {
        const lum = (data[i] + data[i + 1] + data[i + 2]) / 3;
        const ink = Math.max(0, Math.min(1, (232 - lum) / 165));
        data[i] = 245;
        data[i + 1] = 166;
        data[i + 2] = 76;
        data[i + 3] = Math.round(ink * 255);
      }
      ctx.putImageData(imgData, 0, 0);

      schematicTex = new THREE.CanvasTexture(c);
      schematicTex.colorSpace = THREE.SRGBColorSpace;
      schematicTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      schematicMat.map = schematicTex;
      schematicMat.needsUpdate = true;
    };
    img.src = '/vulture-schematic.jpg';

    // --- Camera Orbit / Zoom / Pan State ---
    const DEFAULT_TARGET = new THREE.Vector3(0, 0.055, -0.045);
    const targetPan = DEFAULT_TARGET.clone();
    const currentPan = DEFAULT_TARGET.clone();

    let targetAzimuth = -0.68;
    let currentAzimuth = -0.68;
    let targetElevation = 0.4;
    let currentElevation = 0.4;
    let targetZoom = 1.0;
    let currentZoom = 1.0;

    const MIN_ELEV = -Math.PI / 2 + 0.015;
    const MAX_ELEV = Math.PI / 2 - 0.015;
    const MIN_ZOOM = 0.55;
    const MAX_ZOOM = 4.2;

    controlsRef.current = {
      applyPreset: (az: number, elev: number) => {
        const delta = Math.atan2(
          Math.sin(az - currentAzimuth),
          Math.cos(az - currentAzimuth)
        );
        targetAzimuth = currentAzimuth + delta;
        targetElevation = THREE.MathUtils.clamp(elev, MIN_ELEV, MAX_ELEV);
        targetPan.copy(DEFAULT_TARGET);
      },
      nudgeZoom: (factor: number) => {
        targetZoom = THREE.MathUtils.clamp(targetZoom * factor, MIN_ZOOM, MAX_ZOOM);
      },
      resetAll: () => {
        const delta = Math.atan2(
          Math.sin(-0.68 - currentAzimuth),
          Math.cos(-0.68 - currentAzimuth)
        );
        targetAzimuth = currentAzimuth + delta;
        targetElevation = 0.4;
        targetZoom = 1.0;
        targetPan.copy(DEFAULT_TARGET);
      },
    };

    // --- Pointer & Multi-Touch Interaction ---
    let pointerMode: 'none' | 'orbit' | 'pan' = 'none';
    let isPinching = false;
    let prevX = 0;
    let prevY = 0;
    let pinchStartDist = 0;
    let pinchStartZoom = 1.0;
    let pinchPrevMidX = 0;
    let pinchPrevMidY = 0;

    const camRight = new THREE.Vector3();
    const camUp = new THREE.Vector3();
    const camForward = new THREE.Vector3();

    const panByPixels = (dx: number, dy: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const aspect = Math.max(rect.width, 1) / Math.max(rect.height, 1);
      const fitScale = Math.min(1, aspect * 0.85);
      const dist = BASE_DIST / fitScale / currentZoom;
      const frustumH = 2 * dist * Math.tan(THREE.MathUtils.degToRad(FOV_DEG / 2));
      const worldPerPx = frustumH / Math.max(rect.height, 1);

      const activeCam = uiStateRef.current.isOrtho ? orthoCam : perspCam;
      activeCam.getWorldDirection(camForward);
      camRight.crossVectors(camForward, activeCam.up).normalize();
      camUp.crossVectors(camRight, camForward).normalize();

      targetPan.addScaledVector(camRight, -dx * worldPerPx);
      targetPan.addScaledVector(camUp, dy * worldPerPx);
      targetPan.x = THREE.MathUtils.clamp(targetPan.x, -0.45, 0.45);
      targetPan.y = THREE.MathUtils.clamp(targetPan.y, -0.25, 0.35);
      targetPan.z = THREE.MathUtils.clamp(targetPan.z, -0.55, 0.45);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (isPinching) return;
      if (e.button === 2 || e.button === 1 || e.shiftKey) {
        pointerMode = 'pan';
      } else {
        pointerMode = 'orbit';
      }
      prevX = e.clientX;
      prevY = e.clientY;
      renderer.domElement.style.cursor = 'grabbing';
    };

    const onPointerMove = (e: PointerEvent) => {
      if (pointerMode === 'none' || isPinching) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;

      if (pointerMode === 'orbit') {
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
          setActivePreset('custom');
        }
        targetAzimuth -= dx * 0.0075;
        targetElevation = THREE.MathUtils.clamp(
          targetElevation + dy * 0.0075,
          MIN_ELEV,
          MAX_ELEV
        );
      } else if (pointerMode === 'pan') {
        panByPixels(dx, dy);
      }
    };

    const onPointerUp = () => {
      if (pointerMode !== 'none') {
        pointerMode = 'none';
        renderer.domElement.style.cursor = 'grab';
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const factor = Math.exp(-e.deltaY * 0.0014);
      targetZoom = THREE.MathUtils.clamp(targetZoom * factor, MIN_ZOOM, MAX_ZOOM);
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length >= 2) {
        isPinching = true;
        pointerMode = 'none';
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        pinchStartDist = Math.hypot(dx, dy);
        pinchStartZoom = targetZoom;
        pinchPrevMidX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        pinchPrevMidY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length >= 2 && pinchStartDist > 0) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        targetZoom = THREE.MathUtils.clamp(
          pinchStartZoom * (dist / pinchStartDist),
          MIN_ZOOM,
          MAX_ZOOM
        );
        const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        panByPixels(midX - pinchPrevMidX, midY - pinchPrevMidY);
        pinchPrevMidX = midX;
        pinchPrevMidY = midY;
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) {
        isPinching = false;
        pinchStartDist = 0;
      }
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('contextmenu', onContextMenu);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
    renderer.domElement.addEventListener('touchstart', onTouchStart, { passive: true });
    renderer.domElement.addEventListener('touchmove', onTouchMove, { passive: true });
    renderer.domElement.addEventListener('touchend', onTouchEnd, { passive: true });
    renderer.domElement.addEventListener('touchcancel', onTouchEnd, { passive: true });

    let viewAspect = initAspect;
    const syncSize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 240);
      const h = Math.max(container.clientHeight, 220);
      viewAspect = w / h;
      perspCam.aspect = viewAspect;
      perspCam.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(syncSize);
    resizeObserver.observe(container);

    // --- Render Loop ---
    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const {
        showSchematic: wantSchematic,
        schematicOpacity: wantOpacity,
        isOrtho: wantOrtho,
        autoSpin: spinning,
      } = uiStateRef.current;

      if (spinning && pointerMode === 'none' && !isPinching) {
        targetAzimuth += 0.0055;
      }

      currentAzimuth += (targetAzimuth - currentAzimuth) * 0.14;
      currentElevation += (targetElevation - currentElevation) * 0.14;
      currentZoom += (targetZoom - currentZoom) * 0.16;
      currentPan.lerp(targetPan, 0.16);

      const fitScale = Math.min(1, viewAspect * 0.85);
      const dist = BASE_DIST / fitScale / currentZoom;

      const cosE = Math.cos(currentElevation);
      const camX = currentPan.x + dist * cosE * Math.sin(currentAzimuth);
      const camY = currentPan.y + dist * Math.sin(currentElevation);
      const camZ = currentPan.z + dist * cosE * Math.cos(currentAzimuth);

      perspCam.position.set(camX, camY, camZ);
      perspCam.lookAt(currentPan);

      const frustumH = 2 * dist * Math.tan(THREE.MathUtils.degToRad(FOV_DEG / 2));
      orthoCam.left = (-frustumH * viewAspect) / 2;
      orthoCam.right = (frustumH * viewAspect) / 2;
      orthoCam.top = frustumH / 2;
      orthoCam.bottom = -frustumH / 2;
      orthoCam.position.set(camX, camY, camZ);
      orthoCam.lookAt(currentPan);
      orthoCam.updateProjectionMatrix();

      // Fade turntable reticle when inspecting from below so belly ordnance is unobstructed
      const targetReticleOpacity = currentElevation < -0.12 ? 0.1 : 0.45;
      reticleMat.opacity += (targetReticleOpacity - reticleMat.opacity) * 0.15;
      noseTickMat.opacity = reticleMat.opacity * 1.65;

      schematicPlane.visible = wantSchematic && Boolean(schematicMat.map);
      schematicMat.opacity = wantSchematic ? wantOpacity : 0;

      renderer.render(scene, wantOrtho ? orthoCam : perspCam);
    };

    animate();

    return () => {
      isDisposed = true;
      controlsRef.current = null;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('touchstart', onTouchStart);
      renderer.domElement.removeEventListener('touchmove', onTouchMove);
      renderer.domElement.removeEventListener('touchend', onTouchEnd);
      renderer.domElement.removeEventListener('touchcancel', onTouchEnd);

      scene.traverse((obj) => {
        if (
          obj instanceof THREE.Mesh ||
          obj instanceof THREE.Points ||
          obj instanceof THREE.Line
        ) {
          obj.geometry.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if ('map' in m && m.map) m.map.dispose();
            m.dispose();
          });
        }
      });
      if (schematicTex) schematicTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const selectPreset = (preset: PresetConfig) => {
    soundEngine.playClick();
    setActivePreset(preset.id);
    setAutoSpin(false);
    setIsOrtho(Boolean(preset.ortho) || showSchematic);
    controlsRef.current?.applyPreset(preset.azimuth, preset.elevation);
  };

  const toggleSchematic = () => {
    soundEngine.playClick();
    setShowSchematic((prev) => {
      const next = !prev;
      if (next) {
        // Snap cleanly to orthographic Side View so the schematic lines up 1:1
        setActivePreset('side');
        setAutoSpin(false);
        setIsOrtho(true);
        controlsRef.current?.applyPreset(-Math.PI / 2, 0);
      }
      return next;
    });
  };

  const handleReset = () => {
    soundEngine.playClick();
    setActivePreset('quarter');
    setShowSchematic(false);
    setIsOrtho(false);
    setAutoSpin(false);
    controlsRef.current?.resetAll();
  };

  return (
    <div className="space-y-3.5">
      {/* Header */}
      <div className="border-b border-[#2e2924] pb-3 pr-9 flex flex-wrap items-end justify-between gap-2">
        <div>
          <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#d98a4e]">
            Workbench Turntable · 1:1 Mesh Inspection
          </span>
          <h2 className="font-serif-display text-2xl sm:text-3xl text-[#f5efe6] mt-0.5">
            Imperial Navy Vulture Gunship
          </h2>
        </div>
        <button
          onClick={() => {
            soundEngine.playClick();
            onOpenAbout();
          }}
          className="font-mono-tech text-[11px] px-2.5 py-1 rounded-sm border border-[#352f29] bg-[#1e1b18] text-[#c7bfb3] hover:text-[#f5efe6] hover:border-[#52483e] transition cursor-pointer"
        >
          About & Hobby Notes →
        </button>
      </div>

      {/* Camera Preset & Mode Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {PRESETS.map((preset) => {
            const active = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                onClick={() => selectPreset(preset)}
                className={`font-mono-tech text-[11px] px-2.5 py-1 rounded-sm border transition cursor-pointer ${
                  active
                    ? 'bg-[#2b221a] border-[#d98a4e] text-[#f5efe6]'
                    : 'bg-[#1b1815] border-[#2e2924] text-[#a89f91] hover:text-[#ede7de] hover:border-[#453d35]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <button
            onClick={toggleSchematic}
            title="Overlay official side schematic in 1:1 model space"
            className={`inline-flex items-center gap-1.5 font-mono-tech text-[11px] px-2.5 py-1 rounded-sm border transition cursor-pointer ${
              showSchematic
                ? 'bg-[#2b221a] border-[#d98a4e] text-[#f5b06b]'
                : 'bg-[#1b1815] border-[#2e2924] text-[#a89f91] hover:text-[#ede7de] hover:border-[#453d35]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Schematic
          </button>

          <button
            onClick={() => {
              soundEngine.playClick();
              setIsOrtho((o) => !o);
            }}
            title="Toggle Orthographic vs Perspective projection"
            className={`inline-flex items-center gap-1.5 font-mono-tech text-[11px] px-2.5 py-1 rounded-sm border transition cursor-pointer ${
              isOrtho
                ? 'bg-[#1e2620] border-[#7ab087] text-[#bfe0c6]'
                : 'bg-[#1b1815] border-[#2e2924] text-[#a89f91] hover:text-[#ede7de] hover:border-[#453d35]'
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            {isOrtho ? 'Ortho' : 'Persp'}
          </button>

          <button
            onClick={() => {
              soundEngine.playClick();
              setAutoSpin((s) => !s);
              setActivePreset('custom');
            }}
            title="Toggle turntable auto-rotation"
            className={`inline-flex items-center gap-1.5 font-mono-tech text-[11px] px-2.5 py-1 rounded-sm border transition cursor-pointer ${
              autoSpin
                ? 'bg-[#241e18] border-[#d98a4e] text-[#f5efe6]'
                : 'bg-[#1b1815] border-[#2e2924] text-[#a89f91] hover:text-[#ede7de] hover:border-[#453d35]'
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${autoSpin ? 'animate-spin' : ''}`} />
            Spin
          </button>
        </div>
      </div>

      {/* 3D Viewport */}
      <div className="relative rounded-sm border border-[#2e2924] bg-[#110f0d] overflow-hidden">
        <div
          ref={containerRef}
          className="w-full h-[310px] sm:h-[400px] select-none touch-none"
        />

        {/* Top-left HUD badge */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 flex items-center gap-1.5 bg-[#161412]/85 border border-[#2e2924] px-2 py-1 rounded-sm font-mono-tech text-[10px] text-[#a89f91]">
          <Compass className="w-3 h-3 text-[#d98a4e]" />
          <span>
            {isOrtho ? 'ORTHOGRAPHIC' : 'PERSPECTIVE'} ·{' '}
            {activePreset === 'custom' ? 'FREE ORBIT' : activePreset.toUpperCase()}
          </span>
        </div>

        {/* Floating Zoom & Reset Controls */}
        <div className="absolute bottom-2.5 right-2.5 flex items-center bg-[#161412]/90 border border-[#332d27] rounded-sm divide-x divide-[#332d27]">
          <button
            onClick={() => {
              soundEngine.playClick();
              controlsRef.current?.nudgeZoom(1.25);
            }}
            title="Zoom in"
            className="p-1.5 text-[#a89f91] hover:text-[#f5efe6] transition cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              soundEngine.playClick();
              controlsRef.current?.nudgeZoom(0.8);
            }}
            title="Zoom out"
            className="p-1.5 text-[#a89f91] hover:text-[#f5efe6] transition cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleReset}
            title="Reset camera"
            className="p-1.5 text-[#a89f91] hover:text-[#f5efe6] transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Schematic Opacity Slider (when active) */}
        {showSchematic && (
          <div className="absolute bottom-2.5 left-2.5 flex items-center gap-2 bg-[#161412]/90 border border-[#332d27] px-2.5 py-1 rounded-sm font-mono-tech text-[10px] text-[#c7bfb3]">
            <Eye className="w-3 h-3 text-[#d98a4e]" />
            <span>Overlay</span>
            <input
              type="range"
              aria-label="Schematic overlay opacity"
              min={0.15}
              max={1}
              step={0.05}
              value={schematicOpacity}
              onChange={(e) => setSchematicOpacity(Number(e.target.value))}
              className="w-20 accent-[#d98a4e] cursor-pointer"
            />
          </div>
        )}
      </div>

      {/* Controls Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tech text-[11px] text-[#8c8376]">
        <span className="hidden sm:inline">
          Left-drag: 360° orbit · Right-drag / Shift-drag: pan · Scroll: zoom
        </span>
        <span className="sm:hidden">
          1-finger drag: 360° orbit · 2-finger pinch & drag: zoom / pan
        </span>
        <span className="text-[#a89f91]">
          Punisher Gatlings · 19-tube Rocket Pods · Triple Missile Racks
        </span>
      </div>
    </div>
  );
};
