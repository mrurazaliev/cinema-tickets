"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import { HALL, seatSpots, type SeatSpot } from "../hall-layout";

// The whole seat choice happens in one 3D hall:
// - from above: drag to turn the hall, hover a seat to see it, tap a seat to pick it
// - then the camera flies in and sits down, the lights go down and the ticket shows on the screen
// - "back" flies up again. A still screen only, never a video.

export type TicketLines = { admit: string; title: string; seat: string; when: string; hall: string; price: string };
export type SeatHover = { seat: string; x: number; y: number } | null;

type Props = {
  rows: number;
  seatsPerRow: number;
  taken: string[];
  selected: string[];
  vipRow: (row: number) => boolean;
  imax: boolean;
  title: string;
  poster?: string; // shown on the big screen
  showTicket?: boolean; // the ticket comes up on the screen once seated (default true)
  view: string | null; // null = from above, else the seat the camera sits in
  startZoom?: number; // 1 = whole hall
  control?: React.RefObject<HallControl | null>; // zoom buttons and "recenter" from outside
  ticket: (seat: string) => TicketLines;
  onPick: (seat: string) => void;
  onHover: (hover: SeatHover) => void;
  onFail: () => void; // no WebGL here
};

const COLORS = {
  free: new THREE.Color("#722634"), // burgundy velvet
  vip: new THREE.Color("#8a6424"), // muted gold
  picked: new THREE.Color("#e11d48"),
  taken: new THREE.Color("#26262b"),
};
const WHITE = new THREE.Color("#ffffff");

type Api = {
  setView: (seat: string | null) => void;
  paint: (taken: string[], selected: string[]) => void;
};
export type HallControl = { zoomBy: (factor: number) => void; reset: () => void };

export default function Hall3D(props: Props) {
  const { rows, seatsPerRow, imax, title, poster, view, control, taken, selected } = props;
  const hostRef = useRef<HTMLDivElement>(null);
  const api = useRef<Api | null>(null);
  const live = useRef(props);
  live.current = props;

  useEffect(() => {
    const host = hostRef.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    } catch {
      live.current.onFail();
      return;
    }
    const { spots, aisles, width, depth } = seatSpots(rows, seatsPerRow);
    const bySeat = new Map(spots.map((s) => [s.seat, s]));
    const indexOf = new Map(spots.map((s, i) => [s.seat, i]));
    const topFloor = (rows - 1) * HALL.rise;
    const hallMid = new THREE.Vector3(0, topFloor / 2, HALL.firstRow + (rows * HALL.rowDepth) / 2 - 1);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "none";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#07070a");
    const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 300);

    // ---------- screen ----------
    const screenW = Math.min(width * 0.74, 15);
    const screenH = screenW / (imax ? 1.9 : 2.39);
    const screenY = 1.6 + screenH / 2;
    const radius = screenW * 1.4;
    const arc = screenW / radius;
    const canvas = document.createElement("canvas");
    canvas.width = 2048;
    canvas.height = Math.round(2048 / (screenW / screenH));
    // the movie's poster on the screen (loaded with CORS so WebGL may use it; without it the title stays)
    let picture: HTMLImageElement | null = null;
    if (poster) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        picture = img;
        if (!mode.seat || dimTarget === 0 || live.current.showTicket === false) drawIdleScreen(canvas, title, imax, picture);
        else drawTicketScreen(canvas, live.current.ticket(mode.seat.seat), imax, picture);
        screenTex.needsUpdate = true;
        requestRender();
      };
      img.src = poster;
    }
    const screenTex = new THREE.CanvasTexture(canvas);
    screenTex.colorSpace = THREE.SRGBColorSpace;
    screenTex.wrapS = THREE.RepeatWrapping;
    screenTex.repeat.x = -1; // seen from inside the arc the picture runs backwards
    const screenMat = new THREE.MeshBasicMaterial({ map: screenTex, side: THREE.DoubleSide, toneMapped: false, color: new THREE.Color(0.86, 0.87, 0.9) });
    const screen = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, screenH, 64, 1, true, Math.PI - arc / 2, arc), screenMat);
    screen.position.set(0, screenY, radius + 0.6);
    scene.add(screen);
    drawIdleScreen(canvas, title, imax, picture);
    screenTex.needsUpdate = true;
    const glowTex = glowTexture("200,220,255");
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(screenW * 1.25, screenH * 1.5), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, opacity: 0.5, toneMapped: false }));
    glow.position.set(0, screenY, 0.3);
    scene.add(glow);

    // ---------- light ----------
    RectAreaLightUniformsLib.init();
    const screenLight = new THREE.RectAreaLight("#e0ecff", 8, screenW, screenH);
    screenLight.position.set(0, screenY, 0.7);
    screenLight.lookAt(0, screenY, 10);
    scene.add(screenLight);
    const hemi = new THREE.HemisphereLight("#6a5a60", "#141014", 1.5);
    scene.add(hemi);
    const house: THREE.PointLight[] = [];
    for (const z of [depth * 0.3, depth * 0.65, depth * 0.9]) {
      const l = new THREE.PointLight("#ffd9b0", 10, depth * 0.9, 1.4);
      l.position.set(0, topFloor + 5.5, z);
      scene.add(l);
      house.push(l);
    }

    // ---------- room ----------
    const mats: THREE.Material[] = [];
    const mat = (color: string, roughness = 0.95) => {
      const m = new THREE.MeshStandardMaterial({ color, roughness });
      mats.push(m);
      return m;
    };
    const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      mesh.position.set(x, y, z);
      scene.add(mesh);
      return mesh;
    };
    const stepMat = mat("#1a1619");
    const carpet = mat("#221519", 1);
    const wallMat = mat("#2a2326", 1);
    box(width, 0.1, depth, carpet, 0, -0.05, depth / 2);
    for (let r = 2; r <= rows; r++) {
      const zFront = HALL.firstRow + (r - 1) * HALL.rowDepth - HALL.rowDepth / 2;
      const h = (r - 1) * HALL.rise;
      const zBack = r === rows ? depth : zFront + HALL.rowDepth;
      box(width, h, zBack - zFront, stepMat, 0, h / 2, (zFront + zBack) / 2);
    }
    const wallH = Math.max(screenY + screenH / 2 + 2.5, topFloor + 4.5);
    box(0.2, wallH, depth, wallMat, -width / 2 - 0.1, wallH / 2, depth / 2);
    box(0.2, wallH, depth, wallMat, width / 2 + 0.1, wallH / 2, depth / 2);
    box(width, wallH, 0.2, mat("#121014", 1), 0, wallH / 2, -0.1);
    // the back wall and the ceiling are hidden while we look from above (a cut-away model)
    const backWall = box(width + 0.4, wallH, 0.2, wallMat, 0, wallH / 2, depth + 0.1);
    const ceiling = box(width + 0.4, 0.2, depth + 0.4, mat("#0d0b0e"), 0, wallH, depth / 2);
    box(screenW * 1.05, 0.5, 1.4, stepMat, 0, 0.25, 0.8);
    // vertical acoustic panels on the side walls
    const panelMat = mat("#332a2e", 0.9);
    for (let z = 2; z < depth - 1; z += 1.6) {
      box(0.08, wallH * 0.7, 1.2, panelMat, -width / 2 + 0.04, wallH * 0.45, z);
      box(0.08, wallH * 0.7, 1.2, panelMat, width / 2 - 0.04, wallH * 0.45, z);
    }

    // warm sconces washing light up the walls, crimson strips on the aisle steps
    const warm = new THREE.MeshBasicMaterial({ color: "#ffcf8a", toneMapped: false });
    const crimson = new THREE.MeshBasicMaterial({ color: "#e11d48", toneMapped: false });
    mats.push(warm, crimson);
    const washTex = glowTexture("255,190,120");
    const wash = new THREE.MeshBasicMaterial({ map: washTex, transparent: true, depthWrite: false, opacity: 0.55, toneMapped: false });
    mats.push(wash);
    const sconces: THREE.PointLight[] = [];
    for (let z = 2.8; z < depth - 0.8; z += 3.2) {
      for (const side of [-1, 1]) {
        const x = side * (width / 2 - 0.12);
        box(0.08, 0.32, 0.18, warm, x, 3.4, z);
        const w = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.6), wash);
        w.position.set(x - side * 0.02, 3.6, z);
        w.rotation.y = -side * Math.PI / 2;
        scene.add(w);
        const l = new THREE.PointLight("#ffbf7a", 1.6, 4.5, 2);
        l.position.set(x - side * 0.5, 3.3, z);
        scene.add(l);
        sconces.push(l);
      }
    }
    for (let r = 1; r <= rows; r++) {
      const zFront = HALL.firstRow + (r - 1) * HALL.rowDepth - HALL.rowDepth / 2;
      const y = (r - 1) * HALL.rise + 0.012;
      for (const ax of [...aisles, -width / 2 + HALL.sideGap / 2, width / 2 - HALL.sideGap / 2]) box(0.7, 0.02, 0.03, crimson, ax, y, zFront + 0.02);
    }

    // ---------- recliners ----------
    const n = spots.length;
    const velvet = () => {
      const m = new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0 });
      mats.push(m);
      return m;
    };
    const cushion = new THREE.InstancedMesh(roundedBox(0.52, 0.16, 0.52), velvet(), n);
    const back = new THREE.InstancedMesh(roundedBox(0.54, 0.7, 0.16), velvet(), n);
    const arms = new THREE.InstancedMesh(roundedBox(0.1, 0.22, 0.6), velvet(), n * 2);
    const base = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.34, 0.5), mat("#0f0d10", 0.9), n);
    const m4 = new THREE.Matrix4();
    spots.forEach((s, i) => {
      cushion.setMatrixAt(i, m4.makeTranslation(s.x, s.y + 0.44, s.z));
      back.setMatrixAt(i, m4.makeRotationX(-0.22).setPosition(s.x, s.y + 0.82, s.z + 0.28));
      base.setMatrixAt(i, m4.makeTranslation(s.x, s.y + 0.17, s.z + 0.02));
      arms.setMatrixAt(i * 2, m4.makeTranslation(s.x - 0.31, s.y + 0.55, s.z + 0.02));
      arms.setMatrixAt(i * 2 + 1, m4.makeTranslation(s.x + 0.31, s.y + 0.55, s.z + 0.02));
    });
    scene.add(cushion, back, arms, base);
    // crimson glow on the floor under picked seats
    const pickGlowTex = glowTexture("225,29,72");
    const pickGlowMat = new THREE.MeshBasicMaterial({ map: pickGlowTex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.9 });
    mats.push(pickGlowMat);
    const pickGlows = new THREE.Group();
    scene.add(pickGlows);

    let takenSet = new Set<string>();
    let pickedSet = new Set<string>();
    let hovered: string | null = null;
    const tmp = new THREE.Color();
    function colorOf(s: SeatSpot) {
      const c = takenSet.has(s.seat) ? COLORS.taken : pickedSet.has(s.seat) ? COLORS.picked : live.current.vipRow(s.row) ? COLORS.vip : COLORS.free;
      tmp.copy(c);
      if (hovered === s.seat && !takenSet.has(s.seat)) tmp.lerp(WHITE, 0.3);
      return tmp;
    }
    function paintSeat(s: SeatSpot) {
      const i = indexOf.get(s.seat)!;
      const c = colorOf(s);
      cushion.setColorAt(i, c);
      back.setColorAt(i, c);
      arms.setColorAt(i * 2, c);
      arms.setColorAt(i * 2 + 1, c);
    }
    function paint(t: string[], p: string[]) {
      takenSet = new Set(t);
      pickedSet = new Set(p);
      spots.forEach(paintSeat);
      for (const m of [cushion, back, arms]) m.instanceColor!.needsUpdate = true;
      pickGlows.clear();
      for (const id of pickedSet) {
        const s = bySeat.get(id);
        if (!s) continue;
        const g = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), pickGlowMat);
        g.rotation.x = -Math.PI / 2;
        g.position.set(s.x, s.y + 0.015, s.z);
        pickGlows.add(g);
      }
      requestRender();
    }
    function setHovered(id: string | null) {
      if (hovered === id) return;
      const prev = hovered;
      hovered = id;
      for (const s of [prev, id]) if (s && bySeat.has(s)) paintSeat(bySeat.get(s)!);
      for (const m of [cushion, back, arms]) m.instanceColor!.needsUpdate = true;
      requestRender();
    }

    // ---------- camera ----------
    // Everything the user moves sets a target; the camera eases toward it every frame (smooth, with a little inertia).
    const ORBIT_PITCH = 0.78;
    const orbit = { yaw: 0, pitch: ORBIT_PITCH, zoom: 1, baseDist: 10 };
    const orbitT = { yaw: 0, pitch: ORBIT_PITCH, zoom: 1 };
    const look = { yaw: 0, pitch: 0, zoom: 1 }; // seated: turning the head and zooming in
    const lookT = { yaw: 0, pitch: 0, zoom: 1 };
    const vel = { x: 0, y: 0 }; // inertia after a drag
    const LIMITS = { yaw: 0.9, pitchMin: 0.35, pitchMax: 1.4, zoomMin: 0.6, zoomMax: 2.6, headYaw: 1.1, headUp: 0.35, headDown: -0.45, seatZoomMax: 2.2 };
    const clamp = THREE.MathUtils.clamp;
    let fovOverview = 55;
    let fovSeat = 66;

    function overviewPose(o = orbit) {
      const dist = orbit.baseDist / o.zoom;
      const pos = new THREE.Vector3(
        hallMid.x + Math.sin(o.yaw) * Math.cos(o.pitch) * dist,
        hallMid.y + Math.sin(o.pitch) * dist,
        hallMid.z + Math.cos(o.yaw) * Math.cos(o.pitch) * dist,
      );
      return { pos, look: hallMid.clone().add(new THREE.Vector3(0, 0, -2.2)), fov: fovOverview };
    }
    function eyeOf(s: SeatSpot) {
      return new THREE.Vector3(s.x, s.y + HALL.eye, s.z + 0.12);
    }
    function seatLook(s: SeatSpot) {
      return new THREE.Vector3(s.x * 0.25, screenY - screenH * 0.32, 0);
    }

    let mode: { seat: SeatSpot | null } = { seat: null };
    type Pose = { pos: THREE.Vector3; look: THREE.Vector3; fov: number };
    let flight: { start: number; dur: number; from: Pose; to: Pose; lift: number; done?: () => void } | null = null;
    let dim = 0; // 0 = house lights on, 1 = down for the show
    let dimTarget = 0;
    const lookNow = new THREE.Vector3();

    function currentLook() {
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      return camera.position.clone().add(dir.multiplyScalar(10));
    }
    function flyTo(to: Pose, dur: number, done?: () => void) {
      const from = { pos: camera.position.clone(), look: currentLook(), fov: camera.fov };
      flight = { start: performance.now(), dur, from, to, lift: from.pos.distanceTo(to.pos) > 3 ? 1.4 : 0.25, done };
      vel.x = vel.y = 0;
      requestRender();
    }
    function cutaway(on: boolean) {
      backWall.visible = !on;
      ceiling.visible = !on;
    }

    function setView(seatId: string | null) {
      const s = seatId ? bySeat.get(seatId) ?? null : null;
      setHovered(null);
      live.current.onHover(null);
      if (!s) {
        // leave the seat: lights up, plain screen, fly up to where the hall was left
        mode = { seat: null };
        dimTarget = 0;
        drawIdleScreen(canvas, title, imax, picture);
        screenTex.needsUpdate = true;
        cutaway(true);
        Object.assign(orbit, orbitT);
        flyTo(overviewPose(), 1400);
        return;
      }
      const wasSeated = !!mode.seat;
      mode = { seat: s };
      Object.assign(look, { yaw: 0, pitch: 0, zoom: 1 });
      Object.assign(lookT, look);
      cutaway(true);
      drawIdleScreen(canvas, title, imax, picture);
      screenTex.needsUpdate = true;
      dimTarget = 0;
      flyTo({ pos: eyeOf(s), look: seatLook(s), fov: fovSeat }, wasSeated ? 1000 : 1900, () => {
        // sitting down: walls close in, lights go down, the ticket comes up on the screen
        cutaway(false);
        dimTarget = 1;
        if (live.current.showTicket !== false) drawTicketScreen(canvas, live.current.ticket(s.seat), imax, picture);
        screenTex.needsUpdate = true;
        requestRender();
      });
    }

    function setFov(f: number) {
      if (Math.abs(camera.fov - f) > 0.01) {
        camera.fov = f;
        camera.updateProjectionMatrix();
      }
    }

    let frame = 0;
    function requestRender() {
      if (!frame) frame = requestAnimationFrame(draw);
    }
    const ease = (a: number, b: number, k = 0.16) => a + (b - a) * k;
    function draw(now: number) {
      frame = 0;
      let again = false;
      // inertia keeps the turn going a moment after the finger lets go
      if (!press && (Math.abs(vel.x) > 1e-4 || Math.abs(vel.y) > 1e-4)) {
        if (mode.seat) {
          lookT.yaw = clamp(lookT.yaw + vel.x, -LIMITS.headYaw, LIMITS.headYaw);
          lookT.pitch = clamp(lookT.pitch + vel.y, LIMITS.headDown, LIMITS.headUp);
        } else {
          orbitT.yaw = clamp(orbitT.yaw + vel.x, -LIMITS.yaw, LIMITS.yaw);
          orbitT.pitch = clamp(orbitT.pitch + vel.y, LIMITS.pitchMin, LIMITS.pitchMax);
        }
        vel.x *= 0.9;
        vel.y *= 0.9;
        again = true;
      }
      if (flight) {
        const k = flight.dur ? Math.min(1, (now - flight.start) / flight.dur) : 1;
        const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        camera.position.lerpVectors(flight.from.pos, flight.to.pos, e);
        camera.position.y += Math.sin(Math.PI * e) * flight.lift;
        lookNow.lerpVectors(flight.from.look, flight.to.look, e);
        camera.lookAt(lookNow);
        setFov(flight.from.fov + (flight.to.fov - flight.from.fov) * e);
        if (k >= 1) {
          const done = flight.done;
          flight = null;
          done?.();
        } else again = true;
      } else if (mode.seat) {
        let moving = false;
        for (const key of ["yaw", "pitch", "zoom"] as const) {
          look[key] = ease(look[key], lookT[key]);
          if (Math.abs(look[key] - lookT[key]) > 1e-4) moving = true;
          else look[key] = lookT[key];
        }
        camera.position.copy(eyeOf(mode.seat));
        camera.lookAt(seatLook(mode.seat));
        camera.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), look.yaw);
        camera.rotateX(look.pitch);
        setFov(fovSeat / look.zoom);
        again ||= moving;
      } else {
        let moving = false;
        for (const key of ["yaw", "pitch", "zoom"] as const) {
          orbit[key] = ease(orbit[key], orbitT[key]);
          if (Math.abs(orbit[key] - orbitT[key]) > 1e-4) moving = true;
          else orbit[key] = orbitT[key];
        }
        const p = overviewPose();
        camera.position.copy(p.pos);
        camera.lookAt(p.look);
        setFov(fovOverview);
        again ||= moving;
      }
      // lights fade smoothly
      if (Math.abs(dim - dimTarget) > 0.01) {
        dim += (dimTarget - dim) * 0.06;
        again = true;
      } else dim = dimTarget;
      const lit = 1 - dim * 0.8;
      house.forEach((l) => (l.intensity = 10 * lit));
      sconces.forEach((l) => (l.intensity = 1.6 * (1 - dim * 0.5)));
      hemi.intensity = 1.5 * (1 - dim * 0.65);
      renderer.render(scene, camera);
      if (again) frame = requestAnimationFrame(draw);
    }

    const resize = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      fovOverview = w / h < 0.9 ? 75 : 55;
      fovSeat = w / h < 0.9 ? 80 : 66;
      // from above the whole hall fits, with a little room around it
      const half = THREE.MathUtils.degToRad(fovOverview / 2);
      const needW = (width * 1.08) / (2 * Math.tan(half) * camera.aspect);
      const needD = (depth * 0.95) / (2 * Math.tan(half));
      orbit.baseDist = (Math.max(needW, needD) + topFloor) * 0.9;
      if (!flight) setFov(mode.seat ? fovSeat / look.zoom : fovOverview);
      camera.updateProjectionMatrix();
      requestRender();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    // ---------- pointer: drag to turn, wheel / two fingers / pinch to zoom, tap a seat ----------
    const el = renderer.domElement;
    const ray = new THREE.Raycaster();
    const seatAt = (x: number, y: number) => {
      const r = el.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), camera);
      const hit = ray.intersectObjects([cushion, back, arms], false)[0];
      if (hit?.instanceId == null) return null;
      const i = hit.object === arms ? Math.floor(hit.instanceId / 2) : hit.instanceId;
      return spots[i];
    };
    function badgeFor(s: SeatSpot) {
      const p = new THREE.Vector3(s.x, s.y + 1.25, s.z + 0.2).project(camera);
      return { seat: s.seat, x: ((p.x + 1) / 2) * el.clientWidth, y: ((1 - p.y) / 2) * el.clientHeight };
    }
    function zoomBy(f: number) {
      if (mode.seat) lookT.zoom = clamp(lookT.zoom * f, 1, LIMITS.seatZoomMax);
      else orbitT.zoom = clamp(orbitT.zoom * f, LIMITS.zoomMin, LIMITS.zoomMax);
      live.current.onHover(null);
      requestRender();
    }

    const pointers = new Map<number, { x: number; y: number }>();
    let press: { x: number; y: number; lx: number; ly: number; moved: boolean } | null = null;
    let pinch: { dist: number; orbitZoom: number; seatZoom: number } | null = null;
    const spread = () => {
      const [a, b] = [...pointers.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    const onDown = (e: PointerEvent) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      el.setPointerCapture(e.pointerId);
      vel.x = vel.y = 0;
      if (pointers.size === 2) {
        pinch = { dist: spread(), orbitZoom: orbitT.zoom, seatZoom: lookT.zoom };
        if (press) press.moved = true; // a pinch is never a tap
        return;
      }
      press = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: false };
    };
    const onMove = (e: PointerEvent) => {
      if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && pointers.size === 2) {
        if (flight) return;
        const ratio = spread() / pinch.dist;
        if (mode.seat) lookT.zoom = clamp(pinch.seatZoom * ratio, 1, LIMITS.seatZoomMax);
        else orbitT.zoom = clamp(pinch.orbitZoom * ratio, LIMITS.zoomMin, LIMITS.zoomMax);
        live.current.onHover(null);
        requestRender();
        return;
      }
      if (!press) {
        // hover from above (mouse only)
        if (mode.seat || flight || e.pointerType !== "mouse") return;
        const s = seatAt(e.clientX, e.clientY);
        const free = s && !takenSet.has(s.seat) ? s : null;
        setHovered(free?.seat ?? null);
        el.style.cursor = free ? "pointer" : "grab";
        live.current.onHover(free ? badgeFor(free) : null);
        return;
      }
      if (flight) return;
      if (Math.abs(e.clientX - press.x) + Math.abs(e.clientY - press.y) > 5) press.moved = true;
      if (!press.moved) return;
      const dx = e.clientX - press.lx;
      const dy = e.clientY - press.ly;
      press.lx = e.clientX;
      press.ly = e.clientY;
      if (mode.seat) {
        vel.x = dx * 0.0045;
        vel.y = dy * 0.0035;
        lookT.yaw = clamp(lookT.yaw + vel.x, -LIMITS.headYaw, LIMITS.headYaw);
        lookT.pitch = clamp(lookT.pitch + vel.y, LIMITS.headDown, LIMITS.headUp);
      } else {
        vel.x = -dx * 0.005;
        vel.y = dy * 0.004;
        orbitT.yaw = clamp(orbitT.yaw + vel.x, -LIMITS.yaw, LIMITS.yaw);
        orbitT.pitch = clamp(orbitT.pitch + vel.y, LIMITS.pitchMin, LIMITS.pitchMax);
        live.current.onHover(null);
      }
      requestRender();
    };
    const onUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (pinch) {
        if (pointers.size < 2) pinch = null;
        if (pointers.size === 0) press = null;
        vel.x = vel.y = 0;
        return;
      }
      const p = press;
      press = null;
      requestRender(); // let the inertia run
      if (!p || p.moved || flight) return;
      vel.x = vel.y = 0;
      const s = seatAt(e.clientX, e.clientY);
      if (s && !takenSet.has(s.seat)) live.current.onPick(s.seat);
    };
    const onCancel = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch = null;
      press = null;
    };
    const onLeave = () => {
      if (press || mode.seat) return;
      setHovered(null);
      live.current.onHover(null);
    };
    // mouse wheel and two-finger trackpad scroll zoom; a trackpad pinch arrives as a wheel with ctrlKey
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (flight) return;
      const step = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      zoomBy(Math.exp(-step * (e.ctrlKey ? 0.01 : 0.0015)));
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onCancel);
    el.addEventListener("pointerleave", onLeave);
    el.addEventListener("wheel", onWheel, { passive: false });
    resize();

    cutaway(true);
    const start = overviewPose();
    camera.position.copy(start.pos);
    camera.lookAt(start.look);
    api.current = { setView, paint };
    if (control) control.current = {
      zoomBy,
      reset: () => {
        Object.assign(orbitT, { yaw: 0, pitch: ORBIT_PITCH, zoom: live.current.startZoom ?? 1 });
        lookT.yaw = lookT.pitch = 0;
        lookT.zoom = 1;
        requestRender();
      },
    };
    orbitT.zoom = orbit.zoom = live.current.startZoom ?? 1;

    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      api.current = null;
      if (control) control.current = null;
      el.removeEventListener("wheel", onWheel);
      scene.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
      pickGlows.children.forEach((g) => (g as THREE.Mesh).geometry.dispose());
      mats.forEach((m) => m.dispose());
      [screenTex, glowTex, washTex, pickGlowTex].forEach((t) => t.dispose());
      screenMat.dispose();
      renderer.dispose();
      el.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, seatsPerRow, imax, title, poster]);

  useEffect(() => api.current?.paint(taken, selected), [taken, selected, rows, seatsPerRow, imax, title]);
  useEffect(() => api.current?.setView(view), [view, rows, seatsPerRow, imax, title]);

  return <div ref={hostRef} className="absolute inset-0 cursor-grab active:cursor-grabbing" />;
}

// ---------- screen pictures ----------

// a blurred, darkened copy of the poster filling the screen, behind everything else
function pictureBackdrop(g: CanvasRenderingContext2D, c: HTMLCanvasElement, img: HTMLImageElement, light: number) {
  const scale = Math.max(c.width / img.width, c.height / img.height) * 1.1;
  g.save();
  g.filter = `blur(${Math.round(c.height * 0.04)}px) brightness(${light})`;
  g.drawImage(img, (c.width - img.width * scale) / 2, (c.height - img.height * scale) / 2, img.width * scale, img.height * scale);
  g.restore();
}

function drawIdleScreen(c: HTMLCanvasElement, title: string, imax: boolean, img: HTMLImageElement | null) {
  const g = c.getContext("2d")!;
  if (img) {
    // poster on the screen: blurred backdrop, the poster itself and the title next to it
    pictureBackdrop(g, c, img, 0.55);
    const h = c.height * 0.84;
    const w = (img.width / img.height) * h;
    const x = c.width * 0.3 - w / 2;
    const y = (c.height - h) / 2;
    g.save();
    g.shadowColor = "rgba(0,0,0,0.6)";
    g.shadowBlur = 40;
    g.drawImage(img, x, y, w, h);
    g.restore();
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.fillStyle = "rgba(255,255,255,0.92)";
    let size = c.height * 0.11;
    const maxW = c.width * 0.5;
    g.font = `800 ${Math.round(size)}px system-ui, sans-serif`;
    while (g.measureText(title.toUpperCase()).width > maxW && size > c.height * 0.045) {
      size -= 4;
      g.font = `800 ${Math.round(size)}px system-ui, sans-serif`;
    }
    g.fillText(title.toUpperCase(), c.width * 0.45, c.height * 0.46);
    g.font = `700 ${Math.round(c.height * 0.05)}px system-ui, sans-serif`;
    g.fillStyle = "rgba(244,63,94,0.95)";
    g.fillText(imax ? "KINO • IMAX" : "KINO", c.width * 0.45, c.height * 0.6);
    return;
  }
  const grad = g.createLinearGradient(0, 0, 0, c.height);
  grad.addColorStop(0, "#f4f4f5");
  grad.addColorStop(1, "#d4d4d8");
  g.fillStyle = grad;
  g.fillRect(0, 0, c.width, c.height);
  vignette(g, c, "rgba(120,120,135,0.35)");
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "rgba(63,63,70,0.55)";
  let size = c.height * 0.13;
  g.font = `700 ${Math.round(size)}px system-ui, sans-serif`;
  while (g.measureText(title.toUpperCase()).width > c.width * 0.86 && size > c.height * 0.05) {
    size -= 4;
    g.font = `700 ${Math.round(size)}px system-ui, sans-serif`;
  }
  g.fillText(title.toUpperCase(), c.width / 2, c.height * 0.48);
  g.font = `600 ${Math.round(c.height * 0.05)}px system-ui, sans-serif`;
  g.fillStyle = "rgba(225,29,72,0.7)";
  g.fillText(imax ? "KINO • IMAX" : "KINO", c.width / 2, c.height * 0.64);
}

// the ticket for the seat, shown big on the screen once you sit down (like the end of a trailer)
function drawTicketScreen(c: HTMLCanvasElement, t: TicketLines, imax: boolean, img: HTMLImageElement | null) {
  const g = c.getContext("2d")!;
  const W = c.width;
  const H = c.height;
  if (img) pictureBackdrop(g, c, img, 0.35);
  else {
    const bg = g.createRadialGradient(W / 2, H / 2, H * 0.1, W / 2, H / 2, W * 0.6);
    bg.addColorStop(0, "#2a2a31");
    bg.addColorStop(1, "#0c0c0f");
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
  }
  // ticket card
  const tw = W * 0.68;
  const th = H * 0.62;
  const x = (W - tw) / 2;
  const y = (H - th) / 2;
  const stub = tw * 0.27;
  g.save();
  g.shadowColor = "rgba(225,29,72,0.45)";
  g.shadowBlur = 60;
  g.fillStyle = "#fafafa";
  roundRect(g, x, y, tw, th, 28);
  g.fill();
  g.restore();
  // notches and perforation
  g.fillStyle = "#16161a";
  for (const ny of [y, y + th]) {
    g.beginPath();
    g.arc(x + tw - stub, ny, 26, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = "#a1a1aa";
  g.setLineDash([14, 12]);
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(x + tw - stub, y + 40);
  g.lineTo(x + tw - stub, y + th - 40);
  g.stroke();
  g.setLineDash([]);
  // left part
  const pad = th * 0.12;
  g.textAlign = "left";
  g.textBaseline = "alphabetic";
  g.fillStyle = "#e11d48";
  g.font = `800 ${Math.round(th * 0.08)}px system-ui, sans-serif`;
  g.fillText(`KINO${imax ? " • IMAX" : ""}`, x + pad, y + pad + th * 0.06);
  g.fillStyle = "#b45309";
  g.font = `700 ${Math.round(th * 0.06)}px system-ui, sans-serif`;
  g.fillText(t.admit, x + pad, y + pad + th * 0.16);
  g.fillStyle = "#18181b";
  let size = th * 0.15;
  g.font = `800 ${Math.round(size)}px system-ui, sans-serif`;
  const maxW = tw - stub - pad * 2;
  while (g.measureText(t.title.toUpperCase()).width > maxW && size > th * 0.07) {
    size -= 4;
    g.font = `800 ${Math.round(size)}px system-ui, sans-serif`;
  }
  g.fillText(t.title.toUpperCase(), x + pad, y + th * 0.52);
  g.fillStyle = "#3f3f46";
  g.font = `600 ${Math.round(th * 0.075)}px system-ui, sans-serif`;
  g.fillText(t.when, x + pad, y + th * 0.68);
  g.fillText(t.hall, x + pad, y + th * 0.8);
  // stub: seat and price
  const sx = x + tw - stub / 2;
  g.textAlign = "center";
  g.fillStyle = "#18181b";
  const [rowPart, seatPart] = t.seat.split("•").map((s) => s.trim());
  g.font = `600 ${Math.round(th * 0.07)}px system-ui, sans-serif`;
  g.fillText(rowPart ?? "", sx, y + th * 0.3);
  g.font = `800 ${Math.round(th * 0.12)}px system-ui, sans-serif`;
  g.fillText(seatPart ?? "", sx, y + th * 0.5);
  g.fillStyle = "#e11d48";
  g.font = `800 ${Math.round(th * 0.09)}px system-ui, sans-serif`;
  g.fillText(t.price, sx, y + th * 0.75);
}

function vignette(g: CanvasRenderingContext2D, c: HTMLCanvasElement, edge: string) {
  const v = g.createRadialGradient(c.width / 2, c.height / 2, c.height * 0.2, c.width / 2, c.height / 2, c.width * 0.6);
  v.addColorStop(0, "rgba(255,255,255,0)");
  v.addColorStop(1, edge);
  g.fillStyle = v;
  g.fillRect(0, 0, c.width, c.height);
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

// a box with softly rounded edges (upholstered parts)
function roundedBox(w: number, h: number, d: number) {
  const r = Math.min(w, h, d) * 0.35;
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2 + r, -h / 2);
  shape.lineTo(w / 2 - r, -h / 2);
  shape.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  shape.lineTo(w / 2, h / 2 - r);
  shape.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  shape.lineTo(-w / 2 + r, h / 2);
  shape.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  shape.lineTo(-w / 2, -h / 2 + r);
  shape.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: d - r, bevelEnabled: true, bevelSize: r * 0.5, bevelThickness: r * 0.5, bevelSegments: 3, curveSegments: 6 });
  geo.center();
  return geo;
}

// a soft round glow ("r,g,b")
function glowTexture(rgb: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(128, 128, 20, 128, 128, 128);
  grad.addColorStop(0, `rgba(${rgb},0.6)`);
  grad.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
