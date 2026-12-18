import { useEffect, useState } from "react";
import { Link, usePage } from "@inertiajs/react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/Components/ui/dialog";

/** Convida para a retrospectiva uma vez por pessoa e por ano (localStorage). */
export default function ConviteRetrospectiva({ bloqueado = false }) {
  const { props, url } = usePage();
  const usuario = props.auth?.user;
  const retro = props.retrospectiva;
  const chave = retro?.aberta && usuario ? `retrospectiva_vista_${retro.ano}_${usuario.id_usuario}` : null;
  const [aberto, setAberto] = useState(false);

  useEffect(() => {
    if (chave && !bloqueado && !url.startsWith("/retrospectiva") && !localStorage.getItem(chave)) {
      setAberto(true);
    }
  }, [chave, bloqueado, url]);

  if (!chave) return null;

  function dispensar() {
    localStorage.setItem(chave, "1");
    setAberto(false);
  }

  return (
    <Dialog open={aberto} onOpenChange={(valor) => !valor && dispensar()}>
      <DialogContent className="overflow-hidden border-0 bg-gradient-to-br from-indigo-700 via-violet-700 to-fuchsia-700 p-0 text-white sm:max-w-md">
        <div className="px-7 pb-7 pt-9 text-center">
          <p aria-hidden="true" className="text-6xl">🎉</p>
          <DialogTitle className="mt-4 font-display text-3xl font-black tracking-tight">
            Sua retrospectiva {retro.ano} chegou!
          </DialogTitle>
          <DialogDescription className="mt-2 text-base text-white/85">
            Seus chamados do ano, seus recordes, o pódio da equipe e uma surpresa no final. Fica no ar até {retro.ate}.
          </DialogDescription>
          <div className="mt-7 flex flex-col gap-2">
            <Link
              href="/retrospectiva?ver=pessoal"
              onClick={dispensar}
              className="grid h-12 place-items-center rounded-full bg-white font-bold text-slate-900 transition-transform active:scale-[0.98]"
            >
              Ver minha retrospectiva
            </Link>
            <button type="button" onClick={dispensar} className="h-11 rounded-full font-semibold text-white/85 hover:bg-white/15">
              Depois
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
