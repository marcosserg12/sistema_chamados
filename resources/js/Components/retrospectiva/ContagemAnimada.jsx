import { useEffect, useState } from "react";
import { animate, useReducedMotion } from "framer-motion";

export default function ContagemAnimada({ valor, duracao = 1.6, className }) {
  const reduzir = useReducedMotion();
  const [atual, setAtual] = useState(reduzir ? valor : 0);

  useEffect(() => {
    if (reduzir) {
      setAtual(valor);
      return undefined;
    }
    const controle = animate(0, valor, {
      duration: duracao,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setAtual(Math.round(v)),
    });
    return () => controle.stop();
  }, [valor, duracao, reduzir]);

  return (
    <span className={className} style={{ fontVariantNumeric: "tabular-nums" }}>
      {atual.toLocaleString("pt-BR")}
    </span>
  );
}
