const express = require('express');
const fs = require('fs');
const path = require('path');
const { createProxyMiddleware } = require('http-proxy-middleware');
const config = require('../config/config');
const { verificarAoVivo } = require('../update-checker/checkUpdates');

const router = express.Router();

const STATE_FILE = path.join(__dirname, '..', 'update-checker', 'state.json');

/**
 * Estado do nosso próprio acompanhamento do GitHub da Receita: último commit
 * de cada repositório que já aplicamos, e quando checamos pela última vez.
 * Usado pela aba "Versão" para responder "nosso código está em dia com o
 * GitHub?" - pergunta diferente de "a Receita já tem uma versão mais nova
 * que nem publicou ainda?", que vem dos próprios serviços (ver /versao/status
 * proxiado abaixo).
 */
router.get('/estado-atualizacao', (req, res) => {
  let state = {};
  try {
    state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
  } catch {
    state = {};
  }
  const repos = config.updateChecker.repos.map((r) => ({
    nome: r.nome,
    owner: r.owner,
    repo: r.repo,
    ...state[r.nome],
  }));
  res.json({ success: true, repos });
});

/**
 * Checagem AO VIVO contra o GitHub (sem aplicar nada) - para o botão
 * "Consultar agora" saber na hora se existe um commit mais novo do que o
 * que já aplicamos. A aplicação de fato (git pull + rebuild do Docker)
 * continua acontecendo só pelo ciclo automático (ver update-checker/checkUpdates.js),
 * nunca disparada direto por este botão - rebuildar containers é uma operação
 * mais pesada, que preferimos deixar só no agendamento confiável de 6 em 6h.
 */
router.get('/estado-atualizacao/verificar-agora', async (req, res) => {
  try {
    const resultados = await verificarAoVivo();
    res.json({ success: true, repos: resultados });
  } catch (error) {
    res.status(502).json({ success: false, error: 'Falha ao consultar o GitHub da Receita Federal', detalhe: error.message });
  }
});

/**
 * Proxy transparente: tudo que vier depois de /regime-geral é repassado,
 * sem reescrita manual de endpoint a endpoint, para o serviço da Receita
 * Federal (calculadora-rtc-regime-regular, rodando via Docker).
 *
 * Isso é proposital: se a Receita adicionar/alterar endpoints em uma
 * atualização do código-fonte, eles já ficam acessíveis aqui automaticamente,
 * sem precisar mexer nesta rota (ver update-checker/checkUpdates.js, que
 * rebuilda a imagem Docker quando o repositório upstream muda).
 *
 * Exemplo: POST /api/receita/regime-geral/api/calculadora/regime-geral
 *       -> http://localhost:8180/api/calculadora/regime-geral
 *
 * Swagger completo e sempre atualizado em:
 *   /api/receita/regime-geral/api/swagger-ui.html
 */
router.use(
  '/regime-geral',
  createProxyMiddleware({
    target: config.upstream.regimeRegular.baseUrl,
    changeOrigin: true,
    pathRewrite: { '^/api/receita/regime-geral': '' },
    proxyTimeout: config.timeout,
    timeout: config.timeout,
    onError(err, req, res) {
      console.error('[receita/regime-geral] erro de proxy:', err.message);
      res.status(502).json({ success: false, error: 'Serviço regime-geral da Receita Federal indisponível', detalhe: err.message });
    },
  })
);

/**
 * Mesma lógica de proxy transparente para o gerador de DANFSe (Go).
 *
 * Exemplo: POST /api/receita/danfse/api/danfse
 *       -> http://localhost:8181/api/danfse
 */
router.use(
  '/danfse',
  createProxyMiddleware({
    target: config.upstream.danfse.baseUrl,
    changeOrigin: true,
    pathRewrite: { '^/api/receita/danfse': '' },
    proxyTimeout: config.timeout,
    timeout: config.timeout,
    onError(err, req, res) {
      console.error('[receita/danfse] erro de proxy:', err.message);
      res.status(502).json({ success: false, error: 'Serviço de geração de DANFSe da Receita Federal indisponível', detalhe: err.message });
    },
  })
);

/**
 * Mesma lógica de proxy transparente para o Simples Nacional.
 *
 * Exemplo: GET /api/receita/simples-nacional/api/calculadora/simples-nacional/atividades?data=2027-01-01
 *       -> http://localhost:8182/api/calculadora/simples-nacional/atividades?data=2027-01-01
 */
router.use(
  '/simples-nacional',
  createProxyMiddleware({
    target: config.upstream.simplesNacional.baseUrl,
    changeOrigin: true,
    pathRewrite: { '^/api/receita/simples-nacional': '' },
    proxyTimeout: config.timeout,
    timeout: config.timeout,
    onError(err, req, res) {
      console.error('[receita/simples-nacional] erro de proxy:', err.message);
      res.status(502).json({ success: false, error: 'Serviço do Simples Nacional da Receita Federal indisponível', detalhe: err.message });
    },
  })
);

module.exports = router;
