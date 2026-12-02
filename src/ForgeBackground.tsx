import { useEffect, useRef } from "react";

interface ForgeBackgroundProps {
  /** Incremented whenever the user clicks Run — triggers a molten forge strike + spark burst */
  strikeCount: number;
}

interface Ember {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  hue: number; // 18 (deep rust) -> 42 (white-hot ochre)
  burst: boolean;
}

export default function ForgeBackground({ strikeCount }: ForgeBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strikeRef = useRef<number>(0);
  const flashRef = useRef<number>(0);

  useEffect(() => {
    if (strikeCount > 0) {
      strikeRef.current += 1;
      flashRef.current = 1.0;
    }
  }, [strikeCount]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", onResize);

    const embers: Ember[] = [];
    let lastHandledStrike = strikeRef.current;
    let t = 0;

    const spawnAmbientEmber = (randomY = false): Ember => {
      const spreadX = width * 0.5 + (Math.random() - 0.5) * width * 0.85;
      return {
        x: spreadX,
        y: randomY ? Math.random() * height : height + 10 + Math.random() * 40,
        vx: (Math.random() - 0.5) * 0.45,
        vy: -(0.35 + Math.random() * 1.15),
        size: 1.0 + Math.random() * 2.2,
        life: 0,
        maxLife: 160 + Math.random() * 220,
        hue: 16 + Math.random() * 26, // rust-orange to molten gold
        burst: false,
      };
    };

    const spawnStrikeBurst = () => {
      const originX = width * 0.5;
      const originY = Math.min(height * 0.56, 520);
      for (let i = 0; i < 42; i++) {
        const angle = -Math.PI * (0.1 + Math.random() * 0.8);
        const speed = 1.8 + Math.random() * 5.2;
        embers.push({
          x: originX + (Math.random() - 0.5) * 140,
          y: originY + (Math.random() - 0.5) * 20,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.8,
          size: 1.4 + Math.random() * 2.6,
          life: 0,
          maxLife: 55 + Math.random() * 65,
          hue: 28 + Math.random() * 20,
          burst: true,
        });
      }
    };

    // Seed initial gentle embers
    for (let i = 0; i < 55; i++) {
      embers.push(spawnAmbientEmber(true));
    }

    const render = () => {
      t += 0.012;

      if (strikeRef.current !== lastHandledStrike) {
        lastHandledStrike = strikeRef.current;
        spawnStrikeBurst();
      }

      flashRef.current = Math.max(0, flashRef.current * 0.92 - 0.008);
      const flash = flashRef.current;

      // Clear with deep forged-iron backdrop
      ctx.clearRect(0, 0, width, height);

      // 1. Subtle oxidized-rust & molten-iron ambient glow from the forge hearth
      const pulse = 0.88 + Math.sin(t * 1.3) * 0.12 + flash * 0.45;
      const cx = width * 0.5;
      const hearthY = height * 0.98;

      const hearthGrad = ctx.createRadialGradient(
        cx,
        hearthY,
        20,
        cx,
        hearthY,
        Math.max(width, height) * 0.78
      );
      hearthGrad.addColorStop(0, `rgba(245, 158, 11, ${0.19 * pulse})`);
      hearthGrad.addColorStop(0.28, `rgba(180, 68, 18, ${0.14 * pulse})`);
      hearthGrad.addColorStop(0.6, `rgba(92, 28, 14, ${0.07 * pulse})`);
      hearthGrad.addColorStop(1, "rgba(10, 9, 12, 0)");
      ctx.fillStyle = hearthGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. Glowing forged iron ingot / anvil bar silhouette in upper-mid background
      const barY = Math.min(height * 0.34, 310);
      const barW = Math.min(width * 0.52, 540);
      const barH = 3.5;

      // Soft heat halo behind the forged bar
      const haloGrad = ctx.createRadialGradient(cx, barY, 10, cx, barY, barW * 0.65);
      haloGrad.addColorStop(0, `rgba(251, 191, 36, ${0.13 * pulse + flash * 0.18})`);
      haloGrad.addColorStop(0.45, `rgba(194, 65, 12, ${0.08 * pulse})`);
      haloGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = haloGrad;
      ctx.fillRect(cx - barW * 0.7, barY - 120, barW * 1.4, 240);

      // Molten forged iron filament (glows white-hot in center, cools to rust at edges)
      const barGrad = ctx.createLinearGradient(cx - barW / 2, barY, cx + barW / 2, barY);
      barGrad.addColorStop(0, "rgba(124, 45, 18, 0)");
      barGrad.addColorStop(0.22, `rgba(180, 72, 20, ${0.35 + flash * 0.3})`);
      barGrad.addColorStop(0.5, `rgba(253, 214, 122, ${0.65 + flash * 0.35})`);
      barGrad.addColorStop(0.78, `rgba(180, 72, 20, ${0.35 + flash * 0.3})`);
      barGrad.addColorStop(1, "rgba(124, 45, 18, 0)");

      ctx.save();
      ctx.fillStyle = barGrad;
      ctx.beginPath();
      ctx.roundRect(cx - barW / 2, barY - barH / 2, barW, barH, 999);
      ctx.fill();
      ctx.restore();

      // Expanding forge strike shockwave ring on Run
      if (flash > 0.03) {
        const radius = (1 - flash) * Math.min(width, 720) * 0.55;
        ctx.beginPath();
        ctx.arc(cx, Math.min(height * 0.52, 480), radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(245, 166, 35, ${flash * 0.25})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // 3. Maintain ambient ember count
      let ambientCount = 0;
      for (const e of embers) {
        if (!e.burst) ambientCount++;
      }
      if (ambientCount < 55 && Math.random() < 0.45) {
        embers.push(spawnAmbientEmber(false));
      }

      // 4. Update & draw drifting embers and strike sparks
      for (let i = embers.length - 1; i >= 0; i--) {
        const e = embers[i];
        e.life += 1;

        if (e.burst) {
          e.vy += 0.09; // gravity on hammer sparks
          e.vx *= 0.985;
        } else {
          // Gentle convective heat-curl drift
          e.vx += Math.sin(t * 2 + e.y * 0.015) * 0.012;
          e.vx *= 0.99;
        }

        const prevX = e.x;
        const prevY = e.y;
        e.x += e.vx;
        e.y += e.vy;

        const progress = e.life / e.maxLife;
        if (progress >= 1 || e.y < -20 || e.x < -30 || e.x > width + 30) {
          embers.splice(i, 1);
          continue;
        }

        const alpha =
          progress < 0.15
            ? progress / 0.15
            : Math.max(0, 1 - (progress - 0.15) / 0.85);

        const lightness = e.burst ? 72 - progress * 24 : 58 + Math.sin(t * 5 + i) * 10;

        // Subtle glowing trail for sparks
        if (e.burst) {
          ctx.beginPath();
          ctx.moveTo(prevX, prevY);
          ctx.lineTo(e.x, e.y);
          ctx.strokeStyle = `hsla(${e.hue}, 96%, ${lightness}%, ${alpha * 0.85})`;
          ctx.lineWidth = e.size * 0.85;
          ctx.lineCap = "round";
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
          ctx.fillStyle = `hsla(${e.hue}, 92%, ${lightness}%, ${alpha * 0.65})`;
          ctx.fill();
        }
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return <canvas ref={canvasRef} className="forge-canvas" aria-hidden="true" />;
}
