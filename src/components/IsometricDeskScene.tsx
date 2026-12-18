import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RESUME_DATA } from '../data/resumeData';
import { createVultureModel } from '../three/vultureModel';

export type InteractiveObjectId =
  | 'projects'
  | 'terminal'
  | 'experience'
  | 'education'
  | 'skills'
  | 'lamp'
  | 'coffee'
  | 'plant'
  | 'about'
  | 'vulture'
  | 'duck'
  | 'contact';

export interface HoveredItem {
  id: InteractiveObjectId;
  label: string;
  hint: string;
  screenX: number;
  screenY: number;
}

interface IsometricDeskSceneProps {
  lampOn: boolean;
  isNight: boolean;
  coffeeSipCount: number;
  plantWaterCount: number;
  resetSignal: number;
  focusedId: InteractiveObjectId | null;
  onSelectObject: (id: InteractiveObjectId) => void;
  onHoverObject: (item: HoveredItem | null) => void;
}

interface InteractiveEntry {
  id: InteractiveObjectId;
  label: string;
  hint: string;
  group: THREE.Object3D;
  baseY: number;
  isWallMounted?: boolean;
}

interface AnimatedMonitor {
  tex: THREE.CanvasTexture;
  draw: (t: number) => void;
}

function createAnimatedMonitor(
  variant: 'main' | 'terminal',
  maxAnisotropy: number
): AnimatedMonitor {
  const canvas = document.createElement('canvas');
  if (variant === 'main') {
    canvas.width = 1024;
    canvas.height = 518; // exact 1.82 : 0.92 plane ratio at 2x HiDPI
  } else {
    canvas.width = 640;
    canvas.height = 1008; // exact 0.66 : 1.04 portrait plane ratio at 2x HiDPI
  }

  const ctx = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = maxAnisotropy;

  const draw = (t: number) => {
    ctx.save();
    ctx.setTransform(2, 0, 0, 2, 0, 0);

    if (variant === 'main') {
      const W = 512;
      const H = 259;
      ctx.fillStyle = '#110f0d';
      ctx.fillRect(0, 0, W, H);

      // Subtle architectural grid
      ctx.strokeStyle = 'rgba(217, 138, 78, 0.08)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < W; gx += 28) {
        ctx.beginPath();
        ctx.moveTo(gx, 28);
        ctx.lineTo(gx, H);
        ctx.stroke();
      }
      for (let gy = 28; gy < H; gy += 28) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(W, gy);
        ctx.stroke();
      }

      // Header status bar
      ctx.fillStyle = '#1b1815';
      ctx.fillRect(0, 0, W, 28);
      ctx.fillStyle = '#332d27';
      ctx.fillRect(0, 27, W, 1);

      ctx.fillStyle = '#d98a4e';
      ctx.font = 'bold 12px "IBM Plex Mono", monospace';
      ctx.fillText('NETOPS // AZURE VNET & K8S TOPOLOGY', 14, 18);

      const onlineOn = Math.floor(t * 2) % 2 === 0;
      ctx.fillStyle = onlineOn ? '#7ab087' : '#507d5b';
      ctx.beginPath();
      ctx.arc(432, 14, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillText('ONLINE', 442, 18);

      // Network topology graph (left panel)
      const nodes = [
        { x: 125, y: 74, label: 'GW', color: '#d98a4e' },
        { x: 60, y: 146, label: 'N1', color: '#7ab087' },
        { x: 190, y: 146, label: 'N2', color: '#7ab087' },
        { x: 125, y: 214, label: 'N3', color: '#7ab087' },
      ];
      const edges = [
        [0, 1],
        [0, 2],
        [1, 2],
        [1, 3],
        [2, 3],
      ];

      ctx.strokeStyle = '#474038';
      ctx.lineWidth = 2;
      edges.forEach(([a, b]) => {
        ctx.beginPath();
        ctx.moveTo(nodes[a].x, nodes[a].y);
        ctx.lineTo(nodes[b].x, nodes[b].y);
        ctx.stroke();
      });

      // Animated packet along active route
      const activeEdge = edges[Math.floor(t * 0.8) % edges.length];
      const progress = (t * 0.8) % 1;
      const px =
        nodes[activeEdge[0]].x +
        (nodes[activeEdge[1]].x - nodes[activeEdge[0]].x) * progress;
      const py =
        nodes[activeEdge[0]].y +
        (nodes[activeEdge[1]].y - nodes[activeEdge[0]].y) * progress;
      ctx.fillStyle = '#f5efe6';
      ctx.beginPath();
      ctx.arc(px, py, 4, 0, Math.PI * 2);
      ctx.fill();

      nodes.forEach((n) => {
        ctx.fillStyle = '#171412';
        ctx.strokeStyle = n.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(n.x, n.y, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#f5efe6';
        ctx.font = 'bold 11px "IBM Plex Mono", monospace';
        ctx.fillText(n.label, n.x - 7, n.y + 4);
      });

      // Right telemetry card
      ctx.fillStyle = '#171412';
      ctx.strokeStyle = '#332d27';
      ctx.lineWidth = 1.5;
      ctx.fillRect(250, 44, 246, 198);
      ctx.strokeRect(250, 44, 246, 198);

      ctx.fillStyle = '#d98a4e';
      ctx.font = 'bold 13px "IBM Plex Mono", monospace';
      ctx.fillText('CIDR: 10.24.1.64/26', 266, 70);

      ctx.fillStyle = '#b8afa2';
      ctx.font = '12px "IBM Plex Mono", monospace';
      ctx.fillText('MASK:  255.255.255.192', 266, 94);
      ctx.fillText('HOSTS: 62 USABLE', 266, 114);

      ctx.fillStyle = '#7ab087';
      ctx.fillText('K8S:   3/3 NODES READY', 266, 144);
      ctx.fillStyle = '#f5efe6';
      ctx.fillText('AZURE: PIPELINE PASS', 266, 164);

      // Throughput bars
      const baseBars = [22, 38, 30, 50, 42, 56, 34, 46];
      baseBars.forEach((base, i) => {
        const h = base + Math.sin(t * 2.2 + i * 0.9) * 8;
        ctx.fillStyle = i % 2 === 0 ? '#d98a4e' : '#7ab087';
        ctx.fillRect(266 + i * 27, 226 - h * 0.65, 16, h * 0.65);
      });
    } else {
      const W = 320;
      const H = 504;
      ctx.fillStyle = '#0d100e';
      ctx.fillRect(0, 0, W, H);

      // Terminal title bar
      ctx.fillStyle = '#171b18';
      ctx.fillRect(0, 0, W, 30);
      ctx.fillStyle = '#2a332d';
      ctx.fillRect(0, 29, W, 1);
      ctx.fillStyle = '#7ab087';
      ctx.font = 'bold 13px "IBM Plex Mono", monospace';
      ctx.fillText('jack@devops-desk:~', 16, 20);

      const drawLine = (y: number, color: string, text: string, bold = false) => {
        ctx.fillStyle = color;
        ctx.font = `${bold ? 'bold ' : ''}14px "IBM Plex Mono", monospace`;
        ctx.fillText(text, 18, y);
      };

      drawLine(62, '#d98a4e', '$ whoami', true);
      drawLine(86, '#f5efe6', 'jack_myers // devops');

      drawLine(128, '#d98a4e', '$ kubectl get nodes', true);
      drawLine(152, '#7ab087', 'node-01   Ready   v1.31');
      drawLine(174, '#7ab087', 'node-02   Ready   v1.31');
      drawLine(196, '#7ab087', 'node-03   Ready   v1.31');

      drawLine(238, '#d98a4e', '$ az pipelines list', true);
      drawLine(262, '#b8afa2', 'release-cd   [PASSED]');
      drawLine(284, '#b8afa2', 'infra-audit  [PASSED]');

      drawLine(326, '#d98a4e', '$ ip route show', true);
      drawLine(350, '#7ab087', '10.24.1.64/26 dev eth0');
      drawLine(372, '#a89f91', 'default via 10.24.1.1');

      drawLine(418, '#d98a4e', Math.floor(t * 2) % 2 === 0 ? '$ _' : '$  ', true);
    }

    ctx.restore();
    tex.needsUpdate = true;
  };

  draw(0);
  return { tex, draw };
}

function createStaticPrintTexture(
  mode: 0 | 1 | 2 | 3,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 724; // exact 1.02 : 0.72 plane ratio at 2x HiDPI
  const ctx = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = maxAnisotropy;

  let blueprintCanvas: HTMLCanvasElement | null = null;

  if (mode === 1) {
    const schematicImg = new Image();
    schematicImg.src = '/vulture-schematic.jpg';
    schematicImg.onload = () => {
      const off = document.createElement('canvas');
      off.width = schematicImg.naturalWidth || 1000;
      off.height = schematicImg.naturalHeight || 380;
      const octx = off.getContext('2d');
      if (!octx) return;
      octx.drawImage(schematicImg, 0, 0, off.width, off.height);
      const imgData = octx.getImageData(0, 0, off.width, off.height);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
        const ink = Math.min(1, Math.max(0, (1 - lum - 0.08) * 2.2));
        d[i] = 224;
        d[i + 1] = 242;
        d[i + 2] = 254;
        d[i + 3] = Math.round(ink * 255);
      }
      octx.putImageData(imgData, 0, 0);
      blueprintCanvas = off;
      draw();
    };
  }

  const draw = () => {
    ctx.save();
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    const W = 512;
    const H = 362;

    if (mode === 0) {
      // 1. High-Definition Peak District & Sheffield Travel Poster
      ctx.fillStyle = '#f5efe4';
      ctx.fillRect(0, 0, W, H);

      const artX = 24;
      const artY = 24;
      const artW = W - 48;
      const artH = H - 94;

      // Sky gradient inside poster mat
      const skyGrad = ctx.createLinearGradient(0, artY, 0, artY + artH);
      skyGrad.addColorStop(0, '#f4e6cf');
      skyGrad.addColorStop(0.55, '#ecc79b');
      skyGrad.addColorStop(1, '#d9986c');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(artX, artY, artW, artH);

      // Clip artwork region
      ctx.save();
      ctx.beginPath();
      ctx.rect(artX, artY, artW, artH);
      ctx.clip();

      // Sun
      ctx.fillStyle = '#c85a32';
      ctx.beginPath();
      ctx.arc(335, 118, 42, 0, Math.PI * 2);
      ctx.fill();

      // Distant mist ridge
      ctx.fillStyle = '#9aa894';
      ctx.beginPath();
      ctx.moveTo(artX, artY + artH);
      ctx.lineTo(artX, 168);
      ctx.lineTo(130, 146);
      ctx.lineTo(245, 174);
      ctx.lineTo(365, 138);
      ctx.lineTo(artX + artW, 162);
      ctx.lineTo(artX + artW, artY + artH);
      ctx.closePath();
      ctx.fill();

      // Mid gritstone crag ridge
      ctx.fillStyle = '#5e735c';
      ctx.beginPath();
      ctx.moveTo(artX, artY + artH);
      ctx.lineTo(artX, 205);
      ctx.quadraticCurveTo(145, 168, 260, 202);
      ctx.quadraticCurveTo(375, 170, artX + artW, 198);
      ctx.lineTo(artX + artW, artY + artH);
      ctx.closePath();
      ctx.fill();

      // Foreground dark pine ridge + silhouettes
      ctx.fillStyle = '#2d3b31';
      ctx.beginPath();
      ctx.moveTo(artX, artY + artH);
      ctx.lineTo(artX, 232);
      ctx.quadraticCurveTo(175, 208, 320, 236);
      ctx.quadraticCurveTo(420, 222, artX + artW, 240);
      ctx.lineTo(artX + artW, artY + artH);
      ctx.closePath();
      ctx.fill();

      // Subtle pine tree silhouettes along foreground ridge
      [58, 74, 92, 136, 152, 412, 430, 448].forEach((tx, ti) => {
        const th = 16 + (ti % 3) * 6;
        const baseY = 224 + (ti > 4 ? 12 : 0);
        ctx.beginPath();
        ctx.moveTo(tx, baseY - th);
        ctx.lineTo(tx - 7, baseY);
        ctx.lineTo(tx + 7, baseY);
        ctx.closePath();
        ctx.fill();
      });
      ctx.restore();

      // Clean editorial footer
      ctx.fillStyle = '#1c1917';
      ctx.font = 'bold 20px Georgia, serif';
      ctx.fillText('PEAK DISTRICT · SHEFFIELD', 24, 322);
      ctx.fillStyle = '#6b6257';
      ctx.font = '11px "IBM Plex Mono", monospace';
      ctx.fillText('53.3811° N  ·  1.4701° W', 24, 342);
    } else if (mode === 1) {
      // 2. Imperial Navy Vulture Gunship Blueprint (rendered from actual schematic)
      ctx.fillStyle = '#112a47';
      ctx.fillRect(0, 0, W, H);

      // Minor & major blueprint grid
      ctx.strokeStyle = 'rgba(186, 214, 247, 0.09)';
      ctx.lineWidth = 1;
      for (let gx = 20; gx < W - 20; gx += 18) {
        ctx.beginPath();
        ctx.moveTo(gx, 20);
        ctx.lineTo(gx, H - 20);
        ctx.stroke();
      }
      for (let gy = 20; gy < H - 20; gy += 18) {
        ctx.beginPath();
        ctx.moveTo(20, gy);
        ctx.lineTo(W - 20, gy);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(186, 214, 247, 0.22)';
      for (let gx = 20; gx < W - 20; gx += 72) {
        ctx.beginPath();
        ctx.moveTo(gx, 20);
        ctx.lineTo(gx, H - 20);
        ctx.stroke();
      }
      for (let gy = 20; gy < H - 20; gy += 72) {
        ctx.beginPath();
        ctx.moveTo(20, gy);
        ctx.lineTo(W - 20, gy);
        ctx.stroke();
      }

      // Double technical border
      ctx.strokeStyle = 'rgba(219, 234, 254, 0.85)';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(16, 16, W - 32, H - 32);
      ctx.strokeStyle = 'rgba(219, 234, 254, 0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(21, 21, W - 42, H - 42);

      // Header callout
      ctx.fillStyle = '#f0f9ff';
      ctx.font = 'bold 17px "IBM Plex Mono", monospace';
      ctx.fillText('IMPERIAL NAVY // VULTURE GUNSHIP', 30, 46);
      ctx.fillStyle = '#bae6fd';
      ctx.font = 'bold 12px "IBM Plex Mono", monospace';
      ctx.fillText('DWG NO. IA-094  ·  SIDE ELEVATION', 30, 64);

      // Draw converted schematic centered cleanly in frame
      if (blueprintCanvas) {
        const boxX = 28;
        const boxY = 78;
        const boxW = W - 56;
        const boxH = 198;
        const scale = Math.min(boxW / blueprintCanvas.width, boxH / blueprintCanvas.height);
        const drawW = blueprintCanvas.width * scale;
        const drawH = blueprintCanvas.height * scale;
        const dx = boxX + (boxW - drawW) / 2;
        const dy = boxY + (boxH - drawH) / 2;
        ctx.drawImage(blueprintCanvas, dx, dy, drawW, drawH);
      }

      // Engineering title block at bottom
      ctx.strokeStyle = 'rgba(219, 234, 254, 0.65)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(30, 290, W - 60, 42);
      ctx.beginPath();
      ctx.moveTo(318, 290);
      ctx.lineTo(318, 332);
      ctx.stroke();

      ctx.fillStyle = '#f0f9ff';
      ctx.font = 'bold 12px "IBM Plex Mono", monospace';
      ctx.fillText('CHASSIS: VALKYRIE · GUNSHIP', 40, 316);
      ctx.fillStyle = '#bae6fd';
      ctx.fillText('SCALE 1:60 · APPROVED', 330, 316);
    } else if (mode === 2) {
      // 3. Swiss / Bauhaus Geometric Studio Print
      ctx.fillStyle = '#f4ede0';
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = '#d4c7b4';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(20, 20, W - 40, H - 40);

      // Bold terracotta half-circle
      ctx.fillStyle = '#c85a32';
      ctx.beginPath();
      ctx.arc(178, 178, 92, Math.PI * 0.5, Math.PI * 1.5);
      ctx.closePath();
      ctx.fill();

      // Sage green square & quarter arch
      ctx.fillStyle = '#4e6851';
      ctx.fillRect(216, 86, 118, 118);

      ctx.fillStyle = '#231f1c';
      ctx.beginPath();
      ctx.arc(334, 204, 68, 0, Math.PI * 0.5);
      ctx.lineTo(334, 204);
      ctx.closePath();
      ctx.fill();

      // Charcoal architectural rule & small dot accent
      ctx.fillStyle = '#231f1c';
      ctx.fillRect(86, 286, 340, 8);
      ctx.fillStyle = '#d4a024';
      ctx.beginPath();
      ctx.arc(386, 126, 26, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // 4. Polished BSc First Class Honours Certificate
      ctx.fillStyle = '#f7f1e3';
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = '#786855';
      ctx.lineWidth = 2;
      ctx.strokeRect(20, 20, W - 40, H - 40);
      ctx.strokeStyle = '#c9bba8';
      ctx.lineWidth = 1;
      ctx.strokeRect(27, 27, W - 54, H - 54);

      // Minimalist crest shield
      ctx.strokeStyle = '#9a4d24';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(244, 46);
      ctx.lineTo(268, 46);
      ctx.lineTo(268, 62);
      ctx.quadraticCurveTo(256, 74, 244, 62);
      ctx.closePath();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#4a4238';
      ctx.font = 'bold 15px "IBM Plex Mono", monospace';
      ctx.fillText('SHEFFIELD HALLAM UNIVERSITY', 256, 102);

      ctx.fillStyle = '#1c1917';
      ctx.font = 'bold 29px Georgia, serif';
      ctx.fillText('BSc (Hons) Computer Networks', 256, 152);

      ctx.fillStyle = '#9a4d24';
      ctx.font = 'bold 23px Georgia, serif';
      ctx.fillText('First Class Honours', 256, 192);

      ctx.fillStyle = '#3b352e';
      ctx.font = 'bold 15px "IBM Plex Mono", monospace';
      ctx.fillText('JACK THOMAS MYERS  ·  2023', 256, 234);

      // Ribbons behind wax seal
      ctx.fillStyle = '#7d2e22';
      ctx.beginPath();
      ctx.moveTo(246, 286);
      ctx.lineTo(234, 326);
      ctx.lineTo(248, 318);
      ctx.lineTo(256, 328);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(266, 286);
      ctx.lineTo(278, 326);
      ctx.lineTo(264, 318);
      ctx.lineTo(256, 328);
      ctx.closePath();
      ctx.fill();

      // Wax seal
      ctx.fillStyle = '#9e3b2b';
      ctx.beginPath();
      ctx.arc(256, 284, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d4a024';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.textAlign = 'left';
    }

    ctx.restore();
    tex.needsUpdate = true;
  };

  draw();
  return tex;
}

export const IsometricDeskScene: React.FC<IsometricDeskSceneProps> = ({
  lampOn,
  isNight,
  coffeeSipCount,
  plantWaterCount,
  resetSignal,
  focusedId,
  onSelectObject,
  onHoverObject,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({
    lampOn,
    isNight,
    coffeeSipCount,
    plantWaterCount,
    focusedId,
  });
  const callbacksRef = useRef({ onSelectObject, onHoverObject });

  useEffect(() => {
    stateRef.current = {
      lampOn,
      isNight,
      coffeeSipCount,
      plantWaterCount,
      focusedId,
    };
  }, [lampOn, isNight, coffeeSipCount, plantWaterCount, focusedId]);

  useEffect(() => {
    callbacksRef.current = { onSelectObject, onHoverObject };
  }, [onSelectObject, onHoverObject]);

  const cameraResetRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (resetSignal > 0 && cameraResetRef.current) {
      cameraResetRef.current();
    }
  }, [resetSignal]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth;
    const height = container.clientHeight;
    const aspect = width / height;
    const getFrustumSize = (asp: number) => (asp < 1 ? 6.6 / Math.max(asp, 0.42) : 9.5);
    const BASE_CAM_DIST = 16.0;
    const getFovForAspect = (asp: number) =>
      THREE.MathUtils.radToDeg(2 * Math.atan(getFrustumSize(asp) / (2 * BASE_CAM_DIST)));

    const scene = new THREE.Scene();
    const bgColor = new THREE.Color('#141118');
    const nightBgColor = new THREE.Color('#141118');
    const dayBgColor = new THREE.Color('#262030');
    scene.background = bgColor;

    const camera = new THREE.PerspectiveCamera(getFovForAspect(aspect), aspect, 0.1, 100);

    const baseCamPos = new THREE.Vector3(10, 8.8, 10);
    const lookTarget = new THREE.Vector3(0, 1.35, 0);
    camera.position.copy(baseCamPos);
    camera.lookAt(lookTarget);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    // --- Lighting ---
    const ambientLight = new THREE.AmbientLight('#cbb8d9', 0.55);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight('#ffe9c9', '#251d2e', 0.45);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#ffd7a8', 0.75);
    sunLight.position.set(7, 12, 6);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 30;
    const d = 7;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    // Warm desk lamp light
    const lampPointLight = new THREE.PointLight('#ffaa4c', 3.4, 7.5, 1.6);
    lampPointLight.position.set(-2.15, 2.75, -0.7);
    lampPointLight.castShadow = true;
    lampPointLight.shadow.bias = -0.001;
    scene.add(lampPointLight);

    // Screen glow fill
    const screenGlow = new THREE.PointLight('#60a5fa', 0.9, 4.5, 2);
    screenGlow.position.set(0, 2.2, -0.35);
    scene.add(screenGlow);

    // --- Materials ---
    const woodMat = new THREE.MeshStandardMaterial({ color: '#7c4d32', roughness: 0.65 });
    const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#22242c', roughness: 0.4, metalness: 0.6 });
    const wallLeftMat = new THREE.MeshStandardMaterial({ color: '#2b2436', roughness: 0.9 });
    const wallRightMat = new THREE.MeshStandardMaterial({ color: '#231d2d', roughness: 0.9 });
    const floorMat = new THREE.MeshStandardMaterial({ color: '#332421', roughness: 0.85 });
    const rugMat = new THREE.MeshStandardMaterial({ color: '#4c3442', roughness: 0.95 });
    const deskMatMaterial = new THREE.MeshStandardMaterial({ color: '#1b1d26', roughness: 0.85 });

    // --- Room Architecture ---
    const roomGroup = new THREE.Group();
    scene.add(roomGroup);

    // Floor
    const floor = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.2, 8.5), floorMat);
    floor.position.set(0, -0.1, 0);
    floor.receiveShadow = true;
    roomGroup.add(floor);

    // Cozy rug
    const rug = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.03, 3.8), rugMat);
    rug.position.set(0.1, 0.015, 0.5);
    rug.receiveShadow = true;
    roomGroup.add(rug);

    // Back wall (Z = -2.8)
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(8.5, 5.2, 0.2), wallRightMat);
    backWall.position.set(0, 2.5, -2.8);
    backWall.receiveShadow = true;
    roomGroup.add(backWall);

    // Left wall (X = -4.15)
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 5.2, 8.5), wallLeftMat);
    leftWall.position.set(-4.15, 2.5, 0);
    leftWall.receiveShadow = true;
    roomGroup.add(leftWall);

    // Window on left wall with mullions, sill, and night stars
    const windowFrameMat = new THREE.MeshStandardMaterial({ color: '#1d1924', roughness: 0.6 });
    const windowFrame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.1, 2.2), windowFrameMat);
    windowFrame.position.set(-4.14, 3.0, -0.4);
    roomGroup.add(windowFrame);

    const windowSill = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.08, 2.32),
      new THREE.MeshStandardMaterial({ color: '#473026', roughness: 0.65 })
    );
    windowSill.position.set(-4.08, 1.94, -0.4);
    roomGroup.add(windowSill);

    const windowPaneMat = new THREE.MeshBasicMaterial({ color: '#1e2b4d' });
    const windowPane = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.85, 1.95), windowPaneMat);
    windowPane.position.set(-4.13, 3.0, -0.4);
    roomGroup.add(windowPane);

    // Cross mullions
    const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.88, 0.06), windowFrameMat);
    mullionV.position.set(-4.0, 3.0, -0.4);
    roomGroup.add(mullionV);

    const mullionH = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.98), windowFrameMat);
    mullionH.position.set(-4.0, 3.0, -0.4);
    roomGroup.add(mullionH);

    // Twinkling stars visible at night
    const starMat = new THREE.MeshBasicMaterial({
      color: '#fef3c7',
      transparent: true,
      opacity: 0.85,
    });
    const windowStars: { mesh: THREE.Mesh; phase: number }[] = [];
    for (let i = 0; i < 16; i++) {
      const star = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), starMat.clone());
      star.position.set(
        -4.01,
        2.22 + ((i * 0.37) % 1.55),
        -1.25 + ((i * 0.53) % 1.7)
      );
      roomGroup.add(star);
      windowStars.push({ mesh: star, phase: i * 1.1 });
    }

    // Moon / Sun inside window
    const celestialMat = new THREE.MeshBasicMaterial({ color: '#fde68a' });
    const celestial = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), celestialMat);
    celestial.position.set(-4.05, 3.42, -0.92);
    roomGroup.add(celestial);

    // --- Desk ---
    const deskGroup = new THREE.Group();
    scene.add(deskGroup);

    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.14, 2.4), woodMat);
    deskTop.position.set(0, 1.4, -0.6);
    deskTop.castShadow = true;
    deskTop.receiveShadow = true;
    deskGroup.add(deskTop);

    // Desk legs
    const legGeo = new THREE.BoxGeometry(0.12, 1.33, 0.12);
    [
      [-2.45, 0.665, -1.6],
      [2.45, 0.665, -1.6],
      [-2.45, 0.665, 0.4],
      [2.45, 0.665, 0.4],
    ].forEach(([lx, ly, lz]) => {
      const leg = new THREE.Mesh(legGeo, darkMetalMat);
      leg.position.set(lx, ly, lz);
      leg.castShadow = true;
      deskGroup.add(leg);
    });

    // Felt desk mat
    const deskMat = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.02, 1.15), deskMatMaterial);
    deskMat.position.set(-0.1, 1.48, -0.35);
    deskMat.receiveShadow = true;
    deskGroup.add(deskMat);

    // 75% Mechanical Keyboard (angled aluminium chassis, sculpted keycaps, rotary knob & coiled cable)
    const kbGroup = new THREE.Group();
    kbGroup.position.set(-0.14, 1.5, -0.22);
    kbGroup.rotation.x = 0.055; // Subtle ergonomic typing angle

    const kbCaseMat = new THREE.MeshStandardMaterial({
      color: '#1e212b',
      roughness: 0.42,
      metalness: 0.35,
    });
    const kbPlateMat = new THREE.MeshStandardMaterial({ color: '#11131a', roughness: 0.7 });
    const keyAlphaMat = new THREE.MeshStandardMaterial({ color: '#393f4f', roughness: 0.55 });
    const keyModMat = new THREE.MeshStandardMaterial({ color: '#272b36', roughness: 0.58 });
    const keyAccentMat = new THREE.MeshStandardMaterial({ color: '#d98a4e', roughness: 0.48 });

    // Main sloped case + recessed switch plate (6-row UK ISO 75% layout)
    const kbBase = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.048, 0.48), kbCaseMat);
    kbBase.position.y = 0.024;
    kbBase.castShadow = true;
    kbBase.receiveShadow = true;
    kbGroup.add(kbBase);

    const kbPlate = new THREE.Mesh(new THREE.BoxGeometry(1.11, 0.012, 0.415), kbPlateMat);
    kbPlate.position.y = 0.046;
    kbGroup.add(kbPlate);

    // Subtle warm status strip on top bezel
    const kbLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.008, 0.012),
      new THREE.MeshStandardMaterial({
        color: '#e59a54',
        emissive: '#d98a4e',
        emissiveIntensity: 0.65,
      })
    );
    kbLed.position.set(-0.46, 0.05, -0.225);
    kbGroup.add(kbLed);

    // Rotary encoder knob (top-right, aligned with column 15.5u)
    const kbKnob = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.03, 0.036, 16),
      new THREE.MeshStandardMaterial({ color: '#c88c4b', roughness: 0.35, metalness: 0.65 })
    );
    kbKnob.position.set(0.51, 0.064, -0.17);
    kbKnob.castShadow = true;
    kbGroup.add(kbKnob);

    // Sculpted keycap rows (true 6-row 16u UK ISO 75% layout with F-row gaps, ISO Enter & inverted-T arrows)
    const keyPitchX = 0.068;
    const keyPitchZ = 0.066;
    const keyStartX = -0.544; // -8u so 16u spans -0.544 .. +0.544 symmetrically
    const keyStartZ = -0.168;

    type KeySpec = { u: number; kind?: 'alpha' | 'mod' | 'accent' | 'gap' };
    const keyRows: KeySpec[][] = [
      // Row 0 (F-row): Esc, 0.5u gap, F1-F4, 0.25u gap, F5-F8, 0.25u gap, F9-F12 (15u + knob at 15.5u)
      [
        { u: 1, kind: 'accent' },
        { u: 0.5, kind: 'gap' },
        { u: 1, kind: 'mod' },
        { u: 1, kind: 'mod' },
        { u: 1, kind: 'mod' },
        { u: 1, kind: 'mod' },
        { u: 0.25, kind: 'gap' },
        { u: 1, kind: 'alpha' },
        { u: 1, kind: 'alpha' },
        { u: 1, kind: 'alpha' },
        { u: 1, kind: 'alpha' },
        { u: 0.25, kind: 'gap' },
        { u: 1, kind: 'mod' },
        { u: 1, kind: 'mod' },
        { u: 1, kind: 'mod' },
        { u: 1, kind: 'mod' },
      ],
      // Row 1 (Numbers): `, 1-0, -, =, Backspace (2u), Del = 16u
      [
        { u: 1, kind: 'mod' },
        ...Array.from({ length: 12 }, () => ({ u: 1, kind: 'alpha' as const })),
        { u: 2, kind: 'mod' },
        { u: 1, kind: 'mod' },
      ],
      // Row 2 (QWERTY): Tab (1.5u), Q-P + [ + ] (12u), ISO Enter top (1.5u gap handled below), Home (1u) = 16u
      [
        { u: 1.5, kind: 'mod' },
        ...Array.from({ length: 12 }, () => ({ u: 1, kind: 'alpha' as const })),
        { u: 1.5, kind: 'gap' },
        { u: 1, kind: 'mod' },
      ],
      // Row 3 (ASDF): Caps (1.75u), A-L + ; + ' + # (12u), ISO Enter stem (1.25u gap), PgUp (1u) = 16u
      [
        { u: 1.75, kind: 'mod' },
        ...Array.from({ length: 12 }, () => ({ u: 1, kind: 'alpha' as const })),
        { u: 1.25, kind: 'gap' },
        { u: 1, kind: 'mod' },
      ],
      // Row 4 (ZXCV): UK ISO L-Shift (1.25u), \, Z-/, R-Shift (1.75u), Up Arrow (1u), PgDn (1u) = 16u
      [
        { u: 1.25, kind: 'mod' },
        ...Array.from({ length: 11 }, () => ({ u: 1, kind: 'alpha' as const })),
        { u: 1.75, kind: 'mod' },
        { u: 1, kind: 'accent' },
        { u: 1, kind: 'mod' },
      ],
      // Row 5 (Bottom): Ctrl/Win/Alt (3x1.25u), Space (6.25u), AltGr/Fn/Ctrl (3x1u), Left/Down/Right (3x1u) = 16u
      [
        { u: 1.25, kind: 'mod' },
        { u: 1.25, kind: 'mod' },
        { u: 1.25, kind: 'mod' },
        { u: 6.25, kind: 'alpha' },
        { u: 1, kind: 'mod' },
        { u: 1, kind: 'mod' },
        { u: 1, kind: 'mod' },
        { u: 1, kind: 'accent' },
        { u: 1, kind: 'accent' },
        { u: 1, kind: 'accent' },
      ],
    ];

    const keyGeoCache = new Map<number, THREE.BoxGeometry>();
    const getKeyGeo = (units: number) => {
      let g = keyGeoCache.get(units);
      if (!g) {
        g = new THREE.BoxGeometry(units * keyPitchX - 0.01, 0.024, 0.055);
        keyGeoCache.set(units, g);
      }
      return g;
    };

    keyRows.forEach((row, rIdx) => {
      let cursorX = keyStartX;
      const z = keyStartZ + rIdx * keyPitchZ;
      row.forEach((key) => {
        const w = key.u * keyPitchX;
        if (key.kind !== 'gap') {
          const mat =
            key.kind === 'accent' ? keyAccentMat : key.kind === 'mod' ? keyModMat : keyAlphaMat;
          const cap = new THREE.Mesh(getKeyGeo(key.u), mat);
          cap.position.set(cursorX + w / 2, 0.061, z);
          cap.castShadow = true;
          kbGroup.add(cap);
        }
        cursorX += w;
      });
    });

    // Iconic L-shaped UK ISO Enter key spanning Row 2 (13.5u..15u) and Row 3 (13.75u..15u)
    const isoTop = new THREE.Mesh(getKeyGeo(1.5), keyAccentMat);
    isoTop.position.set(keyStartX + 14.25 * keyPitchX, 0.061, keyStartZ + 2 * keyPitchZ);
    isoTop.castShadow = true;
    kbGroup.add(isoTop);

    const isoStem = new THREE.Mesh(
      new THREE.BoxGeometry(1.25 * keyPitchX - 0.01, 0.024, keyPitchZ + 0.055),
      keyAccentMat
    );
    isoStem.position.set(keyStartX + 14.375 * keyPitchX, 0.061, keyStartZ + 2.5 * keyPitchZ);
    isoStem.castShadow = true;
    kbGroup.add(isoStem);

    // Coiled braided USB-C cable running out the back of the keyboard
    const cableMat = new THREE.MeshStandardMaterial({ color: '#2b2f3c', roughness: 0.7 });
    const cablePlug = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.022, 0.05), kbCaseMat);
    cablePlug.position.set(-0.32, 0.028, -0.26);
    kbGroup.add(cablePlug);
    const cableCoil = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.24, 14), cableMat);
    cableCoil.rotation.z = Math.PI / 2;
    cableCoil.position.set(-0.18, 0.022, -0.33);
    cableCoil.castShadow = true;
    kbGroup.add(cableCoil);

    deskGroup.add(kbGroup);

    // Ergonomic Wireless Mouse (sculpted shell, split buttons, scroll wheel & side buttons)
    const mouseGroup = new THREE.Group();
    mouseGroup.position.set(0.76, 1.49, -0.21);
    mouseGroup.rotation.y = -0.08;

    const mouseBodyMat = new THREE.MeshStandardMaterial({
      color: '#252934',
      roughness: 0.36,
      metalness: 0.15,
    });
    const mouseTrimMat = new THREE.MeshStandardMaterial({
      color: '#14171f',
      roughness: 0.65,
    });

    // Flat skate base
    const mouseBase = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.096, 0.016, 20), mouseTrimMat);
    mouseBase.scale.set(0.95, 1, 1.55);
    mouseBase.position.y = 0.008;
    mouseBase.castShadow = true;
    mouseGroup.add(mouseBase);

    // Sculpted palm shell (upper dome)
    const mouseShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
      mouseBodyMat
    );
    mouseShell.scale.set(0.96, 0.78, 1.52);
    mouseShell.position.set(0, 0.012, 0.006);
    mouseShell.castShadow = true;
    mouseGroup.add(mouseShell);

    // Center button seam groove
    const mouseSeam = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.012, 0.11), mouseTrimMat);
    mouseSeam.position.set(0, 0.068, -0.075);
    mouseSeam.rotation.x = 0.32;
    mouseGroup.add(mouseSeam);

    // Scroll wheel with subtle amber ring
    const scrollWheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.016, 14),
      new THREE.MeshStandardMaterial({ color: '#0f1117', roughness: 0.85 })
    );
    scrollWheel.rotation.z = Math.PI / 2;
    scrollWheel.position.set(0, 0.072, -0.075);
    mouseGroup.add(scrollWheel);

    const scrollAccent = new THREE.Mesh(
      new THREE.TorusGeometry(0.018, 0.0025, 8, 16),
      new THREE.MeshStandardMaterial({ color: '#d98a4e', roughness: 0.4, metalness: 0.5 })
    );
    scrollAccent.rotation.y = Math.PI / 2;
    scrollAccent.position.set(0, 0.072, -0.075);
    mouseGroup.add(scrollAccent);

    // Dual thumb side buttons on left flank
    const sideBtnMat = new THREE.MeshStandardMaterial({ color: '#3b4254', roughness: 0.45 });
    for (const zOff of [-0.045, -0.005]) {
      const sideBtn = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.013, 0.032), sideBtnMat);
      sideBtn.position.set(-0.088, 0.038, zOff);
      mouseGroup.add(sideBtn);
    }

    // Tiny DPI indicator LED
    const dpiLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.01, 0.004, 0.014),
      new THREE.MeshStandardMaterial({
        color: '#e59a54',
        emissive: '#d98a4e',
        emissiveIntensity: 0.8,
      })
    );
    dpiLed.position.set(0, 0.081, -0.025);
    mouseGroup.add(dpiLed);

    deskGroup.add(mouseGroup);

    // Cozy Chair
    const chairGroup = new THREE.Group();
    const chairMat = new THREE.MeshStandardMaterial({ color: '#784839', roughness: 0.85 });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.14, 0.95), chairMat);
    seat.position.set(-0.1, 0.82, 0.95);
    seat.castShadow = true;
    chairGroup.add(seat);

    const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.9, 0.14), chairMat);
    backrest.position.set(-0.1, 1.28, 1.38);
    backrest.castShadow = true;
    chairGroup.add(backrest);

    const chairPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.72, 12), darkMetalMat);
    chairPost.position.set(-0.1, 0.42, 0.95);
    chairGroup.add(chairPost);

    const chairBase = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.06, 5), darkMetalMat);
    chairBase.position.set(-0.1, 0.06, 0.95);
    chairGroup.add(chairBase);
    chairGroup.rotation.y = 0.15;
    scene.add(chairGroup);

    // --- Personal Touch: Warhammer Vulture Gunship on Flight Stand next to Main Monitor ---
    const vultureDeskGroup = new THREE.Group();
    vultureDeskGroup.position.set(-1.48, 1.47, -0.88);
    vultureDeskGroup.rotation.y = 0.55;

    // Circular Warhammer flight base & clear cruciform GW flying stem
    const standBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.18, 0.022, 24),
      new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.85 })
    );
    standBase.position.y = 0.011;
    standBase.castShadow = true;
    standBase.receiveShadow = true;
    vultureDeskGroup.add(standBase);

    const stemMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.15,
      transparent: true,
      opacity: 0.38,
    });
    [0, Math.PI / 2].forEach((rotY) => {
      const stemFin = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.34, 0.005), stemMat);
      stemFin.position.y = 0.18;
      stemFin.rotation.y = rotY;
      vultureDeskGroup.add(stemFin);
    });

    const gunship = createVultureModel();
    gunship.position.set(0, 0.372, -0.04); // waisted belly socket sits cleanly on the flight stem
    gunship.rotation.set(-0.04, 0, 0.1); // gentle banking flight pose
    gunship.scale.setScalar(0.95);

    vultureDeskGroup.add(gunship);

    // Invisible generous hitboxes so gaps between twin booms, wings, and clear flight stem click reliably
    const vultureHitMat = new THREE.MeshBasicMaterial({ visible: false });
    const vultureBodyHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.26, 0.84),
      vultureHitMat
    );
    vultureBodyHitbox.position.set(0, 0.39, 0.01);
    vultureDeskGroup.add(vultureBodyHitbox);

    const vultureStandHitbox = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.18, 0.36, 12),
      vultureHitMat
    );
    vultureStandHitbox.position.set(0, 0.18, 0);
    vultureDeskGroup.add(vultureStandHitbox);

    scene.add(vultureDeskGroup);

    // --- Interactive Objects Registry ---
    const interactives: InteractiveEntry[] = [];
    const registerInteractive = (
      id: InteractiveObjectId,
      label: string,
      hint: string,
      group: THREE.Object3D,
      isWallMounted = false
    ) => {
      const entry: InteractiveEntry = {
        id,
        label,
        hint,
        group,
        baseY: group.position.y,
        isWallMounted,
      };
      group.traverse((child) => {
        child.userData.interactiveId = id;
        child.userData.interactiveEntry = entry;
      });
      interactives.push(entry);
    };

    registerInteractive('vulture', 'Vulture Gunship', 'Click to inspect 3D miniature', vultureDeskGroup);

    // 1. Main Monitor (Projects & Mini-Demos)
    const mainMonGroup = new THREE.Group();
    mainMonGroup.position.set(-0.15, 1.47, -1.05);
    const monStand = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.45, 0.14), darkMetalMat);
    monStand.position.set(0, 0.22, -0.05);
    monStand.castShadow = true;
    mainMonGroup.add(monStand);

    const monBase = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.04, 0.35), darkMetalMat);
    monBase.position.set(0, 0.02, -0.02);
    mainMonGroup.add(monBase);

    // Kubernetes hex sticker on monitor base
    const k8sSticker = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 0.008, 6),
      new THREE.MeshStandardMaterial({ color: '#326ce5', roughness: 0.4 })
    );
    k8sSticker.position.set(0.2, 0.045, 0.07);
    k8sSticker.rotation.y = 0.25;
    mainMonGroup.add(k8sSticker);

    const monBody = new THREE.Mesh(new THREE.BoxGeometry(1.95, 1.05, 0.08), darkMetalMat);
    monBody.position.set(0, 0.85, 0);
    monBody.castShadow = true;
    mainMonGroup.add(monBody);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const mainMonitor = createAnimatedMonitor('main', maxAnisotropy);
    const mainScreenMat = new THREE.MeshBasicMaterial({ map: mainMonitor.tex });
    const mainScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.82, 0.92), mainScreenMat);
    mainScreen.position.set(0, 0.85, 0.045);
    mainMonGroup.add(mainScreen);
    scene.add(mainMonGroup);
    registerInteractive('projects', 'Main Monitor', 'Projects & Live Mini-Demos', mainMonGroup);

    // 2. Vertical Secondary Monitor (Interactive Terminal)
    const termGroup = new THREE.Group();
    termGroup.position.set(1.22, 1.47, -0.92);
    termGroup.rotation.y = -0.35;
    const tStand = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.45, 0.12), darkMetalMat);
    tStand.position.set(0, 0.22, -0.04);
    termGroup.add(tStand);

    const tBody = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.15, 0.07), darkMetalMat);
    tBody.position.set(0, 0.82, 0);
    tBody.castShadow = true;
    termGroup.add(tBody);

    const termMonitor = createAnimatedMonitor('terminal', maxAnisotropy);
    const termScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.66, 1.04),
      new THREE.MeshBasicMaterial({ map: termMonitor.tex })
    );
    termScreen.position.set(0, 0.82, 0.04);
    termGroup.add(termScreen);
    scene.add(termGroup);
    registerInteractive('terminal', 'Terminal Display', 'Run CLI resume commands', termGroup);

    // 3. Leather Notebook (Experience & Education)
    const notebookGroup = new THREE.Group();
    notebookGroup.position.set(-1.35, 1.49, -0.15);
    notebookGroup.rotation.y = 0.22;
    const cover = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.05, 0.82),
      new THREE.MeshStandardMaterial({ color: '#9a3412', roughness: 0.7 })
    );
    cover.castShadow = true;
    notebookGroup.add(cover);

    const pages = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.04, 0.76),
      new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.9 })
    );
    pages.position.set(0.02, 0.015, 0);
    notebookGroup.add(pages);

    const pen = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.55, 8),
      new THREE.MeshStandardMaterial({ color: '#fbbf24', metalness: 0.7, roughness: 0.3 })
    );
    pen.rotation.z = Math.PI / 2;
    pen.rotation.y = 0.4;
    pen.position.set(0.05, 0.05, 0.12);
    notebookGroup.add(pen);
    scene.add(notebookGroup);
    registerInteractive('experience', 'Field Notebook', 'Work Experience & Education', notebookGroup);

    // 4. Desk Lamp (Toggle Warm Light / Night-Day Mode)
    const lampGroup = new THREE.Group();
    lampGroup.position.set(-2.1, 1.47, -1.05);
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.06, 20), darkMetalMat);
    lampBase.position.y = 0.03;
    lampBase.castShadow = true;
    lampGroup.add(lampBase);

    const lampArm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 10), darkMetalMat);
    lampArm1.position.set(-0.08, 0.45, 0);
    lampArm1.rotation.z = 0.25;
    lampGroup.add(lampArm1);

    const lampArm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.75, 10), darkMetalMat);
    lampArm2.position.set(0.08, 1.05, 0.12);
    lampArm2.rotation.z = -0.55;
    lampArm2.rotation.x = 0.2;
    lampGroup.add(lampArm2);

    const shade = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.3, 20, 1, true),
      new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.4, side: THREE.DoubleSide })
    );
    shade.position.set(0.32, 1.18, 0.22);
    shade.rotation.z = -0.6;
    lampGroup.add(shade);

    const bulbMat = new THREE.MeshBasicMaterial({ color: '#fde68a' });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), bulbMat);
    bulb.position.set(0.32, 1.12, 0.22);
    lampGroup.add(bulb);
    scene.add(lampGroup);
    registerInteractive('lamp', 'Studio Lamp', 'Toggle cozy lamp & lighting', lampGroup);

    // 5. Steaming Coffee Mug (Easter Egg + Fuel Stats)
    const coffeeGroup = new THREE.Group();
    coffeeGroup.position.set(-1.72, 1.47, 0.25);
    const mug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.12, 0.26, 20),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 })
    );
    mug.position.y = 0.13;
    mug.castShadow = true;
    coffeeGroup.add(mug);

    const coffeeLiquid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 0.02, 18),
      new THREE.MeshStandardMaterial({ color: '#c49a6c', roughness: 0.3 })
    );
    coffeeLiquid.position.y = 0.24;
    coffeeGroup.add(coffeeLiquid);

    const microfoam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.022, 14),
      new THREE.MeshStandardMaterial({ color: '#f5efe6', roughness: 0.4 })
    );
    microfoam.position.y = 0.242;
    coffeeGroup.add(microfoam);

    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(0.075, 0.02, 8, 16, Math.PI),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 })
    );
    handle.rotation.z = -Math.PI / 2;
    handle.position.set(0.13, 0.14, 0);
    coffeeGroup.add(handle);

    // AeroPress sitting next to the Flat White mug (decorative standalone object)
    const aeroGroup = new THREE.Group();
    aeroGroup.position.set(-2.08, 1.47, 0.07);

    const aeroDarkMat = new THREE.MeshStandardMaterial({ color: '#262320', roughness: 0.45 });
    const aeroChamberMat = new THREE.MeshStandardMaterial({
      color: '#47413b',
      roughness: 0.28,
      transparent: true,
      opacity: 0.85,
    });

    const filterCap = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.035, 6), aeroDarkMat);
    filterCap.position.y = 0.0175;
    filterCap.castShadow = true;
    aeroGroup.add(filterCap);

    const baseFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.018, 6), aeroChamberMat);
    baseFlange.position.y = 0.044;
    aeroGroup.add(baseFlange);

    const chamber = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.26, 18), aeroChamberMat);
    chamber.position.y = 0.175;
    chamber.castShadow = true;
    aeroGroup.add(chamber);

    const chamberBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.107, 0.107, 0.015, 18),
      new THREE.MeshStandardMaterial({ color: '#d98a4e', roughness: 0.4 })
    );
    chamberBand.position.y = 0.21;
    aeroGroup.add(chamberBand);

    const plunger = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.2, 16), aeroDarkMat);
    plunger.position.y = 0.34;
    plunger.castShadow = true;
    aeroGroup.add(plunger);

    const plungerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.022, 6), aeroDarkMat);
    plungerCap.position.y = 0.445;
    plungerCap.castShadow = true;
    aeroGroup.add(plungerCap);

    scene.add(aeroGroup);

    // Steam particles
    const steamParticles: THREE.Mesh[] = [];
    const steamMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.35,
    });
    for (let i = 0; i < 4; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), steamMat.clone());
      p.position.set((i - 1.5) * 0.025, 0.32 + i * 0.1, 0);
      coffeeGroup.add(p);
      steamParticles.push(p);
    }
    scene.add(coffeeGroup);
    registerInteractive('coffee', 'Flat White Mug', 'Sip coffee & view dev fuel', coffeeGroup);

    // 6. Potted Plant (Interactive Water & Growth Easter Egg)
    const plantGroup = new THREE.Group();
    plantGroup.position.set(2.05, 1.47, -0.55);
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.17, 0.36, 16),
      new THREE.MeshStandardMaterial({ color: '#c2410c', roughness: 0.8 })
    );
    pot.position.y = 0.18;
    pot.castShadow = true;
    plantGroup.add(pot);

    const leavesGroup = new THREE.Group();
    leavesGroup.position.y = 0.36;
    const leafMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.6 });
    for (let i = 0; i < 6; i++) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), leafMat);
      leaf.scale.set(1.2, 0.35, 0.8);
      const angle = (i / 6) * Math.PI * 2;
      leaf.position.set(Math.cos(angle) * 0.18, 0.09 + (i % 2) * 0.14, Math.sin(angle) * 0.18);
      leaf.rotation.y = angle;
      leaf.rotation.z = 0.35;
      leaf.castShadow = true;
      leavesGroup.add(leaf);
    }

    plantGroup.add(leavesGroup);
    scene.add(plantGroup);
    registerInteractive('plant', 'Studio Plant', 'Click to water & grow', plantGroup);

    // 7. Rubber Duck (Debugging Wisdom Easter Egg)
    const duckGroup = new THREE.Group();
    duckGroup.position.set(0.55, 1.47, -0.78);
    duckGroup.rotation.y = -0.5;
    const duckMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.35 });
    const duckBody = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), duckMat);
    duckBody.scale.set(1.2, 0.9, 1);
    duckBody.position.y = 0.09;
    duckBody.castShadow = true;
    duckGroup.add(duckBody);

    const duckHead = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 14), duckMat);
    duckHead.position.set(0.06, 0.2, 0);
    duckGroup.add(duckHead);

    const beak = new THREE.Mesh(
      new THREE.ConeGeometry(0.032, 0.07, 8),
      new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.4 })
    );
    beak.rotation.z = -Math.PI / 2;
    beak.position.set(0.14, 0.19, 0);
    duckGroup.add(beak);
    scene.add(duckGroup);
    registerInteractive('duck', 'Rubber Duck', 'Click for debugging wisdom', duckGroup);

    // 9. Framed Corkboard with Warm Index Cards on Back Wall (Skills & Clearances)
    const skillsGroup = new THREE.Group();
    skillsGroup.position.set(-1.45, 2.86, -2.68);

    const corkFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 0.86, 0.04),
      new THREE.MeshStandardMaterial({ color: '#3b2314', roughness: 0.65 })
    );
    corkFrame.castShadow = true;
    corkFrame.receiveShadow = true;
    skillsGroup.add(corkFrame);

    const corkBoard = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 0.74, 0.016),
      new THREE.MeshStandardMaterial({ color: '#9a6b42', roughness: 0.92 })
    );
    corkBoard.position.z = 0.018;
    corkBoard.receiveShadow = true;
    skillsGroup.add(corkBoard);

    const cardPaperBgs = ['#f6efe2', '#efe8d8', '#f5ece0', '#f2e8df'];
    const pinMat = new THREE.MeshStandardMaterial({
      color: '#d98a4e',
      roughness: 0.35,
      metalness: 0.5,
    });

    RESUME_DATA.skills.slice(0, 4).forEach((cat, i) => {
      const cCanvas = document.createElement('canvas');
      cCanvas.width = 512;
      cCanvas.height = 320;
      const cCtx = cCanvas.getContext('2d')!;
      cCtx.fillStyle = cardPaperBgs[i % cardPaperBgs.length];
      cCtx.fillRect(0, 0, 512, 320);
      cCtx.fillStyle = cat.color;
      cCtx.fillRect(0, 0, 512, 24);

      // Subtle index-card ruled lines for the 4 skill rows
      cCtx.strokeStyle = 'rgba(120, 105, 88, 0.22)';
      cCtx.lineWidth = 2;
      [108, 160, 212, 264, 304].forEach((ly) => {
        cCtx.beginPath();
        cCtx.moveTo(24, ly);
        cCtx.lineTo(488, ly);
        cCtx.stroke();
      });

      // Category header matching the 4 index cards
      cCtx.fillStyle = '#1c1917';
      cCtx.font = 'bold 28px "IBM Plex Mono", monospace';
      cCtx.fillText(cat.name.toUpperCase(), 24, 78, 464);

      // Render each of the 4 actual skills cleanly on the ruled lines (no self-rating dots)
      cat.items.slice(0, 4).forEach((skill, rowIdx) => {
        const yText = 144 + rowIdx * 52;
        cCtx.beginPath();
        cCtx.arc(32, yText - 6, 4.5, 0, Math.PI * 2);
        cCtx.fillStyle = cat.color;
        cCtx.fill();

        cCtx.fillStyle = '#3b352e';
        cCtx.font = '20px "IBM Plex Mono", monospace';
        cCtx.fillText(skill.name, 48, yText, 440);
      });

      const cardTex = new THREE.CanvasTexture(cCanvas);
      cardTex.colorSpace = THREE.SRGBColorSpace;
      cardTex.generateMipmaps = false;
      cardTex.minFilter = THREE.LinearFilter;
      cardTex.anisotropy = maxAnisotropy;

      const cardGroup = new THREE.Group();
      const colIdx = i % 2;
      const rowIdx = Math.floor(i / 2);
      cardGroup.position.set(
        (colIdx - 0.5) * 0.5,
        (0.5 - rowIdx) * 0.33,
        0.032
      );
      cardGroup.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.035;

      const noteMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.44, 0.275, 0.008),
        new THREE.MeshStandardMaterial({ map: cardTex, roughness: 0.85 })
      );
      noteMesh.castShadow = true;
      cardGroup.add(noteMesh);

      const pin = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 10), pinMat);
      pin.position.set(0, 0.11, 0.012);
      cardGroup.add(pin);

      skillsGroup.add(cardGroup);
    });
    scene.add(skillsGroup);
    registerInteractive('skills', 'Corkboard Index Cards', 'Tech Stack & Credentials', skillsGroup, true);

    // 10. Smartphone on Brushed-Aluminium Desk Charging Dock (Contact, Links & Printable CV)
    const phoneDockGroup = new THREE.Group();
    // Placed forward off the black desk mat onto the warm wood, angled toward the viewer
    phoneDockGroup.position.set(1.42, 1.47, 0.24);
    phoneDockGroup.rotation.y = 0.28;

    const dockMetalMat = new THREE.MeshStandardMaterial({
      color: '#9ca3af',
      roughness: 0.28,
      metalness: 0.72,
    });

    const dockBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.27, 0.028, 0.28),
      dockMetalMat
    );
    dockBase.position.y = 0.014;
    dockBase.castShadow = true;
    dockBase.receiveShadow = true;
    phoneDockGroup.add(dockBase);

    // Subtle warm charging indicator LED on the front lip of the dock
    const chargeLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, 0.008, 0.006),
      new THREE.MeshBasicMaterial({ color: '#7ab087' })
    );
    chargeLed.position.set(0, 0.015, 0.141);
    phoneDockGroup.add(chargeLed);

    const phoneCradle = new THREE.Group();
    phoneCradle.position.set(0, 0.235, -0.01);
    phoneCradle.rotation.x = -0.34;

    const dockStem = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.28, 0.022),
      dockMetalMat
    );
    dockStem.position.set(0, -0.075, -0.024);
    dockStem.castShadow = true;
    phoneCradle.add(dockStem);

    const phoneChassis = new THREE.Mesh(
      new THREE.BoxGeometry(0.248, 0.455, 0.022),
      new THREE.MeshStandardMaterial({ color: '#c4c9d0', roughness: 0.26, metalness: 0.76 })
    );
    phoneChassis.castShadow = true;
    phoneCradle.add(phoneChassis);

    const phoneCanvas = document.createElement('canvas');
    phoneCanvas.width = 352;
    phoneCanvas.height = 690;
    const phCtx = phoneCanvas.getContext('2d')!;

    const phoneTex = new THREE.CanvasTexture(phoneCanvas);
    phoneTex.colorSpace = THREE.SRGBColorSpace;
    phoneTex.generateMipmaps = false;
    phoneTex.minFilter = THREE.LinearFilter;
    phoneTex.anisotropy = maxAnisotropy;

    let lastPhoneDrawKey = '';
    const drawPhoneScreen = (force = false) => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const colonOn = now.getSeconds() % 2 === 0;
      const drawKey = `${hh}:${mm}:${colonOn ? '1' : '0'}`;
      if (!force && drawKey === lastPhoneDrawKey) return;
      lastPhoneDrawKey = drawKey;

      // Bright warm-amber backlit OLED lockscreen gradient so it reads clearly on the desk
      const bgGrad = phCtx.createLinearGradient(0, 0, 0, 690);
      bgGrad.addColorStop(0, '#3a2a1e');
      bgGrad.addColorStop(0.45, '#241c17');
      bgGrad.addColorStop(1, '#191512');
      phCtx.fillStyle = bgGrad;
      phCtx.fillRect(0, 0, 352, 690);

      // Subtle top status pill
      phCtx.fillStyle = '#7ab087';
      phCtx.beginPath();
      phCtx.arc(114, 52, 5, 0, Math.PI * 2);
      phCtx.fill();
      phCtx.fillStyle = '#d6ccc0';
      phCtx.font = 'bold 16px "IBM Plex Mono", monospace';
      phCtx.textAlign = 'left';
      phCtx.fillText('ONLINE · 5G', 128, 57);

      // Large crisp live local clock
      phCtx.fillStyle = '#fff8ee';
      phCtx.textAlign = 'center';
      phCtx.font = 'bold 82px "IBM Plex Mono", monospace';
      phCtx.fillText(`${hh}${colonOn ? ':' : ' '}${mm}`, 176, 154);

      phCtx.fillStyle = '#d98a4e';
      phCtx.font = 'bold 19px "IBM Plex Mono", monospace';
      phCtx.fillText('SHEFFIELD · UK', 176, 194);
      phCtx.textAlign = 'left';

      const notifCards = [
        { tag: 'MAIL', line: 'cv@jackmyers.uk', accent: '#d98a4e' },
        { tag: 'LINKS', line: 'GitHub & LinkedIn', accent: '#7ab087' },
        { tag: 'CV PDF', line: 'Print / Save CV', accent: '#e5b567' },
      ];
      notifCards.forEach((nc, ni) => {
        const ny = 242 + ni * 130;
        phCtx.fillStyle = '#2b241f';
        phCtx.strokeStyle = '#52463b';
        phCtx.lineWidth = 2;
        phCtx.fillRect(20, ny, 312, 108);
        phCtx.strokeRect(20, ny, 312, 108);
        phCtx.fillStyle = nc.accent;
        phCtx.fillRect(20, ny, 8, 108);

        phCtx.font = 'bold 20px "IBM Plex Mono", monospace';
        phCtx.fillText(nc.tag, 42, ny + 40);
        phCtx.fillStyle = '#f5efe6';
        phCtx.font = 'bold 22px "IBM Plex Mono", monospace';
        phCtx.fillText(nc.line, 42, ny + 78);
      });

      phoneTex.needsUpdate = true;
    };
    drawPhoneScreen(true);

    const phoneScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.224, 0.425),
      new THREE.MeshBasicMaterial({ map: phoneTex })
    );
    phoneScreen.position.set(0, 0, 0.012);
    phoneCradle.add(phoneScreen);
    phoneDockGroup.add(phoneCradle);
    scene.add(phoneDockGroup);
    registerInteractive('contact', 'Smartphone Dock', 'Contact, Links & Printable CV', phoneDockGroup);

    // 11. Mini Gallery Wall (3 Static Framed Prints reacting naturally to room light)
    const createFramedPrint = (
      mode: 0 | 1 | 2 | 3,
      w: number,
      h: number,
      frameColor: string
    ) => {
      const g = new THREE.Group();
      const f = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.04),
        new THREE.MeshStandardMaterial({ color: frameColor, roughness: 0.6 })
      );
      f.castShadow = true;
      f.receiveShadow = true;
      g.add(f);

      const artTex = createStaticPrintTexture(mode, maxAnisotropy);
      const artMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.78, metalness: 0.02 })
      );
      artMesh.position.z = 0.024;
      artMesh.receiveShadow = true;
      g.add(artMesh);
      return g;
    };

    // Frame A (Back Wall): Vulture Gunship Blueprint -> 3D Vulture Inspector
    const blueprintFrameGroup = createFramedPrint(1, 1.02, 0.72, '#2d241e');
    blueprintFrameGroup.position.set(1.12, 2.88, -2.68);
    scene.add(blueprintFrameGroup);
    registerInteractive('vulture', 'Vulture Blueprint', 'Inspect 3D Vulture & Schematic', blueprintFrameGroup, true);

    // Frame B (Back Wall): BSc First Class Honours Certificate -> Experience & Education
    const degreeFrameGroup = createFramedPrint(3, 0.84, 0.6, '#451a03');
    degreeFrameGroup.position.set(2.38, 2.88, -2.68);
    scene.add(degreeFrameGroup);
    registerInteractive('education', 'Degree Certificate', 'BSc Computer Networks & Modules', degreeFrameGroup, true);

    // Frame C (Left Wall next to Window): Peak District Poster -> About Me
    const peakFrameGroup = createFramedPrint(0, 0.92, 0.66, '#451a03');
    peakFrameGroup.position.set(-4.02, 2.95, 1.65);
    peakFrameGroup.rotation.y = Math.PI / 2;
    scene.add(peakFrameGroup);
    registerInteractive('about', 'Peak District Print', 'Sheffield & About Me', peakFrameGroup, true);

    // --- Floating Warm Dust Motes ---
    const dustCount = 45;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPositions[i * 3] = (Math.random() - 0.5) * 6;
      dustPositions[i * 3 + 1] = 1.2 + Math.random() * 2.8;
      dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 5;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dustMat = new THREE.PointsMaterial({
      color: '#fde68a',
      size: 0.045,
      transparent: true,
      opacity: 0.35,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);

    const clickBounce: { target: THREE.Object3D | null; time: number } = {
      target: null,
      time: -1000,
    };

    // --- Camera Orbit / Zoom / Parallax State ---
    let targetAzimuth = Math.PI / 4;
    let currentAzimuth = Math.PI / 4;
    let targetZoom = 1.0;
    let currentZoom = 1.0;
    let isDragging = false;
    let isPinching = false;
    let dragMoved = false;
    let startX = 0;
    let startY = 0;
    let prevX = 0;
    const pointerNdc = new THREE.Vector2(0, 0);
    let hoveredEntry: InteractiveEntry | null = null;
    let lastClickedEntry: InteractiveEntry | null = null;

    cameraResetRef.current = () => {
      targetAzimuth = Math.PI / 4;
      targetZoom = 1.0;
    };

    const raycaster = new THREE.Raycaster();

    const getInteractiveFromEvent = (e: PointerEvent): InteractiveEntry | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      pointerNdc.set(x, y);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(scene.children, true);
      for (const hit of hits) {
        const entry = hit.object.userData.interactiveEntry as InteractiveEntry | undefined;
        if (entry) {
          return entry;
        }
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (stateRef.current.focusedId || isPinching) return;
      isDragging = true;
      dragMoved = false;
      startX = e.clientX;
      startY = e.clientY;
      prevX = e.clientX;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (stateRef.current.focusedId || isPinching) {
        if (hoveredEntry) {
          hoveredEntry = null;
          callbacksRef.current.onHoverObject(null);
        }
        return;
      }

      if (isDragging) {
        if (!dragMoved && Math.hypot(e.clientX - startX, e.clientY - startY) > 6) {
          dragMoved = true;
        }
        if (dragMoved) {
          const dx = e.clientX - prevX;
          targetAzimuth = THREE.MathUtils.clamp(
            targetAzimuth - dx * 0.005,
            Math.PI / 4 - 0.58,
            Math.PI / 4 + 0.58
          );
        }
        prevX = e.clientX;
      }

      // Skip hover tooltip & hover lift on touch pointers so tooltips don't stick after tapping
      if (e.pointerType === 'touch') {
        return;
      }

      if (e.target !== renderer.domElement && !isDragging) {
        if (hoveredEntry) {
          hoveredEntry = null;
          callbacksRef.current.onHoverObject(null);
        }
        return;
      }

      const hit = getInteractiveFromEvent(e);
      if (hit) {
        hoveredEntry = hit;
        renderer.domElement.style.cursor = 'pointer';
        callbacksRef.current.onHoverObject({
          id: hit.id,
          label: hit.label,
          hint: hit.hint,
          screenX: e.clientX,
          screenY: e.clientY,
        });
      } else {
        hoveredEntry = null;
        renderer.domElement.style.cursor = isDragging ? 'grabbing' : 'grab';
        callbacksRef.current.onHoverObject(null);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      if (!dragMoved && !isPinching && !stateRef.current.focusedId) {
        const hit =
          getInteractiveFromEvent(e) ??
          (e.pointerType !== 'touch' ? hoveredEntry : null);
        if (hit) {
          lastClickedEntry = hit;
          if (clickBounce.target) clickBounce.target.scale.set(1, 1, 1);
          clickBounce.target = hit.group;
          clickBounce.time = performance.now();
          callbacksRef.current.onSelectObject(hit.id);
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      targetZoom = THREE.MathUtils.clamp(targetZoom - e.deltaY * 0.001, 0.65, 1.85);
    };

    let pinchStartDist = 0;
    let pinchStartZoom = 1;
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length >= 2) {
        isPinching = true;
        isDragging = false;
        dragMoved = true;
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        pinchStartDist = Math.hypot(dx, dy);
        pinchStartZoom = targetZoom;
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length >= 2 && pinchStartDist > 0) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        targetZoom = THREE.MathUtils.clamp(pinchStartZoom * (dist / pinchStartDist), 0.65, 1.85);
      }
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length === 0) {
        isPinching = false;
        pinchStartDist = 0;
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
    renderer.domElement.addEventListener('touchstart', onTouchStart, { passive: true });
    renderer.domElement.addEventListener('touchmove', onTouchMove, { passive: true });
    renderer.domElement.addEventListener('touchend', onTouchEnd, { passive: true });
    renderer.domElement.addEventListener('touchcancel', onTouchEnd, { passive: true });

    const defaultLook = new THREE.Vector3(0, aspect < 1 ? 1.52 : 1.35, 0);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      const asp = w / h;
      defaultLook.y = asp < 1 ? 1.52 : 1.35;
      camera.fov = getFovForAspect(asp);
      camera.aspect = asp;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // --- Animation Loop ---
    const clock = new THREE.Clock();
    let rafId = 0;
    let lastMonitorDraw = -1;
    const desiredLook = defaultLook.clone();
    let currentFocusZoom = 0;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lerpFactor = prefersReducedMotion ? 1 : 0.08;
    const zoomLerp = prefersReducedMotion ? 1 : 0.1;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const rawT = clock.getElapsedTime();
      const t = prefersReducedMotion ? 0 : rawT;
      const {
        lampOn: isLamp,
        isNight: night,
        plantWaterCount,
        focusedId: activeFocus,
      } = stateRef.current;

      // Gently perk up leaves when watered
      const targetPlantScale = 1 + Math.min(plantWaterCount, 3) * 0.045;
      const nextLeafScale = THREE.MathUtils.lerp(leavesGroup.scale.x, targetPlantScale, lerpFactor);
      leavesGroup.scale.setScalar(nextLeafScale);

      // Redraw 3D monitor screens (~5 fps, or 1 fps under reduced motion)
      const redrawInterval = prefersReducedMotion ? 1.0 : 0.2;
      if (rawT - lastMonitorDraw > redrawInterval) {
        lastMonitorDraw = rawT;
        mainMonitor.draw(t);
        termMonitor.draw(t);
        drawPhoneScreen();
      }

      // Smooth camera orbit + zoom + modal focus
      if (!activeFocus) {
        lastClickedEntry = null;
      }
      const focusEntry = activeFocus
        ? lastClickedEntry && lastClickedEntry.id === activeFocus
          ? lastClickedEntry
          : interactives.find((item) => item.id === activeFocus) ?? null
        : null;
      if (focusEntry) {
        desiredLook.lerpVectors(defaultLook, focusEntry.group.position, 0.45);
        desiredLook.y = THREE.MathUtils.lerp(defaultLook.y, focusEntry.group.position.y + 0.35, 0.45);
      } else {
        desiredLook.copy(defaultLook);
      }
      lookTarget.lerp(desiredLook, lerpFactor);
      const targetFocusZoom = focusEntry ? 0.18 : 0;
      currentFocusZoom += (targetFocusZoom - currentFocusZoom) * lerpFactor;

      currentAzimuth += (targetAzimuth - currentAzimuth) * lerpFactor;
      currentZoom += (targetZoom - currentZoom) * zoomLerp;
      const radius = 14.14;
      camera.position.set(
        Math.sin(currentAzimuth) * radius,
        8.8,
        Math.cos(currentAzimuth) * radius
      );
      camera.zoom = currentZoom + currentFocusZoom;
      camera.updateProjectionMatrix();
      camera.lookAt(lookTarget);

      // Lighting mood transitions
      const targetLampIntensity = isLamp ? 3.8 : 0.0;
      lampPointLight.intensity += (targetLampIntensity - lampPointLight.intensity) * 0.12;
      bulbMat.color.set(isLamp ? '#fde68a' : '#475569');

      const targetAmbient = night ? 0.52 : 0.95;
      const targetSun = night ? 0.55 : 1.25;
      ambientLight.intensity += (targetAmbient - ambientLight.intensity) * 0.08;
      sunLight.intensity += (targetSun - sunLight.intensity) * 0.08;
      bgColor.lerp(night ? nightBgColor : dayBgColor, 0.08);
      windowPaneMat.color.set(night ? '#1e2b4d' : '#7dd3fc');
      celestialMat.color.set(night ? '#fde68a' : '#fef08a');
      windowStars.forEach(({ mesh, phase }) => {
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = night ? 0.55 + Math.sin(t * 2.1 + phase) * 0.35 : 0;
      });

      // Coffee steam animation
      steamParticles.forEach((p, idx) => {
        const cycle = (t * 0.65 + idx * 0.25) % 1;
        p.position.y = 0.28 + cycle * 0.42;
        p.position.x = Math.sin(t * 2 + idx) * 0.03;
        const mat = p.material as THREE.MeshBasicMaterial;
        mat.opacity = (1 - cycle) * 0.38;
        p.scale.setScalar(0.7 + cycle * 0.8);
      });

      // Subtle hover lift (desk props) or subtle scale nudge (wall-mounted frames)
      interactives.forEach((entry) => {
        if (entry.isWallMounted) {
          if (clickBounce.target !== entry.group) {
            const targetScale = entry === hoveredEntry ? 1.035 : 1.0;
            const nextS = THREE.MathUtils.lerp(entry.group.scale.x, targetScale, 0.18);
            entry.group.scale.setScalar(nextS);
          }
        } else {
          const targetY = entry === hoveredEntry ? entry.baseY + 0.06 : entry.baseY;
          entry.group.position.y += (targetY - entry.group.position.y) * 0.18;
        }
      });

      // Smoothly update click-bounce impulses
      const nowMs = performance.now();
      const bounceAge = (nowMs - clickBounce.time) / 450;
      if (bounceAge >= 0 && bounceAge < 1 && clickBounce.target) {
        const s = 1 + Math.sin(bounceAge * Math.PI) * 0.18;
        const squash = 1 - Math.sin(bounceAge * Math.PI) * 0.12;
        clickBounce.target.scale.set(s, squash, s);
      } else if (clickBounce.target) {
        clickBounce.target.scale.set(1, 1, 1);
        clickBounce.target = null;
      }

      // Drift dust motes gently
      dustPoints.rotation.y = t * 0.03;
      dustPoints.position.y = Math.sin(t * 0.5) * 0.08;
      dustMat.opacity = isLamp ? 0.35 : 0.14;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('touchstart', onTouchStart);
      renderer.domElement.removeEventListener('touchmove', onTouchMove);
      renderer.domElement.removeEventListener('touchend', onTouchEnd);
      renderer.domElement.removeEventListener('touchcancel', onTouchEnd);
      window.removeEventListener('resize', onResize);
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Line) {
          obj.geometry.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if ('map' in m && m.map) m.map.dispose();
            m.dispose();
          });
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={containerRef} className="w-full h-full select-none touch-none" />;
};
