// src/components/EnergyPlane.tsx
import { useRef, useMemo, useEffect } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useFBO } from "@react-three/drei";
import * as THREE from "three";

import sim from "../shaders/sim.glsl";
import displayFrag from "../shaders/display.glsl";
import vertex from "../shaders/vertex.glsl";

export default function EnergyPlane() {
  const pointer = useRef( new THREE.Vector2(0.5, 0.5));
  const { gl, size } = useThree();

  useEffect(() => {
  const handleMouseMove = (e: MouseEvent) => {
    pointer.current.x = e.clientX / window.innerWidth;
    pointer.current.y = 1 - e.clientY / window.innerHeight; // flip Y
  };
  window.addEventListener("mousemove", handleMouseMove);
  return () => window.removeEventListener("mousemove", handleMouseMove);
}, []);

  // ping-pong FBOs (use floating type for smoother accumulation)
  const fboA = useFBO(size.width, size.height, {
    depthBuffer: false,
    stencilBuffer: false,
    type: THREE.HalfFloatType,
    generateMipmaps: false,
  });
  const fboB = useFBO(size.width, size.height, {
    depthBuffer: false,
    stencilBuffer: false,
    type: THREE.HalfFloatType,
    generateMipmaps: false,
  });
  const readFBO = useRef(fboA);
  const writeFBO = useRef(fboB);

  // state for mouse/presence
  const prevMouse = useRef(new THREE.Vector2(0.5, 0.5));
  const presence = useRef(0);
  const tmpVec = useRef(new THREE.Vector2());

  // Simulation material
  const simMaterial = useMemo(() => new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: sim,
      uniforms: {
        uPrevField: { value: null as THREE.Texture | null },
        uResolution: { value: new THREE.Vector2(size.width, size.height) },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uVelocity: { value: 0.0 },
        uPresence: { value: 0.0 },
        uDelta: { value: 1 / 60 },
        uDiffusion: { value: 1.5 },
        uDecay: { value: 0.8 },
        uInjectRadius: { value: 0.06 },
      },
      depthTest: false,
      depthWrite: false,
    
  }), [size.width, size.height]);

  // Display material (renders the field to screen)
  const displayMaterial = useMemo(() => new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: displayFrag,
      uniforms: {
        uField: { value: null },
        uTime: { value: 0.0 },
      },
      depthTest: false,
      depthWrite: false,
  }), []);

  const timeRef = useRef(0);

  // build a small scene for the simulation pass (orthographic)
  const simScene = useMemo(() => {
    const scene = new THREE.Scene();
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const geo = new THREE.PlaneGeometry(2, 2);
    const mesh = new THREE.Mesh(geo, simMaterial);
    mesh.frustumCulled = false;
    scene.add(mesh);
    (scene as any).camera = cam;
    (scene as any).mesh = mesh;
    return scene;
  }, [simMaterial]);


  // keep FBOs in sync on resize
  useEffect(() => {
    readFBO.current = fboA;
    writeFBO.current = fboB;
    simMaterial.uniforms.uResolution.value.set(size.width, size.height);
  }, [size.width, size.height, fboA, fboB, simMaterial]);

  // clear FBOs once at start
  useEffect(() => {
    const old = gl.getRenderTarget();
    [readFBO.current, writeFBO.current].forEach(fbo =>{
        gl.setRenderTarget(fbo);
        gl.setClearColor(new THREE.Color(0,0,0),1);
        gl.clear(true,true);
    });
    gl.setRenderTarget(old);
  }, [gl]);

  const displayMaterialRef = useRef<THREE.ShaderMaterial>(null);

  useFrame((state, dt) => {
    //normalized -1..1
    const mouseUV = tmpVec.current.copy(pointer.current);

    // velocity
    const dist = mouseUV.distanceTo(prevMouse.current);
    const velocity = dist / Math.max(dt, 1e-6);

    // presence grows faster as mouse moves
    const isMoving = velocity > 0.01;
    if (isMoving) {
      presence.current = Math.min(presence.current + dt * 2.0, 1.0); // Faster growth
    } else {
      presence.current = Math.max(presence.current - dt * 0.3, 0.0); // Slower decay
    }
    prevMouse.current.copy(mouseUV);

    // set sim uniforms
    simMaterial.uniforms.uPrevField.value = readFBO.current.texture;
    (simMaterial.uniforms.uMouse.value as THREE.Vector2).copy(mouseUV);
    simMaterial.uniforms.uVelocity.value = velocity;
    simMaterial.uniforms.uPresence.value = presence.current;
    simMaterial.uniforms.uDelta.value = dt;

    // render sim into writeFBO
    gl.setRenderTarget(writeFBO.current);
    gl.setClearColor(new THREE.Color(0, 0, 0), 1);
    gl.clear(true, true);
    gl.render((simScene as any), (simScene as any).camera);

    // swap FBOs
    const tmp = readFBO.current;
    readFBO.current = writeFBO.current;
    writeFBO.current = tmp;

    // update display material
    if(displayMaterialRef.current) {
    displayMaterialRef.current.uniforms.uField.value = readFBO.current.texture;
    displayMaterialRef.current.uniforms.uTime.value = timeRef.current;
  }
  
  gl.setRenderTarget(null);
 });
  


  return (
    <>
      <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={displayMaterialRef}
        attach="material"
        vertexShader={vertex}
        fragmentShader={displayFrag}
        uniforms={{
          uField: { value: null },
          uTime: { value: 0.0 },
        }}
        depthTest={false}
        depthWrite={false}
      />
    </mesh>
    </>
 );
}
