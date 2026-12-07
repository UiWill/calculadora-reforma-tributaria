/**
 * Configurações da API Receita Federal (Calculadora da Reforma Tributária).
 *
 * INSTRUÇÕES:
 * 1. Copie este arquivo para config.js (já está no .gitignore).
 *
 * ATENÇÃO: este servidor, como está, não tem autenticação nas rotas
 * /api/receita/* nem restrição de CORS (ver index.js). Ele foi pensado para
 * rodar atrás de uma rede confiável/interna. Se for expor publicamente,
 * adicione seu próprio middleware de autenticação antes de `receitaRoutes`
 * em index.js e restrinja `cors()` às origens que você controla.
 */
module.exports = {
  // URLs dos serviços da Receita Federal rodando via Docker (ver docker/docker-compose.yml).
  upstream: {
    regimeRegular: {
      baseUrl: process.env.RECEITA_REGIME_REGULAR_URL || 'http://localhost:8180',
    },
    danfse: {
      baseUrl: process.env.RECEITA_DANFSE_URL || 'http://localhost:8181',
    },
    simplesNacional: {
      baseUrl: process.env.RECEITA_SIMPLES_NACIONAL_URL || 'http://localhost:8182',
    },
  },

  // Timeout para requisições aos serviços upstream (em ms).
  timeout: 30000,

  // Checagem periódica de atualizações nos repositórios da Receita Federal no GitHub.
  updateChecker: {
    enabled: true,
    // Intervalo entre checagens, em formato cron (padrão: a cada 6 horas).
    cronSchedule: '0 */6 * * *',
    repos: [
      { nome: 'regime-regular', owner: 'ReceitaFederal', repo: 'calculadora-rtc-regime-regular', branch: 'main' },
      { nome: 'simples-nacional', owner: 'ReceitaFederal', repo: 'calculadora-rtc-simples-nacional', branch: 'main' },
      { nome: 'gerador-danfse', owner: 'ReceitaFederal', repo: 'calculadora-rtc-gerador-danfse', branch: 'main' },
    ],
    // Se true, além de avisar, puxa (git pull) e rebuilda/reinicia o container automaticamente
    // quando detecta um novo commit. Se false, só avisa no log (atualização manual).
    autoRebuild: true,
  },
};
