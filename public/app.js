async function chamarApi(path, options = {}) {
  return fetch(path, options);
}

/* ---------- navegação entre seções ---------- */

const railItems = document.querySelectorAll('.rail-item[data-section]');
const panes = document.querySelectorAll('.pane');

railItems.forEach((item) => {
  item.addEventListener('click', () => {
    railItems.forEach((i) => i.classList.remove('is-active'));
    item.classList.add('is-active');
    const alvo = item.dataset.section;
    panes.forEach((p) => p.classList.toggle('is-active', p.id === `pane-${alvo}`));
  });
});

/* ---------- status dos serviços ---------- */

function renderStatus(servicos) {
  const grupo = document.getElementById('status-group');
  grupo.replaceChildren(...servicos.map((s) => {
    const dot = document.createElement('span');
    dot.className = `status-dot ${s.online ? 'is-online' : 'is-error'}`;
    const label = document.createElement('span');
    label.textContent = s.online ? `${s.nome} · ${s.latenciaMs}ms` : `${s.nome} offline`;
    const item = document.createElement('span');
    item.className = 'status-item';
    item.append(dot, label);
    return item;
  }));
}

async function atualizarStatus() {
  try {
    const resposta = await fetch('/api/receita-status');
    const dado = await resposta.json();
    renderStatus(dado.servicos);
  } catch {
    renderStatus([{ nome: 'status indisponível', online: false }]);
  }
}
atualizarStatus();
setInterval(atualizarStatus, 30000);

/* ---------- utilitários de formulário ---------- */

function setStatus(elId, texto, estado) {
  const el = document.getElementById(elId);
  el.textContent = texto;
  if (estado) el.dataset.state = estado; else delete el.dataset.state;
}

/* Mensagem amigável para uma resposta HTTP que falhou (usada nos carregamentos
   automáticos de listas/tabelas, pra nunca mostrar "0 resultados" quando na
   verdade a chamada falhou - por exemplo por falta da chave de acesso). */
function mensagemErroHttp(resposta) {
  return `falha ao carregar (HTTP ${resposta.status})`;
}

function mostrarResultado({ resultEl, bodyEl, texto, estado }) {
  const result = document.getElementById(resultEl);
  result.hidden = false;
  result.classList.remove('flash');
  void result.offsetWidth; // força reflow para a animação tocar de novo a cada nova resposta
  result.classList.add('flash');

  const body = document.getElementById(bodyEl);
  body.textContent = texto;
  if (estado) body.dataset.state = estado; else delete body.dataset.state;
}

async function lerArquivoOuTextarea(fileInputId, textareaId) {
  const arquivo = document.getElementById(fileInputId).files[0];
  if (arquivo) return arquivo.text();
  return document.getElementById(textareaId).value.trim();
}

function formatarMoeda(valor) {
  const n = Number(valor);
  if (Number.isNaN(n)) return valor;
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/* ---------- Cálculo de tributos ---------- */

const EXEMPLO_CALCULO = {
  id: '6194602ea71cbf9431c236de4409d920',
  versao: '1.0.0',
  dhFatoGerador: '2027-03-10T10:00:00-03:00',
  municipio: 4314902,
  uf: 'RS',
  itens: [
    {
      numero: 1, ncm: '10063021', cst: '200', cClassTrib: '200003',
      baseCalculo: 100.0, quantidade: 20, unidade: 'KG',
      aliquotasNominais: { cbs: 8.8, ibsEstadual: 0.05, ibsMunicipal: 0.05 },
    },
  ],
};

document.getElementById('btnExemploCalculo').addEventListener('click', () => {
  document.getElementById('calculoInput').value = JSON.stringify(EXEMPLO_CALCULO, null, 2);
});

// Mesmo formato do exemplo simples, só que com vários produtos em "itens" de
// uma vez — é assim que se alimenta a ficha técnica de um lote inteiro numa
// chamada só, em vez de um NCM por vez.
const EXEMPLO_CALCULO_LOTE = {
  id: '6194602ea71cbf9431c236de4409d921',
  versao: '1.0.0',
  dhFatoGerador: '2026-11-21T10:00:00-03:00',
  municipio: 3137601,
  uf: 'MG',
  itens: [
    { numero: 1, ncm: '02071100', cst: '000', cClassTrib: '000001', baseCalculo: 100.0, unidade: 'KG' },
    { numero: 2, ncm: '10063021', cst: '200', cClassTrib: '200003', baseCalculo: 100.0, unidade: 'KG' },
    { numero: 3, ncm: '22030000', cst: '000', cClassTrib: '000001', baseCalculo: 100.0, unidade: 'UN' },
  ],
};

document.getElementById('btnExemploCalculoLote').addEventListener('click', () => {
  document.getElementById('calculoInput').value = JSON.stringify(EXEMPLO_CALCULO_LOTE, null, 2);
});

function resumoCalculo(dado) {
  const tot = dado?.total?.tribCalc?.IBSCBSTot;
  if (!tot) return null;
  const cbs = tot.gCBS?.vCBS;
  const ibs = tot.gIBS?.vIBS;
  const base = tot.vBCIBSCBS;
  if (cbs == null && ibs == null) return null;
  return [
    { rotulo: 'Base de cálculo', valor: formatarMoeda(base) },
    { rotulo: 'CBS', valor: formatarMoeda(cbs) },
    { rotulo: 'IBS', valor: formatarMoeda(ibs) },
  ];
}

/* Lê, do JSON real da calculadora, exatamente os campos que acompanham um
   produto na ficha técnica (CST, cClassTrib, %CBS, %IBS-UF, %IBS-Mun, alíquota
   efetiva e % de redução) — nada inventado, é o mesmo caminho que o simulador
   oficial da Receita usa internamente (objetos[N].tribCalc.IBSCBS). A API já
   calcula quantos itens forem enviados em "itens" numa única chamada, então
   basta indexar objetos[indice] pra pegar a ficha de qualquer um deles (ou de
   todos, em lote). */
function extrairFichaTecnica(dado, indice = 0) {
  const ibscbs = dado?.objetos?.[indice]?.tribCalc?.IBSCBS;
  const g = ibscbs?.gIBSCBS;
  if (!ibscbs || !g) return null;
  const cbs = g.gCBS || {};
  const ibsUf = g.gIBSUF || {};
  const ibsMun = g.gIBSMun || {};
  // Quando não há redução (ex: tributação integral), a API nem devolve o
  // bloco "gRed" — nesse caso a alíquota efetiva É a nominal e a redução é 0,
  // então completamos aqui em vez de deixar o campo em branco.
  const aliqEfet = (grupo, pNominal) => grupo.gRed?.pAliqEfet ?? pNominal;
  const redAliq = (grupo) => grupo.gRed?.pRedAliq ?? '0.00';
  return {
    cst: ibscbs.CST,
    cClassTrib: ibscbs.cClassTrib,
    pCBS: cbs.pCBS,
    pIBSUF: ibsUf.pIBSUF,
    pIBSMun: ibsMun.pIBSMun,
    pAliqEfetCBS: aliqEfet(cbs, cbs.pCBS),
    pAliqEfetIBSUF: aliqEfet(ibsUf, ibsUf.pIBSUF),
    pAliqEfetIBSMun: aliqEfet(ibsMun, ibsMun.pIBSMun),
    pRedAliqCBS: redAliq(cbs),
    pRedAliqIBSUF: redAliq(ibsUf),
    pRedAliqIBSMun: redAliq(ibsMun),
  };
}

function formatarPercentual(v) {
  if (v == null || v === '') return '';
  const n = Number(v);
  if (Number.isNaN(n)) return '';
  return `${n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}%`;
}

// Rótulos na mesma ordem das colunas CAD_PRODUTOS_FICHA_TECNICA (sem o _RT,
// que é só a marcação do chefe pra lembrar que é da reforma).
const CAMPOS_FICHA_TECNICA = [
  ['codigo', 'NCM / NBS'],
  ['und', 'UND'],
  ['cst', 'CST'],
  ['cClassTrib', 'CCLASSTRIB'],
  ['pCBS', 'PCBS'],
  ['pIBSUF', 'PIBSUF'],
  ['pIBSMun', 'PIBSMUN'],
  ['pAliqEfetCBS', 'PALIQEFET — CBS'],
  ['pAliqEfetIBSUF', 'PALIQEFET — IBS UF'],
  ['pAliqEfetIBSMun', 'PALIQEFET — IBS Mun'],
  ['pRedAliqCBS', 'PREDALIQ — CBS'],
  ['pRedAliqIBSUF', 'PREDALIQ — IBS UF'],
  ['pRedAliqIBSMun', 'PREDALIQ — IBS Mun'],
];

function linhaFichaTecnica(ficha, item) {
  return {
    codigo: item.ncm || item.nbs || '',
    und: item.unidade || '',
    cst: ficha.cst || '',
    cClassTrib: ficha.cClassTrib || '',
    pCBS: formatarPercentual(ficha.pCBS),
    pIBSUF: formatarPercentual(ficha.pIBSUF),
    pIBSMun: formatarPercentual(ficha.pIBSMun),
    pAliqEfetCBS: formatarPercentual(ficha.pAliqEfetCBS),
    pAliqEfetIBSUF: formatarPercentual(ficha.pAliqEfetIBSUF),
    pAliqEfetIBSMun: formatarPercentual(ficha.pAliqEfetIBSMun),
    pRedAliqCBS: formatarPercentual(ficha.pRedAliqCBS),
    pRedAliqIBSUF: formatarPercentual(ficha.pRedAliqIBSUF),
    pRedAliqIBSMun: formatarPercentual(ficha.pRedAliqIBSMun),
  };
}

let fichaTecnicaLoteCsv = '';

function renderizarFichaTecnicaGrid(linha) {
  document.getElementById('fichaTecnicaGrid').replaceChildren(...CAMPOS_FICHA_TECNICA.flatMap(([chave, rotulo]) => {
    const dt = document.createElement('div');
    dt.className = 'ficha-campo';
    dt.textContent = rotulo;
    const dd = document.createElement('div');
    dd.className = 'ficha-valor';
    dd.textContent = linha[chave] || '—';
    return [dt, dd];
  }));
  document.getElementById('fichaTecnica').dataset.linhaCopia = CAMPOS_FICHA_TECNICA.map(([chave]) => linha[chave] || '').join('\t');
}

function renderizarFichaTecnicaTabela(resultados) {
  const tabela = document.getElementById('fichaTecnicaTabela');
  const thead = document.createElement('thead');
  const trHead = document.createElement('tr');
  CAMPOS_FICHA_TECNICA.forEach(([, rotulo]) => {
    const th = document.createElement('th');
    th.textContent = rotulo;
    trHead.append(th);
  });
  thead.append(trHead);

  const tbody = document.createElement('tbody');
  resultados.forEach(({ item, ficha }) => {
    const tr = document.createElement('tr');
    if (!ficha) {
      tr.dataset.erro = '1';
      const td = document.createElement('td');
      td.colSpan = CAMPOS_FICHA_TECNICA.length;
      td.textContent = `${item.ncm || item.nbs || `item ${item.numero ?? ''}`} — não calculado (veja a resposta completa)`;
      tr.append(td);
    } else {
      const linha = linhaFichaTecnica(ficha, item);
      CAMPOS_FICHA_TECNICA.forEach(([chave]) => {
        const td = document.createElement('td');
        td.textContent = linha[chave] || '—';
        tr.append(td);
      });
    }
    tbody.append(tr);
  });

  tabela.replaceChildren(thead, tbody);

  const csvLinhas = [
    CAMPOS_FICHA_TECNICA.map(([, rotulo]) => escaparCsv(rotulo)).join(';'),
    ...resultados.filter((r) => r.ficha).map(({ item, ficha }) => {
      const linha = linhaFichaTecnica(ficha, item);
      return CAMPOS_FICHA_TECNICA.map(([chave]) => escaparCsv(linha[chave])).join(';');
    }),
  ];
  fichaTecnicaLoteCsv = '﻿' + csvLinhas.join('\r\n');
}

function renderizarFichaTecnica(dado, itens) {
  const wrap = document.getElementById('fichaTecnica');
  const gridEl = document.getElementById('fichaTecnicaGrid');
  const tabelaWrapEl = document.getElementById('fichaTecnicaTabelaWrap');
  const btnCopiar = document.getElementById('btnCopiarFicha');
  const btnCsv = document.getElementById('btnBaixarFichaCsv');

  if (!dado || !itens.length) { wrap.hidden = true; return; }

  const resultados = itens.map((item, i) => ({ item, ficha: extrairFichaTecnica(dado, i) }));
  if (resultados.every((r) => !r.ficha)) { wrap.hidden = true; return; }

  if (itens.length === 1) {
    renderizarFichaTecnicaGrid(linhaFichaTecnica(resultados[0].ficha, resultados[0].item));
    gridEl.hidden = false;
    tabelaWrapEl.hidden = true;
    btnCopiar.hidden = false;
    btnCsv.hidden = true;
  } else {
    renderizarFichaTecnicaTabela(resultados);
    gridEl.hidden = true;
    tabelaWrapEl.hidden = false;
    btnCopiar.hidden = true;
    btnCsv.hidden = false;
  }
  wrap.hidden = false;
}

document.getElementById('btnCopiarFicha').addEventListener('click', async () => {
  const linha = document.getElementById('fichaTecnica').dataset.linhaCopia || '';
  try {
    await navigator.clipboard.writeText(linha);
    setStatus('calculoSimplesStatus', 'linha copiada — cole direto na planilha/ficha técnica', 'ok');
  } catch {
    setStatus('calculoSimplesStatus', 'não foi possível copiar automaticamente — selecione o texto na tela', 'error');
  }
});

document.getElementById('btnBaixarFichaCsv').addEventListener('click', () => {
  baixarArquivo(fichaTecnicaLoteCsv, 'ficha-tecnica-lote.csv', 'text/csv;charset=utf-8');
});

async function calcularOperacao(corpo, statusElId) {
  setStatus(statusElId, 'calculando...', null);
  try {
    const resposta = await chamarApi('/api/receita/regime-geral/api/calculadora/observabilidade/regime-geral', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo),
    });
    const dado = await resposta.json();

    const resumo = document.getElementById('calculoSummary');
    resumo.replaceChildren();
    const linhas = resposta.ok ? resumoCalculo(dado) : null;
    if (linhas) {
      linhas.forEach(({ rotulo, valor }) => {
        const wrap = document.createElement('div');
        wrap.className = 'summary-item';
        const l = document.createElement('span');
        l.className = 'summary-label';
        l.textContent = rotulo;
        const v = document.createElement('span');
        v.className = 'summary-value';
        v.textContent = valor;
        wrap.append(l, v);
        resumo.append(wrap);
      });
    }

    renderizarFichaTecnica(resposta.ok ? dado : null, corpo.itens || []);

    mostrarResultado({
      resultEl: 'calculoResult',
      bodyEl: 'calculoBody',
      texto: JSON.stringify(dado, null, 2),
      estado: resposta.ok ? null : 'error',
    });

    if (resposta.ok && dado.objetos?.some((o) => o.estadoItem === 'INCONSISTENCIA_ENTRADA')) {
      setStatus(statusElId, 'calculado com inconsistências — veja a resposta completa', 'error');
    } else {
      setStatus(statusElId, resposta.ok ? `concluído · ${resposta.status}` : `erro · ${resposta.status}`, resposta.ok ? 'ok' : 'error');
    }

    if (resposta.ok) {
      const item = corpo.itens?.[0] || {};
      const codigo = item.ncm || item.nbs || '';
      salvarNoHistorico({
        quando: Date.now(),
        descricao: codigo ? `${item.ncm ? 'NCM' : 'NBS'} ${codigo}` : 'Operação (modo avançado)',
        valores: linhas ? linhas.map((l) => `${l.rotulo}: ${l.valor}`).join(' · ') : '—',
      });
    }
  } catch (e) {
    setStatus(statusElId, `falha: ${e.message}`, 'error');
  }
}

document.getElementById('form-calculo').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const btn = ev.submitter;
  const textoCru = document.getElementById('calculoInput').value;

  let corpo;
  try {
    corpo = JSON.parse(textoCru);
  } catch (e) {
    setStatus('calculoStatus', `JSON inválido: ${e.message}`, 'error');
    return;
  }

  btn.disabled = true;
  await calcularOperacao(corpo, 'calculoStatus');
  btn.disabled = false;
});

/* ---------- Cálculo de tributos: modo simples ---------- */

const UFS = ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];
const ufSelect = document.getElementById('scUf');
ufSelect.replaceChildren(...UFS.map((uf) => {
  const opt = document.createElement('option');
  opt.value = uf;
  opt.textContent = uf;
  return opt;
}));
// Campo oculto nesta tela (fixado em Minas Gerais / Belo Horizonte) — ver
// carregarMunicipios logo abaixo para a seleção automática da cidade.
ufSelect.value = 'MG';

/* Lista de municípios por UF (API pública do IBGE) — assim ninguém precisa saber
   ou procurar o código IBGE na mão, só escolher o nome da cidade. */
const municipioSelect = document.getElementById('scMunicipio');
const municipiosPorUf = {};
async function carregarMunicipios(uf, selecionarNome) {
  municipioSelect.replaceChildren(Object.assign(document.createElement('option'), { value: '', textContent: 'carregando cidades...' }));
  try {
    if (!municipiosPorUf[uf]) {
      const resposta = await fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${uf}/municipios`);
      const lista = await resposta.json();
      municipiosPorUf[uf] = lista
        .map((m) => ({ codigo: m.id, nome: m.nome }))
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    }
    municipioSelect.replaceChildren(...municipiosPorUf[uf].map((m) => {
      const opt = document.createElement('option');
      opt.value = m.codigo;
      opt.textContent = m.nome;
      return opt;
    }));
    if (selecionarNome) {
      const opcao = [...municipioSelect.options].find((o) => o.textContent === selecionarNome);
      if (opcao) municipioSelect.value = opcao.value;
    }
  } catch {
    municipioSelect.replaceChildren(Object.assign(document.createElement('option'), { value: '', textContent: 'não foi possível carregar — tente de novo' }));
  }
}
ufSelect.addEventListener('change', () => carregarMunicipios(ufSelect.value));
// Estado e município ficam ocultos nesta tela, fixados em Minas Gerais / Belo Horizonte.
carregarMunicipios(ufSelect.value, 'Belo Horizonte');

const scDataEl = document.getElementById('scData');
const scDataHint = document.getElementById('scDataHint');
const aliquotasAvancadas = document.getElementById('aliquotasAvancadas');
scDataEl.valueAsDate = new Date();

function atualizarDicaData() {
  const antesDe2027 = scDataEl.value && scDataEl.value < '2027-01-01';
  scDataHint.textContent = antesDe2027
    ? 'Antes de 01/01/2027 a calculadora resolve as alíquotas vigentes sozinha — o bloco de alíquotas abaixo não se aplica.'
    : '';
  aliquotasAvancadas.hidden = !!antesDe2027;
}
scDataEl.addEventListener('change', atualizarDicaData);
atualizarDicaData();

const scTipoEl = document.getElementById('scTipo');
const scCodigoLabel = document.getElementById('scCodigoLabel');
const scCodigoEl = document.getElementById('scCodigo');
const scCodigoPreview = document.getElementById('scCodigoPreview');
scTipoEl.addEventListener('change', () => {
  const ehProduto = scTipoEl.value === 'ncm';
  scCodigoLabel.textContent = ehProduto ? 'Código(s) NCM' : 'Código(s) NBS';
  scCodigoEl.placeholder = ehProduto
    ? 'ex: 10063021 — ou vários, um por linha ou separados por vírgula'
    : 'ex: 122011200 — ou vários, um por linha ou separados por vírgula';
  scCodigoPreview.textContent = '';
  document.getElementById('scClassTribSugestao').hidden = true;
});

/* Lê os códigos digitados/colados/importados, aceitando vírgula e quebra de
   linha como separador (ex: "10063021, 22030000" ou um por linha). */
function listarCodigosDigitados(textoBruto) {
  return textoBruto
    .split(/[\n,]/)
    .map((c) => c.trim())
    .filter(Boolean);
}

/* Quebra automaticamente uma sequência longa de dígitos digitada sem
   separador em blocos de 8 (tamanho do NCM/NBS de 8 dígitos): ao digitar o
   9º dígito seguido, os 8 primeiros viram uma linha e a digitação continua
   normalmente no código seguinte. Não mexe em nada que já tenha vírgula ou
   quebra de linha. */
function quebrarCodigosAutomaticamente(texto) {
  return texto.replace(/\d{9,}/g, (sequencia) => sequencia.match(/\d{1,8}/g).join('\n'));
}

/* Confirma automaticamente o que o código NCM/NBS significa, sem o usuário
   precisar ir conferir na aba de Classificação fiscal. Só mostra a prévia
   quando há um único código — com vários, mostra quantos estão prontos. */
let codigoPreviewTimer;
scCodigoEl.addEventListener('input', () => {
  clearTimeout(codigoPreviewTimer);

  const quebrado = quebrarCodigosAutomaticamente(scCodigoEl.value);
  if (quebrado !== scCodigoEl.value) {
    scCodigoEl.value = quebrado;
    scCodigoEl.selectionStart = scCodigoEl.selectionEnd = scCodigoEl.value.length;
  }

  const codigos = listarCodigosDigitados(scCodigoEl.value);
  if (codigos.length === 0) {
    scCodigoPreview.textContent = '';
    document.getElementById('scClassTribSugestao').hidden = true;
    return;
  }
  if (codigos.length === 1) {
    codigoPreviewTimer = setTimeout(() => consultarPreviewCodigo(codigos[0]), 500);
    atualizarSugestaoClassTrib(codigos[0]);
  } else {
    scCodigoPreview.textContent = `${codigos.length} códigos prontos para calcular`;
    document.getElementById('scClassTribSugestao').hidden = true;
  }
});

/* ---------- Importar códigos de uma planilha (CSV/Excel) ----------
   Em vez de digitar um NCM/NBS por vez, aceita um arquivo com uma coluna de
   códigos (qualquer célula que vire um número de 8 dígitos é aproveitada —
   se o Excel guardou sem o zero à esquerda, completamos de volta). */
function normalizarCodigoCelula(valorBruto) {
  if (valorBruto == null) return null;
  const apenasDigitos = String(valorBruto).replace(/\D/g, '');
  if (!apenasDigitos) return null;
  if (apenasDigitos.length === 8) return apenasDigitos;
  if (apenasDigitos.length < 8) return apenasDigitos.padStart(8, '0');
  return null; // mais de 8 dígitos — não é um NCM/NBS, ignora
}

function extrairCodigosDeTexto(texto) {
  return texto
    .split(/\r?\n/)
    .flatMap((linha) => linha.split(/[;,\t]/))
    .map(normalizarCodigoCelula)
    .filter(Boolean);
}

async function extrairCodigosDeArquivo(arquivo) {
  const nome = arquivo.name.toLowerCase();
  if (nome.endsWith('.csv') || nome.endsWith('.txt')) {
    return extrairCodigosDeTexto(await arquivo.text());
  }
  if (typeof XLSX === 'undefined') {
    throw new Error('biblioteca de planilha não carregou — tente novamente ou use um arquivo CSV');
  }
  const buffer = await arquivo.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const codigos = [];
  workbook.SheetNames.forEach((nomeAba) => {
    const linhas = XLSX.utils.sheet_to_json(workbook.Sheets[nomeAba], { header: 1, raw: false });
    linhas.forEach((linha) => linha.forEach((celula) => {
      const codigo = normalizarCodigoCelula(celula);
      if (codigo) codigos.push(codigo);
    }));
  });
  return codigos;
}

document.getElementById('btnImportarCodigos').addEventListener('click', () => {
  document.getElementById('scCodigoArquivo').click();
});

document.getElementById('scCodigoArquivo').addEventListener('change', async (ev) => {
  const arquivo = ev.target.files[0];
  if (!arquivo) return;
  try {
    const codigosDoArquivo = await extrairCodigosDeArquivo(arquivo);
    if (codigosDoArquivo.length === 0) {
      setStatus('calculoSimplesStatus', 'não encontramos nenhum código de 8 dígitos nesse arquivo', 'error');
    } else {
      const existentes = listarCodigosDigitados(scCodigoEl.value);
      scCodigoEl.value = [...existentes, ...codigosDoArquivo].join('\n');
      scCodigoEl.dispatchEvent(new Event('input'));
      setStatus('calculoSimplesStatus', `${codigosDoArquivo.length} código(s) importado(s) do arquivo`, 'ok');
    }
  } catch (e) {
    setStatus('calculoSimplesStatus', `falha ao ler o arquivo: ${e.message}`, 'error');
  } finally {
    ev.target.value = '';
  }
});

/* Sugestão automática de CCLASSTRIB (hoje só cobre o Anexo I — Cesta Básica,
   ver beneficios-fiscais.js). Nunca aplica sozinho: só mostra o botão e quem
   está preenchendo decide se confirma. */
const scClassTribSugestaoEl = document.getElementById('scClassTribSugestao');
const scClassTribSugestaoTextoEl = document.getElementById('scClassTribSugestaoTexto');
let sugestaoClassTribAtual = null;

function atualizarSugestaoClassTrib(ncmBruto) {
  sugestaoClassTribAtual = scTipoEl.value === 'ncm' ? sugerirClassificacaoPorNcm(ncmBruto) : null;
  if (!sugestaoClassTribAtual) { scClassTribSugestaoEl.hidden = true; return; }
  scClassTribSugestaoEl.classList.toggle('field-hint-sugestao-generica', !!sugestaoClassTribAtual.generico);
  scClassTribSugestaoTextoEl.textContent = sugestaoClassTribAtual.generico
    ? `Nenhum benefício específico encontrado pra este NCM nos Anexos já mapeados — a sugestão é a regra geral (${sugestaoClassTribAtual.fundamento}). Se este produto tiver algum regime especial (medicamento, insumo agropecuário, monofásico etc.) ainda não coberto aqui, escolha manualmente.`
    : `Sugestão automática: ${sugestaoClassTribAtual.fundamento} — item ${sugestaoClassTribAtual.item} (${sugestaoClassTribAtual.descricao}). Confira se o produto é mesmo esse antes de usar.${sugestaoClassTribAtual.observacao ? ` ⚠ ${sugestaoClassTribAtual.observacao}` : ''}`;
  scClassTribSugestaoEl.hidden = false;
}

document.getElementById('btnUsarSugestaoClassTrib').addEventListener('click', async () => {
  if (!sugestaoClassTribAtual) return;
  await carregarCst();
  scCstEl.value = sugestaoClassTribAtual.cst;
  preencherClassTrib(scCstEl.value);
  scClassTribEl.value = sugestaoClassTribAtual.cClassTrib;
});

async function consultarPreviewCodigo(valor) {
  const tipo = scTipoEl.value;
  const data = scDataEl.value || new Date().toISOString().slice(0, 10);
  scCodigoPreview.textContent = 'verificando...';
  try {
    const resposta = await chamarApi(`/api/receita/regime-geral/api/calculadora/dados-abertos/${tipo}?${tipo}=${encodeURIComponent(valor)}&data=${data}`);
    if (!resposta.ok) { scCodigoPreview.textContent = 'código não encontrado na tabela oficial'; return; }
    const dado = await resposta.json();
    const descricao = [dado.capitulo, dado.posicao, dado.subitem].filter(Boolean).join(' › ') || dado.descricao;
    scCodigoPreview.textContent = descricao ? `✓ ${descricao}` : 'código encontrado';
  } catch {
    scCodigoPreview.textContent = '';
  }
}

/* Carrega a tabela oficial de situações/classificações tributárias uma única vez
   e preenche os dois selects em cascata (evita o usuário ter que decorar códigos). */
let cstCache = null;
let cstErro = null;
async function carregarCst() {
  if (cstCache) return cstCache;
  cstErro = null;
  try {
    const hoje = new Date().toISOString().slice(0, 10);
    const resposta = await chamarApi(`/api/receita/regime-geral/api/calculadora/dados-abertos/situacoes-tributarias/cbs-ibs?data=${hoje}`);
    if (!resposta.ok) { cstErro = mensagemErroHttp(resposta); return []; }
    cstCache = await resposta.json();
  } catch (e) {
    cstErro = `falha: ${e.message}`;
    return [];
  }
  return cstCache;
}

const scCstEl = document.getElementById('scCst');
const scClassTribEl = document.getElementById('scClassTrib');

function preencherClassTrib(codigoCst) {
  const cst = (cstCache || []).find((c) => c.codigo === codigoCst);
  const opcoes = cst?.classificacoesTributarias || [];
  if (opcoes.length === 0) {
    scClassTribEl.replaceChildren(Object.assign(document.createElement('option'), { value: '', textContent: 'nenhuma opção para esta situação' }));
    return;
  }
  scClassTribEl.replaceChildren(...opcoes.map((c) => {
    const opt = document.createElement('option');
    opt.value = c.codigo;
    opt.textContent = `${c.codigo} — ${c.descricao}`;
    return opt;
  }));
}

carregarCst().then((lista) => {
  if (lista.length === 0) {
    scCstEl.replaceChildren(Object.assign(document.createElement('option'), { value: '', textContent: cstErro || 'nenhuma situação tributária vigente nesta data' }));
    return;
  }
  scCstEl.replaceChildren(...lista.map((c) => {
    const opt = document.createElement('option');
    opt.value = c.codigo;
    opt.textContent = `${c.codigo} — ${c.descricao}`;
    return opt;
  }));
  preencherClassTrib(scCstEl.value);
});

scCstEl.addEventListener('change', () => preencherClassTrib(scCstEl.value));

function parseValorBR(texto) {
  if (texto == null || texto.trim() === '') return undefined;
  const normalizado = texto.trim().replace(/\./g, '').replace(',', '.');
  const n = Number(normalizado);
  return Number.isNaN(n) ? undefined : n;
}

document.getElementById('form-calculo-simples').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const btn = ev.submitter;

  const codigos = listarCodigosDigitados(document.getElementById('scCodigo').value);
  const baseCalculo = parseValorBR(document.getElementById('scValor').value);
  const cst = scCstEl.value;
  const cClassTrib = scClassTribEl.value;
  const municipio = document.getElementById('scMunicipio').value.trim();

  if (codigos.length === 0 || baseCalculo === undefined || !cst || !cClassTrib || !municipio) {
    setStatus('calculoSimplesStatus', 'preencha ao menos um código e a classificação tributária', 'error');
    return;
  }

  const data = document.getElementById('scData').value || new Date().toISOString().slice(0, 10);
  // Até 31/12/2026 a calculadora resolve as alíquotas vigentes sozinha e rejeita
  // (erro REG-036) qualquer tentativa de informá-las manualmente; só a partir de
  // 01/01/2027 elas podem (e precisam) ser enviadas explicitamente.
  const aliquotasNominais = data >= '2027-01-01' ? {
    cbs: parseValorBR(document.getElementById('scCbs').value) ?? 0,
    ibsEstadual: parseValorBR(document.getElementById('scIbsUf').value) ?? 0,
    ibsMunicipal: parseValorBR(document.getElementById('scIbsMun').value) ?? 0,
  } : null;
  const quantidade = parseValorBR(document.getElementById('scQuantidade').value);
  const unidade = document.getElementById('scUnidade').value.trim();

  // Um item por código digitado/importado — todos com o mesmo valor, data,
  // classificação e localização (é um lote de códigos da mesma operação).
  const itens = codigos.map((codigo, indice) => {
    const item = {
      numero: indice + 1,
      [scTipoEl.value]: codigo,
      cst,
      cClassTrib,
      baseCalculo,
    };
    if (aliquotasNominais) item.aliquotasNominais = aliquotasNominais;
    if (quantidade !== undefined) item.quantidade = quantidade;
    if (unidade) item.unidade = unidade;
    return item;
  });

  const corpo = {
    id: (crypto.randomUUID ? crypto.randomUUID() : `op-${Date.now()}`).replace(/-/g, ''),
    versao: '1.0.0',
    dhFatoGerador: `${data}T12:00:00-03:00`,
    municipio: Number(municipio),
    uf: ufSelect.value,
    itens,
  };

  btn.disabled = true;
  await calcularOperacao(corpo, 'calculoSimplesStatus');
  btn.disabled = false;
});

/* ---------- Alternância modo simples / avançado ---------- */

const modeBtns = document.querySelectorAll('.mode-btn');
const formSimples = document.getElementById('form-calculo-simples');
const formAvancado = document.getElementById('form-calculo');
modeBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    modeBtns.forEach((b) => b.classList.remove('is-active'));
    btn.classList.add('is-active');
    const simples = btn.dataset.mode === 'simples';
    formSimples.hidden = !simples;
    formAvancado.hidden = simples;
  });
});

/* ---------- Classificação fiscal ---------- */

const CLASSIF_CONFIG = {
  ncm: { param: 'ncm', precisaData: true, placeholder: 'ex: 01012100' },
  nbs: { param: 'nbs', precisaData: true, placeholder: 'ex: 122011200' },
  'situacoes-tributarias/cbs-ibs': { param: null, precisaData: false, placeholder: '' },
  'aliquota-uniao': { param: null, precisaData: true, placeholder: '' },
  'aliquota-uf': { param: 'uf', precisaData: true, placeholder: 'ex: RS' },
  'aliquota-municipio': { param: 'municipio', precisaData: true, placeholder: 'código IBGE do município' },
  'fundamentacoes-legais': { param: null, precisaData: false, placeholder: '' },
};

const classifTipoEl = document.getElementById('classifTipo');
const classifCodigoField = document.getElementById('classifCodigoField');
const classifCodigoInput = document.getElementById('classifCodigo');
const classifDataField = document.getElementById('classifData').closest('.field');

function ajustarCamposClassificacao() {
  const cfg = CLASSIF_CONFIG[classifTipoEl.value];
  classifCodigoField.style.display = cfg.param ? '' : 'none';
  classifCodigoInput.placeholder = cfg.placeholder;
  classifDataField.style.display = cfg.precisaData ? '' : 'none';
}
classifTipoEl.addEventListener('change', ajustarCamposClassificacao);
ajustarCamposClassificacao();
document.getElementById('classifData').valueAsDate = new Date();

/* Dicionário de tradução dos campos técnicos da calculadora para uma
   linguagem que quem não é programador entende. Um campo que não está aqui
   ainda aparece (nunca sai nada "escondido"), só com o nome menos bonito. */
const ROTULOS_CLASSIFICACAO = {
  tributadoPeloImpostoSeletivo: { rotulo: 'Tem Imposto Seletivo?', tipo: 'seletivo' },
  temAliquotaAdValorem: { rotulo: 'Tem alíquota "por valor" (ad valorem) do Imposto Seletivo?', tipo: 'booleano' },
  temAliquotaAdRem: { rotulo: 'Tem alíquota "por unidade" (ad rem) do Imposto Seletivo?', tipo: 'booleano' },
  aliquotaAdValorem: { rotulo: 'Alíquota do Imposto Seletivo (% sobre o valor)', tipo: 'percentual' },
  aliquotaAdRem: { rotulo: 'Alíquota do Imposto Seletivo (valor fixo por unidade)' },
  capitulo: { rotulo: 'Capítulo' },
  posicao: { rotulo: 'Posição' },
  subposicao: { rotulo: 'Subposição' },
  subposicao1: { rotulo: 'Subposição 1' },
  subposicao2: { rotulo: 'Subposição 2' },
  item: { rotulo: 'Item' },
  subitem: { rotulo: 'Subitem' },
  unidade: { rotulo: 'Unidade' },
  descricao: { rotulo: 'Descrição' },
  codigo: { rotulo: 'Código' },
  id: { rotulo: 'Identificador' },
  aliquotaReferencia: { rotulo: 'Alíquota de referência (padrão nacional)', tipo: 'percentual' },
  aliquotaPropria: { rotulo: 'Alíquota própria (definida por este estado/município)', tipo: 'percentual' },
  formaAplicacao: {
    rotulo: 'Como a alíquota própria se aplica',
    tipo: 'enum',
    opcoes: {
      ACRESCIMO: 'Soma à alíquota de referência',
      REDUCAO: 'Reduz a alíquota de referência',
      SUBSTITUICAO: 'Substitui totalmente a alíquota de referência',
    },
  },
  classificacoesTributarias: { rotulo: 'Classificações tributárias aplicáveis a esta situação' },
  tipoAliquota: { rotulo: 'Tipo de alíquota' },
  nomenclatura: { rotulo: 'Nomenclatura' },
  descricaoTratamentoTributario: { rotulo: 'Tratamento tributário' },
  incompativelComSuspensao: { rotulo: 'Incompatível com suspensão do tributo?', tipo: 'booleano' },
  exigeGrupoDesoneracao: { rotulo: 'Exige informar um grupo de desoneração?', tipo: 'booleano' },
  possuiPercentualReducao: { rotulo: 'Tem redução de alíquota?', tipo: 'booleano' },
  indicaApropriacaoCreditoAdquirenteCbs: { rotulo: 'Quem compra pode aproveitar crédito de CBS?', tipo: 'booleano' },
  indicaApropriacaoCreditoAdquirenteIbs: { rotulo: 'Quem compra pode aproveitar crédito de IBS?', tipo: 'booleano' },
  indicaCreditoPresumidoFornecedor: { rotulo: 'Quem vende tem direito a crédito presumido?', tipo: 'booleano' },
  indicaCreditoPresumidoAdquirente: { rotulo: 'Quem compra tem direito a crédito presumido?', tipo: 'booleano' },
  creditoOperacaoAntecedente: { rotulo: 'Crédito da operação anterior' },
  percentualReducaoCbs: { rotulo: 'Redução de alíquota — CBS', tipo: 'percentual' },
  percentualReducaoIbsUf: { rotulo: 'Redução de alíquota — IBS estadual', tipo: 'percentual' },
  percentualReducaoIbsMun: { rotulo: 'Redução de alíquota — IBS municipal', tipo: 'percentual' },
  tipoReceitaBrutaSimplesNacional: {
    rotulo: 'Tipo de receita bruta no Simples Nacional',
    tipo: 'enum',
    opcoes: {
      0: 'Não é receita bruta',
      1: 'Receita bruta — mercado interno',
      2: 'Receita bruta — interna, sem cálculo de IBS/CBS',
      3: 'Receita bruta — exportação direta',
      4: 'Receita bruta — exportação indireta',
      5: 'Receita bruta — mercado interno e exportação',
      9: 'Não é compatível com o Simples Nacional',
    },
  },
  dataAtualizacao: { rotulo: 'Atualizado em', tipo: 'data' },
  codigoClassificacaoTributaria: { rotulo: 'Código da classificação tributária' },
  descricaoClassificacaoTributaria: { rotulo: 'Descrição da classificação tributária' },
  codigoSituacaoTributaria: { rotulo: 'Código da situação tributária' },
  descricaoSituacaoTributaria: { rotulo: 'Descrição da situação tributária' },
  conjuntoTributo: { rotulo: 'Tributo(s) relacionados' },
  texto: { rotulo: 'Texto da norma' },
  textoCurto: { rotulo: 'Resumo da norma' },
  referenciaNormativa: { rotulo: 'Referência normativa' },
};

// Transforma "nomeDoCampoTecnico" em "Nome Do Campo Técnico", pra qualquer
// campo que a API devolva e que ainda não esteja no dicionário acima.
function rotularChaveDesconhecida(chave) {
  const comEspacos = chave.replace(/([A-Z])/g, ' $1').trim();
  return comEspacos.charAt(0).toUpperCase() + comEspacos.slice(1);
}

function formatarValorHumano(valor, cfg) {
  const tipo = cfg?.tipo;
  if (tipo === 'seletivo') {
    return valor ? 'Sim — este item TEM Imposto Seletivo' : 'Não';
  }
  if (tipo === 'booleano' || typeof valor === 'boolean') return valor ? 'Sim' : 'Não';
  if (tipo === 'percentual') return formatarPercentual(valor);
  if (tipo === 'enum') return cfg.opcoes?.[valor] ?? String(valor);
  if (tipo === 'data') {
    const d = new Date(valor);
    return Number.isNaN(d.getTime()) ? String(valor) : d.toLocaleDateString('pt-BR');
  }
  return String(valor);
}

function criarCampoHumano(rotulo, valorTexto, destaque) {
  const campo = document.createElement('div');
  campo.className = 'humano-campo';
  const dt = document.createElement('div');
  dt.className = 'humano-rotulo';
  dt.textContent = rotulo;
  const dd = document.createElement('div');
  dd.className = 'humano-valor';
  if (destaque) dd.classList.add('humano-valor-alerta');
  dd.textContent = valorTexto;
  campo.append(dt, dd);
  return campo;
}

/* Converte um objeto (ou lista de objetos) devolvido pela API numa lista de
   "campo: valor" em português simples, usando o dicionário acima e caindo
   num rótulo genérico para qualquer campo não mapeado. */
function renderizarObjetoHumano(objeto) {
  if (objeto == null) return [];
  return Object.entries(objeto).map(([chave, valor]) => {
    const cfg = ROTULOS_CLASSIFICACAO[chave];
    const rotulo = cfg?.rotulo || rotularChaveDesconhecida(chave);

    if (valor == null || valor === '') return criarCampoHumano(rotulo, '—');

    if (Array.isArray(valor)) {
      const wrap = document.createElement('div');
      wrap.className = 'humano-campo humano-campo-lista';
      const dt = document.createElement('div');
      dt.className = 'humano-rotulo';
      dt.textContent = rotulo;
      wrap.append(dt);
      if (valor.length === 0) {
        wrap.append(criarCampoHumano('', 'nenhum'));
      } else {
        valor.forEach((item) => {
          const sub = document.createElement('div');
          sub.className = 'humano-sublista-item';
          if (item && typeof item === 'object') {
            sub.append(...renderizarObjetoHumano(item));
          } else {
            sub.textContent = String(item);
          }
          wrap.append(sub);
        });
      }
      return wrap;
    }

    if (typeof valor === 'object') {
      const wrap = document.createElement('div');
      wrap.className = 'humano-campo humano-campo-objeto';
      const dt = document.createElement('div');
      dt.className = 'humano-rotulo';
      dt.textContent = rotulo;
      wrap.append(dt, ...renderizarObjetoHumano(valor));
      return wrap;
    }

    const destaque = chave === 'tributadoPeloImpostoSeletivo' && valor === true;
    return criarCampoHumano(rotulo, formatarValorHumano(valor, cfg), destaque);
  });
}

function renderizarRespostaHumana(dado) {
  const container = document.getElementById('classifHumano');
  container.replaceChildren();

  const lista = Array.isArray(dado) ? dado : [dado];
  if (lista.length === 0) {
    container.append(Object.assign(document.createElement('p'), { className: 'catalog-empty', textContent: 'nenhum resultado encontrado para essa consulta' }));
    return;
  }

  lista.forEach((item, indice) => {
    const bloco = document.createElement('div');
    bloco.className = 'humano-bloco';
    if (lista.length > 1) {
      const titulo = document.createElement('div');
      titulo.className = 'humano-bloco-titulo';
      titulo.textContent = item?.codigo
        ? `${item.codigo}${item.descricao ? ' — ' + item.descricao : ''}`
        : `Resultado ${indice + 1}`;
      bloco.append(titulo);
    }
    bloco.append(...renderizarObjetoHumano(item));
    container.append(bloco);
  });
}

document.getElementById('form-classificacao').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const btn = ev.submitter;
  const tipo = classifTipoEl.value;
  const cfg = CLASSIF_CONFIG[tipo];

  const params = new URLSearchParams();
  if (cfg.param && classifCodigoInput.value.trim()) params.set(cfg.param, classifCodigoInput.value.trim());
  if (cfg.precisaData) {
    const data = document.getElementById('classifData').value;
    if (data) params.set('data', data);
  }

  btn.disabled = true;
  setStatus('classifStatus', 'consultando...', null);
  try {
    const resposta = await chamarApi(`/api/receita/regime-geral/api/calculadora/dados-abertos/${tipo}?${params}`);
    const dado = await resposta.json();
    document.getElementById('classifHumano').replaceChildren();
    if (resposta.ok) renderizarRespostaHumana(dado);
    mostrarResultado({
      resultEl: 'classifResult',
      bodyEl: 'classifBody',
      texto: JSON.stringify(dado, null, 2),
      estado: resposta.ok ? null : 'error',
    });
    setStatus('classifStatus', resposta.ok ? `concluído · ${resposta.status}` : `erro · ${resposta.status}`, resposta.ok ? 'ok' : 'error');
  } catch (e) {
    setStatus('classifStatus', `falha: ${e.message}`, 'error');
  } finally {
    btn.disabled = false;
  }
});

/* ---------- Validar XML ---------- */

document.getElementById('form-validar').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const btn = ev.submitter;
  const tipo = document.getElementById('validarTipo').value;
  const subtipo = document.getElementById('validarSubtipo').value;
  const xml = await lerArquivoOuTextarea('validarFile', 'validarXml');

  if (!xml) {
    setStatus('validarStatus', 'selecione um arquivo ou cole o XML', 'error');
    return;
  }

  btn.disabled = true;
  setStatus('validarStatus', 'validando...', null);
  try {
    const resposta = await chamarApi(`/api/receita/regime-geral/api/calculadora/xml/validate?tipo=${tipo}&subtipo=${subtipo}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/xml' },
      body: xml,
    });
    const texto = await resposta.text();
    let saida = texto;
    try { saida = JSON.stringify(JSON.parse(texto), null, 2); } catch { /* resposta não é JSON */ }

    mostrarResultado({
      resultEl: 'validarResult',
      bodyEl: 'validarBody',
      texto: saida,
      estado: resposta.ok ? null : 'error',
    });
    setStatus('validarStatus', resposta.ok ? 'XML válido' : `inconsistências encontradas · ${resposta.status}`, resposta.ok ? 'ok' : 'error');
  } catch (e) {
    setStatus('validarStatus', `falha: ${e.message}`, 'error');
  } finally {
    btn.disabled = false;
  }
});

/* ---------- DANFSe ---------- */

document.getElementById('form-danfse').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const btn = ev.submitter;
  const xml = await lerArquivoOuTextarea('danfseFile', 'danfseXml');

  if (!xml) {
    setStatus('danfseStatus', 'selecione um arquivo ou cole o XML', 'error');
    return;
  }

  btn.disabled = true;
  setStatus('danfseStatus', 'gerando PDF...', null);
  try {
    const resposta = await chamarApi('/api/receita/danfse/api/danfse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/xml' },
      body: xml,
    });
    if (!resposta.ok) {
      const texto = await resposta.text();
      setStatus('danfseStatus', `erro ${resposta.status}: ${texto}`, 'error');
      return;
    }
    const blob = await resposta.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'danfse.pdf';
    a.click();
    URL.revokeObjectURL(url);
    setStatus('danfseStatus', 'PDF gerado e baixado', 'ok');
  } catch (e) {
    setStatus('danfseStatus', `falha: ${e.message}`, 'error');
  } finally {
    btn.disabled = false;
  }
});

/* ---------- Catálogo de NCM / NBS ---------- */

const LIMITE_RESULTADOS_CATALOGO = 300;
const catalogoCache = {};
let catalogoTipoAtual = 'ncm';
let catalogoGrupoAtivo = null; // { codigo: '61', nome: '...' } ou null

function normalizarBusca(texto) {
  return texto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

async function carregarCatalogo(tipo) {
  if (catalogoCache[tipo]) return catalogoCache[tipo];
  setStatus('catalogoStatus', 'carregando tabela oficial (uma vez só, depois fica em memória)...', null);
  const endpoint = tipo === 'ncm' ? 'ncm/vigentes' : 'nbs/lista';
  const hoje = new Date().toISOString().slice(0, 10);
  try {
    const resposta = await chamarApi(`/api/receita/regime-geral/api/calculadora/dados-abertos/${endpoint}?data=${hoje}`);
    if (!resposta.ok) {
      catalogoCache[tipo] = null;
      setStatus('catalogoStatus', mensagemErroHttp(resposta), 'error');
      return [];
    }
    const dado = await resposta.json();
    catalogoCache[tipo] = Array.isArray(dado) ? dado : [];
    setStatus('catalogoStatus', `${catalogoCache[tipo].length.toLocaleString('pt-BR')} códigos carregados`, 'ok');
  } catch (e) {
    catalogoCache[tipo] = null;
    setStatus('catalogoStatus', `falha: ${e.message}`, 'error');
    return [];
  }
  return catalogoCache[tipo];
}

/* Filtra pelos mesmos critérios em qualquer lugar (tela, CSV, PDF) - uma
   única fonte da verdade para "o que bate com a busca/grupo atual". */
function obterFiltrados(itens, termo) {
  const termoNorm = normalizarBusca(termo.trim());
  let base = itens;
  if (catalogoTipoAtual === 'ncm' && catalogoGrupoAtivo) {
    base = base.filter((i) => (i.ncm || '').startsWith(catalogoGrupoAtivo.codigo));
  }
  if (!termoNorm) return base;
  return base.filter((i) => normalizarBusca(i.ncm || i.nbs || '').includes(termoNorm) || normalizarBusca(i.descricao || '').includes(termoNorm));
}

function renderizarCatalogo(itens, termo) {
  const container = document.getElementById('catalogoResultados');
  const filtrados = obterFiltrados(itens, termo);

  if (filtrados.length === 0) {
    container.replaceChildren(Object.assign(document.createElement('p'), { className: 'catalog-empty', textContent: 'nenhum código encontrado' }));
    return;
  }

  const visiveis = filtrados.slice(0, LIMITE_RESULTADOS_CATALOGO);
  const linhas = visiveis.map((item) => {
    const row = document.createElement('div');
    row.className = 'catalog-row';
    const codigo = document.createElement('span');
    codigo.className = 'catalog-code';
    codigo.textContent = item.ncm || item.nbs || '';
    const desc = document.createElement('span');
    desc.className = 'catalog-desc';
    desc.textContent = item.descricao || '';
    row.append(codigo, desc);
    return row;
  });

  if (filtrados.length > LIMITE_RESULTADOS_CATALOGO) {
    const aviso = document.createElement('p');
    aviso.className = 'catalog-more';
    aviso.textContent = `mostrando os primeiros ${LIMITE_RESULTADOS_CATALOGO} de ${filtrados.length.toLocaleString('pt-BR')} resultados na tela — exporte para ver todos`;
    container.replaceChildren(...linhas, aviso);
  } else {
    container.replaceChildren(...linhas);
  }
}

const catalogoBuscaEl = document.getElementById('catalogoBusca');
const catalogoModeBtns = document.querySelectorAll('.mode-btn[data-catalogo]');

async function ativarCatalogo(tipo) {
  catalogoTipoAtual = tipo;
  const itens = await carregarCatalogo(tipo);
  renderizarCatalogo(itens, catalogoBuscaEl.value);
}

catalogoModeBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    catalogoModeBtns.forEach((b) => b.classList.remove('is-active'));
    btn.classList.add('is-active');
    catalogoBuscaEl.placeholder = btn.dataset.catalogo === 'ncm'
      ? 'buscar por código ou palavra, ex: arroz, 1006, leite'
      : 'buscar por código ou palavra, ex: transporte, consultoria';
    document.getElementById('catalogoGrupoCombo').style.display = btn.dataset.catalogo === 'ncm' ? '' : 'none';
    if (btn.dataset.catalogo !== 'ncm') limparGrupoCatalogo();
    ativarCatalogo(btn.dataset.catalogo);
  });
});

let catalogoBuscaTimer;
catalogoBuscaEl.addEventListener('input', () => {
  clearTimeout(catalogoBuscaTimer);
  catalogoBuscaTimer = setTimeout(() => {
    if (catalogoCache[catalogoTipoAtual]) renderizarCatalogo(catalogoCache[catalogoTipoAtual], catalogoBuscaEl.value);
  }, 200);
});

let catalogoCarregado = false;
document.querySelector('.rail-item[data-section="catalogo"]').addEventListener('click', () => {
  if (!catalogoCarregado) {
    catalogoCarregado = true;
    ativarCatalogo(catalogoTipoAtual);
    carregarGruposNcm();
  }
});

/* ---------- Filtro por grupo (capítulos oficiais do NCM) ----------
   O NCM é organizado pela própria Receita em 96 "capítulos" de 2 dígitos
   (ex: 61/62 = vestuário, 64 = calçados, 02 = carnes). A lista de códigos
   não traz o nome de cada capítulo, então buscamos o nome oficial de um
   código representativo de cada capítulo (consulta /dados-abertos/ncm) e
   guardamos em cache local - como são só 96 chamadas, feitas uma única vez
   e nunca mudam, cacheamos no navegador para não repetir isso de novo. */
const GRUPOS_NCM_STORAGE = 'receita_grupos_ncm_v1';
let gruposNcmCache = null;

function salvarGruposNoStorage(grupos) {
  try { localStorage.setItem(GRUPOS_NCM_STORAGE, JSON.stringify(grupos)); } catch { /* localStorage indisponível - segue sem cache */ }
}
function lerGruposDoStorage() {
  try { return JSON.parse(localStorage.getItem(GRUPOS_NCM_STORAGE)); } catch { return null; }
}

async function buscarNomeCapitulo(ncmRepresentativo) {
  const hoje = new Date().toISOString().slice(0, 10);
  try {
    const resposta = await chamarApi(`/api/receita/regime-geral/api/calculadora/dados-abertos/ncm?ncm=${ncmRepresentativo}&data=${hoje}`);
    if (!resposta.ok) return null;
    const dado = await resposta.json();
    return dado.capitulo || null;
  } catch {
    return null;
  }
}

async function carregarGruposNcm() {
  if (gruposNcmCache) return gruposNcmCache;

  const doStorage = lerGruposDoStorage();
  if (doStorage && Array.isArray(doStorage) && doStorage.length > 50) {
    gruposNcmCache = doStorage;
    return gruposNcmCache;
  }

  const itensNcm = await carregarCatalogo('ncm');
  if (!itensNcm || itensNcm.length === 0) return [];

  const representantePorCapitulo = new Map();
  itensNcm.forEach((item) => {
    const cap = (item.ncm || '').slice(0, 2);
    if (cap.length === 2 && !representantePorCapitulo.has(cap)) representantePorCapitulo.set(cap, item.ncm);
  });

  const capitulos = [...representantePorCapitulo.keys()].sort();
  const grupos = [];
  const CONCORRENCIA = 10;
  for (let i = 0; i < capitulos.length; i += CONCORRENCIA) {
    const lote = capitulos.slice(i, i + CONCORRENCIA);
    const resultados = await Promise.all(lote.map(async (cap) => {
      const nome = await buscarNomeCapitulo(representantePorCapitulo.get(cap));
      return nome ? { codigo: cap, nome: nome.replace(/\.$/, '') } : null;
    }));
    grupos.push(...resultados.filter(Boolean));
  }

  gruposNcmCache = grupos.sort((a, b) => a.codigo.localeCompare(b.codigo));
  salvarGruposNoStorage(gruposNcmCache);
  return gruposNcmCache;
}

function limparGrupoCatalogo() {
  catalogoGrupoAtivo = null;
  catalogoGrupoBuscaEl.value = '';
  document.getElementById('catalogoGrupoAtivo').textContent = '';
  if (catalogoCache[catalogoTipoAtual]) renderizarCatalogo(catalogoCache[catalogoTipoAtual], catalogoBuscaEl.value);
}

function selecionarGrupo(grupo) {
  catalogoGrupoAtivo = grupo;
  catalogoGrupoBuscaEl.value = `${grupo.codigo} — ${grupo.nome}`;
  document.getElementById('catalogoGrupoAtivo').textContent = `Filtrando grupo: capítulo ${grupo.codigo} — ${grupo.nome}. Apague o campo de grupo para ver tudo de novo.`;
  fecharListaGrupo();
  if (catalogoCache[catalogoTipoAtual]) renderizarCatalogo(catalogoCache[catalogoTipoAtual], catalogoBuscaEl.value);
}

function renderizarOpcoesGrupo(filtro) {
  const termo = normalizarBusca(filtro.trim());
  const todos = gruposNcmCache || [];
  const filtrados = termo
    ? todos.filter((g) => normalizarBusca(g.nome).includes(termo) || g.codigo.includes(termo))
    : todos;

  if (filtrados.length === 0) {
    const vazio = document.createElement('li');
    vazio.className = 'combo-empty';
    vazio.textContent = todos.length === 0 ? 'carregando grupos...' : 'nenhum grupo encontrado';
    catalogoGrupoListaEl.replaceChildren(vazio);
    return;
  }

  catalogoGrupoListaEl.replaceChildren(...filtrados.map((g) => {
    const li = document.createElement('li');
    li.setAttribute('role', 'option');
    const codigo = document.createElement('span');
    codigo.className = 'combo-code';
    codigo.textContent = g.codigo;
    const nome = document.createElement('span');
    nome.textContent = g.nome;
    li.append(codigo, nome);
    li.addEventListener('mousedown', (e) => { e.preventDefault(); selecionarGrupo(g); });
    return li;
  }));
}

function abrirListaGrupo() {
  renderizarOpcoesGrupo(catalogoGrupoBuscaEl.value);
  catalogoGrupoListaEl.hidden = false;
  catalogoGrupoBuscaEl.setAttribute('aria-expanded', 'true');
}

function fecharListaGrupo() {
  catalogoGrupoListaEl.hidden = true;
  catalogoGrupoBuscaEl.setAttribute('aria-expanded', 'false');
}

const catalogoGrupoBuscaEl = document.getElementById('catalogoGrupoBusca');
const catalogoGrupoListaEl = document.getElementById('catalogoGrupoLista');

catalogoGrupoBuscaEl.addEventListener('focus', abrirListaGrupo);
catalogoGrupoBuscaEl.addEventListener('input', () => {
  if (!catalogoGrupoBuscaEl.value.trim()) limparGrupoCatalogo();
  abrirListaGrupo();
});
catalogoGrupoBuscaEl.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') fecharListaGrupo();
});
document.addEventListener('click', (e) => {
  if (!document.getElementById('catalogoGrupoCombo').contains(e.target)) fecharListaGrupo();
});

/* ---------- Exportar catálogo (Excel/CSV e PDF) ----------
   Sempre exporta TODOS os resultados que batem com o filtro atual, não só
   os que aparecem na tela (que ficam limitados para não travar o navegador). */

function baixarArquivo(conteudo, nomeArquivo, tipoMime) {
  const blob = new Blob([conteudo], { type: tipoMime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nomeArquivo;
  a.click();
  URL.revokeObjectURL(url);
}

function escaparCsv(valor) {
  const texto = String(valor ?? '');
  return /[",\n;]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
}

document.getElementById('btnExportarCatalogoCsv').addEventListener('click', () => {
  const itens = catalogoCache[catalogoTipoAtual];
  if (!itens) { setStatus('catalogoStatus', 'carregue a tabela antes de exportar', 'error'); return; }
  const filtrados = obterFiltrados(itens, catalogoBuscaEl.value);
  if (filtrados.length === 0) { setStatus('catalogoStatus', 'nada para exportar com esse filtro', 'error'); return; }

  const cabecalhoCodigo = catalogoTipoAtual === 'ncm' ? 'NCM' : 'NBS';
  const linhas = [`${cabecalhoCodigo};Descrição`, ...filtrados.map((i) => `${escaparCsv(i.ncm || i.nbs)};${escaparCsv(i.descricao)}`)];
  // BOM no início para o Excel reconhecer UTF-8 e exibir acentuação certa.
  const conteudo = '﻿' + linhas.join('\r\n');
  const sufixoGrupo = catalogoGrupoAtivo ? `-capitulo-${catalogoGrupoAtivo.codigo}` : '';
  baixarArquivo(conteudo, `catalogo-${catalogoTipoAtual}${sufixoGrupo}.csv`, 'text/csv;charset=utf-8');
});

document.getElementById('btnExportarCatalogoPdf').addEventListener('click', () => {
  const itens = catalogoCache[catalogoTipoAtual];
  if (!itens) { setStatus('catalogoStatus', 'carregue a tabela antes de exportar', 'error'); return; }
  const filtrados = obterFiltrados(itens, catalogoBuscaEl.value);
  if (filtrados.length === 0) { setStatus('catalogoStatus', 'nada para exportar com esse filtro', 'error'); return; }

  // Renderiza a lista COMPLETA (sem o limite de 300 da tela) só para a impressão,
  // e devolve a tela ao estado normal depois que a caixa de impressão fechar.
  const container = document.getElementById('catalogoResultados');
  const linhas = filtrados.map((item) => {
    const row = document.createElement('div');
    row.className = 'catalog-row';
    const codigo = document.createElement('span');
    codigo.className = 'catalog-code';
    codigo.textContent = item.ncm || item.nbs || '';
    const desc = document.createElement('span');
    desc.className = 'catalog-desc';
    desc.textContent = item.descricao || '';
    row.append(codigo, desc);
    return row;
  });
  container.replaceChildren(...linhas);

  document.body.classList.add('printing-only');
  window.print();
  renderizarCatalogo(itens, catalogoBuscaEl.value); // volta a tela ao normal (com o limite de 300)
});
window.addEventListener('afterprint', () => document.body.classList.remove('printing-only'));

/* ---------- Imposto Seletivo ---------- */

let seletivoCarregado = false;
async function carregarImpostoSeletivo() {
  if (seletivoCarregado) return;
  seletivoCarregado = true;
  setStatus('seletivoStatus', 'carregando tabela oficial...', null);
  try {
    const data = '2027-01-01';
    const [respCst, respClass] = await Promise.all([
      chamarApi(`/api/receita/regime-geral/api/calculadora/dados-abertos/situacoes-tributarias/imposto-seletivo?data=${data}`),
      chamarApi(`/api/receita/regime-geral/api/calculadora/dados-abertos/classificacoes-tributarias/imposto-seletivo?data=${data}`),
    ]);
    const csts = respCst.ok ? await respCst.json() : [];
    const classificacoes = respClass.ok ? await respClass.json() : [];

    const container = document.getElementById('seletivoResultados');
    const blocos = [];

    const tituloCst = document.createElement('h2');
    tituloCst.textContent = 'Situações tributárias (CST)';
    tituloCst.className = 'catalog-subtitle';
    blocos.push(tituloCst);
    blocos.push(...csts.map((c) => {
      const row = document.createElement('div');
      row.className = 'catalog-row';
      const codigo = document.createElement('span');
      codigo.className = 'catalog-code';
      codigo.textContent = c.codigo;
      const desc = document.createElement('span');
      desc.className = 'catalog-desc';
      desc.textContent = c.descricao;
      row.append(codigo, desc);
      return row;
    }));

    const tituloClass = document.createElement('h2');
    tituloClass.textContent = 'Classificações tributárias (cClassTrib)';
    tituloClass.className = 'catalog-subtitle';
    blocos.push(tituloClass);
    blocos.push(...classificacoes.map((c) => {
      const row = document.createElement('div');
      row.className = 'catalog-row';
      const codigo = document.createElement('span');
      codigo.className = 'catalog-code';
      codigo.textContent = c.codigo;
      const desc = document.createElement('span');
      desc.className = 'catalog-desc';
      desc.textContent = c.descricao;
      row.append(codigo, desc);
      return row;
    }));

    container.replaceChildren(...blocos);
    setStatus('seletivoStatus', `${csts.length} situações · ${classificacoes.length} classificações`, 'ok');
  } catch (e) {
    setStatus('seletivoStatus', `falha: ${e.message}`, 'error');
  }
}

document.querySelector('.rail-item[data-section="seletivo"]').addEventListener('click', carregarImpostoSeletivo);

/* ---------- Imprimir / salvar PDF de um resultado ---------- */

document.querySelectorAll('.btn-print').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.body.classList.add('printing-only');
    window.print();
  });
});
window.addEventListener('afterprint', () => document.body.classList.remove('printing-only'));

/* ---------- Histórico local (fica só neste navegador) ---------- */

const HISTORICO_STORAGE = 'receita_historico_calculos';
const HISTORICO_LIMITE = 20;

function lerHistorico() {
  try {
    return JSON.parse(localStorage.getItem(HISTORICO_STORAGE)) || [];
  } catch {
    return [];
  }
}

function salvarNoHistorico(entrada) {
  try {
    const lista = [entrada, ...lerHistorico()].slice(0, HISTORICO_LIMITE);
    localStorage.setItem(HISTORICO_STORAGE, JSON.stringify(lista));
    renderizarHistorico();
  } catch { /* localStorage indisponível (ex: navegação privada) - segue sem salvar */ }
}

function renderizarHistorico() {
  const lista = lerHistorico();
  const container = document.getElementById('historicoLista');
  const contagem = document.getElementById('historicoContagem');
  contagem.textContent = lista.length ? `(${lista.length})` : '';

  if (lista.length === 0) {
    container.replaceChildren(Object.assign(document.createElement('p'), { className: 'historico-empty', textContent: 'nenhum cálculo feito nesta sessão ainda' }));
    return;
  }

  container.replaceChildren(...lista.map((item) => {
    const row = document.createElement('div');
    row.className = 'historico-item';
    const quando = document.createElement('span');
    quando.className = 'historico-quando';
    quando.textContent = new Date(item.quando).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    const desc = document.createElement('span');
    desc.className = 'historico-desc';
    desc.textContent = item.descricao;
    const valores = document.createElement('span');
    valores.className = 'historico-valores';
    valores.textContent = item.valores;
    row.append(quando, desc, valores);
    return row;
  }));
}

document.getElementById('btnLimparHistorico').addEventListener('click', () => {
  localStorage.removeItem(HISTORICO_STORAGE);
  renderizarHistorico();
});

renderizarHistorico();

/* ---------- Simples Nacional ---------- */

const snDataEl = document.getElementById('snData');
const snAtividadeEl = document.getElementById('snAtividade');
snDataEl.valueAsDate = new Date(2027, 0, 1);

let atividadesSnCache = null;
async function carregarAtividadesSn(data) {
  snAtividadeEl.replaceChildren(Object.assign(document.createElement('option'), { value: '', textContent: 'carregando...' }));
  try {
    const resposta = await chamarApi(`/api/receita/simples-nacional/api/calculadora/simples-nacional/atividades?data=${data}`);
    if (!resposta.ok) {
      atividadesSnCache = null;
      snAtividadeEl.replaceChildren(Object.assign(document.createElement('option'), { value: '', textContent: mensagemErroHttp(resposta) }));
      return;
    }
    const lista = await resposta.json();
    atividadesSnCache = lista;
    if (lista.length === 0) {
      snAtividadeEl.replaceChildren(Object.assign(document.createElement('option'), { value: '', textContent: 'nenhuma atividade vigente nesta data' }));
      return;
    }
    snAtividadeEl.replaceChildren(...lista.map((a) => {
      const opt = document.createElement('option');
      opt.value = a.codigo;
      opt.textContent = `${a.codigo} — ${a.descricao}`;
      return opt;
    }));
  } catch (e) {
    atividadesSnCache = null;
    snAtividadeEl.replaceChildren(Object.assign(document.createElement('option'), { value: '', textContent: `falha: ${e.message}` }));
  }
}
snDataEl.addEventListener('change', () => carregarAtividadesSn(snDataEl.value));
carregarAtividadesSn(snDataEl.value);

function resumoSimples(dado) {
  const tot = dado?.total;
  if (!tot) return null;
  return [
    { rotulo: 'Base de cálculo', valor: formatarMoeda(tot.vBC) },
    { rotulo: 'CBS', valor: formatarMoeda(tot.vCBSSNtot) },
    { rotulo: 'IBS', valor: formatarMoeda(tot.vIBSSNtot) },
    { rotulo: 'Total', valor: formatarMoeda(tot.totalTributos) },
  ];
}

document.getElementById('form-simples').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const btn = ev.submitter;

  const cAtivSN = snAtividadeEl.value;
  const cClassTrib = document.getElementById('snCClassTrib').value.trim();
  const baseCalculo = parseValorBR(document.getElementById('snBaseCalculo').value);
  const pCBSSN = parseValorBR(document.getElementById('snPCbs').value);
  const pIBSSN = parseValorBR(document.getElementById('snPIbs').value);

  if (!cAtivSN || !cClassTrib || baseCalculo === undefined || pCBSSN === undefined || pIBSSN === undefined) {
    setStatus('simplesStatus', 'preencha atividade, classificação tributária, base de cálculo e as duas alíquotas', 'error');
    return;
  }

  const corpo = {
    id: (crypto.randomUUID ? crypto.randomUUID() : `op-${Date.now()}`).replace(/-/g, ''),
    versao: '2.0.0',
    data: snDataEl.value,
    tpDoc: document.getElementById('snTpDoc').value,
    CRT: document.getElementById('snCrt').value,
    itens: [{
      numero: 1,
      cAtivSN,
      cClassTrib,
      baseCalculo: baseCalculo.toFixed(2),
      valorImpostoSeletivo: (parseValorBR(document.getElementById('snValorIS').value) ?? 0).toFixed(2),
      pCBSSN: pCBSSN.toFixed(2),
      pIBSSN: pIBSSN.toFixed(2),
    }],
  };

  btn.disabled = true;
  setStatus('simplesStatus', 'calculando...', null);
  try {
    const resposta = await chamarApi('/api/receita/simples-nacional/api/calculadora/observabilidade/simples-nacional', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo),
    });
    const dado = await resposta.json();

    const resumo = document.getElementById('simplesSummary');
    resumo.replaceChildren();
    const linhas = resposta.ok ? resumoSimples(dado) : null;
    if (linhas) {
      linhas.forEach(({ rotulo, valor }) => {
        const wrap = document.createElement('div');
        wrap.className = 'summary-item';
        const l = document.createElement('span');
        l.className = 'summary-label';
        l.textContent = rotulo;
        const v = document.createElement('span');
        v.className = 'summary-value';
        v.textContent = valor;
        wrap.append(l, v);
        resumo.append(wrap);
      });
    }

    mostrarResultado({ resultEl: 'simplesResult', bodyEl: 'simplesBody', texto: JSON.stringify(dado, null, 2), estado: resposta.ok ? null : 'error' });
    const temInconsistencia = resposta.ok && dado.objetos?.some((o) => o.estadoItem === 'INCONSISTENCIA_ENTRADA');
    setStatus('simplesStatus', temInconsistencia ? 'calculado com inconsistências — veja a resposta completa' : (resposta.ok ? `concluído · ${resposta.status}` : `erro · ${resposta.status}`), (resposta.ok && !temInconsistencia) ? 'ok' : 'error');
  } catch (e) {
    setStatus('simplesStatus', `falha: ${e.message}`, 'error');
  } finally {
    btn.disabled = false;
  }
});

/* ---------- Pedágio ---------- */

const EXEMPLO_PEDAGIO = {
  dataHoraEmissao: '2027-03-10T10:00:00-03:00',
  codigoMunicipioOrigem: 4314902,
  ufMunicipioOrigem: 'RS',
  cst: '000',
  cClassTrib: '000001',
  baseCalculo: 50.0,
  trechos: [{ numero: 1, municipio: 4314902, uf: 'RS', extensao: 120.5 }],
};
document.getElementById('btnExemploPedagio').addEventListener('click', () => {
  document.getElementById('pedagioInput').value = JSON.stringify(EXEMPLO_PEDAGIO, null, 2);
});

document.getElementById('form-pedagio').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const btn = ev.submitter;
  let corpo;
  try {
    corpo = JSON.parse(document.getElementById('pedagioInput').value);
  } catch (e) {
    setStatus('pedagioStatus', `JSON inválido: ${e.message}`, 'error');
    return;
  }
  btn.disabled = true;
  setStatus('pedagioStatus', 'calculando...', null);
  try {
    const resposta = await chamarApi('/api/receita/regime-geral/api/calculadora/pedagio', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo),
    });
    const dado = await resposta.json();
    mostrarResultado({ resultEl: 'pedagioResult', bodyEl: 'pedagioBody', texto: JSON.stringify(dado, null, 2), estado: resposta.ok ? null : 'error' });
    setStatus('pedagioStatus', resposta.ok ? `concluído · ${resposta.status}` : `erro · ${resposta.status}`, resposta.ok ? 'ok' : 'error');
  } catch (e) {
    setStatus('pedagioStatus', `falha: ${e.message}`, 'error');
  } finally {
    btn.disabled = false;
  }
});

/* ---------- Gerar XML ---------- */

document.getElementById('form-gerarxml').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const btn = ev.submitter;
  const tipo = document.getElementById('xmlTipo').value;
  let corpo;
  try {
    corpo = JSON.parse(document.getElementById('gerarXmlInput').value);
  } catch (e) {
    setStatus('gerarXmlStatus', `JSON inválido: ${e.message}`, 'error');
    return;
  }
  btn.disabled = true;
  setStatus('gerarXmlStatus', 'gerando...', null);
  try {
    const resposta = await chamarApi(`/api/receita/regime-geral/api/calculadora/xml/generate?tipo=${tipo}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo),
    });
    const texto = await resposta.text();
    mostrarResultado({ resultEl: 'gerarXmlResult', bodyEl: 'gerarXmlBody', texto, estado: resposta.ok ? null : 'error' });
    setStatus('gerarXmlStatus', resposta.ok ? `concluído · ${resposta.status}` : `erro · ${resposta.status}`, resposta.ok ? 'ok' : 'error');
  } catch (e) {
    setStatus('gerarXmlStatus', `falha: ${e.message}`, 'error');
  } finally {
    btn.disabled = false;
  }
});

/* ---------- Base de Cálculo ---------- */

document.getElementById('form-basecalculo').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const btn = ev.submitter;

  const campoOuZero = (id) => parseValorBR(document.getElementById(id).value) ?? 0;
  const corpo = {
    anoFatoGerador: Number(document.getElementById('bcAno').value.trim()),
    tipoDocumento: Number(document.getElementById('bcTipoDoc').value),
    natureza: document.getElementById('bcNatureza').value,
    vProd: campoOuZero('bcVProd'),
    vFrete: campoOuZero('bcVFrete'),
    vSeg: campoOuZero('bcVSeg'),
    vOutro: campoOuZero('bcVOutro'),
    vDesc: campoOuZero('bcVDesc'),
    vIS: campoOuZero('bcVIS'),
    vPIS: campoOuZero('bcVPIS'),
    vCOFINS: campoOuZero('bcVCOFINS'),
    vICMS: campoOuZero('bcVICMS'),
    vFCP: campoOuZero('bcVFCP'),
  };

  if (!corpo.anoFatoGerador) {
    setStatus('basecalculoStatus', 'preencha o ano do fato gerador', 'error');
    return;
  }

  btn.disabled = true;
  setStatus('basecalculoStatus', 'calculando...', null);
  try {
    const resposta = await chamarApi('/api/receita/regime-geral/api/calculadora/base-calculo/base-calculo-unificada', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo),
    });
    const dado = await resposta.json();
    mostrarResultado({ resultEl: 'basecalculoResult', bodyEl: 'basecalculoBody', texto: JSON.stringify(dado, null, 2), estado: resposta.ok ? null : 'error' });
    setStatus('basecalculoStatus', resposta.ok ? `concluído · ${resposta.status}` : `erro · ${resposta.status}`, resposta.ok ? 'ok' : 'error');
  } catch (e) {
    setStatus('basecalculoStatus', `falha: ${e.message}`, 'error');
  } finally {
    btn.disabled = false;
  }
});

/* ---------- Versão ---------- */

function linhaTabela(celulas) {
  const tr = document.createElement('tr');
  tr.append(...celulas.map((texto) => {
    const td = document.createElement('td');
    td.textContent = texto;
    return td;
  }));
  return tr;
}

function tabela(cabecalho, linhas) {
  const table = document.createElement('table');
  table.className = 'doc-table';
  const thead = document.createElement('thead');
  thead.append(linhaTabela(cabecalho));
  thead.querySelectorAll('td').forEach((td) => {
    const th = document.createElement('th');
    th.textContent = td.textContent;
    td.replaceWith(th);
  });
  const tbody = document.createElement('tbody');
  linhas.forEach((linha) => tbody.append(linhaTabela(linha)));
  table.append(thead, tbody);
  return table;
}

async function carregarVersaoOficial() {
  const container = document.getElementById('versaoOficialResultados');
  container.replaceChildren(Object.assign(document.createElement('p'), { className: 'catalog-empty', textContent: 'consultando...' }));
  const servicos = [
    { nome: 'Regime geral', url: '/api/receita/regime-geral/api/versao/status' },
    { nome: 'Simples Nacional', url: '/api/receita/simples-nacional/api/versao/status' },
  ];
  const linhas = [];
  for (const s of servicos) {
    try {
      const resposta = await chamarApi(s.url);
      if (!resposta.ok) { linhas.push([s.nome, '—', '—', '—', 'não disponível']); continue; }
      const d = await resposta.json();
      const statusTexto = (d.aplicacaoAtualizada && d.dbAtualizada) ? 'em dia' : 'desatualizado';
      linhas.push([
        s.nome,
        d.versaoAplicacaoRemota ? `${d.versaoAplicacaoLocal} → ${d.versaoAplicacaoRemota}` : d.versaoAplicacaoLocal || '—',
        d.versaoDbRemota ? `${d.versaoDbLocal} → ${d.versaoDbRemota}` : d.versaoDbLocal || '—',
        d.dataDbRemota ? `${d.dataDbLocal} → ${d.dataDbRemota}` : d.dataDbLocal || '—',
        statusTexto,
      ]);
    } catch (e) {
      linhas.push([s.nome, '—', '—', '—', `falha: ${e.message}`]);
    }
  }
  container.replaceChildren(tabela(['Serviço', 'Versão do app (local → Receita)', 'Versão do banco (local → Receita)', 'Data do banco (local → Receita)', 'Situação'], linhas));
}

async function carregarVersaoGithub() {
  const container = document.getElementById('versaoGithubResultados');
  container.replaceChildren(Object.assign(document.createElement('p'), { className: 'catalog-empty', textContent: 'checando o GitHub agora mesmo...' }));
  try {
    const resposta = await chamarApi('/api/receita/estado-atualizacao/verificar-agora');
    const dado = await resposta.json();
    if (!resposta.ok) throw new Error(dado.error || 'falha na consulta');

    const linhas = dado.repos.map((r) => {
      if (r.erro) return [r.nome, '—', '—', `falha: ${r.erro}`];
      return [
        r.nome,
        r.shaAplicado ? r.shaAplicado.slice(0, 10) : 'nunca aplicado',
        r.shaGithubAgora.slice(0, 10) + (r.dataCommitGithubAgora ? ` (${new Date(r.dataCommitGithubAgora).toLocaleDateString('pt-BR')})` : ''),
        r.atualizacaoDisponivel ? 'atualização disponível — será aplicada no próximo ciclo (6h)' : 'em dia',
      ];
    });
    const table = tabela(['Repositório', 'Commit aplicado por nós', 'Último commit no GitHub agora', 'Situação'], linhas);
    dado.repos.forEach((r, i) => {
      if (r.atualizacaoDisponivel) {
        const linha = table.querySelectorAll('tbody tr')[i];
        if (linha) linha.lastElementChild.style.fontWeight = '700';
      }
    });
    container.replaceChildren(table);
  } catch (e) {
    container.replaceChildren(Object.assign(document.createElement('p'), { className: 'catalog-empty', textContent: `falha: ${e.message}` }));
  }
}

async function carregarVersao() {
  setStatus('versaoStatus', 'consultando...', null);
  await Promise.all([carregarVersaoOficial(), carregarVersaoGithub()]);
  setStatus('versaoStatus', `consultado às ${new Date().toLocaleTimeString('pt-BR')}`, 'ok');
}

let versaoCarregada = false;
document.querySelector('.rail-item[data-section="versao"]').addEventListener('click', () => {
  if (!versaoCarregada) { versaoCarregada = true; carregarVersao(); }
});
document.getElementById('btnAtualizarVersao').addEventListener('click', carregarVersao);
