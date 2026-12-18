import { useState } from "react";
import { cn } from "@/lib/utils";
import { fotoUrl } from "./formato";

/** Foto de perfil redonda; sem foto (ou se a imagem falhar), mostra as iniciais. */
export function FotoPessoa({ pessoa, tamanho = 56, className }) {
  const url = fotoUrl(pessoa?.foto);
  const [falhou, setFalhou] = useState(false);
  const estilo = { width: tamanho, height: tamanho };

  if (url && !falhou) {
    return (
      <img
        src={url}
        alt=""
        width={tamanho}
        height={tamanho}
        style={estilo}
        onError={() => setFalhou(true)}
        className={cn("shrink-0 rounded-full object-cover ring-2 ring-white/70", className)}
      />
    );
  }

  const iniciais = (pessoa?.nome || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0])
    .join("")
    .toUpperCase();

  return (
    <span
      aria-hidden="true"
      style={{ ...estilo, fontSize: tamanho * 0.36 }}
      className={cn("grid shrink-0 place-items-center rounded-full bg-white/20 font-bold text-white ring-2 ring-white/70", className)}
    >
      {iniciais}
    </span>
  );
}
