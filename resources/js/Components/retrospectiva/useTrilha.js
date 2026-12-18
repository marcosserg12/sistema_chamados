import { useCallback, useEffect, useRef, useState } from "react";
import TrilhaFestiva, { CHAVE_MUSICA } from "./trilha";

/**
 * Controla a música de fundo. `iniciar()` deve ser chamado num clique (o
 * navegador só libera áudio depois de um gesto); se ainda assim vier
 * bloqueado, o primeiro toque ou tecla na página destrava. A escolha de
 * ligar/desligar fica salva no navegador.
 */
export function useTrilha() {
  const trilha = useRef(null);
  const iniciada = useRef(false);
  const [ligada, setLigada] = useState(() => localStorage.getItem(CHAVE_MUSICA) !== "off");
  const ligadaRef = useRef(ligada);

  const garantir = () => {
    if (!trilha.current) trilha.current = new TrilhaFestiva();
    iniciada.current = true;
    return trilha.current;
  };

  const iniciar = useCallback(() => {
    if (ligadaRef.current) garantir().ligar();
    else iniciada.current = true;
  }, []);

  const alternar = useCallback(() => {
    const nova = !ligadaRef.current;
    ligadaRef.current = nova;
    setLigada(nova);
    localStorage.setItem(CHAVE_MUSICA, nova ? "on" : "off");
    if (nova) garantir().ligar();
    else trilha.current?.desligar();
  }, []);

  useEffect(() => {
    const aoTrocarAba = () => {
      if (!iniciada.current || !ligadaRef.current || !trilha.current) return;
      if (document.hidden) trilha.current.desligar();
      else trilha.current.ligar();
    };
    // Se o navegador bloqueou o áudio, o primeiro gesto na página destrava.
    const aoInteragir = () => {
      if (iniciada.current && ligadaRef.current && !trilha.current?.tocando) garantir().ligar();
    };
    document.addEventListener("visibilitychange", aoTrocarAba);
    window.addEventListener("pointerdown", aoInteragir);
    window.addEventListener("keydown", aoInteragir);
    return () => {
      document.removeEventListener("visibilitychange", aoTrocarAba);
      window.removeEventListener("pointerdown", aoInteragir);
      window.removeEventListener("keydown", aoInteragir);
      trilha.current?.destruir();
      trilha.current = null;
    };
  }, []);

  return { ligada, iniciar, alternar };
}
