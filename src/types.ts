import * as THREE from 'three';

export interface BallPhysics {
  id: number;
  radius: number;
  mass: number;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  meshGroup: THREE.Group;
  sphere: THREE.Mesh;        // inner sphere mesh (for live visual scaling in shape mode)
  material: THREE.MeshPhysicalMaterial; // for live scroll-driven colour morphing
  role: 'pastel' | 'light' | 'medium' | 'deep' | 'glass'; // which palette slot this ball uses
  isGlass: boolean;
  visualScale: number;       // current animated visual scale
  color: THREE.Color;
  restPosition: THREE.Vector3;
  shapeTarget: THREE.Vector3; // target position when balls form the Mickey silhouette
  angleY: number; // custom rotation angle for ornament caps
  angleZ: number;
}

// Drives the scroll-reactive physics + the loader→reveal handshake.
export interface SceneControl {
  progress: number; // scroll position expressed as a float section index (0 = hero, 1 = drop, 2 = shape)
  started: boolean; // flips true once the loader reveal completes — releases the entrance fly-in
}

export interface SimulationParams {
  gravity: number;
  rebound: number;
  mouseRepelForce: number;
  mouseRepelRadius: number;
  damping: number; // friction
  centerAttractForce: number; // float stability
  bounciness: number; // sphere collision restitution
}
