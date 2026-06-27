// Three.js 3D Academic Crest Visualizer

let scene, camera, renderer;
let mainObject, torusRing, particles;
let mouseX = 0, mouseY = 0;
let targetX = 0, targetY = 0;

const windowHalfX = window.innerWidth / 2;
const windowHalfY = window.innerHeight / 2;

export function init3DScene(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  
  // Clear any existing contents
  container.innerHTML = '';
  
  const width = container.clientWidth;
  const height = container.clientHeight || 350;
  
  // Scene Setup
  scene = new THREE.Scene();
  
  // Camera Setup
  camera = new THREE.PerspectiveCamera(45, width / height, 1, 1000);
  camera.position.z = 180;
  
  // Renderer Setup
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);
  
  // Lights
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
  scene.add(ambientLight);
  
  const pointLight1 = new THREE.PointLight(0xffd700, 2, 250);
  pointLight1.position.set(50, 50, 50);
  scene.add(pointLight1);
  
  const pointLight2 = new THREE.PointLight(0x3498db, 1.5, 250);
  pointLight2.position.set(-50, -50, 50);
  scene.add(pointLight2);
  
  // 3D Objects Group
  mainObject = new THREE.Group();
  scene.add(mainObject);
  
  // 1. Central Knowledge Core: Double Pyramidal Octahedron
  const coreGeo = new THREE.OctahedronGeometry(25, 0);
  const coreMat = new THREE.MeshPhongMaterial({
    color: 0xd4af37,
    emissive: 0x3a2c05,
    specular: 0xffffff,
    shininess: 30,
    wireframe: true
  });
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  mainObject.add(coreMesh);
  
  // Inner solid core
  const solidCoreGeo = new THREE.OctahedronGeometry(12, 0);
  const solidCoreMat = new THREE.MeshPhongMaterial({
    color: 0x112240,
    emissive: 0x0a1628,
    shininess: 10,
    transparent: true,
    opacity: 0.8
  });
  const solidCoreMesh = new THREE.Mesh(solidCoreGeo, solidCoreMat);
  mainObject.add(solidCoreMesh);
  
  // 2. Education Ring (Outer Torus)
  const torusGeo = new THREE.TorusGeometry(38, 1.5, 8, 48);
  const torusMat = new THREE.MeshPhongMaterial({
    color: 0x3498db,
    emissive: 0x071e3d,
    wireframe: true
  });
  torusRing = new THREE.Mesh(torusGeo, torusMat);
  torusRing.rotation.x = Math.PI / 2.5;
  mainObject.add(torusRing);
  
  // 3. Starfield Dust Particles
  const particleGeo = new THREE.BufferGeometry();
  const particleCount = 200;
  const positions = new Float32Array(particleCount * 3);
  
  for (let i = 0; i < particleCount * 3; i += 3) {
    // Generate random coordinates in a sphere
    const u = Math.random();
    const v = Math.random();
    const theta = u * 2.0 * Math.PI;
    const phi = Math.acos(2.0 * v - 1.0);
    const r = 60 + Math.random() * 40; // distance from center
    
    positions[i] = r * Math.sin(phi) * Math.cos(theta);
    positions[i+1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i+2] = r * Math.cos(phi);
  }
  
  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  
  // Create circular canvas texture for soft glowing particles
  const pCanvas = document.createElement('canvas');
  pCanvas.width = 16;
  pCanvas.height = 16;
  const pCtx = pCanvas.getContext('2d');
  const grad = pCtx.createRadialGradient(8, 8, 0, 8, 8, 8);
  grad.addColorStop(0, 'rgba(255,215,0,1)');
  grad.addColorStop(1, 'rgba(255,215,0,0)');
  pCtx.fillStyle = grad;
  pCtx.fillRect(0, 0, 16, 16);
  const pTexture = new THREE.CanvasTexture(pCanvas);
  
  const particleMat = new THREE.PointsMaterial({
    size: 3,
    map: pTexture,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    opacity: 0.7
  });
  
  particles = new THREE.Points(particleGeo, particleMat);
  scene.add(particles);
  
  // Listeners
  document.addEventListener('mousemove', onMouseMove);
  window.addEventListener('resize', onWindowResize);
  
  // Start animate loop
  animate();
}

function onMouseMove(event) {
  mouseX = (event.clientX - windowHalfX) * 0.05;
  mouseY = (event.clientY - windowHalfY) * 0.05;
}

function onWindowResize() {
  const container = renderer.domElement.parentElement;
  if (!container) return;
  const width = container.clientWidth;
  const height = container.clientHeight || 350;
  
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
}

function animate() {
  requestAnimationFrame(animate);
  
  // Slow autonomous rotations
  if (mainObject) {
    mainObject.rotation.y += 0.008;
    mainObject.rotation.x += 0.004;
  }
  
  if (torusRing) {
    torusRing.rotation.z -= 0.01;
  }
  
  if (particles) {
    particles.rotation.y -= 0.002;
  }
  
  // Interactive mouse tilt responsive calculations
  targetX = mouseX * 0.15;
  targetY = mouseY * 0.15;
  
  if (mainObject) {
    mainObject.position.x += (targetX - mainObject.position.x) * 0.05;
    mainObject.position.y += (-targetY - mainObject.position.y) * 0.05;
  }
  
  renderer.render(scene, camera);
}
