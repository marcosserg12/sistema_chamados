/**
 * Trilha sonora original da retrospectiva, sintetizada na hora com a Web Audio
 * API: nenhum arquivo de áudio, nenhum direito autoral de terceiros.
 *
 * Loop animado em dó maior a 116 bpm (melodia, acordes, baixo e bateria leve),
 * com 4 seções de 4 compassos. A primeira passada entra sem baixo e sem
 * bateria, como introdução. Notas agendadas um pouco à frente do relógio do
 * áudio (padrão "lookahead"), para não atrasar quando a página está ocupada.
 */

export const CHAVE_MUSICA = "retrospectiva_musica";

const BPM = 116;
const COLCHEIA = 60 / BPM / 2;
const VOLUME = 0.6;
const ANTECEDENCIA = 0.15; // segundos agendados à frente

const ACORDES = { C: [60, 64, 67], G: [55, 59, 62], Am: [57, 60, 64], F: [53, 57, 60], Em: [52, 55, 59] };
const BAIXO = { C: 36, G: 43, Am: 45, F: 41, Em: 40 };
const PADRAO_BAIXO = [0, null, 0, 12, null, 0, 12, null];

// Cada compasso: [acorde, 8 colcheias de melodia (null = pausa)].
const SECOES = {
  A: [
    ["C", [76, null, 79, null, 81, 79, 76, null]],
    ["G", [74, null, 79, null, 83, 81, 79, null]],
    ["Am", [72, null, 76, null, 81, null, 79, 76]],
    ["F", [77, null, 81, null, 84, null, 81, null]],
  ],
  A2: [
    ["C", [76, null, 79, null, 81, 79, 76, null]],
    ["G", [74, null, 79, null, 83, 81, 79, null]],
    ["Am", [72, null, 76, null, 81, null, 79, 76]],
    ["F", [79, 81, 84, null, 86, null, 84, null]],
  ],
  B: [
    ["F", [81, null, null, 84, null, 81, 79, null]],
    ["G", [79, null, null, 83, null, 86, 84, 83]],
    ["Em", [83, null, 79, null, 76, null, 79, null]],
    ["Am", [81, null, null, null, 76, 79, 81, null]],
  ],
};
const ORDEM = ["A", "A2", "B", "A2"];
const BRILHO = [84, 88, 91, 96];

const frequencia = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

export default class TrilhaFestiva {
  /** @param {BaseAudioContext|null} ctx contexto pronto (ex.: OfflineAudioContext); sem ele, cria um ao ligar. */
  constructor(ctx = null) {
    this.ctx = ctx;
    this.timer = null;
    this.pausa = null;
    this.passo = 0;
    this.proximo = 0;
    if (ctx) this.montar();
  }

  get tocando() {
    return !!this.ctx && this.ctx.state === "running" && !!this.timer;
  }

  montar() {
    if (!this.ctx) {
      const Contexto = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Contexto();
    }
    const ctx = this.ctx;

    this.master = ctx.createGain();
    this.master.gain.value = 0;
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.ratio.value = 4;
    this.master.connect(compressor).connect(ctx.destination);

    this.seco = ctx.createGain();
    this.seco.connect(this.master);

    const reverb = ctx.createConvolver();
    reverb.buffer = this.impulso(2.2);
    this.envio = ctx.createGain();
    this.envio.gain.value = 0.3;
    this.envio.connect(reverb).connect(this.master);

    this.ruido = this.bufferRuido();
    this.proximo = ctx.currentTime + 0.1;
  }

  ligar() {
    if (!this.ctx) this.montar();
    clearTimeout(this.pausa);
    this.ctx.resume?.().catch(() => {});
    const agora = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(agora);
    this.master.gain.setTargetAtTime(VOLUME, agora, 0.6);
    if (!this.timer) {
      if (this.proximo < agora) this.proximo = agora + 0.05;
      this.timer = setInterval(() => this.agendarAte(this.ctx.currentTime + ANTECEDENCIA), 25);
    }
  }

  desligar() {
    if (!this.ctx) return;
    const agora = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(agora);
    this.master.gain.setTargetAtTime(0, agora, 0.12);
    clearInterval(this.timer);
    this.timer = null;
    clearTimeout(this.pausa);
    // Depois do fade, suspende o contexto para não gastar CPU parado.
    this.pausa = setTimeout(() => {
      if (this.ctx && !this.timer && this.ctx.state === "running") this.ctx.suspend?.();
    }, 600);
  }

  destruir() {
    clearInterval(this.timer);
    clearTimeout(this.pausa);
    this.timer = null;
    this.ctx?.close?.().catch(() => {});
    this.ctx = null;
  }

  /** Agenda todas as colcheias até o instante `limite` (segundos do relógio do áudio). */
  agendarAte(limite) {
    while (this.proximo < limite) {
      this.tocarPasso(this.passo, this.proximo);
      this.passo += 1;
      this.proximo += COLCHEIA;
    }
  }

  tocarPasso(passo, t) {
    const compasso = Math.floor(passo / 8);
    const posicao = passo % 8;
    const secao = SECOES[ORDEM[Math.floor(compasso / 4) % ORDEM.length]];
    const [acorde, melodia] = secao[compasso % 4];
    const completo = compasso >= 4; // a primeira seção é a introdução

    if (posicao === 0) this.pad(ACORDES[acorde], t, COLCHEIA * 8);
    if (posicao === 0 && compasso % 4 === 0) this.brilho(t);
    if (melodia[posicao] !== null) this.melodia(melodia[posicao], t);

    if (!completo) return;
    const baixo = PADRAO_BAIXO[posicao];
    if (baixo !== null) this.baixo(BAIXO[acorde] + baixo, t);
    if (posicao === 0 || posicao === 4) this.bumbo(t);
    if (posicao === 2 || posicao === 6) this.palma(t);
    this.chimbal(t, posicao % 2 === 1 ? 1 : 0.55);
  }

  // ---- instrumentos ----

  pluck(tipo, freq, t, ganho, decai, comReverb = true) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = tipo;
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(ganho, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decai);
    osc.connect(g);
    g.connect(this.seco);
    if (comReverb) g.connect(this.envio);
    osc.start(t);
    osc.stop(t + decai + 0.05);
  }

  melodia(midi, t) {
    const f = frequencia(midi);
    this.pluck("triangle", f, t, 0.12, 0.5);
    this.pluck("sine", f * 2, t, 0.035, 0.35);
  }

  brilho(t) {
    BRILHO.forEach((midi, i) => this.pluck("sine", frequencia(midi), t + i * 0.07, 0.04, 0.9));
  }

  pad(notas, t, duracao) {
    const ctx = this.ctx;
    const filtro = ctx.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.frequency.value = 900; // pad macio, sem brigar com a melodia
    filtro.Q.value = 0.5;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.05, t + 0.35);
    g.gain.setValueAtTime(0.05, t + duracao - 0.1);
    g.gain.linearRampToValueAtTime(0.0001, t + duracao + 0.4);
    filtro.connect(g);
    g.connect(this.seco);
    g.connect(this.envio);
    for (const midi of notas) {
      for (const desafinar of [-7, 7]) {
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.value = frequencia(midi);
        osc.detune.value = desafinar;
        osc.connect(filtro);
        osc.start(t);
        osc.stop(t + duracao + 0.5);
      }
    }
  }

  baixo(midi, t) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = frequencia(midi);
    const filtro = ctx.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.frequency.value = 700;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.16, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + COLCHEIA * 0.9);
    osc.connect(filtro).connect(g).connect(this.seco);
    osc.start(t);
    osc.stop(t + COLCHEIA);
  }

  bumbo(t) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.32, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    osc.connect(g).connect(this.seco);
    osc.start(t);
    osc.stop(t + 0.3);
  }

  palma(t) {
    this.ruidoFiltrado(t, "bandpass", 1500, 0.8, 0.12, 0.15);
  }

  chimbal(t, intensidade) {
    this.ruidoFiltrado(t, "highpass", 7000, 0.7, 0.03 * intensidade, 0.05);
  }

  ruidoFiltrado(t, tipo, freq, q, ganho, duracao) {
    const ctx = this.ctx;
    const fonte = ctx.createBufferSource();
    fonte.buffer = this.ruido;
    const filtro = ctx.createBiquadFilter();
    filtro.type = tipo;
    filtro.frequency.value = freq;
    filtro.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(ganho, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duracao);
    fonte.connect(filtro).connect(g).connect(this.seco);
    fonte.start(t, Math.random() * 0.5);
    fonte.stop(t + duracao + 0.02);
  }

  // ---- buffers ----

  bufferRuido() {
    const taxa = this.ctx.sampleRate;
    const buffer = this.ctx.createBuffer(1, taxa, taxa);
    const dados = buffer.getChannelData(0);
    for (let i = 0; i < dados.length; i++) dados[i] = Math.random() * 2 - 1;
    return buffer;
  }

  impulso(segundos) {
    const taxa = this.ctx.sampleRate;
    const n = Math.floor(taxa * segundos);
    const buffer = this.ctx.createBuffer(2, n, taxa);
    for (let canal = 0; canal < 2; canal++) {
      const dados = buffer.getChannelData(canal);
      for (let i = 0; i < n; i++) dados[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    }
    return buffer;
  }
}

export { VOLUME };
