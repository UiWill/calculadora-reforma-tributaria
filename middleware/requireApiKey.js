const crypto = require('crypto');
const config = require('../config/config');

/**
 * Protege as rotas de proxy com uma chave simples (header x-api-key).
 * Se `internalApiKey` não estiver definida no config, a checagem é pulada
 * (modo aberto, só recomendado para avaliação local) - ver aviso no README.
 */
module.exports = function requireApiKey(req, res, next) {
  const chaveEsperada = config.internalApiKey;
  if (!chaveEsperada) return next();

  const chaveRecebida = req.header('x-api-key') || '';
  const bufEsperada = Buffer.from(chaveEsperada);
  const bufRecebida = Buffer.from(chaveRecebida);

  const valida =
    bufEsperada.length === bufRecebida.length &&
    crypto.timingSafeEqual(bufEsperada, bufRecebida);

  if (!valida) {
    return res.status(401).json({ success: false, error: 'Chave de API ausente ou inválida (header x-api-key)' });
  }
  next();
};
