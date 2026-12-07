# Contribuindo

Esse projeto é novo e qualquer ajuda é bem-vinda — código, documentação,
exemplos de NCM/classificação fiscal, tradução, ou só relatar que algo não
funcionou do seu lado.

## Como contribuir

1. Abra uma [issue](../../issues) descrevendo o bug ou a ideia antes de
   começar a codar, pra alinharmos o escopo.
2. Dê fork no repositório e crie uma branch a partir de `main`
   (`git checkout -b minha-mudanca`).
3. Rode `npm install` e confirme que o servidor sobe (`npm start`) antes de
   abrir o PR.
4. Abra o Pull Request descrevendo o que mudou e por quê. PRs pequenos e
   focados são revisados mais rápido.

## Onde ajudar primeiro

- **Autenticação da tela web**: hoje só a API tem chave opcional
  (`x-api-key`); a tela em si não tem login. Um fluxo simples de
  autenticação para a tela seria muito útil (ver aviso no README).
- **Testes automatizados**: o projeto ainda não tem testes.
- **Mais exemplos de NCM** em `templates/ficha-tecnica-lote-modelo.csv`.
- **Suporte a outros formatos de planilha** na importação de códigos.
- Ver também as [issues abertas](../../issues).

## Código de conduta

Seja respeitoso. Veja [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
