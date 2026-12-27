import { useEffect, useRef, useState } from 'react';
import { RefreshCw, RotateCcw } from 'lucide-react';
import { compileSurfaceFn } from './calcEngine';

/**
 * 强碱滴定一元弱酸精确 pH 计算（用于 3D 滴定曲面：V_NaOH ∈ [0, 50] mL, pKa ∈ [2, 9]）
 * 体系：25 mL 0.10 mol/L 弱酸 HA 用 0.10 mol/L NaOH 滴定
 */
function calcTitrationPH(vMl, pKa) {
  const c0 = 0.1;
  const vA = 25;
  const vTotal = vA + vMl;
  const ca = (c0 * vA) / vTotal;
  const cb = (c0 * vMl) / vTotal;
  const Ka = Math.pow(10, -pKa);
  const Kw = 1e-14;

  // 二分法求解电荷守恒方程：h + cb = Kw/h + ca * Ka / (h + Ka)
  let lo = 0.5;
  let hi = 13.5;
  for (let i = 0; i < 24; i += 1) {
    const mid = (lo + hi) * 0.5;
    const h = Math.pow(10, -mid);
    const lhs = h + cb;
    const rhs = Kw / h + (ca * Ka) / (h + Ka);
    if (lhs > rhs) lo = mid;
    else hi = mid;
  }
  return (lo + hi) * 0.5;
}

const SURFACE_PRESETS = [
  {
    id: 'titration',
    label: '3D 滴定曲面 pH(V, pKa)',
    hint: 'X: NaOH 体积 (0–50 mL) · Y: 弱酸 pKa (2–9) · Z: 溶液 pH (1–13)',
  },
  {
    id: 'arrhenius',
    label: '阿伦尼乌斯曲面',
    hint: 'X: 温度 T (280–420 K) · Y: 活化能 Ea (30–90 kJ/mol) · Z: 相对速率 ln(k/k0)',
  },
  {
    id: 'custom',
    label: '自定义函数 z=f(x,y)',
    hint: '拖动旋转、滚轮/双指缩放，支持 math.js 语法',
  },
];

export default function Calc3DSurface({
  mode,
  customExpr,
  onChangeMode,
  onChangeCustomExpr,
}) {
  const stageRef = useRef(null);
  const engineRef = useRef(null);
  const [draftExpr, setDraftExpr] = useState(customExpr);
  const [exprError, setExprError] = useState('');
  const [status, setStatus] = useState('loading');
  const [autoRotate, setAutoRotate] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    setDraftExpr(customExpr);
  }, [customExpr]);

  useEffect(() => {
    let cancelled = false;
    let cleanup = null;

    async function initThree() {
      const stage = stageRef.current;
      if (!stage) return;

      let THREE;
      let OrbitControls;
      try {
        const [threeMod, ctrlMod] = await Promise.all([
          import('three'),
          import('three/examples/jsm/controls/OrbitControls.js'),
        ]);
        THREE = threeMod;
        OrbitControls = ctrlMod.OrbitControls;
      } catch {
        if (!cancelled) setStatus('error');
        return;
      }
      if (cancelled || !stageRef.current) return;

      let renderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      } catch {
        if (!cancelled) setStatus('error');
        return;
      }

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      stage.innerHTML = '';
      stage.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
      const DEFAULT_CAM = new THREE.Vector3(5.3, 4.3, 5.5);
      camera.position.copy(DEFAULT_CAM);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.minDistance = 3.6;
      controls.maxDistance = 16;
      controls.autoRotate = autoRotate;
      controls.autoRotateSpeed = 1.25;

      scene.add(new THREE.HemisphereLight(0xf1f5ff, 0x0f172a, 1.2));
      const d1 = new THREE.DirectionalLight(0xffffff, 1.25);
      d1.position.set(6, 9, 7);
      scene.add(d1);
      const d2 = new THREE.DirectionalLight(0x38bdf8, 0.7);
      d2.position.set(-6, 4, -5);
      scene.add(d2);

      // 坐标底座网格
      const grid = new THREE.GridHelper(6.4, 12, 0x6366f1, 0x334155);
      grid.position.y = -1.6;
      grid.material.opacity = 0.45;
      grid.material.transparent = true;
      scene.add(grid);

      const surfaceGroup = new THREE.Group();
      scene.add(surfaceGroup);

      function colorForNorm(t) {
        const clamped = Math.max(0, Math.min(1, t));
        // 酸红/橙 → 青绿 → 靛蓝紫
        const c = new THREE.Color();
        c.setHSL(0.03 + clamped * 0.65, 0.82, 0.56);
        return c;
      }

      function rebuildSurface(activeMode, activeCustomExpr) {
        while (surfaceGroup.children.length > 0) {
          const obj = surfaceGroup.children.pop();
          if (obj.geometry) obj.geometry.dispose();
          if (obj.material) obj.material.dispose();
        }

        const segU = 42;
        const segV = 34;
        const size = 5.6;
        const geom = new THREE.BufferGeometry();
        const positions = [];
        const colors = [];
        const indices = [];

        let evaluator = null;
        if (activeMode === 'custom') {
          const compiled = compileSurfaceFn(activeCustomExpr);
          if (!compiled.ok) {
            setExprError(compiled.error);
            evaluator = (x, y) => Math.sin(Math.hypot(x, y));
          } else {
            setExprError('');
            evaluator = compiled.fn;
          }
        } else {
          setExprError('');
        }

        const rawHeights = [];
        for (let iv = 0; iv <= segV; iv += 1) {
          const v = iv / segV;
          for (let iu = 0; iu <= segU; iu += 1) {
            const u = iu / segU;
            let zVal = 0;
            if (activeMode === 'titration') {
              const vol = u * 50;
              const pka = 2 + v * 7;
              zVal = calcTitrationPH(vol, pka);
            } else if (activeMode === 'arrhenius') {
              const T = 280 + u * 140;
              const Ea = (30 + v * 60) * 1000;
              zVal = -(Ea / (8.3145 * T)) + Ea / (8.3145 * 350);
            } else {
              const x = (u - 0.5) * 10;
              const y = (v - 0.5) * 10;
              zVal = Math.max(-8, Math.min(8, evaluator(x, y)));
            }
            rawHeights.push(zVal);
          }
        }

        let minZ = Infinity;
        let maxZ = -Infinity;
        for (const z of rawHeights) {
          if (z < minZ) minZ = z;
          if (z > maxZ) maxZ = z;
        }
        const span = Math.max(0.001, maxZ - minZ);

        let ptr = 0;
        for (let iv = 0; iv <= segV; iv += 1) {
          const v = iv / segV;
          const pz = (v - 0.5) * size;
          for (let iu = 0; iu <= segU; iu += 1) {
            const u = iu / segU;
            const px = (u - 0.5) * size;
            const norm = (rawHeights[ptr] - minZ) / span;
            const py = -1.4 + norm * 3.1;
            positions.push(px, py, pz);
            const col = colorForNorm(norm);
            colors.push(col.r, col.g, col.b);
            ptr += 1;
          }
        }

        const row = segU + 1;
        for (let iv = 0; iv < segV; iv += 1) {
          for (let iu = 0; iu < segU; iu += 1) {
            const a = iv * row + iu;
            const b = a + 1;
            const c = a + row;
            const d = c + 1;
            indices.push(a, c, b, b, c, d);
          }
        }

        geom.setIndex(indices);
        geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        geom.computeVertexNormals();

        const meshMat = new THREE.MeshPhongMaterial({
          vertexColors: true,
          side: THREE.DoubleSide,
          shininess: 48,
          transparent: true,
          opacity: 0.9,
        });
        const mesh = new THREE.Mesh(geom, meshMat);
        surfaceGroup.add(mesh);

        const wireMat = new THREE.MeshBasicMaterial({
          color: 0xffffff,
          wireframe: true,
          transparent: true,
          opacity: 0.14,
        });
        const wire = new THREE.Mesh(geom.clone(), wireMat);
        wire.position.y = 0.004;
        surfaceGroup.add(wire);
      }

      const resize = () => {
        const w = stage.clientWidth || 380;
        const h = stage.clientHeight || 260;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(stage);

      let inView = true;
      const io = new IntersectionObserver(
        (entries) => {
          inView = entries[0]?.isIntersecting ?? true;
        },
        { threshold: 0.05 }
      );
      io.observe(stage);

      let rafId = 0;
      const animate = () => {
        rafId = requestAnimationFrame(animate);
        if (!inView || document.hidden) return;
        controls.update();
        renderer.render(scene, camera);
      };
      animate();

      engineRef.current = {
        rebuildSurface,
        setAutoRotate: (v) => {
          controls.autoRotate = v;
        },
        resetCamera: () => {
          camera.position.copy(DEFAULT_CAM);
          controls.target.set(0, 0, 0);
          controls.update();
        },
      };

      rebuildSurface(mode, customExpr);
      setStatus('ready');

      cleanup = () => {
        cancelAnimationFrame(rafId);
        ro.disconnect();
        io.disconnect();
        controls.dispose();
        renderer.dispose();
        engineRef.current = null;
      };
    }

    initThree();
    return () => {
      cancelled = true;
      if (cleanup) cleanup();
    };
  }, []);

  useEffect(() => {
    engineRef.current?.rebuildSurface(mode, customExpr);
  }, [mode, customExpr]);

  useEffect(() => {
    engineRef.current?.setAutoRotate(autoRotate);
  }, [autoRotate]);

  const activePreset = SURFACE_PRESETS.find((p) => p.id === mode) || SURFACE_PRESETS[0];

  return (
    <div className="surface3d-wrap">
      <div className="chem-tpl-tabs">
        {SURFACE_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`calc-mode-pill ${mode === p.id ? 'is-active' : ''}`}
            onClick={() => onChangeMode(p.id)}
          >
            {p.label}
          </button>
        ))}
      </div>

      {mode === 'custom' && (
        <div className="surface3d-expr-row">
          <span style={{ fontSize: 12, color: 'var(--dawn-dim)', whiteSpace: 'nowrap' }}>z =</span>
          <input
            type="text"
            value={draftExpr}
            onChange={(e) => setDraftExpr(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onChangeCustomExpr(draftExpr);
            }}
            placeholder="sin(sqrt(x^2 + y^2))"
          />
          <button
            type="button"
            className="calc-mode-pill is-active"
            onClick={() => onChangeCustomExpr(draftExpr)}
          >
            绘制
          </button>
        </div>
      )}
      {exprError && <div style={{ fontSize: 12, color: '#fda4af' }}>{exprError}</div>}

      <div className="surface3d-stage" id="calc3dStage">
        <div ref={stageRef} style={{ width: '100%', height: '100%' }} />
        {status === 'error' && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'grid',
              placeItems: 'center',
              padding: 16,
              textAlign: 'center',
              fontSize: 13,
              color: 'var(--dawn-dim)',
            }}
          >
            当前环境暂不支持 WebGL 3D 曲面渲染，科学计算器与化学模板仍可正常使用。
          </div>
        )}
        <div className="surface3d-overlay">
          <span className="surface3d-chip">{activePreset.hint}</span>
          <div style={{ display: 'flex', gap: 5, pointerEvents: 'auto' }}>
            <button
              type="button"
              className="surface3d-chip"
              style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
              onClick={() => setAutoRotate((v) => !v)}
            >
              <RefreshCw size={11} /> {autoRotate ? '停转' : '旋转'}
            </button>
            <button
              type="button"
              className="surface3d-chip"
              style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
              onClick={() => engineRef.current?.resetCamera()}
            >
              <RotateCcw size={11} /> 重置
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
