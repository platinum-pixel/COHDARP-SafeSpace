import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface Particle {
  angle: number;
  radiusRatio: number;
  speed: number;
  size: number;
  color: string;
  alpha: number;
}

export function ProtectiveHaloCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (prefersReducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let width = 0;
    let height = 0;

    const palette = ['#2EC4B6', '#7C6FF0', '#FF9F45', '#FFFFFF'];
    const particles: Particle[] = Array.from({ length: 42 }, (_, idx) => ({
      angle: (idx / 42) * Math.PI * 2,
      radiusRatio: 0.48 + ((idx * 17) % 34) / 100,
      speed: (idx % 2 === 0 ? 1 : -1) * (0.0007 + (idx % 5) * 0.00022),
      size: 1.4 + (idx % 3) * 0.85,
      color: idx % 9 === 0 ? palette[2] : idx % 3 === 0 ? palette[1] : palette[0],
      alpha: 0.35 + (idx % 4) * 0.14,
    }));

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const handlePointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      pointerRef.current = { x: nx, y: ny };
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    let time = 0;
    let smoothX = 0;
    let smoothY = 0;

    const draw = () => {
      time += 0.008;
      smoothX += (pointerRef.current.x - smoothX) * 0.04;
      smoothY += (pointerRef.current.y - smoothY) * 0.04;

      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5 + smoothX * 18;
      const cy = height * 0.54 + smoothY * 12;
      const baseRadius = Math.min(width * 0.32, height * 0.46, 235);

      // Soft Purple outer atmospheric aura
      const purpleAura = ctx.createRadialGradient(
        cx - baseRadius * 0.12,
        cy - baseRadius * 0.08,
        baseRadius * 0.2,
        cx,
        cy,
        baseRadius * 1.95
      );
      purpleAura.addColorStop(0, 'rgba(124, 111, 240, 0.24)');
      purpleAura.addColorStop(0.55, 'rgba(46, 196, 182, 0.14)');
      purpleAura.addColorStop(1, 'rgba(26, 42, 74, 0)');
      ctx.fillStyle = purpleAura;
      ctx.beginPath();
      ctx.arc(cx, cy, baseRadius * 1.95, 0, Math.PI * 2);
      ctx.fill();

      // Subtle Soft Orange warm horizon shimmer
      const orangeGlow = ctx.createRadialGradient(
        cx + baseRadius * 0.58,
        cy - baseRadius * 0.42,
        4,
        cx + baseRadius * 0.58,
        cy - baseRadius * 0.42,
        baseRadius * 0.95
      );
      orangeGlow.addColorStop(0, 'rgba(255, 159, 69, 0.20)');
      orangeGlow.addColorStop(1, 'rgba(255, 159, 69, 0)');
      ctx.fillStyle = orangeGlow;
      ctx.beginPath();
      ctx.arc(cx + baseRadius * 0.58, cy - baseRadius * 0.42, baseRadius * 0.95, 0, Math.PI * 2);
      ctx.fill();

      // Concentric protective rings
      const rings = [
        { r: baseRadius * 1.38, width: 1, color: 'rgba(124, 111, 240, 0.22)' },
        { r: baseRadius * 1.14, width: 1.25, color: 'rgba(46, 196, 182, 0.34)' },
        { r: baseRadius * 0.9, width: 1.5, color: 'rgba(46, 196, 182, 0.5)' },
      ];

      rings.forEach((ring, i) => {
        ctx.save();
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = ring.width;
        if (i === 0) ctx.setLineDash([4, 8]);
        ctx.beginPath();
        ctx.arc(cx, cy, ring.r + Math.sin(time + i) * 2.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });

      // Glowing Teal Mint protective halo rim
      const haloGrad = ctx.createRadialGradient(
        cx,
        cy,
        baseRadius * 0.62,
        cx,
        cy,
        baseRadius * 1.02
      );
      haloGrad.addColorStop(0, 'rgba(17, 29, 53, 0.96)');
      haloGrad.addColorStop(0.76, 'rgba(26, 42, 74, 0.95)');
      haloGrad.addColorStop(0.92, 'rgba(46, 196, 182, 0.48)');
      haloGrad.addColorStop(1, 'rgba(46, 196, 182, 0)');

      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, baseRadius * 1.02, 0, Math.PI * 2);
      ctx.fill();

      // Slow rotating protective orbital arc
      ctx.save();
      ctx.strokeStyle = 'rgba(46, 196, 182, 0.85)';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, baseRadius * 0.9, time * 0.35, time * 0.35 + Math.PI * 0.65);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 159, 69, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, baseRadius * 1.14, -time * 0.25 + 1.2, -time * 0.25 + 1.75);
      ctx.stroke();
      ctx.restore();

      // Gentle orbiting particles & subtle node connectors
      const nodeCoords: { x: number; y: number; color: string; alpha: number; size: number }[] = [];

      for (const p of particles) {
        p.angle += p.speed;
        const r = baseRadius * (0.72 + p.radiusRatio * 0.72);
        const px = cx + Math.cos(p.angle) * r;
        const py = cy + Math.sin(p.angle) * r * 0.86;
        nodeCoords.push({ x: px, y: py, color: p.color, alpha: p.alpha, size: p.size });
      }

      // Draw gentle connective lines between nearby protective nodes
      ctx.lineWidth = 0.75;
      for (let i = 0; i < nodeCoords.length; i++) {
        for (let j = i + 1; j < nodeCoords.length; j++) {
          const dx = nodeCoords[i].x - nodeCoords[j].x;
          const dy = nodeCoords[i].y - nodeCoords[j].y;
          const dist = Math.hypot(dx, dy);
          if (dist < 74) {
            ctx.strokeStyle = `rgba(46, 196, 182, ${(1 - dist / 74) * 0.16})`;
            ctx.beginPath();
            ctx.moveTo(nodeCoords[i].x, nodeCoords[i].y);
            ctx.lineTo(nodeCoords[j].x, nodeCoords[j].y);
            ctx.stroke();
          }
        }
      }

      for (const n of nodeCoords) {
        ctx.globalAlpha = n.alpha;
        ctx.fillStyle = n.color;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
    };
  }, [prefersReducedMotion]);

  return (
    <div
      className="relative w-full h-[300px] sm:h-[360px] lg:h-[420px] flex items-center justify-center overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Ambient radial lighting backdrop (also serves as fallback when canvas/motion is disabled) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 54%, rgba(46, 196, 182, 0.24) 0%, rgba(124, 111, 240, 0.16) 28%, rgba(255, 159, 69, 0.08) 44%, rgba(26, 42, 74, 0) 68%)',
        }}
      />

      {/* Interactive animated canvas for motion-capable browsers */}
      {!prefersReducedMotion && (
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none"
        />
      )}

      {/* Reduced-motion / crisp vector focal shield halo core */}
      <svg
        viewBox="0 0 400 400"
        className="relative z-10 w-[230px] h-[230px] sm:w-[270px] sm:h-[270px] pointer-events-none"
        fill="none"
      >
        <defs>
          <radialGradient id="haloCore" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#1A2A4A" stopOpacity="0.96" />
            <stop offset="78%" stopColor="#111D35" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#2EC4B6" stopOpacity="0.45" />
          </radialGradient>
        </defs>

        {prefersReducedMotion && (
          <>
            <circle cx="200" cy="200" r="186" stroke="#7C6FF0" strokeOpacity="0.28" strokeDasharray="4 8" />
            <circle cx="200" cy="200" r="154" stroke="#2EC4B6" strokeOpacity="0.42" strokeWidth="1.5" />
            <circle cx="268" cy="112" r="4" fill="#FF9F45" fillOpacity="0.85" />
            <circle cx="116" cy="245" r="3.5" fill="#2EC4B6" fillOpacity="0.85" />
            <circle cx="290" cy="262" r="3" fill="#7C6FF0" fillOpacity="0.85" />
          </>
        )}

        <circle cx="200" cy="200" r="108" fill="url(#haloCore)" stroke="#2EC4B6" strokeOpacity="0.48" strokeWidth="1.5" />
        <circle cx="200" cy="200" r="82" stroke="#7C6FF0" strokeOpacity="0.32" strokeWidth="1" />

        {/* Calm minimal shield emblem inside the protective halo */}
        <path
          d="M200 144L244 162V198C244 227.5 225.2 254.2 200 264C174.8 254.2 156 227.5 156 198V162L200 144Z"
          fill="#111D35"
          fillOpacity="0.85"
          stroke="#2EC4B6"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M185 201L195 211L216 190"
          stroke="#2EC4B6"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
