import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

const CORES = ["#facc15", "#f472b6", "#60a5fa", "#34d399", "#fb923c", "#c084fc", "#ffffff"];
const INTERVALO_MS = 650;

/** Fogos de artifício em canvas. Ocupa o elemento pai (que precisa ser posicionado). */
export default function Fogos({ className }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const foguetes = [];
    const particulas = [];
    let largura = 0;
    let altura = 0;
    let quadro = 0;
    let ultimoLancamento = -INTERVALO_MS;

    function redimensionar() {
      largura = canvas.clientWidth;
      altura = canvas.clientHeight;
      canvas.width = largura * dpr;
      canvas.height = altura * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function lancar() {
      foguetes.push({
        x: largura * (0.15 + Math.random() * 0.7),
        y: altura,
        velocidade: altura * (0.011 + Math.random() * 0.005),
        alvo: altura * (0.12 + Math.random() * 0.33),
        cor: CORES[Math.floor(Math.random() * CORES.length)],
      });
    }

    function explodir(foguete) {
      const quantidade = 70;
      for (let i = 0; i < quantidade; i++) {
        const angulo = (Math.PI * 2 * i) / quantidade;
        const forca = 1.4 + Math.random() * 3;
        particulas.push({
          x: foguete.x,
          y: foguete.y,
          vx: Math.cos(angulo) * forca,
          vy: Math.sin(angulo) * forca,
          vida: 1,
          cor: Math.random() < 0.2 ? "#ffffff" : foguete.cor,
        });
      }
    }

    function passo(agora) {
      quadro = requestAnimationFrame(passo);
      if (agora - ultimoLancamento > INTERVALO_MS) {
        lancar();
        ultimoLancamento = agora;
      }

      // Rastro: apaga um pouco do quadro anterior em vez de limpar tudo.
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.fillRect(0, 0, largura, altura);
      ctx.globalCompositeOperation = "lighter";

      for (let i = foguetes.length - 1; i >= 0; i--) {
        const f = foguetes[i];
        f.y -= f.velocidade;
        ctx.fillStyle = f.cor;
        ctx.fillRect(f.x - 1, f.y, 2, 7);
        if (f.y <= f.alvo) {
          explodir(f);
          foguetes.splice(i, 1);
        }
      }

      for (let i = particulas.length - 1; i >= 0; i--) {
        const p = particulas[i];
        p.vx *= 0.985;
        p.vy = p.vy * 0.985 + 0.045;
        p.x += p.vx;
        p.y += p.vy;
        p.vida -= 0.012;
        if (p.vida <= 0) {
          particulas.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = p.vida;
        ctx.fillStyle = p.cor;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    redimensionar();
    window.addEventListener("resize", redimensionar);
    quadro = requestAnimationFrame(passo);
    return () => {
      cancelAnimationFrame(quadro);
      window.removeEventListener("resize", redimensionar);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className={cn("pointer-events-none absolute inset-0 h-full w-full", className)} />;
}
