export const MESES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

export const DIAS_SEMANA = {
  1: "segunda-feira", 2: "terça-feira", 3: "quarta-feira", 4: "quinta-feira",
  5: "sexta-feira", 6: "sábado", 7: "domingo",
};

export function primeiroNome(nome) {
  return (nome || "").trim().split(/\s+/)[0] || "";
}

/** "Matheus Cabral Santos" → "Matheus Santos" */
export function nomeCurto(nome) {
  const partes = (nome || "").trim().split(/\s+/).filter(Boolean);
  return partes.length <= 2 ? partes.join(" ") : `${partes[0]} ${partes[partes.length - 1]}`;
}

/** 0 → "menos de 1 min", 0.4 → "24 min", 5 → "5h", 24 → "1 dia", 50 → "2d 2h", 48 → "2 dias" */
export function duracao(horas) {
  if (horas == null) return "—";
  if (horas < 1) {
    const minutos = Math.round(horas * 60);
    return minutos < 1 ? "menos de 1 min" : `${minutos} min`;
  }
  if (horas < 24) return `${Math.round(horas)}h`;
  let dias = Math.floor(horas / 24);
  let resto = Math.round(horas % 24);
  if (resto === 24) {
    dias += 1;
    resto = 0;
  }
  if (resto === 0) return `${dias} ${dias === 1 ? "dia" : "dias"}`;
  return `${dias}d ${resto}h`;
}

export function dataCurta(iso) {
  const [, mes, dia] = iso.split("-");
  return `${dia}/${mes}`;
}

export function dataLonga(iso) {
  const [, mes, dia] = iso.split("-").map(Number);
  return `${dia} de ${MESES[mes - 1]}`;
}

export function hora(h) {
  return `${String(h).padStart(2, "0")}h`;
}

export function plural(n, um, varios) {
  return `${Number(n).toLocaleString("pt-BR")} ${n === 1 ? um : varios}`;
}

export function periodoDoDia(h) {
  if (h < 12) return { nome: "manhã", emoji: "☀️" };
  if (h < 18) return { nome: "tarde", emoji: "🌤️" };
  return { nome: "noite", emoji: "🌙" };
}

export function resumir(texto, max = 60) {
  const limpo = (texto || "").trim();
  return limpo.length > max ? `${limpo.slice(0, max - 1).trimEnd()}…` : limpo;
}

export function fotoUrl(foto) {
  return foto ? `/storage/${foto}` : null;
}
