import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import ContagemAnimada from "./ContagemAnimada";
import Fogos from "./Fogos";
import { FotoPessoa } from "./Pessoa";
import { MESES, nomeCurto, plural } from "./formato";

// Fundos dos slides (classes completas para o Tailwind enxergar). Tons 600–950: texto branco legível.
export const FUNDOS = {
  intro: "from-indigo-700 via-violet-700 to-fuchsia-700",
  azul: "from-sky-700 via-blue-700 to-indigo-800",
  verde: "from-emerald-700 via-teal-700 to-cyan-800",
  laranja: "from-orange-600 via-rose-600 to-pink-700",
  rosa: "from-pink-700 via-rose-700 to-red-800",
  roxo: "from-violet-700 via-purple-800 to-indigo-900",
  ouro: "from-amber-600 via-orange-700 to-rose-800",
  escuro: "from-slate-900 via-slate-900 to-slate-950",
  festa: "from-indigo-950 via-violet-950 to-fuchsia-950",
};

const SUAVE = [0.16, 1, 0.3, 1];

export function Entrar({ as = "div", atraso = 0, className, children }) {
  const reduzir = useReducedMotion();
  const Componente = motion[as];
  return (
    <Componente
      className={className}
      initial={reduzir ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: atraso, ease: SUAVE }}
    >
      {children}
    </Componente>
  );
}

export function Rotulo({ children, atraso = 0 }) {
  return (
    <Entrar atraso={atraso}>
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/75">{children}</p>
    </Entrar>
  );
}

export function Titulo({ children, atraso = 0.1, className }) {
  return (
    <Entrar atraso={atraso}>
      <h2 className={cn("mt-2 font-display text-[2.1rem] font-extrabold leading-[1.05] tracking-tight text-balance", className)}>
        {children}
      </h2>
    </Entrar>
  );
}

export function Numero({ valor, legenda, atraso = 0.2 }) {
  return (
    <Entrar atraso={atraso} className="my-4">
      <ContagemAnimada valor={valor} className="block font-display text-[6.5rem] font-black leading-none tracking-tighter" />
      {legenda && <span className="mt-2 block text-xl font-semibold text-white/90">{legenda}</span>}
    </Entrar>
  );
}

export function Texto({ children, atraso = 0.35, className }) {
  return (
    <Entrar atraso={atraso}>
      <p className={cn("mt-3 text-lg leading-snug text-white/85 text-pretty", className)}>{children}</p>
    </Entrar>
  );
}

export function Destaque({ children }) {
  return <strong className="font-bold text-white">{children}</strong>;
}

export function Emoji({ children, className, atraso = 0 }) {
  return (
    <Entrar atraso={atraso}>
      <p aria-hidden="true" className={cn("text-7xl leading-none", className)}>
        {children}
      </p>
    </Entrar>
  );
}

export function ListaPessoas({ pessoas = [], atraso = 0.4 }) {
  return (
    <ol className="mt-4 space-y-2.5">
      {pessoas.map((p, i) => (
        <Entrar
          as="li"
          key={p.id}
          atraso={atraso + i * 0.12}
          className="flex items-center gap-3 rounded-2xl bg-white/10 px-3 py-2.5 backdrop-blur-sm"
        >
          <span className="w-5 text-center font-display text-lg font-black text-white/70">{i + 1}</span>
          <FotoPessoa pessoa={p} tamanho={40} />
          <span className="min-w-0 flex-1 truncate font-semibold">{nomeCurto(p.nome)}</span>
          <span className="font-display text-lg font-black tabular-nums">{p.total}</span>
        </Entrar>
      ))}
    </ol>
  );
}

export function Cartao({ titulo, valor, detalhe, pessoa, atraso = 0.2 }) {
  return (
    <Entrar atraso={atraso} className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 backdrop-blur-sm">
      {pessoa && <FotoPessoa pessoa={pessoa} tamanho={40} />}
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-white/65">{titulo}</p>
        <p className="truncate font-display text-lg font-extrabold">{valor}</p>
      </div>
      {detalhe && <span className="shrink-0 text-sm font-semibold text-white/80">{detalhe}</span>}
    </Entrar>
  );
}

/** Série única por mês: o mês em destaque se diferencia só pelo brilho. */
export function BarrasMeses({ porMes = [], destaque, atraso = 0.3 }) {
  const reduzir = useReducedMotion();
  const maximo = Math.max(1, ...porMes);
  return (
    <figure className="mt-6" role="img" aria-label={`Por mês: ${porMes.map((n, i) => `${MESES[i]} ${n}`).join(", ")}`}>
      <div className="flex h-28 items-end gap-1.5">
        {porMes.map((n, i) => (
          <motion.div
            key={MESES[i]}
            title={`${MESES[i]}: ${plural(n, "chamado", "chamados")}`}
            className={cn("flex-1 origin-bottom rounded-t-[4px]", i + 1 === destaque ? "bg-white" : "bg-white/30")}
            style={{ height: n ? `${(n / maximo) * 100}%` : "2px" }}
            initial={reduzir ? false : { scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ duration: 0.6, delay: atraso + i * 0.04, ease: SUAVE }}
          />
        ))}
      </div>
      <div className="mt-1.5 flex gap-1.5 text-[10px] font-semibold uppercase text-white/60" aria-hidden="true">
        {MESES.map((m, i) => (
          <span key={m} className={cn("flex-1 text-center", i + 1 === destaque && "text-white")}>
            {m[0]}
          </span>
        ))}
      </div>
    </figure>
  );
}

const PODIO = [
  { lugar: 2, altura: "h-24", foto: 56, atraso: 0.6 },
  { lugar: 1, altura: "h-32", foto: 72, atraso: 0.9 },
  { lugar: 3, altura: "h-16", foto: 56, atraso: 0.3 },
];

export function Podio({ pessoas = [] }) {
  return (
    <div className="mt-6 grid grid-cols-3 items-end gap-2">
      {PODIO.map(({ lugar, altura, foto, atraso }) => {
        const p = pessoas[lugar - 1];
        if (!p) return <div key={lugar} />;
        return (
          <Entrar key={lugar} atraso={atraso} className="flex flex-col items-center text-center">
            <FotoPessoa pessoa={p} tamanho={foto} />
            <span className="mt-2 line-clamp-2 text-sm font-bold leading-tight">{nomeCurto(p.nome)}</span>
            <span className="font-display text-xl font-black tabular-nums">{p.total}</span>
            <div className={cn("mt-2 grid w-full justify-center rounded-t-xl bg-white/20 pt-2 font-display text-2xl font-black", altura)}>
              {lugar}º
            </div>
          </Entrar>
        );
      })}
    </div>
  );
}

export function SlideFinal({ proximoAno, mensagem, acoes = [], children }) {
  const reduzir = useReducedMotion();
  return (
    <div className="flex h-full flex-col justify-center text-center">
      {!reduzir && <Fogos />}
      <Emoji className="relative z-10 text-6xl" atraso={0.2}>🎆</Emoji>
      <Entrar atraso={0.4} className="relative z-10">
        <h2 className="mt-3 font-display text-5xl font-black tracking-tight">Feliz {proximoAno}!</h2>
      </Entrar>
      <Entrar atraso={0.7} className="relative z-10">
        <p className="mt-3 text-xl font-semibold text-white/90 text-balance">{mensagem}</p>
      </Entrar>
      {children && <div className="relative z-10 mt-5">{children}</div>}
      <Entrar atraso={1.2} className="relative z-10 mt-7 flex flex-col gap-2">
        {acoes.map((acao) => (
          <button
            key={acao.rotulo}
            type="button"
            onClick={acao.onClick}
            className={cn(
              "h-12 rounded-full font-bold transition-transform active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
              acao.principal ? "bg-white text-slate-900" : "bg-white/15 text-white hover:bg-white/25"
            )}
          >
            {acao.rotulo}
          </button>
        ))}
      </Entrar>
    </div>
  );
}
