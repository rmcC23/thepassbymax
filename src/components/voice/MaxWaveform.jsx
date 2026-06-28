/**
 * MaxWaveform — Real-time audio waveform visualizer
 */
import { useEffect, useRef } from "react";

export default function MaxWaveform({ amplitude = 0, active = false, color = "#00E5FF", bars = 32, height = 48 }) {
  const canvasRef = useRef(null);
  const timeRef   = useRef(0);
  const ampRef    = useRef(amplitude);
  const animRef   = useRef(null);

  useEffect(() => { ampRef.current = amplitude; }, [amplitude]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const W   = canvas.offsetWidth  * dpr;
    const H   = canvas.offsetHeight * dpr;
    canvas.width  = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    function draw(t) {
      ctx.clearRect(0, 0, W, H);
      if (!active && ampRef.current < 0.01) {
        // Draw flat idle line
        ctx.beginPath();
        ctx.moveTo(0, H / 2);
        ctx.lineTo(W, H / 2);
        ctx.strokeStyle = `${color}30`;
        ctx.lineWidth = 1.5 * dpr;
        ctx.stroke();
        return;
      }

      const barW = W / bars;
      for (let i = 0; i < bars; i++) {
        const phase = t * 8 + i * 0.4;
        const noise = 0.3 + Math.sin(phase) * 0.3 + Math.sin(phase * 1.7 + 1) * 0.2;
        const barH  = (H * 0.15 + H * ampRef.current * noise * 0.75);
        const x     = i * barW + barW * 0.15;
        const y     = (H - barH) / 2;
        const alpha = 0.4 + ampRef.current * 0.6;
        const r     = Math.min(barW * 0.35, 4 * dpr);

        // Bar
        ctx.beginPath();
        ctx.roundRect?.(x, y, barW * 0.7, barH, r) || ctx.rect(x, y, barW * 0.7, barH);
        ctx.fillStyle = color + Math.round(alpha * 255).toString(16).padStart(2, "0");
        ctx.fill();
      }
    }

    function loop(ts) {
      timeRef.current = ts / 1000;
      draw(timeRef.current);
      animRef.current = requestAnimationFrame(loop);
    }
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [active, bars, color, height]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: "100%", height: height, display: "block" }}
    />
  );
}