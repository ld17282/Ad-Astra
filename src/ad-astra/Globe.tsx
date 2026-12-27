"use client";

import { OrbitControls, useTexture } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState, type ComponentRef, type RefObject } from "react";
import * as THREE from "three";
import { onGlobe, sunAt } from "./geo";
import type { Launch } from "./launches";
import {
  airFrag,
  beamFrag,
  cloudFrag,
  plainVert,
  ringFrag,
  surfaceFrag,
  surfaceVert,
  tronAirFrag,
  tronFrag,
} from "./shaders";

export type Look = "tron" | "real";

export type GlobeProps = {
  look: Look;
  launch?: Launch;
  /** the moment whose sunlight falls on the globe. Left out, it is always now */
  lightAt?: number;
  /** folder that holds the textures */
  assets: string;
  still: boolean;
};

function useStill() {
  const [still, setStill] = useState(false);
  useEffect(() => {
    const m = matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setStill(m.matches);
    on();
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return still;
}

const textures = (assets: string) => ["day", "night", "spec", "clouds"].map((n) => `${assets}/earth-${n}.webp`);

function Earth({ look, assets, lightAt, still }: Pick<GlobeProps, "look" | "assets" | "lightAt" | "still">) {
  const [day, night, spec, clouds] = useTexture(textures(assets));
  const tron = look === "tron";
  const { surface, cloud, air, shared } = useMemo(() => {
    for (const t of [day, night, spec, clouds]) {
      t.wrapS = THREE.RepeatWrapping;
      t.anisotropy = 16;
      t.needsUpdate = true;
    }
    day.colorSpace = night.colorSpace = THREE.SRGBColorSpace;
    const shared = { uSun: { value: sunAt(Date.now()) }, uDrift: { value: 0 }, uClouds: { value: clouds } };
    return {
      shared,
      surface: new THREE.ShaderMaterial({
        vertexShader: surfaceVert,
        fragmentShader: tron ? tronFrag : surfaceFrag,
        uniforms: { ...shared, uDay: { value: day }, uNight: { value: night }, uSpec: { value: spec } },
      }),
      cloud: new THREE.ShaderMaterial({
        vertexShader: surfaceVert,
        fragmentShader: cloudFrag,
        uniforms: shared,
        transparent: true,
        depthWrite: false,
      }),
      air: new THREE.ShaderMaterial({
        vertexShader: surfaceVert,
        fragmentShader: tron ? tronAirFrag : airFrag,
        uniforms: shared,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    };
  }, [day, night, spec, clouds, tron]);

  useEffect(
    () => () => {
      surface.dispose();
      cloud.dispose();
      air.dispose();
    },
    [surface, cloud, air],
  );

  useFrame((_, dt) => {
    const goal = sunAt(lightAt ?? Date.now());
    const sun = shared.uSun.value;
    // a flip from day to night can be exactly opposite, so nudge it off the straight line
    if (sun.dot(goal) < -0.995) sun.x += 0.05;
    sun.lerp(goal, still ? 1 : 1 - Math.exp(-dt * 2.6)).normalize();
    if (!still) shared.uDrift.value -= dt * 0.00035;
  });

  return (
    <>
      <mesh material={surface}>
        <sphereGeometry args={[1, 160, 120]} />
      </mesh>
      {!tron && (
        <mesh material={cloud} scale={1.006}>
          <sphereGeometry args={[1, 160, 120]} />
        </mesh>
      )}
      <mesh material={air} scale={1.06}>
        <sphereGeometry args={[1, 128, 96]} />
      </mesh>
    </>
  );
}

/** "Launch Complex 1, Mahia Peninsula, New Zealand" without its middle */
const shortPlace = (place: string) => {
  const parts = place.split(", ");
  return parts.length > 2 ? `${parts[0]}, ${parts[parts.length - 1]}` : place;
};

const UP = new THREE.Vector3(0, 1, 0);
const OUT = new THREE.Vector3(0, 0, 1);
const BEAM = 0.2;

function Site({ launch, still, label, look }: { launch: Launch; still: boolean; look: Look; label: RefObject<HTMLDivElement | null> }) {
  const time = useMemo(() => ({ value: still ? 0.9 : 0 }), [still]);
  const { at, dir, flat, upright } = useMemo(() => {
    const dir = onGlobe(launch.lat, launch.lon).normalize();
    return {
      dir,
      at: dir.clone().multiplyScalar(1.009),
      flat: new THREE.Quaternion().setFromUnitVectors(OUT, dir),
      upright: new THREE.Quaternion().setFromUnitVectors(UP, dir),
    };
  }, [launch.lat, launch.lon]);
  const uniforms = useMemo(() => ({ uTime: time }), [time]);

  const tip = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }, dt) => {
    if (!still) time.value += dt;
    if (!label.current) return;
    // hide the name once its place turns behind the horizon
    const facing = dir.dot(camera.position) > 1.03;
    label.current.style.opacity = facing ? "1" : "0";
    tip.copy(dir).multiplyScalar(1.009 + BEAM).project(camera);
    // slide it sideways when it would run off the edge of a narrow screen
    const room = label.current.offsetWidth / 2 + 10;
    const x = Math.min(Math.max((tip.x * 0.5 + 0.5) * size.width, room), size.width - room);
    const y = (0.5 - tip.y * 0.5) * size.height;
    label.current.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, calc(-100% - 0.35rem))`;
  });

  // the Tron look gives the launch site the strongest light on the globe
  const big = look === "tron";
  const glow = { uniforms, transparent: true, depthWrite: false, vertexShader: plainVert } as const;
  return (
    <>
      <mesh position={at} quaternion={flat}>
        <planeGeometry args={big ? [0.27, 0.27] : [0.15, 0.15]} />
        <shaderMaterial {...glow} fragmentShader={ringFrag} />
      </mesh>
      <mesh position={dir.clone().multiplyScalar(1.009 + BEAM / 2)} quaternion={upright}>
        <cylinderGeometry args={big ? [0.003, 0.0065, BEAM, 12, 1, true] : [0.0014, 0.0035, BEAM, 12, 1, true]} />
        <shaderMaterial {...glow} fragmentShader={beamFrag} blending={THREE.AdditiveBlending} />
      </mesh>
    </>
  );
}

function Stars() {
  const geo = useMemo(() => {
    const n = 2600;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const z = rnd() * 2 - 1;
      const a = rnd() * Math.PI * 2;
      const r = Math.sqrt(1 - z * z);
      pos.set([r * Math.cos(a) * 40, z * 40, r * Math.sin(a) * 40], i * 3);
      c.setHSL(rnd() > 0.75 ? 0.09 : 0.58, 0.5, 0.75).multiplyScalar(0.12 + 0.88 * rnd() ** 5);
      col.set([c.r, c.g, c.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  }, []);
  return (
    <points geometry={geo}>
      <pointsMaterial size={1.7} sizeAttenuation={false} vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

/** Frames the globe beside the text, flies to each launch site, and lets a drag take over */
function Rig({ launch, still }: { launch?: Launch; still: boolean }) {
  const { camera, size } = useThree();
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const goal = useRef<THREE.Spherical | null>(null);
  const placed = useRef(false);
  const wide = size.width >= 900;

  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const { width: w, height: h } = size;
    if (wide) cam.setViewOffset(w, h, -w * 0.2, h * 0.035, w, h);
    else cam.setViewOffset(w, h, 0, 0, w, h);
    cam.updateProjectionMatrix();
    return () => cam.clearViewOffset();
  }, [camera, size, wide]);

  const lat = launch?.lat;
  const lon = launch?.lon;
  useEffect(() => {
    // the globe's width sets the distance on a tall screen, its height on a wide one
    const fit = wide ? 1 : Math.max(1, 0.92 / (size.width / size.height));
    const dist = 3.75 * fit;
    // look from a little south of the site, so its beam stands up, and from the side with more land in view
    const p =
      lat === undefined || lon === undefined
        ? onGlobe(10, -70, dist)
        : onGlobe(Math.max(lat - 17, -52), lon + (lon > 90 ? -22 : 22), dist);
    const s = new THREE.Spherical().setFromVector3(p);
    if (!placed.current || still) {
      camera.position.copy(p);
      controls.current?.update();
      placed.current = lat !== undefined;
      goal.current = null;
    } else goal.current = s;
  }, [camera, lat, lon, wide, size.width, size.height, still]);

  useFrame((_, dt) => {
    if (!goal.current) return;
    const now = new THREE.Spherical().setFromVector3(camera.position);
    const g = goal.current;
    const turn = Math.atan2(Math.sin(g.theta - now.theta), Math.cos(g.theta - now.theta));
    const k = 1 - Math.exp(-Math.min(dt, 0.12) * 2.8);
    now.theta += turn * k;
    now.phi += (g.phi - now.phi) * k;
    now.radius += (g.radius - now.radius) * k;
    camera.position.setFromSpherical(now);
    if (Math.abs(turn) + Math.abs(g.phi - now.phi) + Math.abs(g.radius - now.radius) < 0.0008) goal.current = null;
  });

  return (
    <OrbitControls
      ref={controls}
      enableZoom={false}
      enablePan={false}
      rotateSpeed={0.42}
      dampingFactor={0.06}
      minPolarAngle={0.35}
      maxPolarAngle={Math.PI - 0.35}
      onStart={() => (goal.current = null)}
    />
  );
}

export default function Globe({ look, launch, lightAt, assets, still: forced }: GlobeProps) {
  const still = useStill() || forced;
  // start the images while the 3D view is still setting itself up
  useState(() => useTexture.preload(textures(assets)));
  const box = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(true);

  // no drawing while the globe is scrolled out of sight
  useEffect(() => {
    if (!box.current) return;
    const o = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    o.observe(box.current);
    return () => o.disconnect();
  }, []);

  return (
    <div ref={box} className="aa-canvas">
      <Canvas
        dpr={[1, 2]}
        frameloop={seen ? "always" : "never"}
        camera={{ fov: 36, near: 0.1, far: 100, position: [0, 1, 3.6] }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        // up and down swipes still scroll the page on a phone
        style={{ touchAction: "pan-y" }}
        onCreated={({ gl }) => {
          gl.domElement.style.touchAction = "pan-y";
        }}
      >
        {look === "real" && <Stars />}
        <Suspense fallback={null}>
          <Earth look={look} assets={assets} lightAt={lightAt} still={still} />
          {launch && <Site look={look} launch={launch} still={still} label={label} />}
        </Suspense>
        <Rig launch={launch} still={still} />
      </Canvas>
      {launch && (
        <div ref={label} className="aa-site">
          <strong>{shortPlace(launch.place)}</strong>
          <span>{launch.pad}</span>
        </div>
      )}
    </div>
  );
}
