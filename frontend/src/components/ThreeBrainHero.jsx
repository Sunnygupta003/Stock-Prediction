import React, { useEffect, useRef, useState } from 'react';

export default function ThreeBrainHero() {
  const mountRef = useRef(null);
  const [hasWebGL, setHasWebGL] = useState(true);
  const [isLowPower, setIsLowPower] = useState(false);

  useEffect(() => {
    // Check WebGL availability
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!gl) {
      setHasWebGL(false);
      return;
    }

    // Check device capability
    if (window.innerWidth < 768 || navigator.hardwareConcurrency < 4) {
      setIsLowPower(true);
    }

    let scene, camera, renderer, particles, lines;
    let animationFrameId;
    let mouseX = 0;
    let mouseY = 0;

    let targetRotationX = 0;
    let targetRotationY = 0;

    const width = mountRef.current.clientWidth || 500;
    const height = mountRef.current.clientHeight || 500;

    // Dynamically load Three.js to guarantee smooth rendering
    import('three')
      .then((THREE) => {
        if (!mountRef.current) return;

        scene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
        camera.position.z = 240;

        renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
        renderer.setSize(width, height);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        mountRef.current.appendChild(renderer.domElement);

        // Generate Brain Geometry (Two hemispheres + brainstem)
        const particleCount = 1400;
        const positions = new Float32Array(particleCount * 3);
        const colors = new Float32Array(particleCount * 3);

        const cyanColor = new THREE.Color(0x38bdf8);
        const indigoColor = new THREE.Color(0x818cf8);
        const violetColor = new THREE.Color(0xc084fc);

        const pointsArray = [];

        for (let i = 0; i < particleCount; i++) {
          // Brain hemisphere parametric shape
          const hemisphere = Math.random() > 0.5 ? 1 : -1;
          const u = Math.random() * Math.PI * 2;
          const v = (Math.random() - 0.5) * Math.PI;

          const r = 58 + Math.sin(u * 3) * 6 + Math.cos(v * 4) * 5;
          const x = (r * Math.cos(v) * Math.sin(u) + hemisphere * 14) * 0.9;
          const y = r * Math.sin(v) * 0.95 + (Math.sin(u * 2) * 5);
          const z = r * Math.cos(v) * Math.cos(u) * 1.15;

          positions[i * 3] = x;
          positions[i * 3 + 1] = y;
          positions[i * 3 + 2] = z;

          pointsArray.push(new THREE.Vector3(x, y, z));

          // Color blend
          const t = (x + 60) / 120;
          const pointColor = t > 0.5 ? cyanColor.clone().lerp(indigoColor, (t - 0.5) * 2) : indigoColor.clone().lerp(violetColor, t * 2);
          colors[i * 3] = pointColor.r;
          colors[i * 3 + 1] = pointColor.g;
          colors[i * 3 + 2] = pointColor.b;
        }

        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

        // Create round glowing particle texture
        const pCanvas = document.createElement('canvas');
        pCanvas.width = 32;
        pCanvas.height = 32;
        const pCtx = pCanvas.getContext('2d');
        const pGrad = pCtx.createRadialGradient(16, 16, 0, 16, 16, 16);
        pGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        pGrad.addColorStop(0.3, 'rgba(56, 189, 248, 0.8)');
        pGrad.addColorStop(0.7, 'rgba(99, 102, 241, 0.3)');
        pGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        pCtx.fillStyle = pGrad;
        pCtx.fillRect(0, 0, 32, 32);

        const pTexture = new THREE.CanvasTexture(pCanvas);

        const material = new THREE.PointsMaterial({
          size: 3.8,
          vertexColors: true,
          map: pTexture,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });

        particles = new THREE.Points(geometry, material);
        scene.add(particles);

        // Synaptic Connecting Lines (sample nearest neighbors)
        const linePositions = [];
        const maxDist = 20;
        const step = 8; // skip points to keep 60fps
        for (let i = 0; i < pointsArray.length; i += step) {
          for (let j = i + 1; j < pointsArray.length; j += step) {
            const dist = pointsArray[i].distanceTo(pointsArray[j]);
            if (dist < maxDist) {
              linePositions.push(
                pointsArray[i].x, pointsArray[i].y, pointsArray[i].z,
                pointsArray[j].x, pointsArray[j].y, pointsArray[j].z
              );
            }
          }
        }

        const lineGeo = new THREE.BufferGeometry();
        lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
        const lineMat = new THREE.LineBasicMaterial({
          color: 0x0ea5e9,
          transparent: true,
          opacity: 0.16,
          blending: THREE.AdditiveBlending
        });

        lines = new THREE.LineSegments(lineGeo, lineMat);
        scene.add(lines);

        // Mouse Parallax
        const handleMouseMove = (event) => {
          const rect = mountRef.current?.getBoundingClientRect();
          if (!rect) return;
          const x = (event.clientX - rect.left) / rect.width - 0.5;
          const y = (event.clientY - rect.top) / rect.height - 0.5;
          mouseX = x * 0.8;
          mouseY = y * 0.8;
        };

        window.addEventListener('mousemove', handleMouseMove);

        // Resize handler
        const handleResize = () => {
          if (!mountRef.current || !renderer || !camera) return;
          const newW = mountRef.current.clientWidth;
          const newH = mountRef.current.clientHeight;
          camera.aspect = newW / newH;
          camera.updateProjectionMatrix();
          renderer.setSize(newW, newH);
        };
        window.addEventListener('resize', handleResize);

        // Animation Loop
        let clock = new THREE.Clock();

        const animate = () => {
          animationFrameId = requestAnimationFrame(animate);
          const delta = clock.getDelta();
          const elapsedTime = clock.getElapsedTime();

          // Smooth idle rotation
          targetRotationY += 0.005;
          particles.rotation.y = targetRotationY + mouseX * 0.4;
          particles.rotation.x = Math.sin(elapsedTime * 0.5) * 0.08 + mouseY * 0.3;
          
          if (lines) {
            lines.rotation.y = particles.rotation.y;
            lines.rotation.x = particles.rotation.x;
          }

          // Gentle breathing pulsation
          const scale = 1 + Math.sin(elapsedTime * 1.5) * 0.025;
          particles.scale.set(scale, scale, scale);
          if (lines) lines.scale.set(scale, scale, scale);

          renderer.render(scene, camera);
        };

        animate();

        return () => {
          window.removeEventListener('mousemove', handleMouseMove);
          window.removeEventListener('resize', handleResize);
          cancelAnimationFrame(animationFrameId);
          if (renderer && renderer.domElement && mountRef.current) {
            mountRef.current.removeChild(renderer.domElement);
          }
        };
      })
      .catch((err) => {
        console.warn('Three.js failed to initialize, falling back to static visual:', err);
        setHasWebGL(false);
      });
  }, []);

  return (
    <div className="three-brain-wrapper" style={{ position: 'relative', width: '100%', height: '100%', minHeight: '440px' }}>
      {/* 3D Canvas Container */}
      <div
        ref={mountRef}
        style={{
          width: '100%',
          height: '100%',
          minHeight: '440px',
          display: hasWebGL ? 'block' : 'none'
        }}
      />

      {/* Fallback & Ambient Background Image */}
      {(!hasWebGL || isLowPower) && (
        <div
          className="fallback-brain-image"
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <img
            src="/images/hero_brain.jpg"
            alt="3D Neural Network Simulation"
            loading="lazy"
            style={{
              width: '90%',
              maxHeight: '420px',
              objectFit: 'contain',
              filter: 'drop-shadow(0 0 35px rgba(56, 189, 248, 0.4))'
            }}
          />
        </div>
      )}

      {/* Subtle Bottom Glow Overlay */}
      <div
        style={{
          position: 'absolute',
          bottom: '0',
          left: '10%',
          right: '10%',
          height: '120px',
          background: 'radial-gradient(ellipse at bottom, rgba(14, 165, 233, 0.22) 0%, transparent 70%)',
          pointerEvents: 'none'
        }}
      />
    </div>
  );
}
