import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { useVideoConfig } from "remotion";
import type { CameraState } from "../lib/anim";
import type { Vec3 } from "../lib/types";

const CameraRig: React.FC<{ cam: CameraState; offset?: Vec3 }> = ({ cam, offset = [0, 0, 0] }) => {
  const camera = useThree((s) => s.camera) as import("three").PerspectiveCamera;
  camera.position.set(cam.pos[0] + offset[0], cam.pos[1] + offset[1], cam.pos[2] + offset[2]);
  camera.fov = cam.fov;
  camera.near = 0.05;
  camera.far = 900;
  camera.lookAt(cam.target[0] + offset[0], cam.target[1] + offset[1], cam.target[2]);
  if (cam.roll) camera.rotateZ(cam.roll);
  camera.updateProjectionMatrix();
  return null;
};

/** Procedural studio environment for physically based reflections (no network assets). */
const StudioEnv: React.FC<{ intensity?: number }> = ({ intensity = 0.6 }) => {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const tex = useMemo(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const t = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    return t;
  }, [gl]);
  scene.environment = tex;
  scene.environmentIntensity = intensity;
  return null;
};

/**
 * Block until the GPU has finished the frame. Without this, ANGLE+NVIDIA screenshots sometimes caught a
 * half-drawn frame (the last-drawn meshes missing / split tiles) — 03 matchstick.
 */
const GpuFinish: React.FC = () => {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  scene.onAfterRender = () => gl.getContext().finish();
  return null;
};

/** One 3D viewport. All animation inside must be driven by useCurrentFrame(). */
export const Stage: React.FC<{ cam: CameraState; shakeOffset?: Vec3; children: React.ReactNode; realistic?: boolean }> = ({
  cam,
  shakeOffset,
  children,
  realistic = false,
}) => {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas
      width={width}
      height={height}
      shadows={realistic ? "soft" : true}
      flat={!realistic}
      gl={{ antialias: true, preserveDrawingBuffer: true, toneMappingExposure: realistic ? 1.05 : 1 }}
      camera={{ fov: cam.fov, position: cam.pos, near: 0.05, far: 900 }}
      style={{ position: "absolute", inset: 0 }}
    >
      <CameraRig cam={cam} offset={shakeOffset} />
      <GpuFinish />
      {realistic ? <StudioEnv /> : null}
      {children}
    </ThreeCanvas>
  );
};
