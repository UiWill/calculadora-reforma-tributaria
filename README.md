# Calculadora da Reforma Tributária (CBS / IBS / IS)

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![CI](https://github.com/UiWill/calculadora-reforma-tributaria/actions/workflows/ci.yml/badge.svg)](.github/workflows/ci.yml)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

Servidor e tela de consulta simples sobre a calculadora oficial da Reforma
Tributária (Lei Complementar 214/2025), publicada pela própria Receita
Federal em código aberto.

Em novembro de 2026 a Receita Federal publicou no GitHub, pela primeira vez,
o código-fonte dos novos tributos — CBS, IBS e Imposto Seletivo. É o mesmo
motor de cálculo que a Receita usa internamente, liberado para qualquer
empresa rodar por conta própria, de graça. O problema é que esse código vem
como três APIs Java/Spring cruas, sem interface, pensadas para integração
entre sistemas — não para uma pessoa consultar um NCM e entender a resposta.

Este projeto resolve essa lacuna: empacota os três serviços da Receita em
containers Docker e oferece, por cima, uma tela única onde dá para:

- **Calcular tributos** de um ou vários códigos NCM de uma vez (digite,
  cole vários separados por vírgula/linha, ou importe uma planilha
  CSV/Excel) — com quebra automática de código a cada 8 dígitos digitados.
- **Consultar a classificação fiscal** de um código em linguagem simples
  (ex.: "Tem Imposto Seletivo? Não"), sem precisar interpretar o JSON técnico
  — que continua disponível para quem quiser ver a resposta crua.

## De onde vem o código

Tudo vem do perfil oficial da Receita Federal no GitHub
([github.com/ReceitaFederal](https://github.com/ReceitaFederal)), licença
MIT:

| Repositório | O que faz |
|---|---|
| `calculadora-rtc-regime-regular` | Motor de cálculo do regime geral (CBS/IBS/IS), classificação fiscal, pedágio, base de cálculo unificada |
| `calculadora-rtc-simples-nacional` | Cálculo para empresas do Simples Nacional |
| `calculadora-rtc-gerador-danfse` | Geração de DANFSe a partir de XML de NFS-e |

Este repositório **não** vendora o código Java deles — ele faz o build via
Docker a partir dos repositórios oficiais (veja `docker/docker-compose.yml`)
e expõe tudo atrás de um único proxy Node/Express com a tela de consulta.

## Como rodar

```bash
npm install

# Clone os 3 repositórios oficiais da Receita Federal nas pastas
# ../upstream-regime-regular, ../upstream-simples-nacional e
# ../upstream-gerador-danfse (ver docker/docker-compose.yml para os paths
# exatos), depois:
docker compose -f docker/docker-compose.yml up -d --build

cp config/config.example.js config/config.js
npm start
```

A tela fica disponível em `http://localhost:5003`.

## Avisos importantes

- **Sem autenticação por padrão.** As rotas `/api/receita/*` e
  `/api/receita-status` ficam abertas enquanto `internalApiKey` não for
  definida em `config/config.js` (ver `config/config.example.js`). Definindo
  essa chave, toda chamada a essas rotas passa a exigir o header
  `x-api-key` (checagem em `middleware/requireApiKey.js`). Isso protege
  consumo via API/servidor-a-servidor — **a tela web embutida não envia essa
  chave** (expor uma chave fixa no JavaScript do navegador não protege nada).
  Se quiser proteger também a tela, coloque-a atrás do seu próprio login ou
  autenticação básica no proxy reverso (nginx/Caddy) em vez de embutir a
  chave no front-end.
- O CORS vem aberto (`cors()` sem restrição) — restrinja às origens que você
  controla se for expor isto fora de uma rede confiável/interna.
- Os valores de operação, estado, município e data usados nos exemplos da
  tela de "Cálculo de tributos" estão fixos (não editáveis na UI) só para
  simplificar a consulta de classificação fiscal por NCM — ajuste
  `public/app.js` se precisar de um fluxo diferente.

## Contribuindo

PRs e issues são bem-vindos — veja [CONTRIBUTING.md](CONTRIBUTING.md) para
ideias de onde ajudar primeiro.

## Licença

MIT — veja [LICENSE](LICENSE). O código das calculadoras em si pertence aos
respectivos repositórios da Receita Federal, também sob MIT.

---

Criado originalmente por [William Martins (UiWill)](https://github.com/UiWill).
