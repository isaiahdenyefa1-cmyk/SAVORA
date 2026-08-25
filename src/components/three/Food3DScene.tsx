import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface Food3DSceneProps {
  onExploreClick?: () => void;
  onOrderClick?: () => void;
}

export const Food3DScene: React.FC<Food3DSceneProps> = ({ onExploreClick, onOrderClick }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [webGLSupported, setWebGLSupported] = useState(true);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Check WebGL support
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (!gl) {
        setWebGLSupported(false);
        return;
      }
    } catch {
      setWebGLSupported(false);
      return;
    }

    // 1. Scene & Camera Setup
    const scene = new THREE.Scene();
    const width = container.clientWidth;
    const height = container.clientHeight || 500;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 1000);
    camera.position.set(0, 0.8, 6.2);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;

    container.appendChild(renderer.domElement);

    // 2. Lighting Setup
    const ambientLight = new THREE.AmbientLight(0xfff5ea, 1.2);
    scene.add(ambientLight);

    const mainSpot = new THREE.SpotLight(0xffb84d, 5.5, 20, Math.PI / 4, 0.4, 1.2);
    mainSpot.position.set(3.5, 5, 4.5);
    mainSpot.castShadow = true;
    mainSpot.shadow.mapSize.width = 1024;
    mainSpot.shadow.mapSize.height = 1024;
    scene.add(mainSpot);

    const rimLight = new THREE.DirectionalLight(0xf59e0b, 3.2);
    rimLight.position.set(-4, 3, -3);
    scene.add(rimLight);

    const softFill = new THREE.PointLight(0xffffff, 1.8, 10);
    softFill.position.set(0, -2, 3);
    scene.add(softFill);

    // 3. Burger Master Group
    const burgerGroup = new THREE.Group();
    scene.add(burgerGroup);

    // Materials
    const bunMaterial = new THREE.MeshStandardMaterial({
      color: 0xd9822b,
      roughness: 0.45,
      metalness: 0.05,
    });

    const pattyMaterial = new THREE.MeshStandardMaterial({
      color: 0x3d2314,
      roughness: 0.85,
      bumpScale: 0.05,
    });

    const cheeseMaterial = new THREE.MeshStandardMaterial({
      color: 0xffa000,
      roughness: 0.3,
      metalness: 0.1,
    });

    const tomatoMaterial = new THREE.MeshStandardMaterial({
      color: 0xd32f2f,
      roughness: 0.25,
      metalness: 0.15,
    });

    const lettuceMaterial = new THREE.MeshStandardMaterial({
      color: 0x4caf50,
      roughness: 0.5,
      side: THREE.DoubleSide,
    });

    const sesameMaterial = new THREE.MeshStandardMaterial({
      color: 0xfff8e7,
      roughness: 0.3,
    });

    // Top Bun Dome
    const topBunGeo = new THREE.SphereGeometry(1.4, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2);
    const topBun = new THREE.Mesh(topBunGeo, bunMaterial);
    topBun.scale.set(1.1, 0.7, 1.1);
    topBun.position.y = 0.65;
    topBun.castShadow = true;
    topBun.receiveShadow = true;
    burgerGroup.add(topBun);

    // Sesame Seeds on Top Bun
    const seedGeo = new THREE.ConeGeometry(0.025, 0.06, 6);
    seedGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 45; i++) {
      const seed = new THREE.Mesh(seedGeo, sesameMaterial);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * (Math.PI / 3);
      const r = 1.41;
      seed.position.x = r * Math.sin(phi) * Math.cos(theta) * 1.1;
      seed.position.z = r * Math.sin(phi) * Math.sin(theta) * 1.1;
      seed.position.y = r * Math.cos(phi) * 0.7 + 0.65;
      seed.lookAt(seed.position.x * 2, seed.position.y * 2, seed.position.z * 2);
      burgerGroup.add(seed);
    }

    // Tomato Slices (2 overlapping)
    const tomatoGeo = new THREE.CylinderGeometry(1.2, 1.2, 0.14, 24);
    const tomato1 = new THREE.Mesh(tomatoGeo, tomatoMaterial);
    tomato1.position.set(-0.25, 0.45, 0.1);
    tomato1.rotation.set(0.08, 0.2, -0.05);
    tomato1.castShadow = true;
    burgerGroup.add(tomato1);

    const tomato2 = new THREE.Mesh(tomatoGeo, tomatoMaterial);
    tomato2.position.set(0.3, 0.43, -0.15);
    tomato2.rotation.set(-0.06, -0.3, 0.07);
    tomato2.castShadow = true;
    burgerGroup.add(tomato2);

    // Melted Cheddar Slice with Droop Corners
    const cheeseGeo = new THREE.BoxGeometry(2.3, 0.08, 2.3, 4, 1, 4);
    const pos = cheeseGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      if (Math.abs(x) > 0.9 && Math.abs(z) > 0.9) {
        pos.setY(i, pos.getY(i) - 0.22); // corner droop
      }
    }
    cheeseGeo.computeVertexNormals();
    const cheese = new THREE.Mesh(cheeseGeo, cheeseMaterial);
    cheese.position.y = 0.22;
    cheese.rotation.y = Math.PI / 4;
    cheese.castShadow = true;
    burgerGroup.add(cheese);

    // Thick Angus Patty
    const pattyGeo = new THREE.CylinderGeometry(1.42, 1.45, 0.52, 32);
    const patty = new THREE.Mesh(pattyGeo, pattyMaterial);
    patty.position.y = -0.12;
    patty.castShadow = true;
    patty.receiveShadow = true;
    burgerGroup.add(patty);

    // Fresh Wavy Lettuce
    const lettuceGeo = new THREE.RingGeometry(0.3, 1.7, 32, 8);
    const lPos = lettuceGeo.attributes.position;
    for (let i = 0; i < lPos.count; i++) {
      const u = lPos.getX(i);
      const v = lPos.getY(i);
      const dist = Math.sqrt(u * u + v * v);
      if (dist > 0.8) {
        lPos.setZ(i, Math.sin(u * 8) * Math.cos(v * 8) * 0.18);
      }
    }
    lettuceGeo.computeVertexNormals();
    const lettuce = new THREE.Mesh(lettuceGeo, lettuceMaterial);
    lettuce.rotation.x = -Math.PI / 2;
    lettuce.position.y = -0.42;
    lettuce.castShadow = true;
    burgerGroup.add(lettuce);

    // Bottom Bun
    const botBunGeo = new THREE.CylinderGeometry(1.35, 1.15, 0.45, 32);
    const botBun = new THREE.Mesh(botBunGeo, bunMaterial);
    botBun.position.y = -0.68;
    botBun.castShadow = true;
    botBun.receiveShadow = true;
    burgerGroup.add(botBun);

    // 4. Floating Culinary Particles (Golden Sparks / Seasoning Specks)
    const particleCount = 75;
    const particleGeo = new THREE.BufferGeometry();
    const particlePositions = new Float32Array(particleCount * 3);
    const particleScales = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      particlePositions[i * 3] = (Math.random() - 0.5) * 7;
      particlePositions[i * 3 + 1] = (Math.random() - 0.5) * 5 + 0.5;
      particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 4;
      particleScales[i] = Math.random() * 0.08 + 0.02;
    }
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));

    const particleMat = new THREE.PointsMaterial({
      color: 0xf59e0b,
      size: 0.08,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // 5. Ambient Floating Ingredients (Orbiting Cherry Tomato & Basil Leaf)
    const orbitGroup = new THREE.Group();
    scene.add(orbitGroup);

    // Mini floating cherry tomato
    const miniTomatoGeo = new THREE.SphereGeometry(0.22, 16, 16);
    const miniTomato = new THREE.Mesh(miniTomatoGeo, tomatoMaterial);
    miniTomato.position.set(2.2, 0.6, 0.5);
    orbitGroup.add(miniTomato);

    // Mini floating herb leaf
    const herbGeo = new THREE.ConeGeometry(0.18, 0.4, 4);
    herbGeo.rotateZ(Math.PI / 3);
    const herb = new THREE.Mesh(herbGeo, lettuceMaterial);
    herb.position.set(-2.1, -0.4, 0.8);
    orbitGroup.add(herb);

    // 6. Interactive Mouse & Animation Loop
    let mouseX = 0;
    let mouseY = 0;
    let targetRotationY = 0;
    let targetRotationX = 0;

    const handleMouseMove = (event: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
      mouseX = x;
      mouseY = y;
      targetRotationY = x * 0.45;
      targetRotationX = -y * 0.35;
    };

    window.addEventListener('mousemove', handleMouseMove);

    // Handle Window Resize via ResizeObserver
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const newW = entry.contentRect.width;
        const newH = entry.contentRect.height || 500;
        if (newW > 0 && newH > 0) {
          camera.aspect = newW / newH;
          camera.updateProjectionMatrix();
          renderer.setSize(newW, newH);
        }
      }
    });
    resizeObserver.observe(container);

    let animationFrameId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // Gentle floating bob
      burgerGroup.position.y = Math.sin(elapsedTime * 1.5) * 0.12;

      // Base auto-rotation + mouse easing
      burgerGroup.rotation.y += 0.006;
      burgerGroup.rotation.y += (targetRotationY - burgerGroup.rotation.y) * 0.05;
      burgerGroup.rotation.x += (targetRotationX - burgerGroup.rotation.x) * 0.05;

      // Orbiting ingredients rotation
      orbitGroup.rotation.y = elapsedTime * 0.4;
      miniTomato.rotation.x = elapsedTime;
      herb.rotation.y = elapsedTime * 1.2;

      // Particles slow shimmering
      particles.rotation.y = elapsedTime * 0.05;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      resizeObserver.disconnect();
      cancelAnimationFrame(animationFrameId);
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      id="hero-3d-canvas-container"
      className="relative w-full h-[480px] md:h-[580px] lg:h-[640px] flex items-center justify-center cursor-grab active:cursor-grabbing"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* 3D Glowing Ambient Halo Background */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-72 h-72 md:w-96 md:h-96 rounded-full bg-amber-500/15 blur-3xl" />
        <div className="w-48 h-48 rounded-full bg-amber-400/10 blur-2xl -translate-y-6" />
      </div>

      {/* Fallback for non-WebGL devices */}
      {!webGLSupported && (
        <div className="relative z-10 flex flex-col items-center justify-center text-center p-6">
          <img
            src="https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80"
            alt="SAVORA Royal Truffle Burger"
            className="w-72 h-72 md:w-96 md:h-96 object-cover rounded-full shadow-2xl shadow-amber-500/20 border-4 border-amber-500/30"
          />
        </div>
      )}

      {/* Floating 3D Badge Overlay */}
      <div className="absolute bottom-6 right-6 md:right-12 z-20 pointer-events-auto bg-[#151515]/80 backdrop-blur-md border border-white/10 px-4 py-2.5 rounded-2xl flex items-center gap-3 shadow-xl">
        <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
        <div className="text-left">
          <p className="text-[11px] text-zinc-400 font-medium uppercase tracking-wider">Chef's Selection</p>
          <p className="text-xs text-white font-semibold">Interactive 3D Artisanal Burger</p>
        </div>
      </div>
    </div>
  );
};
