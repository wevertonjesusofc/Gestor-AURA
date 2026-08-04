"use client";

import { useEffect, useRef } from "react";

export function Orb({
  width = 220,
  height = 170,
  active = false,
}: {
  width?: number;
  height?: number;
  active?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(active);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = width;
    let h = height;

    function resize() {
      w = canvas!.clientWidth || width;
      h = canvas!.clientHeight || height;
      canvas!.width = w * dpr;
      canvas!.height = h * dpr;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    let t = 0;
    let raf = 0;
    const points = 80;

    const DOT_COUNT = 160;
    const dots = Array.from({ length: DOT_COUNT }, () => ({
      angle: Math.random() * Math.PI * 2,
      radius: Math.pow(Math.random(), 0.55),
      angSpeed: (Math.random() - 0.5) * 0.25,
      bobPhase: Math.random() * Math.PI * 2,
      bobSpeed: 0.6 + Math.random() * 1.4,
      size: 0.8 + Math.random() * 1.6,
      twinklePhase: Math.random() * Math.PI * 2,
    }));

    function blobPath(amp: number) {
      const cx = w / 2,
        cy = h / 2;
      const baseX = w * 0.34,
        baseY = h * 0.4;
      ctx!.beginPath();
      for (let i = 0; i <= points; i++) {
        const angle = (i / points) * Math.PI * 2;
        const n =
          Math.sin(angle * 3 + t * 1.3) * 0.5 +
          Math.sin(angle * 5 - t * 0.9) * 0.3 +
          Math.sin(angle * 2 + t * 0.6) * 0.4;
        const rx = baseX * (1 + n * amp);
        const ry = baseY * (1 + n * amp);
        const x = cx + Math.cos(angle) * rx;
        const y = cy + Math.sin(angle) * ry;
        if (i === 0) ctx!.moveTo(x, y);
        else ctx!.lineTo(x, y);
      }
      ctx!.closePath();
    }

    let ampCurrent = 0.06;

    function frame() {
      const speaking = activeRef.current;
      const ampTarget = speaking ? 0.5 : 0.07;
      const speedMult = speaking ? 2.2 : 1;

      t += 0.016 * speedMult;
      ampCurrent += (ampTarget - ampCurrent) * 0.06;
      ctx!.clearRect(0, 0, w, h);
      const cx = w / 2,
        cy = h / 2;

      ctx!.save();
      ctx!.shadowColor = "rgba(34,224,122,0.85)";
      ctx!.shadowBlur = speaking ? 45 : 28;
      blobPath(ampCurrent);
      const grad = ctx!.createRadialGradient(
        cx - w * 0.05,
        cy - h * 0.08,
        w * 0.02,
        cx,
        cy,
        w * 0.36
      );
      grad.addColorStop(0, "rgba(150,255,205,0.35)");
      grad.addColorStop(0.4, "rgba(34,224,122,0.28)");
      grad.addColorStop(1, "rgba(10,60,40,0.05)");
      ctx!.fillStyle = grad;
      ctx!.fill();
      ctx!.restore();

      ctx!.save();
      blobPath(ampCurrent);
      ctx!.clip();
      const baseX = w * 0.34 * (1 + 0.15 * ampCurrent);
      const baseY = h * 0.4 * (1 + 0.15 * ampCurrent);
      for (const d of dots) {
        const ang = d.angle + t * d.angSpeed;
        const bob = Math.sin(t * d.bobSpeed + d.bobPhase) * 0.06;
        const rFactor = Math.min(1, d.radius + bob);
        const x = cx + Math.cos(ang) * baseX * rFactor;
        const y = cy + Math.sin(ang) * baseY * rFactor;
        const twinkle = 0.55 + 0.45 * Math.sin(t * 2 + d.twinklePhase);
        const centerBoost = 1 - d.radius * 0.6;
        const alpha = Math.min(
          1,
          (0.35 + centerBoost * 0.5) * twinkle + (speaking ? 0.15 : 0)
        );
        ctx!.beginPath();
        ctx!.arc(x, y, d.size * (speaking ? 1.2 : 1), 0, Math.PI * 2);
        ctx!.fillStyle = `rgba(190,255,220,${alpha.toFixed(3)})`;
        ctx!.fill();
      }
      ctx!.restore();

      ctx!.save();
      ctx!.setLineDash([1, 7]);
      ctx!.lineWidth = 1.4;
      ctx!.strokeStyle = "rgba(180,255,220,0.7)";
      blobPath(ampCurrent);
      ctx!.stroke();
      ctx!.setLineDash([]);
      ctx!.restore();

      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [width, height]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width, height, display: "block" }}
    />
  );
}
