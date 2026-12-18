import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Pause, Play, Volume2, VolumeX, X } from "lucide-react";
import { cn } from "@/lib/utils";

const DURACAO_PADRAO = 8000;
const SEGURAR_MS = 220;

/**
 * Stories em tela cheia: avança sozinho, toque na direita avança e na esquerda
 * volta, segurar pausa. Setas do teclado navegam, espaço pausa, Esc fecha.
 * O último slide não avança sozinho. Com movimento reduzido nada avança sozinho.
 * `musica` ({ ligada, alternar }) mostra o botão de som; a tecla M também alterna.
 */
export default function StoryPlayer({ slides, rotulo, onFechar, musica }) {
  const reduzir = useReducedMotion();
  const [indice, setIndice] = useState(0);
  const [pausado, setPausado] = useState(false);
  const toque = useRef({ timer: null, segurou: false });
  const ultimo = indice === slides.length - 1;
  const slide = slides[indice];
  const automatico = !reduzir && !ultimo;

  const avancar = useCallback(() => setIndice((i) => Math.min(i + 1, slides.length - 1)), [slides.length]);
  const voltar = useCallback(() => setIndice((i) => Math.max(i - 1, 0)), []);
  const alternarMusica = musica?.alternar;

  useEffect(() => {
    function tecla(e) {
      if (e.key === "ArrowRight") avancar();
      else if (e.key === "ArrowLeft") voltar();
      else if (e.key === "Escape") onFechar();
      else if ((e.key === "m" || e.key === "M") && alternarMusica) alternarMusica();
      else if (e.key === " ") {
        e.preventDefault();
        setPausado((p) => !p);
      }
    }
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [avancar, voltar, onFechar, alternarMusica]);

  useEffect(() => {
    const aoTrocarAba = () => document.hidden && setPausado(true);
    document.addEventListener("visibilitychange", aoTrocarAba);
    return () => document.removeEventListener("visibilitychange", aoTrocarAba);
  }, []);

  useEffect(() => () => clearTimeout(toque.current.timer), []);

  function aoPressionar(e) {
    if (e.target.closest("a,button")) return;
    toque.current.segurou = false;
    toque.current.timer = setTimeout(() => {
      toque.current.segurou = true;
      setPausado(true);
    }, SEGURAR_MS);
  }

  function aoSoltar(e) {
    clearTimeout(toque.current.timer);
    if (e.target.closest("a,button")) return;
    if (toque.current.segurou) {
      toque.current.segurou = false;
      setPausado(false);
      return;
    }
    const { left, width } = e.currentTarget.getBoundingClientRect();
    if (e.clientX - left < width * 0.3) voltar();
    else avancar();
  }

  function aoSair() {
    clearTimeout(toque.current.timer);
    if (toque.current.segurou) {
      toque.current.segurou = false;
      setPausado(false);
    }
  }

  function estiloBarra(i, duracao) {
    if (i < indice || (i === indice && !automatico)) return { transform: "scaleX(1)" };
    if (i > indice) return { transform: "scaleX(0)" };
    return {
      animation: `retro-progresso ${duracao}ms linear forwards`,
      animationPlayState: pausado ? "paused" : "running",
    };
  }

  const botaoLateral =
    "hidden sm:grid h-12 w-12 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 disabled:opacity-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white";
  const botaoTopo =
    "grid h-11 w-11 place-items-center rounded-full text-white transition-colors hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center gap-6 bg-slate-950 text-white">
      <button type="button" onClick={voltar} disabled={indice === 0} aria-label="Slide anterior" className={botaoLateral}>
        <ChevronLeft className="h-6 w-6" />
      </button>

      <section
        aria-roledescription="carrossel"
        aria-label={rotulo}
        className={cn(
          "relative h-full w-full overflow-hidden bg-gradient-to-br",
          "sm:h-[min(92vh,860px)] sm:w-auto sm:aspect-[9/16] sm:rounded-3xl sm:shadow-2xl",
          slide.fundo
        )}
      >
        <div className="absolute inset-x-0 top-0 z-20 flex gap-1 px-3 pt-3">
          {slides.map((s, i) => (
            <div key={s.id} className="h-1 flex-1 overflow-hidden rounded-full bg-white/25">
              <div
                key={i === indice ? `ativo-${s.id}` : s.id}
                className="h-full origin-left rounded-full bg-white"
                style={estiloBarra(i, s.duracao ?? DURACAO_PADRAO)}
                onAnimationEnd={i === indice ? avancar : undefined}
              />
            </div>
          ))}
        </div>

        <div className="absolute inset-x-0 top-5 z-20 flex items-center justify-between pl-5 pr-2">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-white/80">{rotulo}</span>
          <div className="flex">
            {musica && (
              <button
                type="button"
                onClick={musica.alternar}
                aria-label={musica.ligada ? "Desligar música" : "Ligar música"}
                aria-pressed={musica.ligada}
                className={botaoTopo}
              >
                {musica.ligada ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
              </button>
            )}
            {automatico && (
              <button type="button" onClick={() => setPausado((p) => !p)} aria-label={pausado ? "Continuar" : "Pausar"} className={botaoTopo}>
                {pausado ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5" />}
              </button>
            )}
            <button type="button" onClick={onFechar} aria-label="Fechar retrospectiva" className={botaoTopo}>
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div
          className="absolute inset-0 z-10 select-none touch-manipulation"
          onPointerDown={aoPressionar}
          onPointerUp={aoSoltar}
          onPointerLeave={aoSair}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={slide.id}
              initial={reduzir ? false : { opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduzir ? { opacity: 0 } : { opacity: 0, scale: 1.02 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="relative flex h-full w-full flex-col justify-center overflow-y-auto px-7 pb-10 pt-24"
              aria-live="polite"
            >
              {slide.conteudo}
            </motion.div>
          </AnimatePresence>
        </div>

        <p className="sr-only" aria-live="polite">
          Slide {indice + 1} de {slides.length}
        </p>
      </section>

      <button type="button" onClick={avancar} disabled={ultimo} aria-label="Próximo slide" className={botaoLateral}>
        <ChevronRight className="h-6 w-6" />
      </button>
    </div>
  );
}
