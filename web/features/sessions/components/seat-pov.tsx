"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import { HALL, seatSpots, type SeatSpot } from "../hall-layout";

// The hall from the inside: the camera flies in and sits down in the chosen seat.
// Drag to look around, tap another free seat to move there. A still lit screen only, no video.

type Props = {
  rows: number;
  seatsPerRow: number;
  seat: string; // where the camera sits
  taken: string[];
  selected: string[];
  vipRow: (row: number) => boolean;
  imax: boolean;
  title: string;
  onSeat: (seat: string) => void; // a free seat was tapped inside the hall
};

const COLORS = {
  free: new THREE.Color("#4a4a56"),
  vip: new THREE.Color("#b8862e"),
  picked: new THREE.Color("#e11d48"),
  taken: new THREE.Color("#141417"),
};

export default function SeatPov({ rows, seatsPerRow, seat, taken, selected, vipRow, imax, title, onSeat }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const api = useRef<{ goTo: (seat: string, fly: boolean) => void; paint: (taken: string[], selected: string[]) => void } | null>(null);
  const onSeatRef = useRef(onSeat);
  onSeatRef.current = onSeat;

  // build the scene once per hall
  useEffect(() => {
    const host = hostRef.current!;
    const { spots, aisles, width, depth } = seatSpots(rows, seatsPerRow);
    const bySeat = new Map(spots.map((s) => [s.seat, s]));
    const topFloor = (rows - 1) * HALL.rise;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    host.appendChild(renderer.domElement);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "none";

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#060608");
    scene.fog = new THREE.Fog("#060608", depth * 0.9, depth * 2.2);
    const camera = new THREE.PerspectiveCamera(62, 1, 0.05, 200);

    // screen: a wide arc on the front wall, bright but not pure white
    const screenW = Math.min(width * 0.74, 15);
    const screenH = screenW / (imax ? 1.9 : 2.39);
    const screenY = 1.6 + screenH / 2;
    const radius = screenW * 1.4;
    const arc = screenW / radius;
    const canvas = document.createElement("canvas");
    canvas.width = 2048;
    canvas.height = Math.round(2048 / (screenW / screenH));
    const g = canvas.getContext("2d")!;
    const grad = g.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, "#f4f4f5");
    grad.addColorStop(1, "#d4d4d8");
    g.fillStyle = grad;
    g.fillRect(0, 0, canvas.width, canvas.height);
    const vignette = g.createRadialGradient(canvas.width / 2, canvas.height / 2, canvas.height * 0.2, canvas.width / 2, canvas.height / 2, canvas.width * 0.6);
    vignette.addColorStop(0, "rgba(255,255,255,0)");
    vignette.addColorStop(1, "rgba(120,120,135,0.35)");
    g.fillStyle = vignette;
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = "rgba(63,63,70,0.55)";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `700 ${Math.round(canvas.height * 0.13)}px system-ui, sans-serif`;
    g.fillText(title.toUpperCase(), canvas.width / 2, canvas.height * 0.48);
    g.font = `600 ${Math.round(canvas.height * 0.05)}px system-ui, sans-serif`;
    g.fillStyle = "rgba(225,29,72,0.7)";
    g.fillText(imax ? "KINO • IMAX" : "KINO", canvas.width / 2, canvas.height * 0.64);
    const screenTex = new THREE.CanvasTexture(canvas);
    screenTex.colorSpace = THREE.SRGBColorSpace;
    // seen from inside the cylinder the texture runs backwards: flip it
    screenTex.wrapS = THREE.RepeatWrapping;
    screenTex.repeat.x = -1;
    const screen = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, screenH, 64, 1, true, Math.PI - arc / 2, arc),
      new THREE.MeshBasicMaterial({ map: screenTex, side: THREE.DoubleSide, toneMapped: false, color: new THREE.Color(0.84, 0.85, 0.88) }),
    );
    screen.position.set(0, screenY, radius + 0.6);
    scene.add(screen);
    // soft frame of light around the screen
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(screenW * 1.25, screenH * 1.5),
      new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, depthWrite: false, opacity: 0.55, toneMapped: false }),
    );
    glow.position.set(0, screenY, 0.3);
    scene.add(glow);

    // light: the screen lights the room, a dim fill keeps the dark parts readable
    RectAreaLightUniformsLib.init();
    const screenLight = new THREE.RectAreaLight("#e0ecff", 9, screenW, screenH);
    screenLight.position.set(0, screenY, 0.7);
    screenLight.lookAt(0, screenY, 10);
    scene.add(screenLight);
    scene.add(new THREE.HemisphereLight("#5a5a6a", "#141418", 1.6));
    // dim house lights from the ceiling, so the rows and walls read in the dark
    for (const z of [depth * 0.35, depth * 0.75]) {
      const house = new THREE.PointLight("#ffe2c0", 6, depth, 1.6);
      house.position.set(0, topFloor + 5, z);
      scene.add(house);
    }
    scene.add(new THREE.AmbientLight("#ffffff", 0.12));

    // room: floor, stepped rows, walls, ceiling
    const dark = new THREE.MeshStandardMaterial({ color: "#16161b", roughness: 0.95 });
    const wallMat = new THREE.MeshStandardMaterial({ color: "#24242c", roughness: 1 });
    const carpet = new THREE.MeshStandardMaterial({ color: "#1d1418", roughness: 1 });
    const box = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      scene.add(m);
      return m;
    };
    box(width, 0.1, depth, carpet, 0, -0.05, depth / 2);
    for (let r = 2; r <= rows; r++) {
      const zFront = HALL.firstRow + (r - 1) * HALL.rowDepth - HALL.rowDepth / 2;
      const h = (r - 1) * HALL.rise;
      const zBack = r === rows ? depth : zFront + HALL.rowDepth;
      box(width, h, zBack - zFront, dark, 0, h / 2, (zFront + zBack) / 2);
    }
    const wallH = Math.max(screenY + screenH / 2 + 2.5, topFloor + 4.5);
    box(0.2, wallH, depth, wallMat, -width / 2 - 0.1, wallH / 2, depth / 2);
    box(0.2, wallH, depth, wallMat, width / 2 + 0.1, wallH / 2, depth / 2);
    box(width, wallH, 0.2, wallMat, 0, wallH / 2, depth + 0.1);
    box(width, wallH, 0.2, new THREE.MeshStandardMaterial({ color: "#101014", roughness: 1 }), 0, wallH / 2, -0.1);
    box(width, 0.2, depth, new THREE.MeshStandardMaterial({ color: "#0c0c0f" }), 0, wallH, depth / 2);
    // a low stage in front of the screen
    box(screenW * 1.05, 0.5, 1.4, dark, 0, 0.25, 0.8);

    // little lights: warm sconces on the side walls, crimson strips on the aisle steps
    const warm = new THREE.MeshBasicMaterial({ color: "#f6c27a", toneMapped: false });
    const crimson = new THREE.MeshBasicMaterial({ color: "#e11d48", toneMapped: false });
    for (let z = 3; z < depth - 1; z += 3.2) {
      box(0.06, 0.35, 0.16, warm, -width / 2 + 0.03, 3.2, z);
      box(0.06, 0.35, 0.16, warm, width / 2 - 0.03, 3.2, z);
      const lamp = new THREE.PointLight("#f6c27a", 1.2, 4, 2);
      lamp.position.set(-width / 2 + 0.4, 3.2, z);
      scene.add(lamp);
      const lamp2 = lamp.clone();
      lamp2.position.x = width / 2 - 0.4;
      scene.add(lamp2);
    }
    for (let r = 1; r <= rows; r++) {
      const zFront = HALL.firstRow + (r - 1) * HALL.rowDepth - HALL.rowDepth / 2;
      const y = (r - 1) * HALL.rise + 0.012;
      for (const ax of [...aisles, -width / 2 + HALL.sideGap / 2, width / 2 - HALL.sideGap / 2]) box(0.7, 0.02, 0.03, crimson, ax, y, zFront + 0.02);
    }

    // seats: one instanced mesh per part, coloured per seat
    const n = spots.length;
    const cushion = new THREE.InstancedMesh(roundedBox(0.5, 0.13, 0.48), new THREE.MeshStandardMaterial({ roughness: 0.75 }), n);
    const back = new THREE.InstancedMesh(roundedBox(0.52, 0.62, 0.1), new THREE.MeshStandardMaterial({ roughness: 0.75 }), n);
    const arms = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.08, 0.46), new THREE.MeshStandardMaterial({ color: "#0f0f12", roughness: 0.6 }), n * 2);
    const base = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.36, 0.38), new THREE.MeshStandardMaterial({ color: "#0d0d10", roughness: 0.9 }), n);
    const m4 = new THREE.Matrix4();
    spots.forEach((s, i) => {
      cushion.setMatrixAt(i, m4.makeTranslation(s.x, s.y + 0.44, s.z));
      back.setMatrixAt(i, m4.makeRotationX(-0.18).setPosition(s.x, s.y + 0.78, s.z + 0.26));
      base.setMatrixAt(i, m4.makeTranslation(s.x, s.y + 0.18, s.z + 0.02));
      arms.setMatrixAt(i * 2, m4.makeTranslation(s.x - 0.29, s.y + 0.62, s.z + 0.02));
      arms.setMatrixAt(i * 2 + 1, m4.makeTranslation(s.x + 0.29, s.y + 0.62, s.z + 0.02));
    });
    scene.add(cushion, back, arms, base);

    function paint(takenNow: string[], selectedNow: string[]) {
      const t = new Set(takenNow);
      const p = new Set(selectedNow);
      spots.forEach((s, i) => {
        const c = t.has(s.seat) ? COLORS.taken : p.has(s.seat) ? COLORS.picked : vipRow(s.row) ? COLORS.vip : COLORS.free;
        cushion.setColorAt(i, c);
        back.setColorAt(i, c);
      });
      cushion.instanceColor!.needsUpdate = true;
      back.instanceColor!.needsUpdate = true;
      requestRender();
    }

    // camera: a smooth flight from the back of the hall into the seat, then free looking around
    const lookTarget = new THREE.Vector3(0, screenY - 0.3, 0);
    const from = { pos: new THREE.Vector3(0, topFloor + 4.2, depth - 0.6), look: lookTarget.clone() };
    const to = { pos: new THREE.Vector3(), look: lookTarget.clone() };
    let flight: { start: number; dur: number } | null = null;
    let yaw = 0;
    let pitch = 0;
    let current: SeatSpot | null = null;

    function eyeOf(s: SeatSpot) {
      return new THREE.Vector3(s.x, s.y + HALL.eye, s.z + 0.12);
    }
    function goTo(seatId: string, fly: boolean) {
      const s = bySeat.get(seatId);
      if (!s) return;
      from.pos.copy(current || !fly ? camera.position : from.pos);
      if (!current && !fly) from.pos.copy(eyeOf(s));
      to.pos.copy(eyeOf(s));
      // people look at the middle of the screen, a little toward it from the side seats
      to.look.set(s.x * 0.25, screenY - screenH * 0.32, 0);
      from.look.copy(current ? to.look : lookTarget);
      current = s;
      yaw = 0;
      pitch = 0;
      flight = { start: performance.now(), dur: fly ? 1500 : 0 };
      requestRender();
    }

    let frame = 0;
    function requestRender() {
      if (!frame) frame = requestAnimationFrame(draw);
    }
    function draw(now: number) {
      frame = 0;
      if (flight) {
        const k = flight.dur ? Math.min(1, (now - flight.start) / flight.dur) : 1;
        const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        // fly over the rows (an arc), not through them
        camera.position.lerpVectors(from.pos, to.pos, e);
        camera.position.y += Math.sin(Math.PI * e) * (from.pos.distanceTo(to.pos) > 2 ? 1.2 : 0.3);
        const look = new THREE.Vector3().lerpVectors(from.look, to.look, e);
        camera.lookAt(look);
        if (k >= 1) flight = null;
        else frame = requestAnimationFrame(draw);
      } else if (current) {
        camera.position.copy(eyeOf(current));
        camera.lookAt(to.look);
        camera.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), yaw);
        camera.rotateX(pitch);
      }
      renderer.render(scene, camera);
    }

    // size follows the box
    const resize = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      // narrow phones: a wider view so the whole screen fits
      camera.fov = w / h < 0.9 ? 80 : 66;
      camera.updateProjectionMatrix();
      requestRender();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();

    // drag to look around; a tap (no drag) on a free seat moves there
    const el = renderer.domElement;
    let press: { x: number; y: number; yaw: number; pitch: number; moved: boolean } | null = null;
    const ray = new THREE.Raycaster();
    const onDown = (e: PointerEvent) => {
      press = { x: e.clientX, y: e.clientY, yaw, pitch, moved: false };
      el.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!press || flight) return;
      const dx = e.clientX - press.x;
      const dy = e.clientY - press.y;
      if (Math.abs(dx) + Math.abs(dy) > 5) press.moved = true;
      yaw = THREE.MathUtils.clamp(press.yaw + dx * 0.0045, -1.1, 1.1);
      pitch = THREE.MathUtils.clamp(press.pitch + dy * 0.0035, -0.45, 0.35);
      requestRender();
    };
    const onUp = (e: PointerEvent) => {
      const p = press;
      press = null;
      if (!p || p.moved) return;
      const r = el.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
      const hit = ray.intersectObjects([cushion, back], false)[0];
      if (hit?.instanceId != null) onSeatRef.current(spots[hit.instanceId].seat);
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", () => (press = null));

    camera.position.copy(from.pos);
    camera.lookAt(lookTarget);
    api.current = { goTo, paint };

    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      api.current = null;
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
        (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((m) => m.dispose());
      });
      screenTex.dispose();
      renderer.dispose();
      el.remove();
    };
    // the hall is rebuilt only when its shape changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, seatsPerRow, imax, title]);

  useEffect(() => api.current?.paint(taken, selected), [taken, selected, rows, seatsPerRow, imax, title]);
  useEffect(() => {
    api.current?.goTo(seat, true);
  }, [seat, rows, seatsPerRow, imax, title]);

  return <div ref={hostRef} className="absolute inset-0 cursor-grab active:cursor-grabbing" />;
}

// a box with softly rounded edges (seat cushions and backs)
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

// soft halo used around the screen
function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(128, 128, 30, 128, 128, 128);
  grad.addColorStop(0, "rgba(200,220,255,0.55)");
  grad.addColorStop(1, "rgba(200,220,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
