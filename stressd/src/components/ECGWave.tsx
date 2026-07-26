import { useEffect, useRef } from 'react';

interface ECGWaveProps {
  heartRate?: number; // BPM, controls speed
  color?: string;
  height?: number;
}

export default function ECGWave({ heartRate = 72, color = 'hsl(199, 89%, 48%)', height = 120 }: ECGWaveProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const offsetRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = canvas.offsetWidth * (window.devicePixelRatio || 1);
      canvas.height = height * (window.devicePixelRatio || 1);
      ctx.scale(window.devicePixelRatio || 1, window.devicePixelRatio || 1);
    };
    resize();
    window.addEventListener('resize', resize);

    // ECG waveform shape (one cycle) - normalized 0-1 x, -1 to 1 y
    const ecgShape = (t: number): number => {
      // P wave
      if (t < 0.1) return 0;
      if (t < 0.18) return 0.15 * Math.sin((t - 0.1) / 0.08 * Math.PI);
      if (t < 0.22) return 0;
      // Q dip
      if (t < 0.26) return -0.12 * Math.sin((t - 0.22) / 0.04 * Math.PI);
      // R peak (sharp)
      if (t < 0.30) return Math.sin((t - 0.26) / 0.04 * Math.PI) * 0.95;
      // S dip
      if (t < 0.34) return -0.25 * Math.sin((t - 0.30) / 0.04 * Math.PI);
      if (t < 0.38) return 0;
      // T wave
      if (t < 0.52) return 0.3 * Math.sin((t - 0.38) / 0.14 * Math.PI);
      // Baseline
      return 0;
    };

    const speed = (heartRate / 60) * 200; // pixels per second based on HR

    let lastTime = performance.now();

    const draw = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      offsetRef.current += speed * dt;

      const w = canvas.offsetWidth;
      const h = height;
      const cycleWidth = 200; // px per heartbeat cycle

      ctx.clearRect(0, 0, w, h);

      // Glow effect
      ctx.shadowColor = color;
      ctx.shadowBlur = 8;

      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';

      for (let x = 0; x <= w; x++) {
        const worldX = x + offsetRef.current;
        const cyclePos = ((worldX % cycleWidth) + cycleWidth) % cycleWidth;
        const t = cyclePos / cycleWidth;
        const y = h / 2 - ecgShape(t) * (h * 0.4);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Faded trailing gradient overlay
      const grad = ctx.createLinearGradient(0, 0, 60, 0);
      grad.addColorStop(0, 'hsl(222, 41%, 6%)');
      grad.addColorStop(1, 'transparent');
      ctx.shadowBlur = 0;
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 60, h);

      animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', resize);
    };
  }, [heartRate, color, height]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full rounded-xl"
      style={{ height }}
    />
  );
}
