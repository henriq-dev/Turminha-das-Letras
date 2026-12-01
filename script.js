'use strict';

/* =========================================================
   Turminha das Letras — script.js
   Fluxo: Menu → escolhe nível → 6 rodadas → resultado
   ========================================================= */

// ÂNCORA 1: Dados do jogo
const TOTAL_RODADAS = 6;
const CHAVE_STORAGE = 'turminha-estrelas';

const NIVEIS = {
  vogais:  { nome: 'Vogais',  dificuldade: 'Fácil',   cor: 'var(--giz-verde)',    pergunta: 'Com qual vogal começa esta palavra?', proximo: 'numeros' },
  numeros: { nome: 'Números', dificuldade: 'Médio',   cor: 'var(--giz-amarelo)',  pergunta: 'Quantos desenhos você está vendo?',   proximo: 'leitura' },
  leitura: { nome: 'Leitura', dificuldade: 'Difícil', cor: 'var(--giz-vermelho)', pergunta: 'Leia a palavra e toque no desenho certo.', proximo: null }
};

const VOGAIS = ['A', 'E', 'I', 'O', 'U'];

const PALAVRAS_VOGAIS = [
  { palavra: 'ABELHA',   figura: '🐝' },
  { palavra: 'AVIÃO',    figura: '✈️' },
  { palavra: 'ELEFANTE', figura: '🐘' },
  { palavra: 'ESTRELA',  figura: '⭐' },
  { palavra: 'ILHA',     figura: '🏝️' },
  { palavra: 'IGREJA',   figura: '⛪' },
  { palavra: 'OVO',      figura: '🥚' },
  { palavra: 'OLHO',     figura: '👁️' },
  { palavra: 'UVA',      figura: '🍇' },
  { palavra: 'URSO',     figura: '🐻' }
];

const OBJETOS = [
  { figura: '🍎', nome: 'maçãs' },
  { figura: '🎈', nome: 'balões' },
  { figura: '🐞', nome: 'joaninhas' },
  { figura: '🚗', nome: 'carrinhos' },
  { figura: '🌻', nome: 'flores' },
  { figura: '🐟', nome: 'peixinhos' }
];

const PALAVRAS_LEITURA = [
  { palavra: 'GATO',  figura: '🐱' },
  { palavra: 'BOLA',  figura: '⚽' },
  { palavra: 'CASA',  figura: '🏠' },
  { palavra: 'SAPO',  figura: '🐸' },
  { palavra: 'PATO',  figura: '🦆' },
  { palavra: 'LUA',   figura: '🌙' },
  { palavra: 'SOL',   figura: '☀️' },
  { palavra: 'BOLO',  figura: '🎂' },
  { palavra: 'DADO',  figura: '🎲' },
  { palavra: 'FOCA',  figura: '🦭' },
  { palavra: 'MALA',  figura: '🧳' },
  { palavra: 'PIPA',  figura: '🪁' }
];

const ELOGIOS = ['Muito bem!', 'Isso aí!', 'Acertou!', 'Mandou bem!', 'Parabéns!'];

// ÂNCORA 2: Estado do jogo (uma única fonte da verdade)
const estado = {
  nivel: null,
  rodadas: [],
  indice: 0,
  acertosDePrimeira: 0,
  errouNestaRodada: false,
  bloqueado: false,
  somLigado: true,
  audio: null
};

// ÂNCORA 3: Referências do DOM
const $ = (id) => document.getElementById(id);
const el = {
  telas: document.querySelectorAll('.tela'),
  pergunta: $('pergunta'),
  desafio: $('desafio'),
  opcoes: $('opcoes'),
  feedback: $('feedback'),
  progresso: $('progresso'),
  nivelAtual: $('nivel-atual'),
  tituloFim: $('titulo-fim'),
  estrelasFim: $('estrelas-fim'),
  resumoFim: $('resumo-fim'),
  btnProximo: $('btn-proximo'),
  btnSom: $('btn-som')
};

// ÂNCORA 4: Utilitários
function embaralhar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

const sortear = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const escolherUm = (lista) => lista[Math.floor(Math.random() * lista.length)];

function trocarTela(id) {
  el.telas.forEach((tela) => { tela.hidden = tela.id !== id; });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ÂNCORA 5: Voz e efeitos sonoros
const temVoz = 'speechSynthesis' in window;
let vozPortugues = null;
let vozFuncionou = false;

// As vozes carregam de forma assíncrona: procuramos uma em português
function escolherVoz() {
  if (!temVoz) return;
  const vozes = window.speechSynthesis.getVoices();
  vozPortugues = vozes.find((v) => v.lang === 'pt-BR')
    || vozes.find((v) => v.lang.toLowerCase().startsWith('pt'))
    || null;
}
if (temVoz) {
  escolherVoz();
  window.speechSynthesis.addEventListener?.('voiceschanged', escolherVoz);
}

function avisarSemVoz() {
  const aviso = document.getElementById('aviso-som');
  if (aviso) aviso.hidden = false;
}

function falar(texto) {
  if (!estado.somLigado || !texto) return;
  if (!temVoz) { avisarSemVoz(); return; }

  try {
    const sintetizador = window.speechSynthesis;
    sintetizador.cancel();

    const fala = new SpeechSynthesisUtterance(texto);
    fala.lang = 'pt-BR';
    if (vozPortugues) fala.voice = vozPortugues;
    fala.rate = 0.85;
    fala.pitch = 1.15;
    fala.onstart = () => { vozFuncionou = true; };

    // Pequena pausa: no Chrome do Android, falar logo após cancel() pode ser ignorado
    setTimeout(() => {
      sintetizador.resume();
      sintetizador.speak(fala);
    }, 120);

    // Se a voz nunca começou, mostramos o aviso (os efeitos sonoros continuam)
    setTimeout(() => { if (!vozFuncionou) avisarSemVoz(); }, 2500);
  } catch (erro) {
    avisarSemVoz();
  }
}

// Celulares só liberam áudio depois de um toque: criamos/retomamos o contexto aqui
function liberarAudio() {
  try {
    const Contexto = window.AudioContext || window.webkitAudioContext;
    if (!Contexto) return null;
    estado.audio = estado.audio || new Contexto();
    if (estado.audio.state === 'suspended') estado.audio.resume();
    return estado.audio;
  } catch (erro) {
    return null;
  }
}
document.addEventListener('pointerdown', liberarAudio);

function tocarSom(tipo) {
  if (!estado.somLigado) return;
  try {
    const ctx = liberarAudio();
    if (!ctx) return;
    const notas = tipo === 'acerto' ? [523, 659, 784] : [220, 180];

    notas.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const volume = ctx.createGain();
      const inicio = ctx.currentTime + i * 0.11;
      osc.type = tipo === 'acerto' ? 'triangle' : 'sine';
      osc.frequency.value = freq;
      volume.gain.setValueAtTime(0.18, inicio);
      volume.gain.exponentialRampToValueAtTime(0.001, inicio + 0.25);
      osc.connect(volume).connect(ctx.destination);
      osc.start(inicio);
      osc.stop(inicio + 0.26);
    });
  } catch (erro) { /* sem Web Audio: segue sem som */ }
}

// ÂNCORA 6: Estrelas salvas no navegador (com try/catch)
function lerEstrelas() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_STORAGE)) || {};
  } catch (erro) {
    return {};
  }
}

function salvarEstrelas(nivel, quantidade) {
  const salvas = lerEstrelas();
  salvas[nivel] = Math.max(salvas[nivel] || 0, quantidade);
  try { localStorage.setItem(CHAVE_STORAGE, JSON.stringify(salvas)); } catch (erro) { /* ignora */ }
}

function desenharEstrelas(alvo, quantidade) {
  alvo.innerHTML = '';
  for (let i = 1; i <= 3; i++) {
    const estrela = document.createElement('span');
    estrela.textContent = '★';
    if (i > quantidade) estrela.className = 'apagada';
    alvo.append(estrela);
  }
  alvo.setAttribute('aria-label', `${quantidade} de 3 estrelas`);
}

function atualizarMenu() {
  const salvas = lerEstrelas();
  document.querySelectorAll('[data-estrelas]').forEach((alvo) => {
    desenharEstrelas(alvo, salvas[alvo.dataset.estrelas] || 0);
  });
}

// ÂNCORA 7: Geração das rodadas (uma função por nível)
function gerarRodadasVogais() {
  return embaralhar(PALAVRAS_VOGAIS).slice(0, TOTAL_RODADAS).map((item) => ({
    tipo: 'vogais',
    ...item,
    resposta: item.palavra[0],
    opcoes: VOGAIS.map((v) => ({ valor: v, rotulo: v })),
    fala: `${item.palavra}. Com qual vogal começa?`
  }));
}

function gerarOpcoesNumero(correto) {
  const opcoes = new Set([correto]);
  while (opcoes.size < 4) {
    const vizinho = correto + sortear(-3, 3);
    if (vizinho >= 1 && vizinho <= 10) opcoes.add(vizinho);
  }
  return embaralhar([...opcoes]).map((n) => ({ valor: n, rotulo: String(n) }));
}

function gerarRodadasNumeros() {
  // Quantidades diferentes a cada rodada, de 1 a 10
  const quantidades = embaralhar([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, TOTAL_RODADAS);
  return quantidades.map((qtd) => {
    const objeto = escolherUm(OBJETOS);
    return {
      tipo: 'numeros',
      quantidade: qtd,
      figura: objeto.figura,
      resposta: qtd,
      opcoes: gerarOpcoesNumero(qtd),
      fala: `Conte as ${objeto.nome}. Quantas tem?`
    };
  });
}

function gerarRodadasLeitura() {
  return embaralhar(PALAVRAS_LEITURA).slice(0, TOTAL_RODADAS).map((item) => {
    const distratores = embaralhar(PALAVRAS_LEITURA.filter((p) => p !== item)).slice(0, 2);
    return {
      tipo: 'leitura',
      ...item,
      resposta: item.palavra,
      opcoes: embaralhar([item, ...distratores]).map((p) => ({ valor: p.palavra, rotulo: p.figura, nome: p.palavra })),
      fala: 'Leia a palavra e toque no desenho certo.'
    };
  });
}

const GERADORES = { vogais: gerarRodadasVogais, numeros: gerarRodadasNumeros, leitura: gerarRodadasLeitura };

// ÂNCORA 8: Desenho do desafio na tela
function criarDesafio(rodada) {
  const caixa = document.createDocumentFragment();

  if (rodada.tipo === 'vogais') {
    const figura = document.createElement('span');
    figura.className = 'figura';
    figura.textContent = rodada.figura;
    figura.setAttribute('aria-hidden', 'true');

    const palavra = document.createElement('p');
    palavra.className = 'palavra';
    palavra.innerHTML = `<span class="lacuna" id="lacuna">?</span>${rodada.palavra.slice(1)}`;
    palavra.setAttribute('aria-label', `Palavra: ? ${rodada.palavra.slice(1)}`);
    caixa.append(figura, palavra);
  }

  if (rodada.tipo === 'numeros') {
    const grupo = document.createElement('div');
    grupo.className = 'contagem';
    grupo.setAttribute('aria-label', 'Desenhos para contar');
    for (let i = 0; i < rodada.quantidade; i++) {
      const item = document.createElement('span');
      item.textContent = rodada.figura;
      item.style.animationDelay = `${i * 70}ms`;
      grupo.append(item);
    }
    caixa.append(grupo);
  }

  if (rodada.tipo === 'leitura') {
    const palavra = document.createElement('p');
    palavra.className = 'palavra-leitura';
    palavra.textContent = rodada.palavra;
    caixa.append(palavra);
  }

  return caixa;
}

function criarBotaoOpcao(opcao, rodada) {
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.className = 'opcao';
  botao.textContent = opcao.rotulo;
  if (opcao.nome) botao.setAttribute('aria-label', opcao.nome.toLowerCase());
  botao.addEventListener('click', () => verificarResposta(botao, opcao.valor, rodada));
  return botao;
}

function desenharProgresso() {
  el.progresso.innerHTML = '';
  estado.rodadas.forEach((rodada, i) => {
    const ponto = document.createElement('li');
    if (i < estado.indice) ponto.className = rodada.acertouDePrimeira ? 'feito' : 'ajuda';
    if (i === estado.indice) ponto.className = 'atual';
    el.progresso.append(ponto);
  });
}

// ÂNCORA 9: Ciclo do jogo
function iniciarNivel(nivel) {
  estado.nivel = nivel;
  estado.rodadas = GERADORES[nivel]();
  estado.indice = 0;
  estado.acertosDePrimeira = 0;

  const info = NIVEIS[nivel];
  el.nivelAtual.textContent = `${info.dificuldade} · ${info.nome}`;
  el.nivelAtual.style.setProperty('--cor', info.cor);

  trocarTela('tela-jogo');
  mostrarRodada();
}

function mostrarRodada() {
  const rodada = estado.rodadas[estado.indice];
  estado.errouNestaRodada = false;
  estado.bloqueado = false;

  el.pergunta.textContent = NIVEIS[estado.nivel].pergunta;
  el.desafio.replaceChildren(criarDesafio(rodada));
  el.opcoes.classList.toggle('opcoes--vogais', rodada.tipo === 'vogais');
  el.opcoes.classList.toggle('opcoes--numeros', rodada.tipo === 'numeros');
  el.opcoes.replaceChildren(...rodada.opcoes.map((op) => criarBotaoOpcao(op, rodada)));
  el.feedback.textContent = '';
  el.feedback.className = 'feedback';

  desenharProgresso();
  falar(rodada.fala);
}

function verificarResposta(botao, valor, rodada) {
  if (estado.bloqueado || botao.disabled) return;

  if (valor === rodada.resposta) {
    estado.bloqueado = true;
    rodada.acertouDePrimeira = !estado.errouNestaRodada;
    if (rodada.acertouDePrimeira) estado.acertosDePrimeira++;

    botao.classList.add('certo');
    const lacuna = document.getElementById('lacuna');
    if (lacuna) {
      lacuna.textContent = rodada.resposta;
      lacuna.classList.add('revelada');
    }

    const elogio = escolherUm(ELOGIOS);
    el.feedback.textContent = elogio;
    el.feedback.className = 'feedback positivo';
    tocarSom('acerto');
    falar(rodada.tipo === 'vogais' ? `${elogio} ${rodada.palavra} começa com ${rodada.resposta}.` : elogio);

    setTimeout(proximaRodada, 1600);
  } else {
    estado.errouNestaRodada = true;
    botao.classList.add('errado');
    botao.disabled = true;
    el.feedback.textContent = 'Quase! Tente outra vez.';
    el.feedback.className = 'feedback negativo';
    tocarSom('erro');
  }
}

function proximaRodada() {
  estado.indice++;
  if (estado.indice >= TOTAL_RODADAS) {
    mostrarResultado();
  } else {
    mostrarRodada();
  }
}

// ÂNCORA 10: Resultado final
function calcularEstrelas(acertos) {
  if (acertos === TOTAL_RODADAS) return 3;
  if (acertos >= 4) return 2;
  if (acertos >= 1) return 1;
  return 0;
}

function mostrarResultado() {
  const acertos = estado.acertosDePrimeira;
  const estrelas = calcularEstrelas(acertos);
  const info = NIVEIS[estado.nivel];
  salvarEstrelas(estado.nivel, estrelas);

  const titulos = ['Vamos tentar de novo?', 'Bom começo!', 'Muito bem!', 'Perfeito!'];
  el.tituloFim.textContent = titulos[estrelas];
  desenharEstrelas(el.estrelasFim, estrelas);
  el.resumoFim.textContent = `Você acertou ${acertos} de ${TOTAL_RODADAS} de primeira no nível ${info.nome}.`;
  el.btnProximo.hidden = !info.proximo;

  trocarTela('tela-fim');
  tocarSom('acerto');
  falar(`${titulos[estrelas]} Você ganhou ${estrelas} ${estrelas === 1 ? 'estrela' : 'estrelas'}.`);
}

// ÂNCORA 11: Eventos
document.querySelectorAll('[data-nivel]').forEach((cartao) => {
  cartao.addEventListener('click', () => iniciarNivel(cartao.dataset.nivel));
});

$('btn-ouvir').addEventListener('click', () => falar(estado.rodadas[estado.indice]?.fala || ''));
$('btn-repetir').addEventListener('click', () => iniciarNivel(estado.nivel));
$('btn-proximo').addEventListener('click', () => iniciarNivel(NIVEIS[estado.nivel].proximo));

function voltarAoMenu() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  atualizarMenu();
  trocarTela('tela-menu');
}
$('btn-voltar').addEventListener('click', voltarAoMenu);
$('btn-menu').addEventListener('click', voltarAoMenu);

el.btnSom.addEventListener('click', () => {
  estado.somLigado = !estado.somLigado;
  el.btnSom.setAttribute('aria-pressed', String(estado.somLigado));
  el.btnSom.setAttribute('aria-label', estado.somLigado ? 'Desligar som' : 'Ligar som');
  el.btnSom.querySelector('.btn-som__icone').textContent = estado.somLigado ? '🔊' : '🔇';
  el.btnSom.querySelector('.btn-som__texto').textContent = estado.somLigado ? 'Som ligado' : 'Som desligado';
  if (!estado.somLigado && 'speechSynthesis' in window) window.speechSynthesis.cancel();
});

// Início
atualizarMenu();
