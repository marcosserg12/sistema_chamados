import { useEffect, useMemo, useState } from "react";
import { Head, Link, usePage } from "@inertiajs/react";
import { useReducedMotion } from "framer-motion";
import { ArrowLeft, Volume2, VolumeX } from "lucide-react";
import StoryPlayer from "@/Components/retrospectiva/StoryPlayer";
import Fogos from "@/Components/retrospectiva/Fogos";
import { FotoPessoa } from "@/Components/retrospectiva/Pessoa";
import { slidesPessoal } from "@/Components/retrospectiva/slidesPessoal";
import { slidesGeral } from "@/Components/retrospectiva/slidesGeral";
import { useTrilha } from "@/Components/retrospectiva/useTrilha";

const MODOS = ["pessoal", "geral"];

function modoInicial() {
  const ver = new URLSearchParams(window.location.search).get("ver");
  return MODOS.includes(ver) ? ver : null;
}

function TelaInicial({ ano, usuario, equipe, ate, onEscolher, musica }) {
  const reduzir = useReducedMotion();
  const cartao =
    "group rounded-3xl p-6 text-left shadow-xl transition-transform motion-safe:hover:-translate-y-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";

  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-950 text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(139,92,246,0.35),transparent_60%),radial-gradient(ellipse_at_bottom_right,rgba(236,72,153,0.22),transparent_55%)]"
      />
      {!reduzir && <Fogos className="opacity-50" />}

      <div className="relative z-10 mx-auto flex min-h-screen max-w-3xl flex-col px-6 py-8">
        <div className="flex items-center justify-between">
          <Link href="/dashboard" className="inline-flex items-center gap-2 rounded-full px-2 py-1 text-sm font-semibold text-white/70 hover:text-white">
            <ArrowLeft className="h-4 w-4" /> Voltar ao sistema
          </Link>
          <button
            type="button"
            onClick={musica.alternar}
            aria-pressed={musica.ligada}
            className="inline-flex h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold text-white/70 hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          >
            {musica.ligada ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            {musica.ligada ? "Música ligada" : "Música desligada"}
          </button>
        </div>

        <div className="flex flex-1 flex-col justify-center py-12">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-fuchsia-300">Retrospectiva</p>
          <h1 className="mt-2 font-display text-7xl font-black tracking-tighter sm:text-8xl">{ano}</h1>
          <p className="mt-4 max-w-md text-lg text-white/75 text-pretty">
            Um ano inteiro de chamados abertos, atendidos e resolvidos. Por onde você quer começar?
          </p>

          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            <button type="button" onClick={() => onEscolher("pessoal")} className={`${cartao} bg-gradient-to-br from-indigo-700 via-violet-700 to-fuchsia-700 shadow-violet-950/40`}>
              <FotoPessoa pessoa={usuario} tamanho={56} />
              <p className="mt-5 font-display text-2xl font-extrabold">Minha retrospectiva</p>
              <p className="mt-1 text-white/80">Seus números, seus recordes e sua persona do ano.</p>
            </button>
            <button type="button" onClick={() => onEscolher("geral")} className={`${cartao} bg-gradient-to-br from-sky-700 via-blue-700 to-indigo-800 shadow-blue-950/40`}>
              <div className="flex -space-x-3">
                {equipe.map((p) => <FotoPessoa key={p.id} pessoa={p} tamanho={44} className="bg-blue-800" />)}
              </div>
              <p className="mt-5 font-display text-2xl font-extrabold">Retrospectiva geral</p>
              <p className="mt-1 text-white/80">Pódio, recordes e os momentos mais agitados de {ano}.</p>
            </button>
          </div>
        </div>

        <p className="text-sm text-white/50">Disponível até {ate}. Feliz {ano + 1}! 🎉</p>
      </div>
    </main>
  );
}

export default function Retrospectiva({ ano, proximoAno, parcial, atualizadoEm, geral, pessoal, usuario }) {
  const ate = usePage().props.retrospectiva?.ate ?? "20/01";
  const [modo, setModo] = useState(modoInicial);
  const [rodada, setRodada] = useState(0);
  const musica = useTrilha();

  // Chegou direto no player (ex.: pelo convite): tenta tocar; se o navegador
  // bloquear, o primeiro toque na tela destrava (ver useTrilha).
  useEffect(() => {
    if (modo) musica.iniciar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const escolher = (novoModo) => {
    musica.iniciar();
    setModo(novoModo);
  };

  const slides = useMemo(() => {
    const acoes = {
      verGeral: () => setModo("geral"),
      verPessoal: () => setModo("pessoal"),
      reiniciar: () => setRodada((r) => r + 1),
    };
    const comum = { ano, proximoAno, parcial, atualizadoEm, acoes };
    if (modo === "pessoal") return slidesPessoal({ ...comum, pessoal, usuario });
    if (modo === "geral") return slidesGeral({ ...comum, geral });
    return [];
  }, [modo, ano, proximoAno, parcial, atualizadoEm, geral, pessoal, usuario]);

  return (
    <>
      <Head title={`Retrospectiva ${ano}`} />
      {modo ? (
        <StoryPlayer
          key={`${modo}-${rodada}`}
          slides={slides}
          rotulo={modo === "pessoal" ? `Sua retrospectiva ${ano}` : `Retrospectiva ${ano}`}
          onFechar={() => setModo(null)}
          musica={musica}
        />
      ) : (
        <TelaInicial ano={ano} usuario={usuario} equipe={geral.podio_tecnicos.slice(0, 4)} ate={ate} onEscolher={escolher} musica={musica} />
      )}
    </>
  );
}
