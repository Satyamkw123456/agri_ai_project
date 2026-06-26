"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { FontLoader } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import Link from "next/link";

export default function Hero3D() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;

    /* ─── Renderer ──────────────────────────────────────────────── */
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(55, container.clientWidth / container.clientHeight, 0.1, 2000);
    camera.position.set(0, 2, 28);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.3;
    container.appendChild(renderer.domElement);

    /* ─── Controls ──────────────────────────────────────────────── */
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 8;
    controls.maxDistance = 60;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.45;
    controls.target.set(0, 1, 0);

    /* ─── Lighting ──────────────────────────────────────────────── */
    const ambientLight = new THREE.AmbientLight(0x203020, 0.6);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xffd580, 2.2);
    sunLight.position.set(12, 18, 10);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 80;
    sunLight.shadow.camera.left = -30;
    sunLight.shadow.camera.right = 30;
    sunLight.shadow.camera.top = 20;
    sunLight.shadow.camera.bottom = -20;
    sunLight.shadow.bias = -0.001;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x40ffa0, 0.9);
    rimLight.position.set(-14, 6, -12);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xff9933, 0.4);
    fillLight.position.set(0, -8, 6);
    scene.add(fillLight);

    const pointA = new THREE.PointLight(0x00ff88, 1.6, 30);
    pointA.position.set(-12, 4, 5);
    scene.add(pointA);

    const pointB = new THREE.PointLight(0xffaa00, 1.4, 30);
    pointB.position.set(12, 2, 5);
    scene.add(pointB);

    /* ─── Environment fog ───────────────────────────────────────── */
    scene.fog = new THREE.FogExp2(0x030a03, 0.012);

    /* ─── Starfield ─────────────────────────────────────────────── */
    {
      const geo = new THREE.BufferGeometry();
      const verts = [], cols = [];
      for (let i = 0; i < 12000; i++) {
        verts.push((Math.random() - 0.5) * 1800, (Math.random() - 0.5) * 1800, (Math.random() - 0.5) * 1800);
        const c = new THREE.Color();
        c.setHSL(Math.random() * 0.2 + 0.35, 0.4, Math.random() * 0.3 + 0.7);
        cols.push(c.r, c.g, c.b);
      }
      geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      const mat = new THREE.PointsMaterial({ size: 0.35, vertexColors: true, transparent: true, opacity: 0.75, sizeAttenuation: true });
      scene.add(new THREE.Points(geo, mat));
    }

    /* ─── Ground plane ──────────────────────────────────────────── */
    const groundGeo = new THREE.PlaneGeometry(200, 200, 80, 80);
    const gPos = groundGeo.attributes.position;
    for (let i = 0; i < gPos.count; i++) {
      const x = gPos.getX(i), z = gPos.getZ(i);
      gPos.setY(i, Math.sin(x * 0.15) * 0.4 + Math.cos(z * 0.12) * 0.3);
    }
    groundGeo.computeVertexNormals();

    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x0d2010,
      metalness: 0.1,
      roughness: 0.92,
      envMapIntensity: 0.4
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.name = 'ground';
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -4.5;
    ground.receiveShadow = true;
    scene.add(ground);

    /* ─── Grid lines on ground ──────────────────────────────────── */
    const gridHelper = new THREE.GridHelper(120, 60, 0x1a4020, 0x0f2a14);
    gridHelper.name = 'gridHelper';
    gridHelper.position.y = -4.45;
    gridHelper.material.transparent = true;
    gridHelper.material.opacity = 0.35;
    scene.add(gridHelper);

    /* ─── Floating circuit-board particle field ─────────────────── */
    const circuitGeo = new THREE.BufferGeometry();
    const cVerts = [];
    for (let i = 0; i < 600; i++) {
      cVerts.push(
        (Math.random() - 0.5) * 50,
        (Math.random() - 0.5) * 12 + 2,
        (Math.random() - 0.5) * 20
      );
    }
    circuitGeo.setAttribute('position', new THREE.Float32BufferAttribute(cVerts, 3));
    const circuitMat = new THREE.PointsMaterial({
      color: 0x44ffaa,
      size: 0.07,
      transparent: true,
      opacity: 0.5,
      sizeAttenuation: true
    });
    const circuitParticles = new THREE.Points(circuitGeo, circuitMat);
    circuitParticles.name = 'circuitParticles';
    scene.add(circuitParticles);

    /* ─── Organic vine / tendril geometry helper ────────────────── */
    function makeVine(startPt: THREE.Vector3, length: number, twist: number, colorHex: number) {
      const curve = new THREE.CatmullRomCurve3(
        Array.from({ length: 12 }, (_, i) => {
          const t = i / 11;
          return new THREE.Vector3(
            startPt.x + Math.sin(t * twist * Math.PI) * 1.2,
            startPt.y + t * length,
            startPt.z + Math.cos(t * twist * Math.PI * 1.3) * 0.6
          );
        })
      );
      const tubeGeo = new THREE.TubeGeometry(curve, 48, 0.04, 6, false);
      const tubeMat = new THREE.MeshStandardMaterial({
        color: colorHex,
        metalness: 0.2,
        roughness: 0.6,
        emissive: colorHex,
        emissiveIntensity: 0.12
      });
      const mesh = new THREE.Mesh(tubeGeo, tubeMat);
      mesh.castShadow = true;
      return mesh;
    }

    /* ─── Leaf sprite helper ────────────────────────────────────── */
    function makeLeaf(pos: THREE.Vector3, scale: number, rotZ: number) {
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.bezierCurveTo(0.5, 0.3, 0.9, 0.8, 0, 1.4);
      shape.bezierCurveTo(-0.9, 0.8, -0.5, 0.3, 0, 0);
      const geo = new THREE.ShapeGeometry(shape, 12);
      const mat = new THREE.MeshStandardMaterial({
        color: 0x2daa55,
        metalness: 0.05,
        roughness: 0.7,
        emissive: 0x1a6633,
        emissiveIntensity: 0.25,
        side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(pos);
      mesh.rotation.z = rotZ;
      mesh.scale.setScalar(scale);
      mesh.castShadow = true;
      return mesh;
    }

    /* ─── Text Materials ────────────────────────────────────────── */
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xd4a017,
      metalness: 0.88,
      roughness: 0.18,
      emissive: 0x6b3f00,
      emissiveIntensity: 0.3
    });
    const greenMetalMat = new THREE.MeshStandardMaterial({
      color: 0x2edd72,
      metalness: 0.82,
      roughness: 0.22,
      emissive: 0x0a4020,
      emissiveIntensity: 0.35
    });
    const goldFaceMat = new THREE.MeshStandardMaterial({
      color: 0xffe066,
      metalness: 0.95,
      roughness: 0.08,
      emissive: 0x7a4500,
      emissiveIntensity: 0.2
    });
    const greenFaceMat = new THREE.MeshStandardMaterial({
      color: 0x80ffbb,
      metalness: 0.9,
      roughness: 0.1,
      emissive: 0x006633,
      emissiveIntensity: 0.25
    });

    /* ─── Decoration group (vines + leaves) ─────────────────────── */
    const decoGroup = new THREE.Group();
    decoGroup.name = 'decoGroup';
    scene.add(decoGroup);

    const vineColors = [0x2a8c40, 0x3ab855, 0x1e7a30, 0x55dd88];
    const vineSeeds = [
      { x: -17, y: -2.5, z: 0, l: 6.5, t: 1.8 },
      { x: -14, y: -1.5, z: 1, l: 5.0, t: -1.5 },
      { x: 13, y: -2.0, z: 0, l: 6.0, t: -1.9 },
      { x: 16, y: -1.0, z: -1, l: 5.5, t: 1.6 },
      { x: -2, y: -2.5, z: 1, l: 4.0, t: 2.0 },
      { x: 3, y: -2.5, z: -1, l: 4.2, t: -2.1 },
    ];
    vineSeeds.forEach((v, i) => {
      const vine = makeVine(new THREE.Vector3(v.x, v.y, v.z), v.l, v.t, vineColors[i % vineColors.length]);
      vine.name = `vine_${i}`;
      decoGroup.add(vine);
      for (let j = 0; j < 4; j++) {
        const t = (j + 1) / 5;
        const leaf = makeLeaf(
          new THREE.Vector3(
            v.x + Math.sin(t * v.t * Math.PI) * 1.2 + (Math.random() - 0.5) * 0.5,
            v.y + t * v.l + 0.3,
            v.z + Math.cos(t * v.t * Math.PI * 1.3) * 0.6
          ),
          0.28 + Math.random() * 0.18,
          Math.random() * Math.PI
        );
        leaf.name = `leaf_${i}_${j}`;
        decoGroup.add(leaf);
      }
    });

    /* ─── Particle sparks (rising embers) ──────────────────────── */
    const sparkGeo = new THREE.BufferGeometry();
    const sparkCount = 300;
    const sparkPos = new Float32Array(sparkCount * 3);
    const sparkBase = new Float32Array(sparkCount * 3);
    for (let i = 0; i < sparkCount; i++) {
      sparkBase[i * 3] = (Math.random() - 0.5) * 38;
      sparkBase[i * 3 + 1] = Math.random() * 10 - 4;
      sparkBase[i * 3 + 2] = (Math.random() - 0.5) * 8;
      sparkPos[i * 3] = sparkBase[i * 3];
      sparkPos[i * 3 + 1] = sparkBase[i * 3 + 1];
      sparkPos[i * 3 + 2] = sparkBase[i * 3 + 2];
    }
    sparkGeo.setAttribute('position', new THREE.Float32BufferAttribute(sparkPos, 3));
    const sparkMat = new THREE.PointsMaterial({
      color: 0xffcc44,
      size: 0.09,
      transparent: true,
      opacity: 0.65,
      sizeAttenuation: true
    });
    const sparks = new THREE.Points(sparkGeo, sparkMat);
    sparks.name = 'sparks';
    scene.add(sparks);

    /* ─── Load Font & Build Text ────────────────────────────────── */
    const fontLoader = new FontLoader();
    const textGroup = new THREE.Group();
    textGroup.name = 'textGroup';
    scene.add(textGroup);

    const loadRingGeo = new THREE.TorusGeometry(2, 0.06, 12, 60);
    const loadRingMat = new THREE.MeshStandardMaterial({ color: 0x44ffaa, emissive: 0x22aa55, emissiveIntensity: 0.8 });
    const loadRing = new THREE.Mesh(loadRingGeo, loadRingMat);
    loadRing.name = 'loadRing';
    scene.add(loadRing);

    fontLoader.load(
      'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/fonts/helvetiker_bold.typeface.json',
      function (font) {
        scene.remove(loadRing);

        const satyamGeo = new TextGeometry('SATYAM', {
          font,
          size: 2.9,
          depth: 0.75,
          curveSegments: 16,
          bevelEnabled: true,
          bevelThickness: 0.18,
          bevelSize: 0.10,
          bevelSegments: 8
        });
        satyamGeo.computeBoundingBox();
        const sW = satyamGeo.boundingBox!.max.x - satyamGeo.boundingBox!.min.x;

        const satyamMesh = new THREE.Mesh(satyamGeo, [goldMat, goldFaceMat]);
        satyamMesh.name = 'satyamMesh';
        satyamMesh.position.set(-sW / 2, 1.8, 0);
        satyamMesh.castShadow = true;
        satyamMesh.receiveShadow = true;
        textGroup.add(satyamMesh);

        const agrotechGeo = new TextGeometry('AGROTECH', {
          font,
          size: 1.95,
          depth: 0.55,
          curveSegments: 16,
          bevelEnabled: true,
          bevelThickness: 0.12,
          bevelSize: 0.07,
          bevelSegments: 6
        });
        agrotechGeo.computeBoundingBox();
        const aW = agrotechGeo.boundingBox!.max.x - agrotechGeo.boundingBox!.min.x;

        const agrotechMesh = new THREE.Mesh(agrotechGeo, [greenMetalMat, greenFaceMat]);
        agrotechMesh.name = 'agrotechMesh';
        agrotechMesh.position.set(-aW / 2, -1.35, 0);
        agrotechMesh.castShadow = true;
        agrotechMesh.receiveShadow = true;
        textGroup.add(agrotechMesh);

        const barGeo = new THREE.BoxGeometry(aW * 0.9, 0.06, 0.12);
        const barMat = new THREE.MeshStandardMaterial({
          color: 0x66ffbb,
          metalness: 0.9,
          roughness: 0.1,
          emissive: 0x00aa55,
          emissiveIntensity: 0.7
        });
        const bar = new THREE.Mesh(barGeo, barMat);
        bar.name = 'dividerBar';
        bar.position.set(0, 0.6, 0.3);
        textGroup.add(bar);

        const tagGeo = new TextGeometry('GROWING TOMORROW', {
          font,
          size: 0.38,
          depth: 0.06,
          curveSegments: 8,
          bevelEnabled: false
        });
        tagGeo.computeBoundingBox();
        const tW = tagGeo.boundingBox!.max.x - tagGeo.boundingBox!.min.x;
        const tagMat = new THREE.MeshStandardMaterial({
          color: 0xaaffcc,
          metalness: 0.6,
          roughness: 0.35,
          emissive: 0x005522,
          emissiveIntensity: 0.5
        });
        const tagMesh = new THREE.Mesh(tagGeo, tagMat);
        tagMesh.name = 'tagMesh';
        tagMesh.position.set(-tW / 2, -3.1, 0);
        textGroup.add(tagMesh);

        const nodeMat = new THREE.MeshStandardMaterial({
          color: 0xffdd44,
          metalness: 0.9,
          roughness: 0.05,
          emissive: 0xaa6600,
          emissiveIntensity: 0.6
        });
        const nodePositions = [
          [-sW / 2 - 0.5, 2.5, 0.4],
          [sW / 2 + 0.5, 2.5, 0.4],
          [-aW / 2 - 0.4, -1.0, 0.3],
          [aW / 2 + 0.4, -1.0, 0.3],
        ];
        nodePositions.forEach((p, i) => {
          const ng = new THREE.SphereGeometry(0.16, 16, 16);
          const nm = new THREE.Mesh(ng, nodeMat);
          nm.name = `node_${i}`;
          nm.position.set(p[0], p[1], p[2]);
          textGroup.add(nm);
        });

        const lineMat = new THREE.LineBasicMaterial({ color: 0x44ffaa, transparent: true, opacity: 0.5 });
        const linePoints = [
          [new THREE.Vector3(-sW / 2 - 0.5, 2.5, 0.4), new THREE.Vector3(-sW / 2, 2.5, 0.4)],
          [new THREE.Vector3(sW / 2 + 0.5, 2.5, 0.4), new THREE.Vector3(sW / 2, 2.5, 0.4)],
        ];
        linePoints.forEach((pts, i) => {
          const lg = new THREE.BufferGeometry().setFromPoints(pts);
          const line = new THREE.Line(lg, lineMat);
          line.name = `circuitLine_${i}`;
          textGroup.add(line);
        });

        const haloGeo = new THREE.PlaneGeometry(42, 12);
        const haloMat = new THREE.ShaderMaterial({
          vertexShader: `
              varying vec2 vUv;
              void main() {
                  vUv = uv;
                  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
              }
          `,
          fragmentShader: `
              varying vec2 vUv;
              void main() {
                  vec2 c = vUv - 0.5;
                  float d = length(c * vec2(1.0, 2.5));
                  float alpha = smoothstep(0.5, 0.0, d) * 0.22;
                  vec3 col = mix(vec3(0.1, 0.7, 0.3), vec3(0.9, 0.6, 0.05), vUv.x);
                  gl_FragColor = vec4(col, alpha);
              }
          `,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide
        });
        const halo = new THREE.Mesh(haloGeo, haloMat);
        halo.name = 'halo';
        halo.position.set(0, 0.5, -0.5);
        scene.add(halo);

        const shadowPlaneGeo = new THREE.PlaneGeometry(50, 20);
        const shadowPlaneMat = new THREE.ShadowMaterial({ opacity: 0.3 });
        const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
        shadowPlane.name = 'shadowPlane';
        shadowPlane.position.set(0, 0, -0.8);
        shadowPlane.receiveShadow = true;
        scene.add(shadowPlane);
      }
    );

    /* ─── Animation variables ──────────────────────────────────── */
    let time = 0;
    const sparkPhase = new Float32Array(sparkCount).map(() => Math.random() * Math.PI * 2);
    const sparkPositions = sparks.geometry.attributes.position;
    let animationFrameId: number;

    /* ─── Animation loop ────────────────────────────────────────── */
    function animate() {
      animationFrameId = requestAnimationFrame(animate);
      time += 0.01;

      if (textGroup.children.length > 0) {
        textGroup.position.y = Math.sin(time * 0.55) * 0.18;
        textGroup.rotation.y = Math.sin(time * 0.25) * 0.04;

        const satyam = scene.getObjectByName('satyamMesh') as THREE.Mesh;
        if (satyam && Array.isArray(satyam.material)) {
          const pulse = 0.25 + Math.sin(time * 1.4) * 0.12;
          (satyam.material[0] as THREE.MeshStandardMaterial).emissiveIntensity = pulse;
          (satyam.material[1] as THREE.MeshStandardMaterial).emissiveIntensity = pulse * 0.7;
        }
        const agrotech = scene.getObjectByName('agrotechMesh') as THREE.Mesh;
        if (agrotech && Array.isArray(agrotech.material)) {
          const pulse2 = 0.30 + Math.cos(time * 1.1 + 0.8) * 0.13;
          (agrotech.material[0] as THREE.MeshStandardMaterial).emissiveIntensity = pulse2;
          (agrotech.material[1] as THREE.MeshStandardMaterial).emissiveIntensity = pulse2 * 0.75;
        }
      }

      if (decoGroup) {
        decoGroup.children.forEach((child, i) => {
          if (child.name && child.name.startsWith('vine')) {
            child.rotation.z = Math.sin(time * 0.6 + i * 0.7) * 0.03;
          }
          if (child.name && child.name.startsWith('leaf')) {
            child.rotation.z += 0.002 * Math.sin(time + i);
          }
        });
      }

      for (let i = 0; i < sparkCount; i++) {
        const y = sparkBase[i * 3 + 1] + ((time * 0.8 + sparkPhase[i]) % 10.0);
        sparkPositions.setY(i, y);
        sparkPositions.setX(i, sparkBase[i * 3] + Math.sin(time * 0.5 + sparkPhase[i] * 1.3) * 0.4);
      }
      sparkPositions.needsUpdate = true;

      const cp = circuitParticles.geometry.attributes.position;
      for (let i = 0; i < cp.count; i++) {
        cp.setY(i, cp.getY(i) + 0.005);
        if (cp.getY(i) > 8) cp.setY(i, -6);
      }
      cp.needsUpdate = true;

      pointA.color.setHSL(0.35 + Math.sin(time * 0.5) * 0.08, 0.9, 0.55);
      pointB.color.setHSL(0.10 + Math.cos(time * 0.4) * 0.05, 0.9, 0.55);

      const lr = scene.getObjectByName('loadRing');
      if (lr) { lr.rotation.z = time * 2.5; lr.rotation.x = time * 1.1; }

      controls.update();
      renderer.render(scene, camera);
    }

    /* ─── Resize ────────────────────────────────────────────────── */
    function handleResize() {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    }
    window.addEventListener('resize', handleResize);

    /* ─── Keyboard ──────────────────────────────────────────────── */
    function handleKeyDown(e: KeyboardEvent) {
      if (e.code === 'Space') { e.preventDefault(); controls.autoRotate = !controls.autoRotate; }
      if (e.code === 'KeyR') { controls.reset(); }
    }
    window.addEventListener('keydown', handleKeyDown);

    animate();

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      cancelAnimationFrame(animationFrameId);
      
      // Attempt clean up
      if (container && renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
      
      // Clean up geometries and materials (basic cleanup)
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          if (Array.isArray(object.material)) {
            object.material.forEach(m => m.dispose());
          } else {
            object.material.dispose();
          }
        }
      });
    };
  }, []);

  return (
    <div className="relative w-full h-[600px] md:h-[800px] overflow-hidden" style={{ background: 'linear-gradient(135deg, #0a1a0a 0%, #050d0f 50%, #000000 100%)' }}>
      <div ref={containerRef} className="absolute inset-0 z-0" />

      {/* Title/Tagline Layer (Optional, standard HTML over canvas) */}
      <div className="absolute top-[28px] left-1/2 -translate-x-1/2 text-center pointer-events-none z-10 text-white/40 text-[11px] tracking-[0.25em] uppercase font-sans">
        Satyam Agrotech &nbsp;·&nbsp; Growing Tomorrow
      </div>

      {/* Call to actions directly over the 3D scene */}
      <div className="absolute inset-0 z-10 flex flex-col justify-end items-center pb-24 md:pb-32 pointer-events-none">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full px-4 max-w-2xl mx-auto pointer-events-auto">
          <Link href="/register" className="btn-primary w-full sm:w-auto text-center px-8 py-3 rounded-md font-semibold transition-all">Get Started</Link>
          <Link href="/solutions" className="btn-outline border border-white/50 text-white hover:bg-white hover:text-black w-full sm:w-auto text-center px-8 py-3 rounded-md font-semibold transition-all backdrop-blur-sm">
            Our Solutions
          </Link>
        </div>
      </div>

      {/* HUD Pill Controls */}
      <div className="absolute bottom-[24px] left-1/2 -translate-x-1/2 flex gap-[12px] items-center pointer-events-none z-10">
        <div className="bg-white/5 border border-white/10 text-white/55 text-[11px] tracking-[0.08em] px-[14px] py-[6px] rounded-full backdrop-blur-sm whitespace-nowrap">
          Drag to Orbit
        </div>
        <div className="bg-white/5 border border-white/10 text-white/55 text-[11px] tracking-[0.08em] px-[14px] py-[6px] rounded-full backdrop-blur-sm whitespace-nowrap">
          Scroll to Zoom
        </div>
        <div className="bg-white/5 border border-white/10 text-white/55 text-[11px] tracking-[0.08em] px-[14px] py-[6px] rounded-full backdrop-blur-sm whitespace-nowrap hidden sm:block">
          Space · Pause
        </div>
      </div>
    </div>
  );
}
