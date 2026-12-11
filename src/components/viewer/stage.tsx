import { useEffect, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import { KELVINS, useViewer } from "@/lib/viewer-store";
import { BULB_Y, Lamp } from "@/components/viewer/lamp";

const HOME_POS = new THREE.Vector3(0.74, 0.82, 1.27);
const HOME_TARGET = new THREE.Vector3(0, 0.58, 0);
const MIN_DIST = 0.95;
const MAX_DIST = 4.2;

type Anim = { pos: THREE.Vector3; target: THREE.Vector3 };

export default function Stage() {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const anim = useRef<Anim | null>(null);
  const [scripted, setScripted] = useState(false);
  const auto = useViewer((s) => s.autoRotate);
  const interacting = useViewer((s) => s.interacting);
  const setInteracting = useViewer((s) => s.setInteracting);
  const hold = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (hold.current !== null) window.clearTimeout(hold.current);
    };
  }, []);

  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ position: [HOME_POS.x, HOME_POS.y, HOME_POS.z], fov: 32, near: 0.08, far: 40 }}
      gl={{ antialias: true, alpha: false, powerPreference: "default", failIfMajorPerformanceCaveat: false }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NoToneMapping;
        gl.outputColorSpace = THREE.SRGBColorSpace;
        gl.setClearColor("#121418");
      }}
    >
      <color attach="background" args={["#121418"]} />
      <fog attach="fog" args={["#121418", 6.5, 13]} />
      <Studio />
      <Lamp />
      <mesh position={[0, -0.03, 0]} receiveShadow>
        <cylinderGeometry args={[1.28, 1.28, 0.06, 80]} />
        <meshStandardMaterial color="#1a1d22" roughness={0.45} metalness={0.28} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.062, 0]} receiveShadow>
        <circleGeometry args={[14, 64]} />
        <meshStandardMaterial color="#121418" roughness={0.94} metalness={0} />
      </mesh>
      <ContactShadows position={[0, 0.002, 0]} opacity={0.45} scale={5.5} blur={2.4} far={1.5} resolution={512} color="#000000" />
      <CameraDriver controlsRef={controlsRef} anim={anim} onScripted={setScripted} />
      <FitFov />
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        rotateSpeed={0.72}
        zoomSpeed={0.7}
        autoRotate={auto && !interacting && !scripted}
        autoRotateSpeed={0.85}
        minDistance={MIN_DIST}
        maxDistance={MAX_DIST}
        minPolarAngle={0.28}
        maxPolarAngle={Math.PI * 0.49}
        target={[HOME_TARGET.x, HOME_TARGET.y, HOME_TARGET.z]}
        onStart={() => {
          anim.current = null;
          setScripted(false);
          if (hold.current !== null) window.clearTimeout(hold.current);
          setInteracting(true);
        }}
        onEnd={() => {
          hold.current = window.setTimeout(() => setInteracting(false), 700);
        }}
      />
    </Canvas>
  );
}

function Studio() {
  const key = useViewer((s) => s.keyLight);
  const fill = useViewer((s) => s.fillLight);
  const rim = useViewer((s) => s.rimLight);
  const kelvinId = useViewer((s) => s.kelvin);
  const bulb = KELVINS[kelvinId].color;

  return (
    <>
      <hemisphereLight args={["#d5dce6", "#1a1d22", 0.42]} />
      <directionalLight
        position={[4.6, 6.5, 3.4]}
        intensity={0.35 + (key / 100) * 2.8}
        color="#fff8f2"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={0.5}
        shadow-camera-far={18}
        shadow-camera-left={-3}
        shadow-camera-right={3}
        shadow-camera-top={3}
        shadow-camera-bottom={-3}
        shadow-bias={-0.00025}
        shadow-normalBias={0.04}
      />
      <directionalLight position={[-4.4, 2.8, 2.6]} intensity={(fill / 100) * 1.05} color="#e4ecf6" />
      <directionalLight position={[-1.4, 3.6, -4.4]} intensity={(rim / 100) * 1.7} color="#f5f7fb" />
      <spotLight
        position={[0, BULB_Y, 0]}
        angle={0.9}
        penumbra={0.72}
        intensity={18 + (key / 100) * 10}
        distance={3.4}
        decay={2}
        color={bulb}
      />
      <Environment resolution={256} frames={2} environmentIntensity={1}>
        <Lightformer form="rect" intensity={3.2} position={[0, 4.2, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[7, 7, 1]} color="#f5f7f8" />
        <Lightformer form="rect" intensity={2.4} position={[4.2, 2.2, 3.2]} scale={[3.5, 4, 1]} color="#ffffff" />
        <Lightformer form="rect" intensity={1.3} position={[-4.6, 1.6, 1.2]} scale={[3, 5, 1]} color="#d5deea" />
        <Lightformer form="rect" intensity={2.1} position={[0.4, 2.4, -4.6]} scale={[6, 2.4, 1]} color="#f7f4ef" />
      </Environment>
    </>
  );
}

function FitFov() {
  const camera = useThree((s) => s.camera);
  const width = useThree((s) => s.size.width);
  useEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    camera.fov = width < 720 ? 38 : 32;
    camera.updateProjectionMatrix();
  }, [camera, width]);
  return null;
}

function CameraDriver({
  controlsRef,
  anim,
  onScripted,
}: {
  controlsRef: RefObject<OrbitControlsImpl | null>;
  anim: RefObject<Anim | null>;
  onScripted: (v: boolean) => void;
}) {
  const camera = useThree((s) => s.camera);
  const zoomNonce = useViewer((s) => s.zoomNonce);
  const zoomDir = useViewer((s) => s.zoomDir);
  const resetNonce = useViewer((s) => s.resetNonce);
  const offset = useRef(new THREE.Vector3());

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    controls.target.copy(HOME_TARGET);
    controls.update();
  }, [controlsRef]);

  useEffect(() => {
    if (resetNonce === 0) return;
    anim.current = { pos: HOME_POS.clone(), target: HOME_TARGET.clone() };
    onScripted(true);
  }, [resetNonce, anim, onScripted]);

  useEffect(() => {
    if (zoomNonce === 0) return;
    const controls = controlsRef.current;
    if (!controls) return;
    const base = anim.current?.pos ?? camera.position;
    const target = anim.current?.target ?? controls.target;
    offset.current.copy(base).sub(target);
    const next = THREE.MathUtils.clamp(offset.current.length() * (zoomDir < 0 ? 0.78 : 1.28), MIN_DIST, MAX_DIST);
    offset.current.setLength(next);
    anim.current = { pos: target.clone().add(offset.current), target: target.clone() };
    onScripted(true);
  }, [zoomNonce, zoomDir, anim, camera, controlsRef, onScripted]);

  useFrame((state, raw) => {
    const controls = controlsRef.current;
    const current = anim.current;
    if (controls && current) {
      const delta = Math.min(raw, 0.1);
      const t = 1 - Math.exp(-6.5 * delta);
      camera.position.lerp(current.pos, t);
      controls.target.lerp(current.target, t);
      camera.lookAt(controls.target);
      if (camera.position.distanceTo(current.pos) < 0.012 && controls.target.distanceTo(current.target) < 0.012) {
        camera.position.copy(current.pos);
        controls.target.copy(current.target);
        camera.lookAt(controls.target);
        anim.current = null;
        onScripted(false);
      }
    }
    // A positive useFrame priority skips R3F's own render, so this frame has to draw.
    state.gl.render(state.scene, state.camera);
  }, 1);

  return null;
}
