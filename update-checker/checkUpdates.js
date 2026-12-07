const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');
const axios = require('axios');
const cron = require('node-cron');
const config = require('../config/config');

const execFileAsync = promisify(execFile);

const ROOT_DIR = path.join(__dirname, '..');
const STATE_FILE = path.join(__dirname, 'state.json');
const COMPOSE_FILE = path.join(ROOT_DIR, 'docker', 'docker-compose.yml');

// Mapeia cada repositório da Receita Federal para a pasta local onde foi
// clonado e para o serviço do docker-compose que precisa ser rebuildado
// quando o código upstream mudar. Repositórios sem dockerService só são
// sincronizados/logados, sem rebuild automático.
//
// simples-nacional não tem scripts próprios para gerar seu banco de dados
// (ver docker/Dockerfile.simples-nacional) - ele reaproveita o banco já
// gerado pela imagem Docker do regime-regular. Por isso dependeDe aponta
// para 'regime-regular': toda vez que o regime-regular for rebuildado
// (código OU dados novos), o simples-nacional é rebuildado em seguida também,
// mesmo que o commit dele próprio não tenha mudado.
const MAPEAMENTO = {
  'regime-regular': { pasta: 'upstream-regime-regular', dockerService: 'receita-regime-regular' },
  'simples-nacional': { pasta: 'upstream-simples-nacional', dockerService: 'receita-simples-nacional', dependeDe: 'regime-regular' },
  'gerador-danfse': { pasta: 'upstream-gerador-danfse', dockerService: 'receita-danfse' },
};

function lerState() {
  try {
    return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
  } catch {
    return {};
  }
}

function salvarState(state) {
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
}

async function buscarUltimoCommit(owner, repo, branch) {
  const url = `https://api.github.com/repos/${owner}/${repo}/commits/${branch}`;
  const resposta = await axios.get(url, {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'calculadora-reforma-tributaria-update-checker' },
    timeout: 15000,
  });
  return { sha: resposta.data.sha, data: resposta.data.commit?.committer?.date };
}

async function atualizarRepoLocal(pasta, owner, repo, branch) {
  const cwd = path.join(ROOT_DIR, pasta);
  if (!fs.existsSync(path.join(cwd, '.git'))) {
    console.log(`[update-checker] Pasta ${pasta} ainda não existe - clonando ${owner}/${repo}...`);
    await execFileAsync('git', ['clone', '--depth', '1', '--branch', branch, `https://github.com/${owner}/${repo}.git`, cwd]);
    return;
  }
  await execFileAsync('git', ['fetch', 'origin'], { cwd });
  await execFileAsync('git', ['reset', '--hard', `origin/${branch}`], { cwd });
}

async function rebuildServico(dockerService) {
  await execFileAsync('docker', ['compose', '-f', COMPOSE_FILE, 'build', dockerService], { cwd: ROOT_DIR });
  await execFileAsync('docker', ['compose', '-f', COMPOSE_FILE, 'up', '-d', dockerService], { cwd: ROOT_DIR });
}

/**
 * Checa uma vez todos os repositórios configurados. Retorna um resumo do que mudou.
 * Essa é a função que mantém "nossa API atualizada junto" com o código-fonte da Receita.
 */
async function checarTudo({ silencioso = false } = {}) {
  const state = lerState();
  const resumo = [];
  const rebuildadosNestaRodada = new Set();

  // Processa primeiro quem não depende de ninguém, para que um dependente
  // (simples-nacional) já veja se sua dependência (regime-regular) foi
  // rebuildada nesta mesma rodada.
  const reposOrdenados = [...config.updateChecker.repos].sort((a, b) => {
    const dependeA = MAPEAMENTO[a.nome]?.dependeDe ? 1 : 0;
    const dependeB = MAPEAMENTO[b.nome]?.dependeDe ? 1 : 0;
    return dependeA - dependeB;
  });

  for (const repoConfig of reposOrdenados) {
    const { nome, owner, repo, branch } = repoConfig;
    const mapa = MAPEAMENTO[nome];
    if (!mapa) continue;

    try {
      const ultimo = await buscarUltimoCommit(owner, repo, branch);
      const anterior = state[nome]?.sha;
      const mudouCommit = anterior !== ultimo.sha;
      const dependenciaRebuildada = mapa.dependeDe && rebuildadosNestaRodada.has(mapa.dependeDe);
      const precisaRebuild = mudouCommit || dependenciaRebuildada;

      if (mudouCommit) {
        if (!silencioso) {
          console.log(`[update-checker] Novo commit em ${nome}: ${anterior || '(nunca checado)'} -> ${ultimo.sha}`);
        }
        await atualizarRepoLocal(mapa.pasta, owner, repo, branch);
      } else if (dependenciaRebuildada) {
        console.log(`[update-checker] ${nome} não mudou, mas a dependência "${mapa.dependeDe}" foi rebuildada - rebuildando ${nome} também.`);
      }

      let rebuildado = false;
      if (precisaRebuild) {
        if (mapa.dockerService && config.updateChecker.autoRebuild) {
          console.log(`[update-checker] Rebuildando e reiniciando container ${mapa.dockerService}...`);
          await rebuildServico(mapa.dockerService);
          rebuildado = true;
          rebuildadosNestaRodada.add(nome);
        } else if (!mapa.dockerService) {
          console.log(`[update-checker] ${nome} atualizado localmente, mas sem serviço Docker ativo (bloqueado/pendente) - sem rebuild.`);
        }
      }

      if (mudouCommit) {
        state[nome] = { sha: ultimo.sha, dataCommit: ultimo.data, ultimaChecagem: new Date().toISOString() };
      } else {
        state[nome] = { ...state[nome], ultimaChecagem: new Date().toISOString() };
      }
      resumo.push({ nome, mudou: mudouCommit, rebuildado, sha: ultimo.sha });
    } catch (error) {
      console.error(`[update-checker] Falha ao checar ${nome}:`, error.message);
      resumo.push({ nome, erro: error.message });
    }
  }

  salvarState(state);
  return resumo;
}

/**
 * Checa o GitHub AO VIVO para cada repositório, sem puxar código nem
 * rebuildar nada - só compara com o que já está aplicado (state.json).
 * Usado pelo botão "Consultar agora" da aba Versão: dá uma resposta na hora
 * sobre "tem atualização disponível?" sem esperar o próximo ciclo do cron
 * (que é quem de fato aplica, a cada 6h, via checarTudo()).
 */
async function verificarAoVivo() {
  const state = lerState();
  const resultados = [];
  for (const repoConfig of config.updateChecker.repos) {
    const { nome, owner, repo, branch } = repoConfig;
    try {
      const ultimo = await buscarUltimoCommit(owner, repo, branch);
      const shaAplicado = state[nome]?.sha || null;
      resultados.push({
        nome,
        shaAplicado,
        dataCommitAplicado: state[nome]?.dataCommit || null,
        ultimaChecagem: state[nome]?.ultimaChecagem || null,
        shaGithubAgora: ultimo.sha,
        dataCommitGithubAgora: ultimo.data,
        atualizacaoDisponivel: shaAplicado !== ultimo.sha,
      });
    } catch (error) {
      resultados.push({ nome, erro: error.message });
    }
  }
  return resultados;
}

function iniciarAgendamento() {
  if (!config.updateChecker.enabled) {
    console.log('[update-checker] Desabilitado via config.updateChecker.enabled = false.');
    return;
  }
  console.log(`[update-checker] Agendado com cron "${config.updateChecker.cronSchedule}".`);
  cron.schedule(config.updateChecker.cronSchedule, () => {
    checarTudo().catch((e) => console.error('[update-checker] Erro na checagem agendada:', e.message));
  });
}

module.exports = { checarTudo, verificarAoVivo, iniciarAgendamento };

// Permite rodar manualmente: node update-checker/checkUpdates.js
if (require.main === module) {
  checarTudo().then((resumo) => {
    console.log(JSON.stringify(resumo, null, 2));
    process.exit(0);
  }).catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
