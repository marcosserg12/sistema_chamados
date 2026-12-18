import { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { MESES, dataCurta, plural } from "./formato";

// Escala sequencial de um verde só, como a do GitHub no tema escuro (0 = vazio).
const CORES = ["rgba(255,255,255,0.10)", "#0e4429", "#006d32", "#26a641", "#39d353"];
const CELULA = 11;
const ESPACO = 3;
const PASSO = CELULA + ESPACO;
const ROTULO = 14; // altura da linha com os nomes dos meses
const ENTRE_FAIXAS = 12;
// O ano em 3 faixas empilhadas (jan–abr, mai–ago, set–dez): cada quadrado fica
// bem maior do que com as 53 semanas numa linha só, que não cabem no card.
const FAIXAS = [[0, 3], [4, 7], [8, 11]];

function montarFaixa(serie, ano, mesInicio, mesFim) {
  const inicio = new Date(Date.UTC(ano, mesInicio, 1));
  const fim = new Date(Date.UTC(ano, mesFim + 1, 0)); // último dia do mesFim
  const cursor = new Date(inicio);
  cursor.setUTCDate(cursor.getUTCDate() - cursor.getUTCDay()); // domingo anterior, como no GitHub

  const semanas = [];
  const meses = [];
  while (cursor <= fim) {
    const semana = [];
    for (let d = 0; d < 7; d++) {
      const iso = cursor.toISOString().slice(0, 10);
      const dentro = cursor >= inicio && cursor <= fim;
      if (dentro && cursor.getUTCDate() === 1) meses.push({ semana: semanas.length, mes: cursor.getUTCMonth() });
      semana.push({ iso, total: dentro ? serie[iso] || 0 : null });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    semanas.push(semana);
  }
  return { semanas, meses };
}

function nivel(total, maximo) {
  if (!total) return 0;
  return Math.min(4, Math.ceil((total / maximo) * 4));
}

export default function GraficoContribuicoes({ serie = {}, ano }) {
  const reduzir = useReducedMotion();
  const faixas = useMemo(() => FAIXAS.map(([de, ate]) => montarFaixa(serie, ano, de, ate)), [serie, ano]);
  const maximo = Math.max(1, ...Object.values(serie));
  const colunas = Math.max(...faixas.map((f) => f.semanas.length));
  const largura = colunas * PASSO - ESPACO;
  const alturaFaixa = ROTULO + 7 * PASSO - ESPACO;
  const altura = FAIXAS.length * alturaFaixa + (FAIXAS.length - 1) * ENTRE_FAIXAS;
  const total = Object.values(serie).reduce((soma, n) => soma + n, 0);

  return (
    <figure>
      <svg
        viewBox={`0 0 ${largura} ${altura}`}
        className="mx-auto block h-auto max-h-[min(52vh,440px)] w-full"
        role="img"
        aria-label={`${plural(total, "registro", "registros")} em ${plural(Object.keys(serie).length, "dia", "dias")} de ${ano}`}
      >
        {faixas.map((faixa, f) => {
          const topo = f * (alturaFaixa + ENTRE_FAIXAS);
          return (
            <g key={FAIXAS[f][0]}>
              {faixa.meses.map(({ semana, mes }) => (
                <text key={mes} x={semana * PASSO} y={topo + 9} fill="rgba(255,255,255,0.65)" fontSize="9" fontWeight="600">
                  {MESES[mes].slice(0, 3)}
                </text>
              ))}
              {faixa.semanas.map((semana, i) => (
                <motion.g
                  key={semana[0].iso}
                  initial={reduzir ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3, delay: 0.2 + f * 0.25 + i * 0.015 }}
                >
                  {semana.map((dia, d) =>
                    dia.total === null ? null : (
                      <rect
                        key={dia.iso}
                        x={i * PASSO}
                        y={topo + ROTULO + d * PASSO}
                        width={CELULA}
                        height={CELULA}
                        rx={2}
                        fill={CORES[nivel(dia.total, maximo)]}
                      >
                        <title>{`${plural(dia.total, "registro", "registros")} em ${dataCurta(dia.iso)}`}</title>
                      </rect>
                    )
                  )}
                </motion.g>
              ))}
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-2 flex items-center justify-end gap-1 text-[11px] font-medium text-white/60">
        Menos
        {CORES.map((cor) => (
          <span key={cor} className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: cor }} />
        ))}
        Mais
      </figcaption>
    </figure>
  );
}
