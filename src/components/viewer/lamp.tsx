import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { FINISHES, KELVINS, useViewer } from "@/lib/viewer-store";

export const BULB_Y = 0.98;

function shadeGeometry(radius: number, depth: number) {
  const pts: THREE.Vector2[] = [];
  const steps = 36;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const eased = Math.sin((t * Math.PI) / 2);
    const r = Math.max(0.0015, Math.pow(eased, 0.68) * radius);
    const y = (1 - Math.pow(t, 1.05)) * depth;
    pts.push(new THREE.Vector2(r, y));
  }
  const geo = new THREE.LatheGeometry(pts, 72);
  geo.computeVertexNormals();
  return geo;
}

const hardware = new THREE.MeshStandardMaterial({
  color: "#2a2e35",
  roughness: 0.38,
  metalness: 0.72,
});

const cableMat = new THREE.MeshStandardMaterial({
  color: "#14161a",
  roughness: 0.7,
  metalness: 0.15,
});

export function Lamp() {
  const finishId = useViewer((s) => s.finish);
  const kelvinId = useViewer((s) => s.kelvin);
  const finish = FINISHES[finishId];
  const kelvin = KELVINS[kelvinId].color;

  const geos = useMemo(() => {
    const lower = shadeGeometry(0.68, 0.22);
    const lowerIn = shadeGeometry(0.63, 0.2);
    const mid = shadeGeometry(0.44, 0.16);
    const midIn = shadeGeometry(0.4, 0.145);
    const top = shadeGeometry(0.25, 0.12);
    const topIn = shadeGeometry(0.22, 0.105);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.2, 0.012, 0.06),
      new THREE.Vector3(0.42, 0.01, 0.2),
      new THREE.Vector3(0.74, 0.008, 0.26),
      new THREE.Vector3(1.12, 0.006, 0.12),
    ]);
    const cable = new THREE.TubeGeometry(curve, 40, 0.007, 8, false);
    return { lower, lowerIn, mid, midIn, top, topIn, cable };
  }, []);

  useEffect(() => {
    const current = geos;
    return () => {
      Object.values(current).forEach((geo) => geo.dispose());
    };
  }, [geos]);

  const body = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: finish.color,
        roughness: finish.roughness,
        metalness: finish.metalness,
        clearcoat: finish.clearcoat,
        clearcoatRoughness: 0.35,
        envMapIntensity: finish.env,
      }),
    // Material is created once; finish changes are lerped below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const glow = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#1a120c",
        emissive: kelvin,
        emissiveIntensity: 0.65,
        roughness: 0.55,
        metalness: 0,
        side: THREE.BackSide,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const bulbMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#fff4e6",
        emissive: kelvin,
        emissiveIntensity: 2.4,
        roughness: 0.25,
        metalness: 0,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => {
    return () => {
      body.dispose();
      glow.dispose();
      bulbMat.dispose();
    };
  }, [body, glow, bulbMat]);

  const goal = useRef(new THREE.Color(finish.color));
  const glowGoal = useRef(new THREE.Color(kelvin));
  const color = useRef(new THREE.Color(finish.color));

  useEffect(() => {
    goal.current.set(finish.color);
  }, [finish.color]);

  useEffect(() => {
    glowGoal.current.set(kelvin);
  }, [kelvin]);

  useFrame((_, raw) => {
    const delta = Math.min(raw, 0.1);
    const k = 6;
    color.current.lerp(goal.current, 1 - Math.exp(-k * delta));
    body.color.copy(color.current);
    body.roughness = THREE.MathUtils.damp(body.roughness, finish.roughness, k, delta);
    body.metalness = THREE.MathUtils.damp(body.metalness, finish.metalness, k, delta);
    body.clearcoat = THREE.MathUtils.damp(body.clearcoat, finish.clearcoat, k, delta);
    body.envMapIntensity = THREE.MathUtils.damp(body.envMapIntensity, finish.env, k, delta);
    glow.emissive.lerp(glowGoal.current, 1 - Math.exp(-k * delta));
    bulbMat.emissive.copy(glow.emissive);
  });

  return (
    <group>
      <mesh position={[0, 0.028, 0]} material={body} castShadow receiveShadow>
        <cylinderGeometry args={[0.42, 0.48, 0.056, 64]} />
      </mesh>
      <mesh position={[0, 0.07, 0]} material={body} castShadow>
        <cylinderGeometry args={[0.16, 0.22, 0.04, 48]} />
      </mesh>
      <mesh position={[0, 0.045, 0]} rotation={[Math.PI / 2, 0, 0]} material={hardware}>
        <torusGeometry args={[0.34, 0.006, 10, 64]} />
      </mesh>
      <mesh position={[0, 0.5, 0]} material={body} castShadow>
        <cylinderGeometry args={[0.022, 0.032, 0.82, 32]} />
      </mesh>
      <mesh position={[0.04, 0.42, 0]} rotation={[0, 0, Math.PI / 2]} material={hardware} castShadow>
        <cylinderGeometry args={[0.016, 0.016, 0.04, 16]} />
      </mesh>

      <group position={[0, 0.88, 0]}>
        <Shade outer={geos.lower} inner={geos.lowerIn} lip={0.66} body={body} glow={glow} />
        <Shade outer={geos.mid} inner={geos.midIn} lip={0.425} y={0.09} body={body} glow={glow} />
        <Shade outer={geos.top} inner={geos.topIn} lip={0.24} y={0.16} body={body} glow={glow} />
        <mesh position={[0, 0.3, 0]} material={body} castShadow>
          <sphereGeometry args={[0.038, 24, 24]} />
        </mesh>
      </group>

      <mesh position={[0, BULB_Y, 0]} material={bulbMat}>
        <sphereGeometry args={[0.045, 24, 24]} />
      </mesh>

      <mesh geometry={geos.cable} material={cableMat} />
    </group>
  );
}

function Shade({
  outer,
  inner,
  lip,
  y = 0,
  body,
  glow,
}: {
  outer: THREE.BufferGeometry;
  inner: THREE.BufferGeometry;
  lip: number;
  y?: number;
  body: THREE.Material;
  glow: THREE.Material;
}) {
  return (
    <group position={[0, y, 0]}>
      <mesh geometry={outer} material={body} castShadow receiveShadow />
      <mesh geometry={inner} material={glow} position={[0, 0.008, 0]} />
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} material={hardware}>
        <torusGeometry args={[lip, 0.007, 10, 72]} />
      </mesh>
    </group>
  );
}
