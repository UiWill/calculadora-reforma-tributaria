const express = require('express');
const cors = require('cors');
const path = require('path');
const axios = require('axios');
const config = require('./config/config');
const receitaRoutes = require('./routes/receitaRoutes');
const requireApiKey = require('./middleware/requireApiKey');
const { iniciarAgendamento } = require('./update-checker/checkUpdates');

const app = express();
const PORT = process.env.PORT || 5003;

if (!config.internalApiKey) {
  console.warn(
    '[aviso] internalApiKey não configurada - as rotas /api/receita/* e ' +
    '/api/receita-status estão SEM autenticação. Defina internalApiKey em ' +
    'config/config.js para exigir o header x-api-key (ver README).'
  );
}

app.use(cors());
// Nenhum body-parser global aqui de propósito: as rotas /api/receita/* são
// proxy transparente (JSON ou XML) e precisam do stream bruto da requisição
// intacto para repassar ao serviço upstream - express.json()/express.text()
// consomem esse stream e quebram o proxy (ECONNRESET / socket hang up).

app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

app.use('/', express.static(path.join(__dirname, 'public')));

app.use('/api/receita', requireApiKey, receitaRoutes);

// Status consolidado dos serviços upstream (útil para a tela e para monitoramento).
app.get('/api/receita-status', requireApiKey, async (req, res) => {
  const checar = async (nome, baseUrl, healthPath) => {
    const inicio = Date.now();
    try {
      await axios.get(`${baseUrl}${healthPath}`, { timeout: 5000 });
      return { nome, baseUrl, online: true, latenciaMs: Date.now() - inicio };
    } catch (error) {
      return { nome, baseUrl, online: false, erro: error.message };
    }
  };

  const resultados = await Promise.all([
    checar('regime-geral', config.upstream.regimeRegular.baseUrl, '/api/swagger-ui.html'),
    checar('danfse', config.upstream.danfse.baseUrl, '/health/live'),
    checar('simples-nacional', config.upstream.simplesNacional.baseUrl, '/api/swagger-ui.html'),
  ]);

  res.json({ success: true, servicos: resultados });
});

app.get('/healthz', (req, res) => res.json({ status: 'ok' }));

app.use((req, res) => {
  res.status(404).json({ success: false, error: 'Endpoint não encontrado', path: req.url });
});

app.use((err, req, res, next) => {
  console.error('[Erro Global]', err);
  res.status(500).json({ success: false, error: 'Erro interno do servidor', details: err.message });
});

app.listen(PORT, () => {
  console.log('='.repeat(60));
  console.log('API Receita Federal - Calculadora da Reforma Tributária');
  console.log('='.repeat(60));
  console.log(`Servidor rodando em: http://localhost:${PORT}`);
  console.log(`Tela de consulta:    http://localhost:${PORT}/`);
  console.log(`Status upstream:     http://localhost:${PORT}/api/receita-status`);
  console.log('='.repeat(60));

  iniciarAgendamento();
});

module.exports = app;
