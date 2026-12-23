import * as THREE from 'three';
import { BIKES } from '../data';
import { type Frame, RiderModel } from './models';

const FRAME: Record<string, Frame> = { cub: 'Cub', so: 'So', con: 'Con' };

/** Chụp từng xe của người chơi thành ảnh cho tiệm xe. Dùng chung renderer của game, nên gọi xong phải đặt lại cỡ khung hình. */
export function bikePhotos(renderer: THREE.WebGLRenderer, env: THREE.Texture | null): Record<string, string> {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(18, 1.6, 0.1, 50);
  scene.background = new THREE.Color(0xe9d3a4);
  scene.environment = env;
  scene.environmentIntensity = 0.8;
  const sun = new THREE.DirectionalLight(0xfff0d8, 3), floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xe9d3a4, roughness: 1 }));
  sun.position.set(-3, 5, -3);
  sun.castShadow = floor.receiveShadow = true;
  sun.shadow.mapSize.setScalar(1024);
  Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2 });
  sun.shadow.bias = -0.001;
  scene.add(sun, floor);
  camera.position.set(-3.6, 1.7, -3.7);
  camera.lookAt(0, 0.55, 0);
  renderer.setPixelRatio(1);
  renderer.setSize(640, 400, false);
  const photos: Record<string, string> = {};
  for (const b of BIKES) {
    const model = new RiderModel(FRAME[b.id], { body: b.color, shirt: 0, helmet: 0 });
    model.setFar(false, true);
    model.body.visible = false;
    scene.add(model.root);
    renderer.render(scene, camera);
    photos[b.id] = renderer.domElement.toDataURL('image/webp', 0.9);
    scene.remove(model.root);
    model.root.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
  }
  floor.geometry.dispose();
  floor.material.dispose();
  sun.dispose();
  return photos;
}
