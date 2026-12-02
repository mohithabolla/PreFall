import React, { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGlobal } from '../context/GlobalContext';

export default function HumanModel() {
  const { isFalling, motionState, sensorData, modelResetCounter } = useGlobal();
  const animState = isFalling || motionState === 'FALL_DETECTED' ? 'FALL_DETECTED' : motionState;

  const group = useRef<THREE.Group>(null);
  const leftLeg = useRef<THREE.Mesh>(null);
  const rightLeg = useRef<THREE.Mesh>(null);
  const leftArm = useRef<THREE.Mesh>(null);
  const rightArm = useRef<THREE.Mesh>(null);
  const airbagChest = useRef<THREE.Mesh>(null);
  const airbagNeck = useRef<THREE.Mesh>(null);
  const baselineRef = useRef<{ ax: number; ay: number; az: number } | null>(null);
  const calibrationRef = useRef<Array<{ ax: number; ay: number; az: number }>>([]);
  const smoothOrientationRef = useRef({ pitch: 0, roll: 0, yaw: 0 });
  const [fallStartTime, setFallStartTime] = useState<number | null>(null);

  const resetModelPose = () => {
    if (!group.current) return;
    group.current.rotation.set(0, 0, 0);
    group.current.position.set(0, 0, 0);
    if (airbagChest.current) {
      airbagChest.current.visible = false;
      airbagChest.current.scale.set(1, 1, 1);
    }
    if (airbagNeck.current) {
      airbagNeck.current.visible = false;
      airbagNeck.current.scale.set(1, 1, 1);
    }
  };

  useEffect(() => {
    if (animState === 'FALL_DETECTED') {
      setFallStartTime((value) => value || Date.now());
    } else {
      setFallStartTime(null);
      resetModelPose();
    }
  }, [animState]);

  useEffect(() => {
    baselineRef.current = null;
    calibrationRef.current = [];
    smoothOrientationRef.current = { pitch: 0, roll: 0, yaw: 0 };
    setFallStartTime(null);
    resetModelPose();
  }, [modelResetCounter]);

  const getOrientation = () => {
    if (!baselineRef.current && sensorData.magnitude > 0.8 && sensorData.magnitude < 1.2) {
      calibrationRef.current.push({ ax: sensorData.ax, ay: sensorData.ay, az: sensorData.az });
      if (calibrationRef.current.length >= 30) {
        const sum = calibrationRef.current.reduce(
          (acc, sample) => ({ ax: acc.ax + sample.ax, ay: acc.ay + sample.ay, az: acc.az + sample.az }),
          { ax: 0, ay: 0, az: 0 },
        );
        baselineRef.current = {
          ax: sum.ax / calibrationRef.current.length,
          ay: sum.ay / calibrationRef.current.length,
          az: sum.az / calibrationRef.current.length,
        };
      }
    }

    const baseline = baselineRef.current || { ax: 0, ay: 0, az: 1 };
    const ax = sensorData.ax - baseline.ax;
    const ay = sensorData.ay - baseline.ay;
    const az = sensorData.az - baseline.az + 1;
    const pitch = Math.atan2(ax, Math.sqrt(ay * ay + az * az));
    const roll = Math.atan2(ay, Math.sqrt(ax * ax + az * az));
    const yaw = THREE.MathUtils.degToRad(sensorData.gz) * 0.004;

    // Low-pass smoothing keeps the avatar responsive without accumulating drift.
    smoothOrientationRef.current.pitch = THREE.MathUtils.lerp(smoothOrientationRef.current.pitch, THREE.MathUtils.clamp(pitch, -0.55, 0.55), 0.08);
    smoothOrientationRef.current.roll = THREE.MathUtils.lerp(smoothOrientationRef.current.roll, THREE.MathUtils.clamp(roll, -0.55, 0.55), 0.08);
    smoothOrientationRef.current.yaw = THREE.MathUtils.lerp(smoothOrientationRef.current.yaw, THREE.MathUtils.clamp(yaw, -0.2, 0.2), 0.04);
    return smoothOrientationRef.current;
  };

  useFrame((stateClock) => {
    const t = stateClock.clock.getElapsedTime();
    if (!group.current) return;
    const { pitch, roll, yaw } = getOrientation();

    if (animState === 'IDLE') {
      if (leftLeg.current) leftLeg.current.rotation.x = THREE.MathUtils.lerp(leftLeg.current.rotation.x, 0, 0.1);
      if (rightLeg.current) rightLeg.current.rotation.x = THREE.MathUtils.lerp(rightLeg.current.rotation.x, 0, 0.1);
      if (leftArm.current) leftArm.current.rotation.x = THREE.MathUtils.lerp(leftArm.current.rotation.x, 0, 0.1);
      if (rightArm.current) rightArm.current.rotation.x = THREE.MathUtils.lerp(rightArm.current.rotation.x, 0, 0.1);
      group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, pitch, 0.1);
      group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, yaw, 0.08);
      group.current.rotation.z = THREE.MathUtils.lerp(group.current.rotation.z, roll, 0.1);
      group.current.position.y = THREE.MathUtils.lerp(group.current.position.y, 0, 0.1);
    }

    switch (animState) {
      case 'WALKING': {
        const speed = 6;
        const legAngle = Math.sin(t * speed) * 0.45; // Reduced from 0.5 for stability
        const armAngle = Math.cos(t * speed) * 0.35; // Reduced from 0.4 for stability
        
        if (leftLeg.current) leftLeg.current.rotation.x = THREE.MathUtils.lerp(leftLeg.current.rotation.x, legAngle, 0.15);
        if (rightLeg.current) rightLeg.current.rotation.x = THREE.MathUtils.lerp(rightLeg.current.rotation.x, -legAngle, 0.15);
        if (leftArm.current) leftArm.current.rotation.x = THREE.MathUtils.lerp(leftArm.current.rotation.x, armAngle, 0.15);
        if (rightArm.current) rightArm.current.rotation.x = THREE.MathUtils.lerp(rightArm.current.rotation.x, -armAngle, 0.15);
        
        group.current.position.y = Math.abs(Math.sin(t * speed * 2)) * 0.05;
        group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, pitch * 0.45, 0.08);
        group.current.rotation.z = THREE.MathUtils.lerp(group.current.rotation.z, roll * 0.45, 0.08);
        break;
      }
      case 'RUNNING': {
        const speed = 12;
        const legAngle = THREE.MathUtils.clamp(Math.sin(t * speed) * 0.8, -0.7, 0.7);
        const armAngle = THREE.MathUtils.clamp(Math.cos(t * speed) * 0.7, -0.6, 0.6);

        if (leftLeg.current) leftLeg.current.rotation.x = THREE.MathUtils.lerp(leftLeg.current.rotation.x, legAngle, 0.2);
        if (rightLeg.current) rightLeg.current.rotation.x = THREE.MathUtils.lerp(rightLeg.current.rotation.x, -legAngle, 0.2);
        if (leftArm.current) leftArm.current.rotation.x = THREE.MathUtils.lerp(leftArm.current.rotation.x, armAngle, 0.2);
        if (rightArm.current) rightArm.current.rotation.x = THREE.MathUtils.lerp(rightArm.current.rotation.x, -armAngle, 0.2);
        
        group.current.position.y = Math.abs(Math.sin(t * speed * 2)) * 0.12;
        group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, 0.25 + pitch * 0.35, 0.1);
        group.current.rotation.z = THREE.MathUtils.lerp(group.current.rotation.z, roll * 0.5, 0.08);
        break;
      }
      case 'RANDOM_MOVEMENT': {
        const shake = Math.sin(t * 28) * 0.12;
        group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, pitch + shake, 0.18);
        group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, yaw + Math.cos(t * 23) * 0.08, 0.18);
        group.current.rotation.z = THREE.MathUtils.lerp(group.current.rotation.z, roll - shake, 0.18);
        if (leftArm.current) leftArm.current.rotation.z = THREE.MathUtils.lerp(leftArm.current.rotation.z, Math.sin(t * 16) * 0.4, 0.2);
        if (rightArm.current) rightArm.current.rotation.z = THREE.MathUtils.lerp(rightArm.current.rotation.z, Math.cos(t * 16) * 0.4, 0.2);
        break;
      }
      case 'FALL_DETECTED': {
        const elapsed = fallStartTime ? (Date.now() - fallStartTime) / 1000 : 0;
        const progress = Math.min(elapsed / 0.5, 1);
        group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, -Math.PI / 2, 0.1);
        group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, 0, 0.1);
        group.current.rotation.z = THREE.MathUtils.lerp(group.current.rotation.z, 0, 0.1);
        group.current.position.y = THREE.MathUtils.lerp(group.current.position.y, -0.9, 0.1);
        
        // Stabilize limbs during fall
        if (leftLeg.current) leftLeg.current.rotation.x = THREE.MathUtils.lerp(leftLeg.current.rotation.x, 0.1, 0.1);
        if (rightLeg.current) rightLeg.current.rotation.x = THREE.MathUtils.lerp(rightLeg.current.rotation.x, -0.1, 0.1);
        
        if (airbagChest.current) {
          airbagChest.current.visible = true;
          airbagChest.current.scale.set(1 + progress * 0.5, 1 + progress * 0.3, 1 + progress * 0.8);
        }
        if (airbagNeck.current) {
          airbagNeck.current.visible = true;
          airbagNeck.current.scale.set(1 + progress * 0.4, 1 + progress * 0.4, 1 + progress * 0.4);
        }
        break;
      }
    }
  });

  return (
    <group ref={group}>
      <mesh ref={airbagChest} position={[0, 0.5, 0]} visible={false}>
        <boxGeometry args={[0.45, 0.65, 0.25]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={0.95} roughness={0} />
      </mesh>
      <mesh ref={airbagNeck} position={[0, 0.85, 0]} visible={false}>
        <cylinderGeometry args={[0.15, 0.2, 0.15, 32]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={0.95} />
      </mesh>
      <mesh position={[0, 0.5, 0]} castShadow>
        <boxGeometry args={[0.4, 0.6, 0.2]} />
        <meshStandardMaterial color={animState === 'FALL_DETECTED' ? '#ef4444' : '#387ADF'} />
      </mesh>
      <mesh position={[0, 1, 0]} castShadow>
        <sphereGeometry args={[0.15, 32, 32]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <mesh ref={leftLeg} position={[-0.1, 0.15, 0]} castShadow>
        <boxGeometry args={[0.14, 0.45, 0.14]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      <mesh ref={rightLeg} position={[0.1, 0.15, 0]} castShadow>
        <boxGeometry args={[0.14, 0.45, 0.14]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      <mesh ref={leftArm} position={[-0.28, 0.55, 0]} castShadow>
        <boxGeometry args={[0.12, 0.5, 0.12]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      <mesh ref={rightArm} position={[0.28, 0.55, 0]} castShadow>
        <boxGeometry args={[0.12, 0.5, 0.12]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      {animState === 'FALL_DETECTED' && (
        <mesh position={[0, 0.5, 0]}>
          <ringGeometry args={[1.5, 1.6, 32]} />
          <meshBasicMaterial color="#ff0000" transparent opacity={0.3} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
}
