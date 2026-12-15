import * as THREE from 'three';

interface LoftSection {
  z: number;
  yBot: number;
  yTop: number;
  hw: number;
  hwTop?: number;
  c: number;
  cTop?: number;
}

/**
 * Builds a faceted, chamfered hull by lofting cross-sections along Z
 * (sections listed nose -> tail, i.e. descending Z). Supports independent
 * upper sill width (`hwTop`) and upper chamfer (`cTop`) for flat armoured cheeks.
 */
function createLoftGeometry(sections: LoftSection[]): THREE.BufferGeometry {
  const rings = sections.map(({ z, yBot, yTop, hw, hwTop, c, cTop }) => {
    const hSpan = Math.max(0.001, yTop - yBot);
    const wTop = hwTop ?? hw;
    const ccBot = Math.min(c, hw * 0.9, hSpan * 0.45);
    const ccTop = Math.min(cTop ?? c, wTop * 0.9, hSpan * 0.45);
    return [
      new THREE.Vector3(-hw + ccBot, yBot, z),
      new THREE.Vector3(hw - ccBot, yBot, z),
      new THREE.Vector3(hw, yBot + ccBot, z),
      new THREE.Vector3(wTop, yTop - ccTop, z),
      new THREE.Vector3(wTop - ccTop, yTop, z),
      new THREE.Vector3(-wTop + ccTop, yTop, z),
      new THREE.Vector3(-wTop, yTop - ccTop, z),
      new THREE.Vector3(-hw, yBot + ccBot, z),
    ];
  });

  const pos: number[] = [];
  const tri = (a: THREE.Vector3, b: THREE.Vector3, d: THREE.Vector3) => {
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z, d.x, d.y, d.z);
  };

  for (let i = 0; i < rings.length - 1; i++) {
    const r0 = rings[i];
    const r1 = rings[i + 1];
    for (let j = 0; j < 8; j++) {
      const k = (j + 1) % 8;
      tri(r0[j], r1[k], r0[k]);
      tri(r0[j], r1[j], r1[k]);
    }
  }

  const cap = (ring: THREE.Vector3[], facingForward: boolean) => {
    const center = ring
      .reduce((acc, p) => acc.add(p), new THREE.Vector3())
      .multiplyScalar(1 / ring.length);
    for (let j = 0; j < 8; j++) {
      const k = (j + 1) % 8;
      if (facingForward) tri(center, ring[j], ring[k]);
      else tri(center, ring[k], ring[j]);
    }
  };
  cap(rings[0], true);
  cap(rings[rings.length - 1], false);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

interface WingStation {
  x: number;
  y: number;
  zLE: number;
  zTE: number;
  ht: number;
  nx: number;
  ny: number;
}

/**
 * Builds a bevelled-leading-edge armoured wing panel between two span stations
 * with guaranteed outward-pointing normals for both port (-X) and starboard (+X).
 */
function createWingPanelGeometry(a: WingStation, b: WingStation): THREE.BufferGeometry {
  const left = a.x <= b.x ? a : b;
  const right = a.x <= b.x ? b : a;

  const buildRing = (st: WingStation) => {
    const bevel = Math.min(0.011, (st.zLE - st.zTE) * 0.14);
    return [
      new THREE.Vector3(st.x, st.y, st.zLE),
      new THREE.Vector3(st.x + st.nx * st.ht, st.y + st.ny * st.ht, st.zLE - bevel),
      new THREE.Vector3(st.x + st.nx * st.ht * 0.72, st.y + st.ny * st.ht * 0.72, st.zTE),
      new THREE.Vector3(st.x - st.nx * st.ht * 0.72, st.y - st.ny * st.ht * 0.72, st.zTE),
      new THREE.Vector3(st.x - st.nx * st.ht, st.y - st.ny * st.ht, st.zLE - bevel),
    ];
  };

  const rL = buildRing(left);
  const rR = buildRing(right);
  const n = rL.length;

  const pos: number[] = [];
  const tri = (p0: THREE.Vector3, p1: THREE.Vector3, p2: THREE.Vector3) => {
    pos.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
  };

  for (let j = 0; j < n; j++) {
    const k = (j + 1) % n;
    tri(rL[j], rR[j], rR[k]);
    tri(rL[j], rR[k], rL[k]);
  }

  const capSpan = (ring: THREE.Vector3[], facingPlusX: boolean) => {
    const center = ring
      .reduce((acc, p) => acc.add(p), new THREE.Vector3())
      .multiplyScalar(1 / n);
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      if (facingPlusX) tri(center, ring[k], ring[j]);
      else tri(center, ring[j], ring[k]);
    }
  };
  capSpan(rL, false);
  capSpan(rR, true);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

function createAnnularArcGeometry(
  rIn: number,
  rOut: number,
  startAngle: number,
  endAngle: number,
  depth: number,
  segments = 28
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, rOut, startAngle, endAngle, false);
  shape.absarc(0, 0, rIn, endAngle, startAngle, true);
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: segments,
  });
}

function createFullRingGeometry(
  rIn: number,
  rOut: number,
  depth: number,
  segments = 40
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, rOut, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, rIn, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: segments,
  });
}

function createConformalNoseStripeGeometry(s: number): THREE.BufferGeometry {
  const sampleHull = (z: number) => {
    if (z >= 0.298) {
      const u = Math.min(1, Math.max(0, (0.318 - z) / (0.318 - 0.298)));
      return {
        hw: 0.043 + u * 0.003,
        hwTop: 0.037 + u * 0.003,
        yTop: 0.031,
        yBot: -0.04 - u * 0.02,
        cc: 0.011 + u * 0.001,
      };
    }
    const t = Math.min(1, Math.max(0, (0.298 - z) / (0.298 - 0.236)));
    return {
      hw: 0.046 + t * 0.003,
      hwTop: 0.04 + t * 0.003,
      yTop: 0.031 + t * 0.001,
      yBot: -0.06,
      cc: 0.012 + t * 0.001,
    };
  };

  // 3 conformal stations: crisp top sill -> lower chine -> bottom chamfer
  const halfW = 0.0072;
  const rows: {
    zMid: number;
    vUv: number;
    pt: (z: number) => THREE.Vector3;
  }[] = [
    {
      zMid: 0.301,
      vUv: 1.0,
      pt: (z) => {
        const h = sampleHull(z);
        return new THREE.Vector3(s * (h.hwTop + 0.0009), h.yTop - 0.0018, z);
      },
    },
    {
      zMid: 0.265,
      vUv: 0.18,
      pt: (z) => {
        const h = sampleHull(z);
        return new THREE.Vector3(s * (h.hw + 0.0009), h.yBot + h.cc, z);
      },
    },
    {
      zMid: 0.258,
      vUv: 0.0,
      pt: (z) => {
        const h = sampleHull(z);
        return new THREE.Vector3(
          s * (h.hw - h.cc * 0.78 + 0.0007),
          h.yBot + h.cc * 0.22 - 0.0005,
          z
        );
      },
    },
  ];

  const pos: number[] = [];
  const uvs: number[] = [];
  const pushVert = (v: THREE.Vector3, u: number, vv: number) => {
    pos.push(v.x, v.y, v.z);
    uvs.push(u, vv);
  };

  for (let i = 0; i < rows.length - 1; i++) {
    const r0 = rows[i];
    const r1 = rows[i + 1];
    const f0 = r0.pt(r0.zMid + halfW);
    const b0 = r0.pt(r0.zMid - halfW);
    const f1 = r1.pt(r1.zMid + halfW);
    const b1 = r1.pt(r1.zMid - halfW);

    if (s > 0) {
      pushVert(f0, 1, r0.vUv);
      pushVert(f1, 1, r1.vUv);
      pushVert(b0, 0, r0.vUv);

      pushVert(b0, 0, r0.vUv);
      pushVert(f1, 1, r1.vUv);
      pushVert(b1, 0, r1.vUv);
    } else {
      pushVert(f0, 1, r0.vUv);
      pushVert(b0, 0, r0.vUv);
      pushVert(f1, 1, r1.vUv);

      pushVert(b0, 0, r0.vUv);
      pushVert(b1, 0, r1.vUv);
      pushVert(f1, 1, r1.vUv);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

function createConformalCheekDecalGeometry(
  s: number,
  secFront: { z: number; yBot: number; yTop: number; hw: number; hwTop: number; c: number },
  secBack: { z: number; yBot: number; yTop: number; hw: number; hwTop: number; c: number },
  zFront: number,
  zBack: number,
  bandHeight = 0.0095
): THREE.BufferGeometry {
  const sampleAt = (z: number) => {
    const u = (secFront.z - z) / (secFront.z - secBack.z);
    const hw = secFront.hw + u * (secBack.hw - secFront.hw);
    const hwTop = secFront.hwTop + u * (secBack.hwTop - secFront.hwTop);
    const yTop = secFront.yTop + u * (secBack.yTop - secFront.yTop);
    const yBot = secFront.yBot + u * (secBack.yBot - secFront.yBot);
    const cc = secFront.c + u * (secBack.c - secFront.c);

    // Exact linear interpolation along the flat armoured side cheek wall
    const wallTopY = yTop - 0.0018;
    const wallBotY = yBot + cc;
    const xAtY = (y: number) => {
      const f = (y - wallBotY) / Math.max(0.001, wallTopY - wallBotY);
      return hw + f * (hwTop - hw);
    };

    const topY = yTop - 0.0024;
    const botY = topY - bandHeight;
    return {
      top: new THREE.Vector3(s * (xAtY(topY) + 0.0022), topY, z),
      bot: new THREE.Vector3(s * (xAtY(botY) + 0.0022), botY, z),
    };
  };

  const front = sampleAt(zFront);
  const back = sampleAt(zBack);

  const left = s < 0 ? back : front;
  const right = s < 0 ? front : back;

  const pos = [
    left.top.x, left.top.y, left.top.z,
    left.bot.x, left.bot.y, left.bot.z,
    right.top.x, right.top.y, right.top.z,

    right.top.x, right.top.y, right.top.z,
    left.bot.x, left.bot.y, left.bot.z,
    right.bot.x, right.bot.y, right.bot.z,
  ];

  const uvs = [
    0, 1,
    0, 0,
    1, 1,

    1, 1,
    0, 0,
    1, 0,
  ];

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

function createAquilaReliefGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  // Iconic twin-winged Imperial Aquila silhouette (symmetric in X, +Y up)
  shape.moveTo(0, 0.0018); // central V-notch between eagle heads
  shape.lineTo(0.0028, 0.0044); // right eagle head peak
  shape.lineTo(0.0042, 0.0022); // right neck
  shape.lineTo(0.0185, 0.0046); // swept right outer wingtip
  shape.lineTo(0.0162, 0.0018); // primary feather 1
  shape.lineTo(0.0172, 0.0015);
  shape.lineTo(0.0132, -0.001); // primary feather 2
  shape.lineTo(0.014, -0.0013);
  shape.lineTo(0.0095, -0.0032); // primary feather 3
  shape.lineTo(0.0042, -0.0024); // inner wing root
  shape.lineTo(0.0024, -0.005); // right tail corner
  shape.lineTo(-0.0024, -0.005); // left tail corner
  shape.lineTo(-0.0042, -0.0024);
  shape.lineTo(-0.0095, -0.0032);
  shape.lineTo(-0.014, -0.0013);
  shape.lineTo(-0.0132, -0.001);
  shape.lineTo(-0.0172, 0.0015);
  shape.lineTo(-0.0162, 0.0018);
  shape.lineTo(-0.0185, 0.0046); // swept left outer wingtip
  shape.lineTo(-0.0042, 0.0022);
  shape.lineTo(-0.0028, 0.0044); // left eagle head peak
  shape.closePath();

  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.0018,
    bevelEnabled: false,
  });
}

/**
 * Builds a pure flat-panelled Apache/Vulture tandem armoured canopy:
 * planar slate-charcoal frame facets with recessed flat glossy glass panes
 * (zero octagonal bevels, zero protruding frame sticks).
 */
function createFlatPanelCanopyMeshes(
  frameMat: THREE.Material,
  glassMat: THREE.Material,
  edgeMat: THREE.LineBasicMaterial
): THREE.Group {
  const canopyGroup = new THREE.Group();
  const framePos: number[] = [];
  const glassPos: number[] = [];

  const emitTri = (arr: number[], a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
    arr.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  };

  // Vertices listed CCW when viewed from outside
  const addFlatPanel = (verts: THREE.Vector3[], withGlass: boolean, insetScale = 0.8) => {
    for (let i = 1; i < verts.length - 1; i++) {
      emitTri(framePos, verts[0], verts[i], verts[i + 1]);
    }
    if (!withGlass) return;

    const e1 = new THREE.Vector3().subVectors(verts[1], verts[0]);
    const e2 = new THREE.Vector3().subVectors(verts[2], verts[0]);
    const normal = new THREE.Vector3().crossVectors(e1, e2).normalize();
    const centroid = verts
      .reduce((acc, v) => acc.add(v), new THREE.Vector3())
      .multiplyScalar(1 / verts.length);

    const gVerts = verts.map((v) =>
      new THREE.Vector3()
        .subVectors(v, centroid)
        .multiplyScalar(insetScale)
        .add(centroid)
        .addScaledVector(normal, 0.0009)
    );
    for (let i = 1; i < gVerts.length - 1; i++) {
      emitTri(glassPos, gVerts[0], gVerts[i], gVerts[i + 1]);
    }
  };

  const addMirroredSidePanel = (
    posXVerts: [number, number, number][],
    withGlass: boolean,
    insetScale = 0.8
  ) => {
    const rightVerts = posXVerts.map(([x, y, z]) => new THREE.Vector3(x, y, z));
    addFlatPanel(rightVerts, withGlass, insetScale);

    // Mirror X and reverse winding for exact outward normal on port (-X) side
    const leftVerts = posXVerts
      .map(([x, y, z]) => new THREE.Vector3(-x, y, z))
      .reverse();
    addFlatPanel(leftVerts, withGlass, insetScale);
  };

  // --- 1. FRONT GUNNER COCKPIT (pure planar windscreen, corner triangles, 2 side panes, flat roof) ---
  const gFrontL = new THREE.Vector3(-0.02, 0.03, 0.32);
  const gFrontR = new THREE.Vector3(0.02, 0.03, 0.32);
  const gRoofFL = new THREE.Vector3(-0.022, 0.078, 0.278);
  const gRoofFR = new THREE.Vector3(0.022, 0.078, 0.278);
  const gRoofRL = new THREE.Vector3(-0.023, 0.086, 0.234);
  const gRoofRR = new THREE.Vector3(0.023, 0.086, 0.234);

  // Center flat sloped windscreen
  addFlatPanel([gFrontL, gFrontR, gRoofFR, gRoofFL], true, 0.82);
  // Flat roof hatch
  addFlatPanel([gRoofFL, gRoofFR, gRoofRR, gRoofRL], true, 0.8);

  // Corner windscreen triangle (3 points = guaranteed 100% planar!)
  addMirroredSidePanel(
    [
      [0.02, 0.03, 0.32],
      [0.0398, 0.0302, 0.294],
      [0.022, 0.078, 0.278],
    ],
    true,
    0.78
  );
  // Forward side flat window
  addMirroredSidePanel(
    [
      [0.0398, 0.0302, 0.294],
      [0.0415, 0.0308, 0.262],
      [0.0225, 0.082, 0.256],
      [0.022, 0.078, 0.278],
    ],
    true,
    0.8
  );
  // Rear side flat window
  addMirroredSidePanel(
    [
      [0.0415, 0.0308, 0.262],
      [0.043, 0.0312, 0.234],
      [0.023, 0.086, 0.234],
      [0.0225, 0.082, 0.256],
    ],
    true,
    0.8
  );
  // Small solid triangular cheek-step gusset between z=0.234 gunner sill and z=0.230 pilot sill
  addMirroredSidePanel(
    [
      [0.043, 0.0312, 0.234],
      [0.044, 0.0562, 0.23],
      [0.023, 0.086, 0.234],
    ],
    false
  );

  // --- 2. REAR PILOT COCKPIT (planar step windscreen, corner triangles, 2 side panes, flat roof) ---
  const pRoofFL = new THREE.Vector3(-0.024, 0.116, 0.205);
  const pRoofFR = new THREE.Vector3(0.024, 0.116, 0.205);
  const pRoofRL = new THREE.Vector3(-0.024, 0.124, 0.155);
  const pRoofRR = new THREE.Vector3(0.024, 0.124, 0.155);

  // Pilot center flat step-windscreen
  addFlatPanel([gRoofRL, gRoofRR, pRoofFR, pRoofFL], true, 0.8);
  // Pilot flat roof hatch
  addFlatPanel([pRoofFL, pRoofFR, pRoofRR, pRoofRL], true, 0.8);

  // Pilot corner windscreen triangle
  addMirroredSidePanel(
    [
      [0.023, 0.086, 0.234],
      [0.044, 0.0562, 0.23],
      [0.024, 0.116, 0.205],
    ],
    true,
    0.76
  );
  // Pilot forward side flat window
  addMirroredSidePanel(
    [
      [0.044, 0.0562, 0.23],
      [0.0452, 0.059, 0.188],
      [0.024, 0.12, 0.18],
      [0.024, 0.116, 0.205],
    ],
    true,
    0.8
  );
  // Pilot rear side flat window
  addMirroredSidePanel(
    [
      [0.0452, 0.059, 0.188],
      [0.046, 0.0622, 0.155],
      [0.024, 0.124, 0.155],
      [0.024, 0.12, 0.18],
    ],
    true,
    0.8
  );

  // Solid rear armoured bulkhead sealing the back of the pilot canopy
  addFlatPanel(
    [
      new THREE.Vector3(0.046, 0.063, 0.155),
      new THREE.Vector3(-0.046, 0.063, 0.155),
      pRoofRL,
      pRoofRR,
    ],
    false
  );

  const frameGeo = new THREE.BufferGeometry();
  frameGeo.setAttribute('position', new THREE.Float32BufferAttribute(framePos, 3));
  frameGeo.computeVertexNormals();
  const frameMesh = new THREE.Mesh(frameGeo, frameMat);
  frameMesh.castShadow = true;
  const frameEdges = new THREE.LineSegments(new THREE.EdgesGeometry(frameGeo, 8), edgeMat);
  frameEdges.raycast = () => {};
  frameMesh.add(frameEdges);
  canopyGroup.add(frameMesh);

  const glassGeo = new THREE.BufferGeometry();
  glassGeo.setAttribute('position', new THREE.Float32BufferAttribute(glassPos, 3));
  glassGeo.computeVertexNormals();
  const glassMesh = new THREE.Mesh(glassGeo, glassMat);
  canopyGroup.add(glassMesh);

  return canopyGroup;
}

function createNavyStencilTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 128);
  ctx.fillStyle = '#16181b';
  ctx.font = 'bold 88px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N A V Y', 256, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

function createFinSquadronTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 384;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 384);
  ctx.fillStyle = '#d8d6cf';
  ctx.font = 'bold 68px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('A', 64, 72);

  // Stylised Imperial skull & crossbones emblem
  ctx.strokeStyle = '#d8d6cf';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(32, 168);
  ctx.lineTo(96, 220);
  ctx.moveTo(96, 168);
  ctx.lineTo(32, 220);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(64, 186, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(52, 200, 24, 14);

  ctx.fillStyle = '#18191b';
  ctx.fillRect(54, 182, 8, 8);
  ctx.fillRect(66, 182, 8, 8);

  ctx.fillStyle = '#d8d6cf';
  ctx.fillText('E', 64, 304);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

function createHazardStripeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 1024;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#121316';
  ctx.fillRect(0, 0, 256, 1024);

  // Crisp high-resolution diagonal hazard chevrons framed by solid black borders
  ctx.fillStyle = '#e0a822';
  for (let y = -160; y < 1120; y += 140) {
    ctx.beginPath();
    ctx.moveTo(26, y);
    ctx.lineTo(230, y + 92);
    ctx.lineTo(230, y + 156);
    ctx.lineTo(26, y + 64);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

function createCopperShroudTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  // Weathered copper-bronze base with subtle muzzle heat darkening at top edge
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#593b28');
  grad.addColorStop(0.35, '#8f5b39');
  grad.addColorStop(1, '#7c4e31');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  // Two circumferential rows of dark oval Punisher cooling slots
  ctx.fillStyle = '#121110';
  const cols = 8;
  for (let i = 0; i < cols; i++) {
    const cx = ((i + 0.5) / cols) * 256;
    ctx.beginPath();
    ctx.ellipse(cx, 38, 9, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(cx, 88, 9, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function createCallsignTexture(label: string, widthPx = 640): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = widthPx;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, widthPx, 128);

  // Authentic forward-slanted US / Imperial Navy fighter canopy rail stencil lettering
  ctx.save();
  ctx.translate(widthPx / 2, 66);
  ctx.transform(1, 0, -0.2, 1, 0, 0);
  ctx.font =
    '700 48px "Bahnschrift Condensed", "Arial Narrow", "Franklin Gothic Medium", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(182, 188, 194, 0.35)';
  ctx.strokeText(label, 0, 0);

  ctx.fillStyle = '#121417';
  ctx.fillText(label, 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

function createWingWeatheringTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  // Subtle smoky vent streaks trailing aft + tiny yellow maintenance stencils
  for (let i = 0; i < 5; i++) {
    const x = 36 + i * 44;
    const g = ctx.createLinearGradient(x, 24, x, 150);
    g.addColorStop(0, 'rgba(28, 27, 26, 0.42)');
    g.addColorStop(1, 'rgba(28, 27, 26, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 10, 24, 20, 126);
  }

  ctx.fillStyle = 'rgba(217, 164, 38, 0.85)';
  ctx.fillRect(44, 175, 16, 6);
  ctx.fillRect(148, 192, 16, 6);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds Jack's Imperial Navy Vulture Gunship in 1:1 model space
 * (+Z = nose +0.385, -Z = tail -0.495, +Y = up +0.210, ground skids = -0.070).
 */
export function createVultureModel(): THREE.Group {
  const gunship = new THREE.Group();

  // --- Materials: Jack's weathered Imperial Navy grey paint scheme ---
  const vHullMat = new THREE.MeshStandardMaterial({
    color: '#949aa0',
    roughness: 0.72,
    metalness: 0.14,
    flatShading: true,
  });
  const vSlateMat = new THREE.MeshStandardMaterial({
    color: '#7d8389',
    roughness: 0.72,
    metalness: 0.16,
    flatShading: true,
  });
  const vLightTrimMat = new THREE.MeshStandardMaterial({
    color: '#b8bdc2',
    roughness: 0.58,
    metalness: 0.22,
    flatShading: true,
  });
  const vWarheadMat = new THREE.MeshStandardMaterial({
    color: '#cfd4d8',
    roughness: 0.52,
    metalness: 0.15,
  });
  const vDarkMat = new THREE.MeshStandardMaterial({
    color: '#2c2f33',
    roughness: 0.52,
    metalness: 0.55,
  });
  const vGunMat = new THREE.MeshStandardMaterial({
    color: '#3e3b38',
    roughness: 0.38,
    metalness: 0.68,
  });
  const vDoubleGunMat = new THREE.MeshStandardMaterial({
    color: '#3e3b38',
    roughness: 0.38,
    metalness: 0.68,
    side: THREE.DoubleSide,
  });
  const vCopperMat = new THREE.MeshStandardMaterial({
    color: '#8a5838',
    roughness: 0.44,
    metalness: 0.68,
    side: THREE.DoubleSide,
  });
  const vCopperSlottedMat = new THREE.MeshStandardMaterial({
    map: createCopperShroudTexture(),
    roughness: 0.44,
    metalness: 0.66,
    side: THREE.DoubleSide,
  });
  const vExhaustBronzeMat = new THREE.MeshStandardMaterial({
    color: '#6e523b',
    roughness: 0.48,
    metalness: 0.62,
  });
  const vBrassMat = new THREE.MeshStandardMaterial({
    color: '#c99b3b',
    roughness: 0.38,
    metalness: 0.65,
  });
  const vFinMat = new THREE.MeshStandardMaterial({
    color: '#17181a',
    roughness: 0.65,
  });
  const vYellowMat = new THREE.MeshStandardMaterial({
    color: '#d9a426',
    roughness: 0.5,
  });
  const vRedStencilMat = new THREE.MeshStandardMaterial({
    color: '#9e2f28',
    roughness: 0.6,
  });
  const vRubyLensMat = new THREE.MeshStandardMaterial({
    color: '#dc2626',
    emissive: '#450a0a',
    roughness: 0.18,
    metalness: 0.25,
  });
  const vEmeraldLensMat = new THREE.MeshStandardMaterial({
    color: '#22c55e',
    emissive: '#052e16',
    roughness: 0.2,
    metalness: 0.25,
  });
  const vSearchlightMat = new THREE.MeshStandardMaterial({
    color: '#fef3c7',
    emissive: '#423618',
    roughness: 0.16,
    metalness: 0.2,
  });
  const vHoleMat = new THREE.MeshBasicMaterial({ color: '#0d0d0e' });
  const vRocketFaceMat = new THREE.MeshStandardMaterial({
    color: '#636970',
    roughness: 0.45,
    metalness: 0.52,
  });
  const vCanopyFrameMat = new THREE.MeshStandardMaterial({
    color: '#383d42',
    roughness: 0.58,
    metalness: 0.28,
    flatShading: true,
  });
  const vGlassMat = new THREE.MeshStandardMaterial({
    color: '#101820',
    roughness: 0.15,
    metalness: 0.4,
    flatShading: true,
  });

  const vPanelLineMat = new THREE.LineBasicMaterial({
    color: '#4c5257',
    transparent: true,
    opacity: 0.72,
  });
  const vFrameLineMat = new THREE.LineBasicMaterial({ color: '#17191c' });

  const navyDecalMat = new THREE.MeshBasicMaterial({
    map: createNavyStencilTexture(),
    transparent: true,
    depthWrite: false,
  });
  const finDecalMat = new THREE.MeshBasicMaterial({
    map: createFinSquadronTexture(),
    transparent: true,
    depthWrite: false,
  });
  const gunnerCallsignMat = new THREE.MeshBasicMaterial({
    map: createCallsignTexture('Capt. "Moon" Falding', 680),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const pilotCallsignMat = new THREE.MeshBasicMaterial({
    map: createCallsignTexture('LCDR "Medved"', 520),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const wingStreakMat = new THREE.MeshBasicMaterial({
    map: createWingWeatheringTexture(),
    transparent: true,
    depthWrite: false,
  });
  const hazardDecalMat = new THREE.MeshStandardMaterial({
    map: createHazardStripeTexture(),
    roughness: 0.55,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });

  const addPanelLines = (mesh: THREE.Mesh, mat: THREE.LineBasicMaterial, angle = 18) => {
    const lines = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, angle), mat);
    lines.raycast = () => {};
    mesh.add(lines);
  };

  // Shared micro-detail geometries
  const rivetGeo = new THREE.CylinderGeometry(0.0018, 0.0018, 0.002, 6);
  const skidHoleGeo = new THREE.CylinderGeometry(0.0026, 0.0026, 0.0072, 8);

  // =========================================================================
  // 1. FLAT-CHEEKED STEPPED FUSELAGE, SCULPTED PROW AQUILA, OPTICS & CHIN TURRET
  // =========================================================================
  const vHull = new THREE.Mesh(
    createLoftGeometry([
      { z: 0.368, yBot: -0.026, yTop: -0.004, hw: 0.024, hwTop: 0.021, c: 0.005, cTop: 0.0015 },
      { z: 0.348, yBot: -0.036, yTop: 0.017, hw: 0.034, hwTop: 0.029, c: 0.009, cTop: 0.0015 },
      { z: 0.318, yBot: -0.04, yTop: 0.031, hw: 0.043, hwTop: 0.037, c: 0.011, cTop: 0.0015 },
      { z: 0.298, yBot: -0.06, yTop: 0.031, hw: 0.046, hwTop: 0.04, c: 0.012, cTop: 0.0015 },
      { z: 0.236, yBot: -0.06, yTop: 0.031, hw: 0.049, hwTop: 0.043, c: 0.012, cTop: 0.0015 },
      { z: 0.23, yBot: -0.058, yTop: 0.058, hw: 0.05, hwTop: 0.044, c: 0.014, cTop: 0.0015 },
      { z: 0.206, yBot: -0.029, yTop: 0.06, hw: 0.052, hwTop: 0.045, c: 0.014, cTop: 0.0015 },
      { z: 0.155, yBot: -0.029, yTop: 0.06, hw: 0.053, hwTop: 0.046, c: 0.014, cTop: 0.0015 },
      { z: 0.035, yBot: -0.028, yTop: 0.058, hw: 0.051, c: 0.014 },
      { z: -0.055, yBot: -0.021, yTop: 0.055, hw: 0.045, c: 0.012 },
      { z: -0.09, yBot: 0.008, yTop: 0.055, hw: 0.036, c: 0.009 },
    ]),
    vHullMat
  );
  vHull.castShadow = true;
  addPanelLines(vHull, vPanelLineMat);
  gunship.add(vHull);

  // Low-profile armoured nose deck panel + compact military targeter blister
  const noseDeckPlate = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.0022, 0.024), vSlateMat);
  noseDeckPlate.position.set(0, 0.0245, 0.333);
  noseDeckPlate.rotation.x = 0.44;
  addPanelLines(noseDeckPlate, vPanelLineMat);
  gunship.add(noseDeckPlate);

  const noseOpticGroup = new THREE.Group();
  noseOpticGroup.position.set(0, 0.0278, 0.334);
  noseOpticGroup.rotation.x = 0.44;

  const noseOpticBody = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.0055, 0.014), vGunMat);
  addPanelLines(noseOpticBody, vPanelLineMat);
  noseOpticGroup.add(noseOpticBody);

  const mainLensBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0018, 0.002, 0.004, 10),
    vDarkMat
  );
  mainLensBarrel.rotation.x = Math.PI / 2;
  mainLensBarrel.position.set(-0.0022, 0.0004, 0.0078);
  noseOpticGroup.add(mainLensBarrel);

  const mainRubyLens = new THREE.Mesh(new THREE.SphereGeometry(0.0014, 8, 8), vRubyLensMat);
  mainRubyLens.position.set(-0.0022, 0.0004, 0.0096);
  noseOpticGroup.add(mainRubyLens);

  const subEmeraldLens = new THREE.Mesh(
    new THREE.SphereGeometry(0.0011, 8, 8),
    vEmeraldLensMat
  );
  subEmeraldLens.position.set(0.0028, 0.0004, 0.0072);
  noseOpticGroup.add(subEmeraldLens);
  gunship.add(noseOpticGroup);

  // Sculpted extruded twin-winged Imperial Aquila laid flush on the angled prow face
  const prowPitch = -Math.atan2(0.368 - 0.348, 0.017 - -0.004); // exact -0.761 rad normal match
  const aquilaGeo = createAquilaReliefGeometry();
  const aquilaMesh = new THREE.Mesh(aquilaGeo, vLightTrimMat);
  aquilaMesh.position.set(0, 0.0068, 0.3585);
  aquilaMesh.rotation.x = prowPitch;
  addPanelLines(aquilaMesh, vPanelLineMat, 25);
  gunship.add(aquilaMesh);

  // Detailed stepped chin turret with bolt plate, side feed box, cooling jackets & bores
  const chinTurretGroup = new THREE.Group();
  chinTurretGroup.position.set(0, -0.047, 0.332);

  const chinCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0265, 0.0265, 0.007, 18),
    vSlateMat
  );
  chinCollar.position.y = 0.009;
  chinTurretGroup.add(chinCollar);

  const chinDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0245, 0.0235, 0.019, 18),
    vDarkMat
  );
  chinTurretGroup.add(chinDrum);

  const chinBottomHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.016, 0.004, 14),
    vGunMat
  );
  chinBottomHub.position.y = -0.0105;
  chinTurretGroup.add(chinBottomHub);

  for (let b = 0; b < 6; b++) {
    const a = (b / 6) * Math.PI * 2;
    const bolt = new THREE.Mesh(rivetGeo, vLightTrimMat);
    bolt.position.set(Math.cos(a) * 0.0195, -0.01, Math.sin(a) * 0.0195);
    chinTurretGroup.add(bolt);
  }

  const chinMount = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.015, 0.026), vGunMat);
  chinMount.position.set(0, 0, 0.022);
  chinTurretGroup.add(chinMount);

  const chinFeedBox = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.012, 0.018), vDarkMat);
  chinFeedBox.position.set(0.015, 0.001, 0.02);
  chinTurretGroup.add(chinFeedBox);

  [-1, 1].forEach((s) => {
    const jacket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0052, 0.0052, 0.02, 8),
      vDarkMat
    );
    jacket.rotation.x = Math.PI / 2;
    jacket.position.set(s * 0.0065, 0, 0.036);
    chinTurretGroup.add(jacket);

    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0038, 0.0038, 0.022, 8),
      vGunMat
    );
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(s * 0.0065, 0, 0.044);
    chinTurretGroup.add(barrel);

    const muzzle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0048, 0.0048, 0.007, 8),
      vDarkMat
    );
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(s * 0.0065, 0, 0.051);
    chinTurretGroup.add(muzzle);

    const bore = new THREE.Mesh(new THREE.CircleGeometry(0.0028, 8), vHoleMat);
    bore.position.set(s * 0.0065, 0, 0.0548);
    chinTurretGroup.add(bore);
  });
  gunship.add(chinTurretGroup);

  // Ventral ribbed chin air-scoop + twin circular chine ports ahead of nose skid
  const chinScoop = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.006, 0.024), vSlateMat);
  chinScoop.position.set(0, -0.0605, 0.298);
  addPanelLines(chinScoop, vPanelLineMat);
  gunship.add(chinScoop);

  for (let r = 0; r < 4; r++) {
    const vane = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.002, 0.0025), vHoleMat);
    vane.position.set(0, -0.063, 0.306 - r * 0.005);
    gunship.add(vane);
  }

  // Conformal black/yellow hazard chevron band, twin louvre columns, chaff pod & crew stencils
  [-1, 1].forEach((s) => {
    const stripe = new THREE.Mesh(createConformalNoseStripeGeometry(s), hazardDecalMat);
    gunship.add(stripe);

    // Two columns of recessed boarding stirrups / side armour vents (aligned to flat cheek)
    [
      { z: 0.246, yTop: 0.011, xWall: 0.0448, count: 3 },
      { z: 0.194, yTop: 0.028, xWall: 0.0478, count: 3 },
    ].forEach(({ z, yTop, xWall, count }) => {
      for (let lv = 0; lv < count; lv++) {
        const louvre = new THREE.Mesh(new THREE.BoxGeometry(0.0036, 0.0095, 0.017), vSlateMat);
        louvre.position.set(s * (xWall + lv * 0.0012), yTop - lv * 0.015, z);
        louvre.rotation.z = s * 0.08;
        addPanelLines(louvre, vPanelLineMat);
        gunship.add(louvre);
      }
    });

    // Lower cheek flare/sensor blister
    const cheekPod = new THREE.Mesh(new THREE.BoxGeometry(0.0065, 0.012, 0.024), vDarkMat);
    cheekPod.position.set(s * 0.0505, -0.018, 0.188);
    gunship.add(cheekPod);

    // Twin chine port rivets near nose underside
    [0.292, 0.282].forEach((rz) => {
      const port = new THREE.Mesh(rivetGeo, vDarkMat);
      port.rotation.z = Math.PI / 2;
      port.position.set(s * 0.041, -0.052, rz);
      gunship.add(port);
    });

    // Conformal Navy-stencil callsign decals seated cleanly on the flat armoured cheek walls
    const gunnerPlaque = new THREE.Mesh(
      createConformalCheekDecalGeometry(
        s,
        { z: 0.298, yBot: -0.06, yTop: 0.031, hw: 0.046, hwTop: 0.04, c: 0.012 },
        { z: 0.236, yBot: -0.06, yTop: 0.031, hw: 0.049, hwTop: 0.043, c: 0.012 },
        0.288,
        0.238,
        0.0092
      ),
      gunnerCallsignMat
    );
    gunnerPlaque.raycast = () => {};
    gunship.add(gunnerPlaque);

    const pilotPlaque = new THREE.Mesh(
      createConformalCheekDecalGeometry(
        s,
        { z: 0.206, yBot: -0.029, yTop: 0.06, hw: 0.052, hwTop: 0.045, c: 0.014 },
        { z: 0.155, yBot: -0.029, yTop: 0.06, hw: 0.053, hwTop: 0.046, c: 0.014 },
        0.204,
        0.159,
        0.0092
      ),
      pilotCallsignMat
    );
    pilotPlaque.raycast = () => {};
    gunship.add(pilotPlaque);

    // Red rescue arrow bar + yellow data placard + warning triangle on pilot cheek
    const rescueBar = new THREE.Mesh(new THREE.BoxGeometry(0.0014, 0.0022, 0.022), vRedStencilMat);
    rescueBar.position.set(s * 0.0472, 0.044, 0.178);
    rescueBar.rotation.x = 0.1;
    rescueBar.rotation.z = s * 0.09;
    gunship.add(rescueBar);

    const dataPlacard = new THREE.Mesh(new THREE.BoxGeometry(0.0014, 0.0032, 0.01), vYellowMat);
    dataPlacard.position.set(s * 0.047, 0.041, 0.196);
    dataPlacard.rotation.z = s * 0.09;
    gunship.add(dataPlacard);

    const rescueTri = new THREE.Mesh(new THREE.CircleGeometry(0.006, 3), vRedStencilMat);
    rescueTri.position.set(s * 0.048, 0.043, 0.164);
    rescueTri.rotation.y = s * (Math.PI / 2);
    rescueTri.rotation.z = -Math.PI / 2;
    gunship.add(rescueTri);
  });

  // =========================================================================
  // 2. PURE FLAT-PANELLED TANDEM ARMOURED CANOPY (ZERO STICKS, ZERO OCTAGONS)
  // =========================================================================
  const flatCanopy = createFlatPanelCanopyMeshes(vCanopyFrameMat, vGlassMat, vFrameLineMat);
  gunship.add(flatCanopy);

  // =========================================================================
  // 3. FULL 360-DEGREE DUCTED TURBINE INTAKE RING WITH LIGHTENING HOLES & STATORS
  // =========================================================================
  const RING_CY = 0.048;
  const RING_R_IN = 0.084;
  const RING_R_OUT = 0.104;

  const frontRingGeo = createFullRingGeometry(RING_R_IN, RING_R_OUT, 0.023, 40);
  const vIntakeCollar = new THREE.Mesh(frontRingGeo, vHullMat);
  vIntakeCollar.position.set(0, RING_CY, 0.132);
  vIntakeCollar.castShadow = true;
  addPanelLines(vIntakeCollar, vPanelLineMat, 24);
  gunship.add(vIntakeCollar);

  // Recessed circular lightening dimples all around the 360-degree outer collar
  const dimpleGeo = new THREE.CylinderGeometry(0.0036, 0.0036, 0.0025, 10);
  const dimpleCount = 18;
  for (let d = 0; d < dimpleCount; d++) {
    const theta = (d / dimpleCount) * Math.PI * 2;
    if (Math.abs(Math.sin(theta) - 1) < 0.06) continue; // skip directly under top scoop
    const dimple = new THREE.Mesh(dimpleGeo, vDarkMat);
    dimple.position.set(
      Math.cos(theta) * (RING_R_OUT - 0.0002),
      RING_CY + Math.sin(theta) * (RING_R_OUT - 0.0002),
      0.1435
    );
    dimple.rotation.z = theta - Math.PI / 2;
    gunship.add(dimple);
  }

  // Stepped segmented cowling behind the 360-degree collar (open dorsal trough on top)
  const lowerAndShoulderArcs: [number, number][] = [
    [-Math.PI / 2, 1.14],
    [Math.PI - 1.14, (Math.PI * 3) / 2],
  ];
  lowerAndShoulderArcs.forEach(([a0, a1]) => {
    const cowlingGeo = createAnnularArcGeometry(0.081, 0.102, a0, a1, 0.036, 22);
    const cowling = new THREE.Mesh(cowlingGeo, vSlateMat);
    cowling.position.set(0, RING_CY, 0.096);
    cowling.castShadow = true;
    addPanelLines(cowling, vPanelLineMat, 22);
    gunship.add(cowling);
  });

  // Radial bolted armour seam ribs around the cowling
  [-0.85, -0.25, 0.35, 0.88, Math.PI - 0.88, Math.PI - 0.35, Math.PI + 0.25, Math.PI + 0.85].forEach(
    (ang) => {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.022, 0.035), vHullMat);
      rib.position.set(
        Math.cos(ang) * 0.093,
        RING_CY + Math.sin(ang) * 0.093,
        0.114
      );
      rib.rotation.z = ang - Math.PI / 2;
      gunship.add(rib);
    }
  );

  // Angular dorsal intake scoop + recessed radiator grille inside mouth
  const dorsalScoop = new THREE.Mesh(
    createLoftGeometry([
      { z: 0.134, yBot: 0.136, yTop: 0.155, hw: 0.028, c: 0.005 },
      { z: 0.098, yBot: 0.132, yTop: 0.154, hw: 0.026, c: 0.005 },
      { z: 0.08, yBot: 0.124, yTop: 0.138, hw: 0.022, c: 0.004 },
    ]),
    vHullMat
  );
  addPanelLines(dorsalScoop, vPanelLineMat);
  gunship.add(dorsalScoop);

  const scoopMouth = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.012, 0.004), vHoleMat);
  scoopMouth.position.set(0, 0.145, 0.133);
  gunship.add(scoopMouth);

  // Full 360-degree recessed turbine backing disc, 24 pitched fan blades & 6 radial stators
  const fanBacking = new THREE.Mesh(
    new THREE.CircleGeometry(RING_R_IN + 0.002, 36),
    vDarkMat
  );
  fanBacking.position.set(0, RING_CY, 0.136);
  gunship.add(fanBacking);

  const bladeCount = 28;
  for (let i = 0; i < bladeCount; i++) {
    const theta = (i / bladeCount) * Math.PI * 2;
    const pivot = new THREE.Group();
    pivot.position.set(0, RING_CY, 0.141);
    pivot.rotation.z = theta - Math.PI / 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.044, 0.003), vGunMat);
    blade.position.y = 0.062;
    blade.rotation.y = 0.68;
    pivot.add(blade);
    gunship.add(pivot);
  }

  // =========================================================================
  // 4. HIGH-DETAIL TURBOJET ENGINE, GREEBLES, PIPEWORK & 16-PETAL EXHAUST
  // =========================================================================
  const engineGroup = new THREE.Group();
  engineGroup.position.set(0, 0.06, 0.09);
  engineGroup.rotation.x = 0.052;
  gunship.add(engineGroup);

  const engineCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048, 0.046, 0.22, 20),
    vDarkMat
  );
  engineCore.rotation.x = Math.PI / 2;
  engineCore.position.set(0, 0, -0.11);
  engineCore.castShadow = true;
  engineGroup.add(engineCore);

  // Dorsal intercooler radiator block with 7 cooling fins
  const intercooler = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.014, 0.048), vGunMat);
  intercooler.position.set(0, 0.047, -0.028);
  engineGroup.add(intercooler);
  for (let rf = 0; rf < 7; rf++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.0035, 0.003), vFinMat);
    fin.position.set(0, 0.055, -0.008 - rf * 0.0065);
    engineGroup.add(fin);
  }

  // Twin dorsal manifolds, crossover bridges, yellow/black conduits & brass fuel lines
  [-1, 1].forEach((s) => {
    const manifold = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0115, 0.0115, 0.125, 12),
      vGunMat
    );
    manifold.rotation.x = Math.PI / 2;
    manifold.position.set(s * 0.021, 0.043, -0.095);
    engineGroup.add(manifold);

    // Secondary outboard hydraulic accumulator cylinder
    const accum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0065, 0.0065, 0.065, 10),
      vCopperMat
    );
    accum.rotation.x = Math.PI / 2;
    accum.position.set(s * 0.035, 0.036, -0.075);
    engineGroup.add(accum);

    // Yellow/black striped hazard conduit running down top-center
    for (let cb = 0; cb < 8; cb++) {
      const cableSeg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0036, 0.0036, 0.009, 8),
        cb % 2 === 0 ? vYellowMat : vFinMat
      );
      cableSeg.rotation.x = Math.PI / 2;
      cableSeg.position.set(s * 0.0085, 0.053, -0.058 - cb * 0.012);
      engineGroup.add(cableSeg);
    }

    // Upper & lower brass fuel/oil pipes with union collars
    const upperPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0032, 0.0032, 0.21, 8),
      vBrassMat
    );
    upperPipe.rotation.x = Math.PI / 2;
    upperPipe.position.set(s * 0.043, 0.025, -0.12);
    engineGroup.add(upperPipe);

    [-0.05, -0.12, -0.19].forEach((uz) => {
      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0048, 0.0048, 0.006, 8),
        vGunMat
      );
      collar.rotation.x = Math.PI / 2;
      collar.position.set(s * 0.043, 0.025, uz);
      engineGroup.add(collar);
    });
  });

  // Crossover manifold bridges across dorsal engine
  [-0.065, -0.145].forEach((bz) => {
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.007, 0.01), vSlateMat);
    bridge.position.set(0, 0.052, bz);
    engineGroup.add(bridge);
  });

  // Weathered bronze combustion drum + fitted stiffening rings (sized to exact drum radii)
  const combustionDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.047, 0.043, 0.088, 22),
    vExhaustBronzeMat
  );
  combustionDrum.rotation.x = Math.PI / 2;
  combustionDrum.position.set(0, 0, -0.255);
  engineGroup.add(combustionDrum);

  [
    { ez: -0.055, r: 0.0482 },
    { ez: -0.105, r: 0.0478 },
    { ez: -0.155, r: 0.0472 },
    { ez: -0.212, r: 0.0472 },
    { ez: -0.255, r: 0.0454 },
    { ez: -0.296, r: 0.0436 },
  ].forEach(({ ez, r }) => {
    const band = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0028, 6, 24), vGunMat);
    band.position.set(0, 0, ez);
    engineGroup.add(band);
  });

  // Sculpted ventral engine gearbox, structural cradle ribs & bolted rear retention collar
  const ventralSump = new THREE.Mesh(
    createLoftGeometry([
      { z: -0.11, yBot: -0.054, yTop: -0.015, hw: 0.032, c: 0.008 },
      { z: -0.17, yBot: -0.05, yTop: -0.015, hw: 0.03, c: 0.008 },
      { z: -0.222, yBot: -0.047, yTop: -0.015, hw: 0.028, c: 0.007 },
    ]),
    vGunMat
  );
  addPanelLines(ventralSump, vPanelLineMat);
  engineGroup.add(ventralSump);

  [-0.125, -0.158, -0.19].forEach((rz) => {
    const cradleRib = new THREE.Mesh(
      createAnnularArcGeometry(0.045, 0.0525, Math.PI * 0.92, Math.PI * 2.08, 0.008, 16),
      vSlateMat
    );
    cradleRib.position.set(0, 0, rz - 0.004);
    addPanelLines(cradleRib, vPanelLineMat, 24);
    engineGroup.add(cradleRib);
  });

  // Heavy bolted mounting collar & side retention straps around the rear engine (per schematic)
  const rearMountCollar = new THREE.Mesh(
    createLoftGeometry([
      { z: -0.215, yBot: -0.05, yTop: 0.018, hw: 0.05, c: 0.012 },
      { z: -0.236, yBot: -0.05, yTop: 0.018, hw: 0.05, c: 0.012 },
    ]),
    vSlateMat
  );
  addPanelLines(rearMountCollar, vPanelLineMat);
  engineGroup.add(rearMountCollar);

  const rearLowerShroud = new THREE.Mesh(
    createLoftGeometry([
      { z: -0.236, yBot: -0.046, yTop: 0.008, hw: 0.046, c: 0.012 },
      { z: -0.296, yBot: -0.042, yTop: 0.006, hw: 0.043, c: 0.011 },
    ]),
    vDarkMat
  );
  addPanelLines(rearLowerShroud, vPanelLineMat);
  engineGroup.add(rearLowerShroud);

  [-1, 1].forEach((s) => {
    [-0.01, -0.032].forEach((sy) => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.007, 0.062), vSlateMat);
      strap.position.set(s * 0.0455, sy, -0.266);
      strap.rotation.y = s * -0.05;
      addPanelLines(strap, vPanelLineMat);
      engineGroup.add(strap);
    });

    // Flush ventral brass & copper conduits seated solidly from rear hull into rearMountCollar
    const vPipeOuter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0036, 0.0036, 0.096, 8),
      vBrassMat
    );
    vPipeOuter.rotation.x = Math.PI / 2;
    vPipeOuter.position.set(s * 0.033, -0.035, -0.175);
    engineGroup.add(vPipeOuter);

    const vPipeOuterFlange = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0052, 0.0052, 0.005, 8),
      vDarkMat
    );
    vPipeOuterFlange.rotation.x = Math.PI / 2;
    vPipeOuterFlange.position.set(s * 0.033, -0.035, -0.214);
    engineGroup.add(vPipeOuterFlange);

    const vPipeInner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0028, 0.0028, 0.096, 8),
      vCopperMat
    );
    vPipeInner.rotation.x = Math.PI / 2;
    vPipeInner.position.set(s * 0.019, -0.044, -0.175);
    engineGroup.add(vPipeInner);

    const vPipeInnerFlange = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0044, 0.0044, 0.005, 8),
      vDarkMat
    );
    vPipeInnerFlange.rotation.x = Math.PI / 2;
    vPipeInnerFlange.position.set(s * 0.019, -0.044, -0.214);
    engineGroup.add(vPipeInnerFlange);
  });

  // Gap-free tapered 20-flute afterburner nozzle + fitted rear lip + central exhaust spike
  const nozzleCone = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0425, 0.0255, 0.074, 24),
    vExhaustBronzeMat
  );
  nozzleCone.rotation.x = Math.PI / 2;
  nozzleCone.position.set(0, 0, -0.333);
  engineGroup.add(nozzleCone);

  const taperedPetalGeo = createLoftGeometry([
    { z: 0.036, yBot: -0.0016, yTop: 0.0018, hw: 0.0069, c: 0.0008 },
    { z: -0.036, yBot: -0.0014, yTop: 0.0016, hw: 0.0041, c: 0.0006 },
  ]);

  const petalCount = 20;
  for (let p = 0; p < petalCount; p++) {
    const ang = (p / petalCount) * Math.PI * 2;
    const petalPivot = new THREE.Group();
    petalPivot.position.set(0, 0, -0.333);
    petalPivot.rotation.z = ang;

    const petal = new THREE.Mesh(
      taperedPetalGeo,
      p % 2 === 0 ? vGunMat : vExhaustBronzeMat
    );
    petal.position.set(0, 0.0342, 0);
    petal.rotation.x = -0.23;
    petalPivot.add(petal);
    engineGroup.add(petalPivot);
  }

  const nozzleMidRing = new THREE.Mesh(new THREE.TorusGeometry(0.0352, 0.002, 6, 24), vDarkMat);
  nozzleMidRing.position.set(0, 0, -0.333);
  engineGroup.add(nozzleMidRing);

  const nozzleLipRing = new THREE.Mesh(new THREE.TorusGeometry(0.0258, 0.0022, 6, 22), vGunMat);
  nozzleLipRing.position.set(0, 0, -0.369);
  engineGroup.add(nozzleLipRing);

  const nozzleBoreRing = new THREE.Mesh(new THREE.CircleGeometry(0.0238, 20), vHoleMat);
  nozzleBoreRing.rotation.y = Math.PI;
  nozzleBoreRing.position.set(0, 0, -0.3705);
  engineGroup.add(nozzleBoreRing);

  const exhaustSpike = new THREE.Mesh(new THREE.ConeGeometry(0.0125, 0.046, 14), vGunMat);
  exhaustSpike.rotation.x = -Math.PI / 2;
  exhaustSpike.position.set(0, 0, -0.382);
  engineGroup.add(exhaustSpike);

  // Ventral belly grilles & flight-stand socket on the central fuselage waist
  const standSocket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.014, 0.005, 16),
    vDarkMat
  );
  standSocket.position.set(0, -0.029, 0.052);
  gunship.add(standSocket);

  const standSocketHole = new THREE.Mesh(new THREE.CircleGeometry(0.009, 14), vHoleMat);
  standSocketHole.rotation.x = Math.PI / 2;
  standSocketHole.position.set(0, -0.0318, 0.052);
  gunship.add(standSocketHole);

  [0.105, 0.005].forEach((vz) => {
    const bellyGrille = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.005, 0.034), vSlateMat);
    bellyGrille.position.set(0, -0.028, vz);
    addPanelLines(bellyGrille, vPanelLineMat);
    gunship.add(bellyGrille);
  });

  // =========================================================================
  // 5. SEGMENTED TAPERED TAIL BOOMS (NAVY stencil), OUTBOARD STABILISER ARMS & FINS
  // =========================================================================
  const BOOM_X = 0.078;
  const boomSections: LoftSection[] = [
    // Flush against the intake collar (z=+0.133) and merged solidly into the inboard wing (yBot=0.046)
    { z: 0.133, yBot: 0.046, yTop: 0.114, hw: 0.0185, c: 0.0025 },
    { z: -0.044, yBot: 0.048, yTop: 0.126, hw: 0.0175, c: 0.0025 },
    // Smoothly transitions out of the wing upper trailing edge without a jagged step
    { z: -0.056, yBot: 0.058, yTop: 0.127, hw: 0.0172, c: 0.0025 },
    { z: -0.22, yBot: 0.106, yTop: 0.146, hw: 0.015, c: 0.0025 },
    { z: -0.472, yBot: 0.15, yTop: 0.176, hw: 0.012, c: 0.002 },
  ];
  const boomGeo = createLoftGeometry(boomSections);

  [-1, 1].forEach((s) => {
    const boom = new THREE.Mesh(boomGeo, vHullMat);
    boom.position.x = s * BOOM_X;
    boom.castShadow = true;
    addPanelLines(boom, vPanelLineMat);
    gunship.add(boom);

    // Raised bolted inspection plates & panel collars along each boom
    [
      { z: 0.042, y: 0.088, h: 0.042, l: 0.088, w: 0.0183, rx: 0.05 },
      { z: -0.265, y: 0.132, h: 0.024, l: 0.085, w: 0.0152, rx: 0.115 },
      { z: -0.395, y: 0.152, h: 0.019, l: 0.07, w: 0.0135, rx: 0.115 },
    ].forEach(({ z, y, h, l, w, rx }) => {
      const sidePlate = new THREE.Mesh(new THREE.BoxGeometry(0.0025, h, l), vSlateMat);
      sidePlate.position.set(s * (BOOM_X + w), y, z);
      sidePlate.rotation.x = rx;
      addPanelLines(sidePlate, vPanelLineMat);
      gunship.add(sidePlate);
    });

    // Raised dorsal aerial / serial tab ahead of tailplane (seen in desk photo & schematic)
    const dorsalTab = new THREE.Mesh(
      createLoftGeometry([
        { z: -0.362, yBot: 0.158, yTop: 0.176, hw: 0.0035, c: 0.0008 },
        { z: -0.398, yBot: 0.163, yTop: 0.184, hw: 0.0035, c: 0.0008 },
      ]),
      vSlateMat
    );
    dorsalTab.position.x = s * BOOM_X;
    addPanelLines(dorsalTab, vPanelLineMat);
    gunship.add(dorsalTab);

    // Dorsal structural ridge along boom top
    const boomSpine = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.0035, 0.5), vSlateMat);
    boomSpine.position.set(s * BOOM_X, 0.147, -0.18);
    boomSpine.rotation.x = 0.102;
    addPanelLines(boomSpine, vPanelLineMat);
    gunship.add(boomSpine);

    // Aft boom tip exhaust cap
    const boomTipCap = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.016, 0.008), vDarkMat);
    boomTipCap.position.set(s * BOOM_X, 0.163, -0.474);
    gunship.add(boomTipCap);

    // "NAVY" black stencil on outer boom flank
    const navyPlaque = new THREE.Mesh(new THREE.PlaneGeometry(0.115, 0.028), navyDecalMat);
    navyPlaque.position.set(s * (BOOM_X + 0.0174), 0.112, -0.125);
    navyPlaque.rotation.y = s * (Math.PI / 2);
    navyPlaque.rotateZ(s * 0.115);
    navyPlaque.raycast = () => {};
    gunship.add(navyPlaque);
  });

  // Horizontal tailplane spanning BETWEEN the booms + split elevator flap & actuators
  const tailplane = new THREE.Mesh(
    createLoftGeometry([
      { z: -0.382, yBot: 0.144, yTop: 0.154, hw: BOOM_X - 0.01, c: 0.002 },
      { z: -0.424, yBot: 0.15, yTop: 0.16, hw: BOOM_X - 0.01, c: 0.002 },
    ]),
    vHullMat
  );
  addPanelLines(tailplane, vPanelLineMat);
  gunship.add(tailplane);

  [-1, 1].forEach((s) => {
    const elevator = new THREE.Mesh(
      new THREE.BoxGeometry(BOOM_X - 0.016, 0.007, 0.022),
      vSlateMat
    );
    elevator.position.set(s * (BOOM_X * 0.44), 0.157, -0.436);
    addPanelLines(elevator, vPanelLineMat);
    gunship.add(elevator);

    const elevHorn = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.008, 0.016), vDarkMat);
    elevHorn.position.set(s * 0.032, 0.161, -0.422);
    gunship.add(elevHorn);
  });

  // Full-span swept outboard stabiliser booms carrying the canted black/yellow vertical fins
  const FIN_X = 0.144;
  const finShape = new THREE.Shape();
  finShape.moveTo(-0.502, 0.028);
  finShape.lineTo(-0.502, 0.21);
  finShape.lineTo(-0.474, 0.21);
  finShape.lineTo(-0.438, 0.163);
  finShape.lineTo(-0.478, 0.028);
  finShape.closePath();

  const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.007, bevelEnabled: false });
  finGeo.translate(0, 0, -0.0035);
  finGeo.rotateY(-Math.PI / 2);

  [-1, 1].forEach((s) => {
    // Proper swept aerofoil outboard fin-carrier boom extending cleanly out from each main boom
    const outboardStabiliserBoom = new THREE.Mesh(
      createWingPanelGeometry(
        {
          x: s * (BOOM_X + 0.01),
          y: 0.161,
          zLE: -0.415,
          zTE: -0.464,
          ht: 0.0065,
          nx: 0,
          ny: 1,
        },
        {
          x: s * FIN_X,
          y: 0.162,
          zLE: -0.434,
          zTE: -0.476,
          ht: 0.0055,
          nx: 0,
          ny: 1,
        }
      ),
      vHullMat
    );
    outboardStabiliserBoom.castShadow = true;
    addPanelLines(outboardStabiliserBoom, vPanelLineMat);
    gunship.add(outboardStabiliserBoom);

    // Bolted fairing rib & trailing trim strip on each outboard stabiliser boom
    const outTrim = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.003, 0.014), vSlateMat);
    outTrim.position.set(s * (BOOM_X + 0.036), 0.167, -0.456);
    outTrim.rotation.y = s * -0.24;
    addPanelLines(outTrim, vPanelLineMat);
    gunship.add(outTrim);

    const finPivot = new THREE.Group();
    finPivot.position.set(s * FIN_X, 0.162, 0);
    finPivot.rotation.z = s * -0.1;

    const fin = new THREE.Mesh(finGeo, vFinMat);
    fin.position.y = -0.162;
    fin.castShadow = true;
    addPanelLines(fin, vPanelLineMat, 25);
    finPivot.add(fin);

    // Rudder trailing-edge strip + hinge actuator blisters
    const rudderSeam = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.15, 0.002), vDarkMat);
    rudderSeam.position.set(0, 0.119 - 0.162, -0.49);
    finPivot.add(rudderSeam);

    [0.156, 0.078].forEach((hy) => {
      const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.006, 0.012), vGunMat);
      hinge.position.set(0, hy - 0.162, -0.489);
      finPivot.add(hinge);
    });

    // Hazard-yellow top & bottom fin tips
    const topTip = new THREE.Mesh(new THREE.BoxGeometry(0.0085, 0.013, 0.028), vYellowMat);
    topTip.position.set(0, 0.2035 - 0.162, -0.488);
    finPivot.add(topTip);

    const botTip = new THREE.Mesh(new THREE.BoxGeometry(0.0085, 0.013, 0.024), vYellowMat);
    botTip.position.set(0, 0.034 - 0.162, -0.49);
    finPivot.add(botTip);

    // White "A / skull / E" squadron decal on outer fin face
    const finDecal = new THREE.Mesh(new THREE.PlaneGeometry(0.026, 0.11), finDecalMat);
    finDecal.position.set(s * 0.0043, 0.119 - 0.162, -0.483);
    finDecal.rotation.y = s * (Math.PI / 2);
    finDecal.raycast = () => {};
    finPivot.add(finDecal);

    gunship.add(finPivot);
  });

  // =========================================================================
  // 6. DETAILED CRANKED WINGS, THRUSTER VANES, NAV LIGHTS, ORDNANCE &
  //    TRIPLE MISSILE RACKS (3 HELLSTRIKE/HUNTER-KILLER MISSILES PER SIDE)
  // =========================================================================
  const ROOT_X = 0.048;
  const ROOT_Y = 0.052;
  const KINK_X = 0.118;
  const KINK_Y = 0.042;
  const TIP_X = 0.292;
  const TIP_Y = -0.043;

  const inSlope = Math.atan2(ROOT_Y - KINK_Y, KINK_X - ROOT_X);
  const outSlope = Math.atan2(KINK_Y - TIP_Y, TIP_X - KINK_X);

  [-1, 1].forEach((s) => {
    const inWing = new THREE.Mesh(
      createWingPanelGeometry(
        {
          x: s * ROOT_X,
          y: ROOT_Y,
          zLE: 0.133,
          zTE: -0.068,
          ht: 0.011,
          nx: s * Math.sin(inSlope),
          ny: Math.cos(inSlope),
        },
        {
          x: s * KINK_X,
          y: KINK_Y,
          zLE: 0.129,
          zTE: -0.034,
          ht: 0.01,
          nx: s * Math.sin(inSlope),
          ny: Math.cos(inSlope),
        }
      ),
      vHullMat
    );
    inWing.castShadow = true;
    addPanelLines(inWing, vPanelLineMat);
    gunship.add(inWing);

    // Inboard shoulder frame for 3 leading-edge vents + bolted fuel hatches + flap actuator
    const inSpanLen = Math.hypot(KINK_X - ROOT_X, ROOT_Y - KINK_Y);
    const inWingFrame = new THREE.Group();
    inWingFrame.position.set(s * ROOT_X, ROOT_Y, 0);
    inWingFrame.rotation.z = -s * inSlope;
    gunship.add(inWingFrame);

    for (let iv = 0; iv < 3; iv++) {
      const u = 0.016 + iv * 0.021;
      const portRing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0052, 0.0052, 0.003, 12),
        vSlateMat
      );
      portRing.position.set(s * u, 0.0108, 0.116);
      inWingFrame.add(portRing);

      const portCore = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0032, 0.0032, 0.0036, 10),
        vDarkMat
      );
      portCore.position.set(s * u, 0.011, 0.116);
      inWingFrame.add(portCore);
    }

    const inHatch1 = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.0028, 0.052), vSlateMat);
    inHatch1.position.set(s * (inSpanLen * 0.52), 0.0105, 0.058);
    addPanelLines(inHatch1, vPanelLineMat);
    inWingFrame.add(inHatch1);

    const inHatch2 = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.0028, 0.038), vSlateMat);
    inHatch2.position.set(s * (inSpanLen * 0.42), 0.0095, -0.012);
    addPanelLines(inHatch2, vPanelLineMat);
    inWingFrame.add(inHatch2);

    // Kink hinge reinforcement strip
    const kinkRib = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.022, 0.148), vSlateMat);
    kinkRib.position.set(s * KINK_X, KINK_Y, 0.053);
    addPanelLines(kinkRib, vPanelLineMat);
    gunship.add(kinkRib);

    const outWing = new THREE.Mesh(
      createWingPanelGeometry(
        {
          x: s * KINK_X,
          y: KINK_Y,
          zLE: 0.129,
          zTE: -0.034,
          ht: 0.01,
          nx: s * Math.sin(outSlope),
          ny: Math.cos(outSlope),
        },
        {
          x: s * TIP_X,
          y: TIP_Y,
          zLE: 0.116,
          zTE: 0.014,
          ht: 0.008,
          nx: s * Math.sin(outSlope),
          ny: Math.cos(outSlope),
        }
      ),
      vHullMat
    );
    outWing.castShadow = true;
    addPanelLines(outWing, vPanelLineMat);
    gunship.add(outWing);

    // Local frame aligned with the drooped outer wing
    const outSpanLen = Math.hypot(TIP_X - KINK_X, KINK_Y - TIP_Y);
    const outWingFrame = new THREE.Group();
    outWingFrame.position.set(s * KINK_X, KINK_Y, 0);
    outWingFrame.rotation.z = -s * outSlope;
    gunship.add(outWingFrame);

    // 5 circular leading-edge reaction-control vent ports + smoky weathering decal
    for (let vp = 0; vp < 5; vp++) {
      const u = 0.02 + vp * 0.032;
      const zPort = 0.113 - (u / outSpanLen) * 0.01;
      const portRing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0055, 0.0055, 0.003, 12),
        vSlateMat
      );
      portRing.position.set(s * u, 0.0096, zPort);
      outWingFrame.add(portRing);

      const portCore = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0034, 0.0034, 0.0036, 10),
        vDarkMat
      );
      portCore.position.set(s * u, 0.0098, zPort);
      outWingFrame.add(portCore);
    }

    const streakOverlay = new THREE.Mesh(
      new THREE.PlaneGeometry(outSpanLen * 0.78, 0.105),
      wingStreakMat
    );
    streakOverlay.rotation.x = -Math.PI / 2;
    if (s < 0) streakOverlay.scale.x = -1;
    streakOverlay.position.set(s * (outSpanLen * 0.45), 0.0102, 0.058);
    streakOverlay.raycast = () => {};
    outWingFrame.add(streakOverlay);

    // Raised outer wing inspection panel + trailing-edge aileron trim strip + actuator pods
    const outHatch = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.0026, 0.042), vSlateMat);
    outHatch.position.set(s * 0.058, 0.0095, 0.056);
    addPanelLines(outHatch, vPanelLineMat);
    outWingFrame.add(outHatch);

    const aileron = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.006, 0.018), vSlateMat);
    aileron.position.set(s * 0.056, 0.001, -0.002);
    aileron.rotation.y = s * -0.18;
    addPanelLines(aileron, vPanelLineMat);
    outWingFrame.add(aileron);

    [0.032, 0.082].forEach((au) => {
      const fairPod = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.008, 0.026), vDarkMat);
      fairPod.position.set(s * au, -0.007, 0.014);
      outWingFrame.add(fairPod);
    });

    // Underwing Caged Landing Spotlight + Port Red / Starboard Green Navigation Light
    const lightCluster = new THREE.Group();
    lightCluster.position.set(s * (outSpanLen * 0.76), -0.009, 0.106);

    const spotHousing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0075, 0.007, 0.012, 12),
      vDarkMat
    );
    spotHousing.rotation.x = Math.PI / 2;
    lightCluster.add(spotHousing);

    const spotLens = new THREE.Mesh(new THREE.CircleGeometry(0.0062, 12), vSearchlightMat);
    spotLens.position.z = 0.0062;
    lightCluster.add(spotLens);

    // Crosshatch protective cage bars over spotlight
    [0, Math.PI / 2].forEach((rz) => {
      const cageBar = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.0014, 0.0015), vFinMat);
      cageBar.position.z = 0.0068;
      cageBar.rotation.z = rz;
      lightCluster.add(cageBar);
    });

    const navHousing = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.007, 0.01), vDarkMat);
    navHousing.position.set(s * 0.012, 0.001, 0.001);
    lightCluster.add(navHousing);

    const navLens = new THREE.Mesh(
      new THREE.SphereGeometry(0.0036, 10, 10),
      s > 0 ? vEmeraldLensMat : vRubyLensMat
    );
    navLens.position.set(s * 0.012, 0.001, 0.0055);
    lightCluster.add(navLens);

    outWingFrame.add(lightCluster);

    // Twin SPANWISE teardrop thruster fairings, collar rings & 8 radial exhaust turbine vanes
    [0.095, 0.041].forEach((nz) => {
      const fairingLen = 0.094;
      const fairing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0178, 0.007, fairingLen, 16),
        vHullMat
      );
      fairing.rotation.z = -s * (Math.PI / 2);
      fairing.scale.set(0.82, 1, 1.05);
      fairing.position.set(s * (outSpanLen - fairingLen / 2 + 0.004), 0.008, nz);
      fairing.castShadow = true;
      addPanelLines(fairing, vPanelLineMat, 26);
      outWingFrame.add(fairing);

      const preCollar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0185, 0.0185, 0.006, 16),
        vSlateMat
      );
      preCollar.rotation.z = -s * (Math.PI / 2);
      preCollar.position.set(s * (outSpanLen + 0.002), 0.0065, nz);
      outWingFrame.add(preCollar);

      const nozzleCollar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0168, 0.0186, 0.016, 16, 1, true),
        vDoubleGunMat
      );
      nozzleCollar.rotation.z = -s * (Math.PI / 2);
      nozzleCollar.position.set(s * (outSpanLen + 0.01), 0.006, nz);
      outWingFrame.add(nozzleCollar);

      const nozzleBore = new THREE.Mesh(new THREE.CircleGeometry(0.0155, 16), vHoleMat);
      nozzleBore.rotation.y = s * (Math.PI / 2);
      nozzleBore.position.set(s * (outSpanLen + 0.0125), 0.006, nz);
      outWingFrame.add(nozzleBore);

      // Recessed exhaust turbine stator vanes + central cone inside the hollow nozzle lip
      const tipCone = new THREE.Mesh(new THREE.ConeGeometry(0.0042, 0.008, 10), vGunMat);
      tipCone.rotation.z = -s * (Math.PI / 2);
      tipCone.position.set(s * (outSpanLen + 0.0145), 0.006, nz);
      outWingFrame.add(tipCone);

      for (let tv = 0; tv < 8; tv++) {
        const vaneAng = (tv / 8) * Math.PI * 2;
        const vane = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.011, 0.0016), vGunMat);
        vane.position.set(
          s * (outSpanLen + 0.0142),
          0.006 + Math.cos(vaneAng) * 0.0072,
          nz + Math.sin(vaneAng) * 0.0072
        );
        vane.rotation.x = -vaneAng;
        outWingFrame.add(vane);
      }
    });

    // =======================================================================
    // UNDERWING ORDNANCE STATIONS
    // =======================================================================

    // A) Inboard 19-tube Multiple Rocket Pod (|x|=0.128, clear outboard of intake shroud)
    const podAbsX = 0.128;
    const podX = s * podAbsX;
    const podWingY = KINK_Y - (podAbsX - KINK_X) * Math.tan(outSlope);
    const podY = podWingY - 0.029;
    const podZ = 0.078;

    const rocketPylon = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.016, 0.05), vDarkMat);
    rocketPylon.position.set(podX, podWingY - 0.009, podZ);
    gunship.add(rocketPylon);

    const rocketPod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0232, 0.0232, 0.078, 20),
      vSlateMat
    );
    rocketPod.rotation.x = Math.PI / 2;
    rocketPod.position.set(podX, podY, podZ);
    rocketPod.castShadow = true;
    gunship.add(rocketPod);

    // Front & rear dark retaining bands around rocket pod drum
    [0.032, -0.032].forEach((bz) => {
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.024, 0.024, 0.008, 20),
        vDarkMat
      );
      band.rotation.x = Math.PI / 2;
      band.position.set(podX, podY, podZ + bz);
      gunship.add(band);
    });

    const rocketFace = new THREE.Mesh(new THREE.CircleGeometry(0.0215, 20), vRocketFaceMat);
    rocketFace.position.set(podX, podY, podZ + 0.0394);
    gunship.add(rocketFace);

    const rocketRearFace = new THREE.Mesh(new THREE.CircleGeometry(0.0215, 20), vDarkMat);
    rocketRearFace.rotation.y = Math.PI;
    rocketRearFace.position.set(podX, podY, podZ - 0.0394);
    gunship.add(rocketRearFace);

    const holeGeo = new THREE.CircleGeometry(0.0029, 8);
    const holeOffsets: [number, number][] = [[0, 0]];
    for (let h = 0; h < 6; h++) {
      const a = (h / 6) * Math.PI * 2;
      holeOffsets.push([Math.cos(a) * 0.0078, Math.sin(a) * 0.0078]);
    }
    for (let h = 0; h < 12; h++) {
      const a = (h / 12) * Math.PI * 2 + Math.PI / 12;
      holeOffsets.push([Math.cos(a) * 0.0156, Math.sin(a) * 0.0156]);
    }
    holeOffsets.forEach(([hx, hy]) => {
      const hole = new THREE.Mesh(holeGeo, vHoleMat);
      hole.position.set(podX + hx, podY + hy, podZ + 0.0399);
      gunship.add(hole);
    });

    // B) Mid-span Twin Punisher Gatling Cannon with ammo drum, feed chute & slotted copper shroud
    const gunAbsX = 0.178;
    const gunX = s * gunAbsX;
    const gunWingY = KINK_Y - (gunAbsX - KINK_X) * Math.tan(outSlope);
    const gunY = gunWingY - 0.024;
    const gunZ = 0.078;

    const gunPylon = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.018, 0.056), vDarkMat);
    gunPylon.position.set(gunX, gunWingY - 0.01, gunZ - 0.004);
    gunship.add(gunPylon);

    const gunHousing = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.024, 0.072), vGunMat);
    gunHousing.position.set(gunX, gunY, gunZ);
    gunHousing.castShadow = true;
    addPanelLines(gunHousing, vPanelLineMat);
    gunship.add(gunHousing);

    // Side cylindrical ammo drum + ribbed feed chute from wing
    const ammoDrum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.011, 0.036, 12),
      vDarkMat
    );
    ammoDrum.rotation.x = Math.PI / 2;
    ammoDrum.position.set(gunX - s * 0.009, gunY - 0.002, gunZ - 0.014);
    gunship.add(ammoDrum);

    const feedChute = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.018, 0.018), vCopperMat);
    feedChute.position.set(gunX + s * 0.008, gunY + 0.012, gunZ + 0.006);
    feedChute.rotation.z = s * 0.25;
    gunship.add(feedChute);

    // Barrel cluster support discs
    [0.044, 0.068].forEach((dz) => {
      const clampDisc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0125, 0.0125, 0.004, 14),
        vDarkMat
      );
      clampDisc.rotation.x = Math.PI / 2;
      clampDisc.position.set(gunX, gunY, gunZ + dz);
      gunship.add(clampDisc);
    });

    for (let b = 0; b < 6; b++) {
      const a = (b / 6) * Math.PI * 2;
      const barrel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.003, 0.003, 0.07, 6),
        vGunMat
      );
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(
        gunX + Math.cos(a) * 0.0082,
        gunY + Math.sin(a) * 0.0082,
        gunZ + 0.064
      );
      gunship.add(barrel);
    }

    const copperShroud = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.032, 16, 1, true),
      vCopperSlottedMat
    );
    copperShroud.rotation.x = Math.PI / 2;
    copperShroud.position.set(gunX, gunY, gunZ + 0.088);
    gunship.add(copperShroud);

    const muzzleRing = new THREE.Mesh(new THREE.TorusGeometry(0.0146, 0.0022, 6, 16), vCopperMat);
    muzzleRing.position.set(gunX, gunY, gunZ + 0.104);
    gunship.add(muzzleRing);

    // C) TRIPLE MISSILE RACK (3 Hellstrike / Hunter-Killer missiles on a Y-shaped TER pylon!)
    const rackAbsX = 0.223;
    const rackX = s * rackAbsX;
    const rackWingY = KINK_Y - (rackAbsX - KINK_X) * Math.tan(outSlope);
    const rackZ = 0.072;

    const terGroup = new THREE.Group();
    terGroup.position.set(rackX, rackWingY, rackZ);

    // Main vertical pylon + Y-shaped Triple Ejector Rack adapter beam
    const mainRackPylon = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.016, 0.052), vDarkMat);
    mainRackPylon.position.set(0, -0.008, 0);
    terGroup.add(mainRackPylon);

    const terHub = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.008, 0.048), vGunMat);
    terHub.position.set(0, -0.016, 0);
    addPanelLines(terHub, vPanelLineMat);
    terGroup.add(terHub);

    [-1, 1].forEach((rs) => {
      const shoulderArm = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.0045, 0.044), vDarkMat);
      shoulderArm.position.set(rs * 0.009, -0.014, 0);
      shoulderArm.rotation.z = rs * 0.32;
      terGroup.add(shoulderArm);
    });

    const centerDropRail = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.009, 0.046), vDarkMat);
    centerDropRail.position.set(0, -0.022, 0.002);
    terGroup.add(centerDropRail);

    // 3 Missiles in inverted-delta TER formation (2 upper-shoulder + 1 lower-center)
    const missileOffsets: { dx: number; dy: number; dz: number }[] = [
      { dx: -0.0125, dy: -0.017, dz: 0 },
      { dx: 0.0125, dy: -0.017, dz: 0 },
      { dx: 0, dy: -0.031, dz: 0.005 },
    ];

    missileOffsets.forEach(({ dx, dy, dz }) => {
      const mGroup = new THREE.Group();
      mGroup.position.set(dx, dy, dz);

      const mBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0054, 0.0054, 0.062, 12),
        vHullMat
      );
      mBody.rotation.x = Math.PI / 2;
      mBody.castShadow = true;
      mGroup.add(mBody);

      // Dark seeker guidance collar + red/yellow warhead stripe
      const guidanceBand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0056, 0.0056, 0.008, 12),
        vDarkMat
      );
      guidanceBand.rotation.x = Math.PI / 2;
      guidanceBand.position.z = 0.026;
      mGroup.add(guidanceBand);

      const warheadBand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0055, 0.0055, 0.0035, 12),
        vYellowMat
      );
      warheadBand.rotation.x = Math.PI / 2;
      warheadBand.position.z = 0.019;
      mGroup.add(warheadBand);

      // Pointed light-grey/white warhead nose cone + dark seeker tip
      const mNose = new THREE.Mesh(new THREE.ConeGeometry(0.0054, 0.022, 12), vWarheadMat);
      mNose.rotation.x = Math.PI / 2;
      mNose.position.z = 0.042;
      mGroup.add(mNose);

      const seekerTip = new THREE.Mesh(new THREE.ConeGeometry(0.0018, 0.005, 8), vFinMat);
      seekerTip.rotation.x = Math.PI / 2;
      seekerTip.position.z = 0.052;
      mGroup.add(seekerTip);

      // X-configuration rear tail fins & forward canards
      [Math.PI / 4, -Math.PI / 4].forEach((finAng) => {
        const rearFin = new THREE.Mesh(
          new THREE.BoxGeometry(0.0165, 0.0014, 0.014),
          vSlateMat
        );
        rearFin.position.z = -0.023;
        rearFin.rotation.z = finAng;
        mGroup.add(rearFin);

        const canardFin = new THREE.Mesh(
          new THREE.BoxGeometry(0.0115, 0.0012, 0.008),
          vDarkMat
        );
        canardFin.position.z = 0.024;
        canardFin.rotation.z = finAng;
        mGroup.add(canardFin);
      });

      // Recessed rocket motor exhaust bore
      const motorNozzle = new THREE.Mesh(new THREE.CircleGeometry(0.0038, 10), vHoleMat);
      motorNozzle.rotation.y = Math.PI;
      motorNozzle.position.z = -0.0312;
      mGroup.add(motorNozzle);

      terGroup.add(mGroup);
    });

    gunship.add(terGroup);

    // D) Perforated Horizontal Wingtip Tricycle Landing Skid with Angled Oleo & Scissor Struts
    const skidX = s * 0.266;
    const skidWingY = KINK_Y - (0.266 - KINK_X) * Math.tan(outSlope);
    const skidGroup = new THREE.Group();
    skidGroup.position.set(skidX, -0.067, 0.066);

    const strutH = Math.max(0.022, skidWingY + 0.067 + 0.006);
    // Angled canted main oleo shock struts + diagonal drag brace from outer wing into damper
    [0.02, -0.02].forEach((sz) => {
      const strut = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0044, 0.0038, strutH, 10),
        vDarkMat
      );
      strut.position.set(-s * 0.004, strutH * 0.48, sz);
      strut.rotation.z = s * 0.26;
      skidGroup.add(strut);

      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0056, 0.0056, 0.0055, 10),
        vGunMat
      );
      collar.position.set(-s * 0.0035, strutH * 0.44, sz);
      collar.rotation.z = s * 0.26;
      skidGroup.add(collar);
    });

    const dragBrace = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0028, 0.0028, 0.036, 8),
      vGunMat
    );
    dragBrace.position.set(-s * 0.008, strutH * 0.5, 0);
    dragBrace.rotation.x = 0.65;
    dragBrace.rotation.z = s * 0.35;
    skidGroup.add(dragBrace);

    // Cross-bars connecting central hydraulic damper to twin perforated runners
    [0.024, -0.024].forEach((cz) => {
      const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.0045, 0.006), vDarkMat);
      crossBar.position.set(0, 0.0035, cz);
      skidGroup.add(crossBar);
    });

    const centerPiston = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0065, 0.0065, 0.074, 12),
      vGunMat
    );
    centerPiston.rotation.x = Math.PI / 2;
    centerPiston.position.set(0, 0.0045, 0);
    skidGroup.add(centerPiston);

    [-0.016, 0.016].forEach((rx) => {
      const runner = new THREE.Mesh(new THREE.BoxGeometry(0.0115, 0.006, 0.098), vSlateMat);
      runner.position.set(rx, 0, 0);
      addPanelLines(runner, vPanelLineMat);
      skidGroup.add(runner);

      // 5 punched circular lightening holes along each runner plate
      for (let sh = -2; sh <= 2; sh++) {
        const hole = new THREE.Mesh(skidHoleGeo, vHoleMat);
        hole.position.set(rx, 0, sh * 0.018);
        skidGroup.add(hole);
      }
    });

    gunship.add(skidGroup);
  });

  // =========================================================================
  // 7. PERFORATED NOSE SKID & SPLAYED SPLIT VENTRAL AIRBRAKE / TAIL STRUTS
  // =========================================================================
  const frontSkidGroup = new THREE.Group();
  frontSkidGroup.position.set(0, -0.067, 0.266);

  const frontSkidMount = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.01, 0.044), vDarkMat);
  frontSkidMount.position.y = 0.006;
  frontSkidGroup.add(frontSkidMount);

  const frontPiston = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0055, 0.0055, 0.052, 10),
    vGunMat
  );
  frontPiston.rotation.x = Math.PI / 2;
  frontPiston.position.y = 0.0035;
  frontSkidGroup.add(frontPiston);

  [-0.015, 0.015].forEach((rx) => {
    const runner = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.006, 0.068), vSlateMat);
    runner.position.set(rx, 0, 0);
    addPanelLines(runner, vPanelLineMat);
    frontSkidGroup.add(runner);

    for (let sh = -1.5; sh <= 1.5; sh += 1) {
      const hole = new THREE.Mesh(skidHoleGeo, vHoleMat);
      hole.position.set(rx, 0, sh * 0.016);
      frontSkidGroup.add(hole);
    }
  });
  gunship.add(frontSkidGroup);

  // Splayed (~37 deg) rear ventral airbrake / stabiliser struts with deep hull-anchored roots
  // and split twin lower flaps (matches Forge World kit & side schematic z=-0.050..-0.004)
  const upperStrakeShape = new THREE.Shape();
  upperStrakeShape.moveTo(-0.05, -0.032);
  upperStrakeShape.lineTo(-0.052, 0.026); // extends deep inside vHull across full chord
  upperStrakeShape.lineTo(-0.002, 0.026);
  upperStrakeShape.lineTo(-0.006, -0.032);
  upperStrakeShape.closePath();

  const upperStrakeGeo = new THREE.ExtrudeGeometry(upperStrakeShape, {
    depth: 0.0055,
    bevelEnabled: false,
  });
  upperStrakeGeo.translate(0, 0, -0.00275);
  upperStrakeGeo.rotateY(-Math.PI / 2);

  [-1, 1].forEach((s) => {
    const strakePivot = new THREE.Group();
    strakePivot.position.set(s * 0.026, -0.018, 0);
    strakePivot.rotation.z = s * 0.64;

    const upperBlade = new THREE.Mesh(upperStrakeGeo, vHullMat);
    upperBlade.castShadow = true;
    addPanelLines(upperBlade, vPanelLineMat);
    strakePivot.add(upperBlade);

    // Bolted fuselage-root mounting collar sealing the hull chine emergence seam
    const rootMount = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.012, 0.052), vDarkMat);
    rootMount.position.set(0, 0.002, -0.027);
    addPanelLines(rootMount, vPanelLineMat);
    strakePivot.add(rootMount);

    // Split twin lower airbrake slats with a narrow vertical gap between them (per schematic)
    [-0.0165, -0.0395].forEach((fz) => {
      const lowerSlat = new THREE.Mesh(
        new THREE.BoxGeometry(0.005, 0.031, 0.018),
        vSlateMat
      );
      lowerSlat.position.set(0, -0.048, fz);
      lowerSlat.castShadow = true;
      addPanelLines(lowerSlat, vPanelLineMat);
      strakePivot.add(lowerSlat);

      const slatTip = new THREE.Mesh(new THREE.BoxGeometry(0.0062, 0.005, 0.017), vDarkMat);
      slatTip.position.set(0, -0.062, fz);
      strakePivot.add(slatTip);
    });

    // Hinge seam bar across the split line
    const hingeBar = new THREE.Mesh(new THREE.BoxGeometry(0.0068, 0.0038, 0.044), vDarkMat);
    hingeBar.position.set(0, -0.032, -0.028);
    strakePivot.add(hingeBar);

    gunship.add(strakePivot);

    // World-anchored hydraulic deployment ram connecting central belly keel to strut hinge bar
    const ramKeelPt = new THREE.Vector3(s * 0.008, -0.018, -0.028);
    const ramStrutPt = new THREE.Vector3(
      s * (0.026 + 0.031 * Math.sin(0.64)),
      -0.018 - 0.031 * Math.cos(0.64),
      -0.028
    );
    const ramDir = new THREE.Vector3().subVectors(ramStrutPt, ramKeelPt);
    const actuatorRam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0024, 0.0028, ramDir.length() + 0.004, 8),
      vGunMat
    );
    actuatorRam.position.addVectors(ramKeelPt, ramStrutPt).multiplyScalar(0.5);
    actuatorRam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), ramDir.normalize());
    gunship.add(actuatorRam);
  });

  return gunship;
}
