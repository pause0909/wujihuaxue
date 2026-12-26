import { useEffect, useRef, useState } from 'react';
import { Atom, ChevronDown, Pause, RotateCcw, RotateCw } from 'lucide-react';
import { ATOM_RADII, CPK_COLORS, MOLECULES } from './molecules';
import SpotlightCard from '../reactbits/SpotlightCard';
import Magnet from '../reactbits/Magnet';
import { ChemText } from '../../utils/katex';

export default function Mol3DLab({ spotlightColor = 'rgba(129, 140, 248, 0.16)' }) {
  const [activeId, setActiveId] = useState(MOLECULES[0].id);
  const [isOpen, setIsOpen] = useState(true);
  const [autoRotate, setAutoRotate] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [status, setStatus] = useState('loading');
  const [errorMsg, setErrorMsg] = useState('');

  const stageRef = useRef(null);
  const engineRef = useRef(null);
  const activeMolRef = useRef(MOLECULES[0]);
  const isOpenRef = useRef(isOpen);
  const autoRotateRef = useRef(autoRotate);

  const activeMol = MOLECULES.find((m) => m.id === activeId) || MOLECULES[0];
  activeMolRef.current = activeMol;
  isOpenRef.current = isOpen;
  autoRotateRef.current = autoRotate;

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
        if (!cancelled) {
          setStatus('error');
          setErrorMsg('3D 渲染模块加载失败。右侧 7 种分子的 VSEPR 构型、键角与杂化信息仍可正常切换复习。');
        }
        return;
      }

      if (cancelled || !stageRef.current) return;

      let renderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'default' });
      } catch {
        setStatus('error');
        setErrorMsg('当前浏览器暂不支持 WebGL 3D 渲染。右侧 7 种分子的 VSEPR 信息卡仍可正常切换复习。');
        return;
      }

      const V = (x, y, z) => new THREE.Vector3(x, y, z);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      stage.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
      const DEFAULT_CAM = V(3.4, 2.2, 5.2);
      camera.position.copy(DEFAULT_CAM);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.enablePan = false;
      controls.minDistance = 2.8;
      controls.maxDistance = 11;
      controls.autoRotate = autoRotateRef.current;
      controls.autoRotateSpeed = 1.45;

      // Studio lighting calibrated for dark glass stage
      scene.add(new THREE.HemisphereLight(0xf1f5ff, 0x1e2942, 1.15));
      const keyLight = new THREE.DirectionalLight(0xffffff, 1.55);
      keyLight.position.set(4.5, 6.5, 5.5);
      scene.add(keyLight);
      const rimLight = new THREE.DirectionalLight(0xa78bfa, 0.85);
      rimLight.position.set(-5, -2.5, -4);
      scene.add(rimLight);
      const fillLight = new THREE.DirectionalLight(0x38bdf8, 0.45);
      fillLight.position.set(-3, 4, 3);
      scene.add(fillLight);

      function makeLabel(text) {
        const c = document.createElement('canvas');
        c.width = 128;
        c.height = 128;
        const g = c.getContext('2d');
        g.font = '700 58px "PingFang SC","Microsoft YaHei",sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.lineWidth = 14;
        g.strokeStyle = 'rgba(7, 11, 26, 0.92)';
        g.strokeText(text, 64, 66);
        g.fillStyle = '#f8fafc';
        g.fillText(text, 64, 66);
        const tex = new THREE.CanvasTexture(c);
        tex.needsUpdate = true;
        const sp = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false })
        );
        sp.scale.set(0.62, 0.62, 1);
        return sp;
      }

      let group = null;
      function disposeGroup(g) {
        if (!g) return;
        scene.remove(g);
        g.traverse((o) => {
          if (o.geometry) o.geometry.dispose();
          if (o.material) {
            if (o.material.map) o.material.map.dispose();
            o.material.dispose();
          }
        });
      }

      function buildMolecule(mol) {
        disposeGroup(group);
        group = new THREE.Group();
        const atomPts = mol.atoms.map(([el, p]) => [el, V(p[0], p[1], p[2])]);

        mol.bonds.forEach(([i, j, order = 1]) => {
          const a = atomPts[i][1];
          const b = atomPts[j][1];
          const dir = b.clone().sub(a);
          const len = dir.length();
          const unit = dir.clone().normalize();
          const perpRef = Math.abs(unit.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0);
          const sideDir = new THREE.Vector3().crossVectors(unit, perpRef).normalize();
          const offsets = order === 2 ? [-0.12, 0.12] : [0];
          offsets.forEach((off) => {
            const cyl = new THREE.Mesh(
              new THREE.CylinderGeometry(0.1, 0.1, len, 20),
              new THREE.MeshStandardMaterial({ color: 0xb6c2d6, roughness: 0.34, metalness: 0.18 })
            );
            cyl.position.copy(a).add(b).multiplyScalar(0.5).addScaledVector(sideDir, off);
            cyl.quaternion.setFromUnitVectors(V(0, 1, 0), unit);
            group.add(cyl);
          });
        });

        atomPts.forEach(([el, pos]) => {
          const r = ATOM_RADII[el] || 0.55;
          const sphere = new THREE.Mesh(
            new THREE.SphereGeometry(r, 36, 24),
            new THREE.MeshStandardMaterial({
              color: CPK_COLORS[el] ?? 0x94a3b8,
              roughness: 0.24,
              metalness: 0.12,
            })
          );
          sphere.position.copy(pos);
          group.add(sphere);
          const lb = makeLabel(el);
          lb.position.copy(pos).add(V(0, r + 0.32, 0));
          group.add(lb);
        });

        scene.add(group);
        renderer.render(scene, camera);
      }

      function resize() {
        const w = stage.clientWidth;
        const h = stage.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.render(scene, camera);
      }

      let inView = true;
      let tabVisible = !document.hidden;

      function tick() {
        controls.update();
        renderer.render(scene, camera);
      }

      function updateLoop() {
        const shouldRun = inView && isOpenRef.current && tabVisible;
        renderer.setAnimationLoop(shouldRun ? tick : null);
        if (shouldRun) {
          resize();
          renderer.render(scene, camera);
        }
      }

      const resizeObs = new ResizeObserver(resize);
      resizeObs.observe(stage);

      let interObs = null;
      if ('IntersectionObserver' in window) {
        interObs = new IntersectionObserver(
          (entries) => {
            inView = entries[0]?.isIntersecting ?? true;
            updateLoop();
          },
          { threshold: 0.02 }
        );
        interObs.observe(stage);
      }

      const onVisChange = () => {
        tabVisible = !document.hidden;
        updateLoop();
      };
      document.addEventListener('visibilitychange', onVisChange);

      engineRef.current = {
        buildMolecule,
        setAutoRotate: (val) => {
          controls.autoRotate = val;
        },
        resetView: () => {
          camera.position.copy(DEFAULT_CAM);
          controls.target.set(0, 0, 0);
          controls.update();
          renderer.render(scene, camera);
        },
        updateLoop,
      };

      resize();
      buildMolecule(activeMolRef.current);
      setStatus('ready');
      updateLoop();

      cleanup = () => {
        renderer.setAnimationLoop(null);
        resizeObs.disconnect();
        if (interObs) interObs.disconnect();
        document.removeEventListener('visibilitychange', onVisChange);
        disposeGroup(group);
        controls.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === stage) {
          stage.removeChild(renderer.domElement);
        }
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
    if (engineRef.current) engineRef.current.buildMolecule(activeMol);
  }, [activeMol]);

  useEffect(() => {
    if (engineRef.current) engineRef.current.setAutoRotate(autoRotate);
  }, [autoRotate]);

  useEffect(() => {
    if (engineRef.current) engineRef.current.updateLoop();
  }, [isOpen]);

  return (
    <section id="mol3d-lab" className="mol3d-wrap" aria-label="3D 分子实验室">
      <details
        id="mol3d-details"
        className="mol3d-details glass-card"
        open={isOpen}
        onToggle={(e) => setIsOpen(e.currentTarget.open)}
      >
        <summary className="mol3d-summary">
          <div className="mol3d-summary-left">
            <span className="mol3d-icon-badge" aria-hidden="true">
              <Atom size={18} strokeWidth={1.9} />
            </span>
            <div>
              <span className="mol3d-title">3D 分子实验室（VSEPR 空间构型）</span>
              <span className="mol3d-sub">拖动旋转，滚轮或双指缩放，点击标题可收起</span>
            </div>
          </div>
          <span className="mol3d-chevron">
            <span>{isOpen ? '收起' : '展开'}</span>
            <ChevronDown size={16} strokeWidth={2} />
          </span>
        </summary>

        <div className="mol3d-body">
          <div id="mol3d-btns" className="mol3d-btns" role="group" aria-label="切换典型分子">
            {MOLECULES.map((m) => {
              const on = m.id === activeMol.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  className={`mol3d-mol-btn ${on ? 'is-active' : ''}`}
                  aria-pressed={on}
                  onClick={() => setActiveId(m.id)}
                >
                  <ChemText text={m.btn} />
                </button>
              );
            })}
          </div>

          <div className="mol3d-grid">
            <div
              id="mol3d-stage"
              ref={stageRef}
              className="mol3d-stage"
              data-ready={status === 'ready' ? '1' : ''}
            >
              {status !== 'ready' && (
                <div id="mol3d-fallback" className="mol3d-fallback">
                  {status === 'error'
                    ? errorMsg
                    : '正在加载 Three.js 3D 分子模型，请稍候。右侧结构信息卡已可直接切换复习。'}
                </div>
              )}
            </div>

            <SpotlightCard className="mol3d-info-card" spotlightColor={spotlightColor}>
              <div>
                <div className="mol3d-name-row">
                  <div id="mol3d-name" className="mol3d-name">
                    <ChemText text={activeMol.name} />
                  </div>
                  <span id="mol3d-ax" className="mol3d-type-tag">
                    <ChemText text={activeMol.ax} />
                  </span>
                </div>
                <div className="mol3d-specs">
                  <div className="mol3d-spec">
                    <span className="mol3d-spec-k">空间构型</span>
                    <span id="mol3d-geo" className="mol3d-spec-v">
                      <ChemText text={activeMol.geo} />
                    </span>
                  </div>
                  <div className="mol3d-spec">
                    <span className="mol3d-spec-k">键角</span>
                    <span id="mol3d-angle" className="mol3d-spec-v">
                      <ChemText text={activeMol.angle} />
                    </span>
                  </div>
                  <div className="mol3d-spec">
                    <span className="mol3d-spec-k">中心原子杂化</span>
                    <span id="mol3d-hyb" className="mol3d-spec-v">
                      <ChemText text={activeMol.hyb} />
                    </span>
                  </div>
                  <div className="mol3d-spec">
                    <span className="mol3d-spec-k">孤对电子</span>
                    <span id="mol3d-lp" className="mol3d-spec-v">
                      <ChemText text={activeMol.lp} />
                    </span>
                  </div>
                </div>
                <p id="mol3d-info" className="mol3d-desc">
                  <ChemText text={activeMol.info} />
                </p>
              </div>

              <div>
                <div className="mol3d-actions">
                  <Magnet strength={0.16}>
                    <button
                      type="button"
                      id="mol3d-spin"
                      className={`mol3d-ctrl-btn ${autoRotate ? 'is-primary' : ''}`}
                      onClick={() => setAutoRotate((v) => !v)}
                    >
                      {autoRotate ? <Pause size={14} strokeWidth={2} /> : <RotateCw size={14} strokeWidth={2} />}
                      <span>{autoRotate ? '暂停自动旋转' : '开启自动旋转'}</span>
                    </button>
                  </Magnet>
                  <button
                    type="button"
                    id="mol3d-reset"
                    className="mol3d-ctrl-btn"
                    onClick={() => engineRef.current?.resetView()}
                  >
                    <RotateCcw size={14} strokeWidth={2} />
                    <span>重置视角</span>
                  </button>
                </div>
                <p className="mol3d-legend">
                  球棍模型采用 CPK 元素配色（H 白、C 深灰、O 红、N 蓝、B 粉、F 浅绿、Cl 绿、P 橙、S 黄）；键长为示意比例，重点观察空间构型与键角关系。
                </p>
              </div>
            </SpotlightCard>
          </div>
        </div>
      </details>
    </section>
  );
}
