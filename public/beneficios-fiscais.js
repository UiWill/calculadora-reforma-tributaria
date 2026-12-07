/* Sugestão automática de CCLASSTRIB a partir do NCM, usando os Anexos da
   LC 214/2025 que listam os códigos explicitamente (os únicos onde dá pra
   automatizar com segurança, porque vêm do próprio texto da lei, não de
   adivinhação). Fonte: LC 214/2025, texto consolidado (Câmara dos Deputados,
   CEDI, "norma atualizada"), conferido letra por letra contra a publicação
   original do DOU de 16/01/2025 — sem alterações posteriores até 21/11/2026
   em nenhum dos Anexos abaixo (LC 227/2026 e LC 235/2026 tocam em outras
   partes da lei, não nestes Anexos).

   Isso é só uma SUGESTÃO pra preencher o formulário mais rápido — nunca
   substitui a conferência de quem está classificando a operação, porque o
   texto da lei também exige o USO declarado do produto (destinado à
   alimentação humana, à ração animal, ao uso agropecuário etc.), não só o
   código bater. A ORDEM dos Anexos abaixo importa: vários Anexos têm
   "ressalvados os produtos do Anexo X" entre si (ex: o Anexo VII de
   alimentos reserva pro Anexo I tudo que já está lá), então os Anexos mais
   específicos vêm primeiro na lista e são conferidos antes dos mais largos.

   Cobertura hoje: Anexo I (Cesta Básica), Anexo XV (hortícolas/frutas/ovos),
   Anexo VII (alimentos de consumo humano), Anexo IX (insumos agropecuários e
   aquícolas — só os itens por NCM; os itens de SERVIÇO desse Anexo usam
   código NBS, não têm como entrar aqui), Anexo VIII (higiene pessoal e
   limpeza) e Anexo IV (dispositivos médicos — venda em geral; quando o
   comprador é órgão público ou entidade de saúde imune/CEBAS ligada ao SUS, a
   alíquota vira zero (200005) em vez de redução de 60% (200030), e isso o
   sistema não sabe decidir sozinho).

   NÃO dá pra automatizar medicamentos: o Anexo XIV (que listava
   medicamentos por NCM) foi REVOGADO pela LC 227/2026 — hoje a classificação
   de medicamento depende do registro na Anvisa por categoria de doença
   (raras, negligenciadas, oncologia, diabetes, HIV/IST, cardiovasculares,
   Farmácia Popular) ou do comprador (órgão público, entidade imune/CEBAS),
   mais uma "lista periódica" publicada a cada 120 dias por ato conjunto do
   Ministério da Fazenda/CGIBS/Saúde — nenhuma dessas informações vem do NCM,
   então não tem tabela possível aqui pra isso. Também não cobre monofásico
   de combustíveis/cigarros nem o Anexo XII (outra lista de dispositivos
   médicos, distinta do Anexo IV) — ainda não mapeados. */

const ANEXO_I_CESTA_BASICA = {
  cClassTrib: '200003',
  cst: '200',
  fundamento: 'LC 214/2025, Art. 125 e Anexo I — Cesta Básica Nacional de Alimentos (alíquota zero)',
  itens: [
    { item: 1, descricao: 'Arroz', codigos: ['1006.20', '1006.30', '1006.40.00'] },
    { item: 2, descricao: 'Leite (consumo direto)', codigos: ['0401.10.10', '0401.10.90', '0401.20.10', '0401.20.90', '0401.40.10', '0401.50.10'] },
    { item: 3, descricao: 'Leite em pó', codigos: ['0402.10.10', '0402.10.90', '0402.21.10', '0402.21.20', '0402.29.10', '0402.29.20'] },
    { item: 4, descricao: 'Fórmulas infantis', codigos: ['1901.10.10', '1901.10.90', '2106.90.90'] },
    { item: 5, descricao: 'Manteiga', codigos: ['0405.10.00'] },
    { item: 6, descricao: 'Margarina', codigos: ['1517.10.00'] },
    { item: 7, descricao: 'Feijões', codigos: ['0713.33.19', '0713.33.29', '0713.33.99', '0713.35.90'] },
    { item: 8, descricao: 'Café', codigos: ['09.01', '2101.1'] },
    { item: 9, descricao: 'Óleo de babaçu (alimentar)', codigos: ['1513.21.20'] },
    { item: 10, descricao: 'Farinha de mandioca e tapioca', codigos: ['1106.20.00', '1903.00.00'] },
    { item: 11, descricao: 'Farinha, grumos e sêmolas de milho', codigos: ['1102.20.00', '1103.13.00'] },
    { item: 12, descricao: 'Grãos de milho', codigos: ['1104.19.00', '1104.23.00'] },
    { item: 13, descricao: 'Farinha de trigo', codigos: ['1101.00.10'] },
    { item: 14, descricao: 'Açúcar', codigos: ['1701.14.00', '1701.99.00'] },
    { item: 15, descricao: 'Massas alimentícias', codigos: ['1902.1'] },
    { item: 16, descricao: 'Pão francês e pré-mistura/massa', codigos: ['1905.90.90', '1901.20.10', '1901.20.90'] },
    { item: 17, descricao: 'Grãos de aveia', codigos: ['1104.12.00', '1104.22.00'] },
    { item: 18, descricao: 'Farinha de aveia', codigos: ['1102.90.00'] },
    {
      item: 19,
      descricao: 'Carnes bovina, suína, ovina, caprina e de aves',
      codigos: [
        '02.01', '02.02', '0206.10.00', '0206.2', '0210.20.00',
        '02.03', '0206.30.00', '0206.4', '0209.10', '0210.1',
        '02.04', '0210.99.20', '0210.99.90', '0206.80.00', '0206.90.00',
        '02.07', '0209.90.00', '0210.99.1',
      ],
      excecoes: ['0207.43.00', '0207.53.00'],
    },
    {
      item: 20,
      descricao: 'Peixes e carnes de peixes (exceto salmonídeos, atuns, bacalhau etc.)',
      codigos: ['03.02', '03.03', '03.04'],
      excecoes: [
        '0302.1', '0302.3', '0302.51.00', '0302.52.00', '0302.53.00', '0302.9',
        '0303.1', '0303.4', '0303.63.00', '0303.64.00', '0303.65.00', '0303.9',
        '0304.4', '0304.5', '0304.7', '0304.8', '0304.9',
      ],
    },
    { item: 21, descricao: 'Queijos (mozarela, minas, prato, coalho, ricota, requeijão, provolone, parmesão, fresco, do reino)', codigos: ['0406.10.10', '0406.10.90', '0406.20.00', '0406.90.10', '0406.90.20', '0406.90.30'] },
    { item: 22, descricao: 'Sal (iodado, para consumo humano)', codigos: ['2501.00.20', '2501.00.90'] },
    { item: 23, descricao: 'Mate', codigos: ['09.03'] },
    { item: 24, descricao: 'Farinha de baixo teor de proteína (aminoacidopatias)', codigos: ['1901.90.90'] },
    { item: 25, descricao: 'Massas de baixo teor de proteína (aminoacidopatias)', codigos: ['1902.19.00'] },
    { item: 26, descricao: 'Fórmulas Dietoterápicas para Erros Inatos do Metabolismo', codigos: ['2106.90.90'] },
  ],
};

const ANEXO_XV_HORTICOLAS_FRUTAS_OVOS = {
  cClassTrib: '200014',
  cst: '200',
  fundamento: 'LC 214/2025, Anexo XV — Produtos hortícolas, frutas e ovos (redução de 100% / alíquota zero)',
  itens: [
    { item: 1, descricao: 'Ovos', codigos: ['0407.2'] },
    {
      item: 2,
      descricao: 'Produtos hortícolas',
      codigos: ['07.01', '0702.00.00', '07.03', '07.04', '07.05', '07.06', '0707.00.00', '07.08', '07.09', '07.10'],
      excecoes: ['0709.5', '0710.80.00'],
    },
    { item: 3, descricao: 'Frutas frescas, refrigeradas ou congeladas sem açúcar', codigos: ['08.03', '08.04', '08.05', '08.06', '08.07', '08.08', '08.09', '08.10', '08.11'] },
    { item: 4, descricao: 'Plantas e produtos de floricultura (Capítulo 6)', codigos: ['06'] },
    { item: 5, descricao: 'Raízes e tubérculos', codigos: ['07.14'] },
    { item: 6, descricao: 'Cocos', codigos: ['0801.1'] },
  ],
};

const ANEXO_VII_ALIMENTOS_CONSUMO_HUMANO = {
  cClassTrib: '200034',
  cst: '200',
  fundamento: 'LC 214/2025, Anexo VII — Alimentos destinados ao consumo humano (redução de 60%)',
  itens: [
    {
      item: 1,
      descricao: 'Crustáceos (exceto lagosta/lagostim) e moluscos',
      codigos: ['0306.1', '0306.3', '0307.31.00', '0307.32.00', '0307.42.00', '0307.43', '0307.51.00', '0307.52.00', '0307.91.00', '0307.92.00'],
      excecoes: ['0306.11', '0306.15.00', '0306.31.00', '0306.34.00', '0306.39.10'],
    },
    { item: 2, descricao: 'Leite fermentado, bebidas e compostos lácteos', codigos: ['0403.20.00', '0403.90.00', '2202.99.00'] },
    { item: 3, descricao: 'Mel natural', codigos: ['0409.00.00'] },
    { item: 4, descricao: 'Farinha (ressalvado o que já está no Anexo I)', codigos: ['1101.00', '11.02', '11.05', '11.06', '12.08'] },
    { item: 5, descricao: 'Grumos e sêmolas de cereais (ressalvado o Anexo I)', codigos: ['1103.11.00', '1103.19.00'] },
    { item: 6, descricao: 'Grãos de cereais (ressalvado o Anexo I)', codigos: ['1104.1', '1104.2'] },
    { item: 7, descricao: 'Amido de milho', codigos: ['1108.12.00'] },
    { item: 8, descricao: 'Óleos de soja, milho, canola e demais óleos vegetais (alimentares)', codigos: ['1507.90', '15.08', '15.11', '15.12', '15.13', '15.14', '15.15'] },
    { item: 9, descricao: 'Massas alimentícias', codigos: ['1902.20.00', '1902.30.00'] },
    { item: 10, descricao: 'Sucos naturais sem açúcar', codigos: ['20.09'] },
    { item: 11, descricao: 'Polpas de frutas/hortícolas sem açúcar', codigos: ['20.08'] },
    { item: 12, descricao: 'Pão de forma', codigos: ['1905.90.10'] },
    { item: 13, descricao: 'Extrato de tomate', codigos: ['2002.90.00'] },
    {
      item: 14,
      descricao: 'Frutas, hortícolas e demais vegetais sem açúcar (Capítulos 7 e 8; exceto casca rija não regional, ver observação)',
      codigos: ['07', '08'],
      excecoes: ['07.11', '08.12', '0814.00.00'],
    },
    { item: 15, descricao: 'Cereais (Cap. 10) e sementes/frutos oleaginosos (Cap. 12), ressalvado o Anexo I', codigos: ['10', '12'] },
    { item: 16, descricao: 'Produtos hortícolas pré-cozidos ou cozidos em água/vapor, sem sal', codigos: ['20.04', '20.05', '2002.10.00'] },
    { item: 17, descricao: 'Fruta de casca rija regional, amendoins etc., só torrados/cozidos', codigos: ['2008.1'] },
  ],
  observacao: 'O item 14 exclui "frutas de casca rija não regionais", uma distinção que não dá pra verificar só pelo código NCM — confira manualmente se for o caso.',
};

const ANEXO_IX_INSUMOS_AGROPECUARIOS = {
  cClassTrib: '200038',
  cst: '200',
  fundamento: 'LC 214/2025, Anexo IX — Insumos agropecuários e aquícolas (redução de 60%)',
  itens: [
    { item: 1, descricao: 'Biofertilizantes', codigos: ['3101.00.00'] },
    { item: 2, descricao: 'Fertilizantes (adubos)', codigos: ['3824.99.77', '3824.99.79', '3824.99.89'] },
    { item: 3, descricao: 'Corretivos de solo, remineralizadores e substratos (Cap. 25)', codigos: ['25'] },
    { item: 4, descricao: 'Inoculantes, meios de cultura e microrganismos p/ uso agrícola', codigos: ['3002.49', '3002.90.00', '3821.00.00', '38.24'] },
    { item: 5, descricao: 'Bioestimulantes e bioinsumos para controle fitossanitário', codigos: ['3807.00.00', '12.11', '38.08'] },
    { item: 6, descricao: 'Defensivos agropecuários (inseticidas, fungicidas, herbicidas etc.)', codigos: ['38.08', '3824.99.89'] },
    {
      item: 7,
      descricao: 'Matérias-primas p/ fabricação de biofertilizantes/corretivos de solo/bioestimulantes',
      codigos: ['05.06', '1201.10.00', '1213.00.00', '1301.90.90', '1302.19.9', '1401.90.00', '1404.90.90', '2102.20.00', '23.02', '23.03', '2304.00', '2305.00.00', '23.06', '2308.00.00', '2703.00.00', '2839.90.10', '2839.90.50', '2922.4', '2930.40', '33.01', '3802.90.40', '3804.00', '3824.99.71', '4401.39.00', '4401.4', '4402.90.00', '4701.00.00', '5305.00.90', '6806.20.00'],
    },
    {
      item: 8,
      descricao: 'Ácidos e insumos químicos p/ fabricação de fertilizantes',
      codigos: ['2503.00.10', '2503.00.90', '2510.10.10', '2510.10.90', '2510.20.10', '2510.20.90', '2802.00.00', '2806.10.20', '2807.00.10', '2808.00.10', '2809.20.11', '2809.20.19', '2811.19.20', '2815.11.00', '2815.12.00', '2836.20.10', '2836.20.90', '2915.21.00'],
    },
    { item: 9, descricao: 'Enzimas p/ decomposição de matéria orgânica', codigos: ['3507.90.4'] },
    { item: 11, descricao: 'Mudas de plantas e materiais propagativos (inclusive nativos florestais)', codigos: ['06.01', '06.02'] },
    { item: 12, descricao: 'Vacinas, soros e medicamentos de uso veterinário (exceto animais domésticos)', codigos: ['3002.12', '3002.15', '3002.42', '3002.90.00', '30.04'] },
    { item: 13, descricao: 'Aves de um dia (exceto ornamentais)', codigos: ['0105.1'] },
    { item: 14, descricao: 'Embriões e sêmen, congelado ou resfriado', codigos: ['0511.10.00', '0511.9'] },
    { item: 15, descricao: 'Reprodutores de raça pura', codigos: ['01.02', '01.03', '01.04'] },
    { item: 16, descricao: 'Ovos fertilizados', codigos: ['0407.1'] },
    { item: 17, descricao: 'Girinos e alevinos', codigos: ['0106.90.00'] },
    { item: 18, descricao: 'Rações para animais (exceto domésticos)', codigos: ['2309.90'] },
    { item: 20, descricao: 'Farelos e tortas p/ ração animal (exceto domésticos)', codigos: ['23.01', '23.02', '23.03', '2304.00', '2305.00.00', '23.06', '2308.00.00'] },
    {
      item: 21,
      descricao: 'Insumos p/ fabricação de ração animal (exceto domésticos)',
      codigos: ['02.10', '03.09', '0712.90.10', '25.01', '2521.00.00', '2930.40'],
    },
    { item: 35, descricao: 'Vinhaça', codigos: ['2303.30.00', '2303.20.00'] },
  ],
  observacao: 'Alguns itens deste Anexo excluem "animais domésticos" (de estimação) — uso que não dá pra verificar só pelo NCM. Este Anexo também tem uma variante por diferimento de alíquota (cClassTrib 515001) em vez de venda normal (200038), dependendo da operação — confirme qual se aplica. Itens de SERVIÇO (NBS) deste Anexo não entram nesta sugestão, que é só por NCM. Faltam itens 10, 19 (muito amplos — capítulos inteiros que colidem com os Anexos de alimentos) e 34 (sem código localizado na lei) — deixados de fora de propósito.',
};

const ANEXO_VIII_HIGIENE_LIMPEZA = {
  cClassTrib: '200035',
  cst: '200',
  fundamento: 'LC 214/2025, Anexo VIII — Produtos de higiene pessoal e limpeza (redução de 60%)',
  itens: [
    { item: 1, descricao: 'Sabões de toucador', codigos: ['3401.11.90'] },
    { item: 2, descricao: 'Dentifrícios', codigos: ['3306.10.00'] },
    { item: 3, descricao: 'Escovas de dentes', codigos: ['9603.21.00'] },
    { item: 4, descricao: 'Papel higiênico', codigos: ['4818.10.00'] },
    { item: 5, descricao: 'Água sanitária', codigos: ['3808.94.19'] },
    { item: 6, descricao: 'Sabões em barra', codigos: ['3401.19.00'] },
    { item: 7, descricao: 'Fraldas e artigos higiênicos semelhantes', codigos: ['9619.00.00'] },
  ],
};

const ANEXO_IV_DISPOSITIVOS_MEDICOS = {
  cClassTrib: '200030',
  cst: '200',
  fundamento: 'LC 214/2025, Anexo IV — Dispositivos médicos, venda em geral (redução de 60%)',
  itens: [
    { item: 1, descricao: 'Bolsa para drenagem', codigos: ['3926.90.30'] },
    { item: 2, descricao: 'Sistema para drenagem com conjunto intermediário p/ medição contínua da diurese', codigos: ['9018.90.99'] },
    { item: 3, descricao: 'Chapas e filmes para raios-X, sensibilizados em uma face', codigos: ['3701.10.10'] },
    { item: 4, descricao: 'Cimentos para reconstituição óssea', codigos: ['3006.40.20'] },
    { item: 5, descricao: 'Substitutos de enxerto ósseo', codigos: ['3004.90.99'] },
    { item: 6, descricao: 'Coletor para unidade de drenagem externa', codigos: ['3926.90.40'] },
    { item: 7, descricao: 'Conector completo com tampa', codigos: ['3917.40'] },
    { item: 8, descricao: 'Conector em Y', codigos: ['3917.40'] },
    { item: 9, descricao: 'Conjuntos de troca e concentrados polieletrolíticos para diálise', codigos: ['3004.90.99'] },
    { item: 10, descricao: 'Conjunto para autotransfusão', codigos: ['9018.90.10'] },
    { item: 11, descricao: 'Conjunto para hidrocefalia de baixo perfil', codigos: ['9021.90.19'] },
    { item: 12, descricao: 'Conjunto para hidrocefalia standard', codigos: ['9021.90.19', '9021.90.80'] },
    { item: 13, descricao: 'Eletrodo endocárdico definitivo', codigos: ['9021.90.91'] },
    { item: 14, descricao: 'Eletrodo epicárdico definitivo', codigos: ['9021.90.91'] },
    { item: 15, descricao: 'Eletrodo para marcapasso temporário endocárdico', codigos: ['9021.90.91'] },
    { item: 16, descricao: 'Eletrodo para marcapasso temporário epicárdico', codigos: ['9021.90.91'] },
    { item: 17, descricao: 'Espaçador de tendão', codigos: ['9021.90.19'] },
    { item: 18, descricao: 'Filmes especiais para raios-X sensibilizados em ambas as faces', codigos: ['3702.10.20'] },
    { item: 19, descricao: 'Filmes especiais para raios-X sensibilizados em uma face', codigos: ['3702.10.10'] },
    { item: 20, descricao: 'Filtro de linha arterial e venoso', codigos: ['8421.29.90'] },
    { item: 21, descricao: 'Filtro de sangue arterial e venoso para recirculação', codigos: ['8421.29.90'] },
    { item: 22, descricao: 'Filtro para cardioplegia', codigos: ['8421.29.90'] },
    { item: 23, descricao: 'Categutes, materiais p/ sutura cirúrgica, hemostáticos e barreiras antiaderentes esterilizados', codigos: ['3006.10'] },
    { item: 24, descricao: 'Hemoconcentrador para circulação extracorpórea', codigos: ['9018.90.40'] },
    { item: 25, descricao: 'Hemodialisador capilar', codigos: ['8421.29.11'] },
    { item: 26, descricao: 'Marcapasso cardíaco câmara dupla', codigos: ['9021.50.00'] },
    { item: 27, descricao: 'Marcapasso cardíaco multiprogramável com telemetria', codigos: ['9021.50.00'] },
    { item: 28, descricao: 'Outras chapas e filmes para raios-X', codigos: ['3701.10.29'] },
    { item: 29, descricao: 'Oxigenador de bolha com tubos para circulação extracorpórea', codigos: ['9018.90.99'] },
    { item: 30, descricao: 'Oxigenador de membrana com tubos para circulação extracorpórea', codigos: ['9018.90.99'] },
    { item: 31, descricao: 'Reservatório de cardiotomia', codigos: ['9018.90.99'] },
    { item: 32, descricao: 'Reservatório para cardioplegia com tubo sem filtro', codigos: ['9018.90.99'] },
    { item: 33, descricao: 'Rins artificiais', codigos: ['9018.90.40'] },
    { item: 34, descricao: 'Shunt lombo-peritonal', codigos: ['9021.90.19'] },
    { item: 35, descricao: 'Substituto temporário de pele (biológica/sintética)', codigos: ['3005.90.90'] },
    { item: 36, descricao: 'Tela inorgânica', codigos: ['3006.10.90'] },
    { item: 37, descricao: 'Válvula para hidrocefalia', codigos: ['9021.90.19', '9021.90.89'] },
    { item: 38, descricao: 'Válvula para tratamento de ascite', codigos: ['9021.90.19'] },
    { item: 39, descricao: 'Fonte de irídio 192', codigos: ['2844.43.90'] },
    { item: 40, descricao: 'Stent vascular', codigos: ['9021.90.12'] },
    { item: 41, descricao: 'Reprocessador de filtros utilizados em hemodiálise', codigos: ['8479.89.99'] },
    { item: 42, descricao: 'Implantes osseointegráveis (parafusos e componentes p/ prótese dentária)', codigos: ['9021.29.00', '9021.10.10', '9021.10.20'] },
    { item: 43, descricao: 'Cardiodesfibrilador implantável', codigos: ['9021.90.11'] },
    { item: 44, descricao: 'Espiral para embolização', codigos: ['9021.90.12'] },
    { item: 45, descricao: 'Imunoglobulina anti-Rh', codigos: ['3002.12.21'] },
    { item: 46, descricao: 'Outras imunoglobulinas séricas', codigos: ['3002.12.22'] },
    { item: 47, descricao: 'Concentrado de fator VIII', codigos: ['3002.12.23'] },
    { item: 48, descricao: 'Outras frações do sangue (exceto medicamentos, imunoglobulinas, fator VIII e soroalbumina em gel)', codigos: ['3002.12.21', '3002.12.29'] },
    { item: 49, descricao: 'Reagentes de diagnóstico/laboratório e materiais de referência certificados', codigos: ['3822.1'] },
    { item: 50, descricao: 'Reagentes de diagnóstico à base de somatoliberina', codigos: ['3006.30.21'] },
    { item: 51, descricao: 'Produtos para obturação dentária (exceto cimentos)', codigos: ['3006.40.12'] },
    { item: 52, descricao: 'Géis lubrificantes/condutores para uso médico', codigos: ['3006.70.00'] },
    { item: 53, descricao: 'Bolsas para colostomia, ileostomia e urostomia', codigos: ['3006.91.10'] },
    { item: 54, descricao: 'Equipamentos para ostomia (exceto as bolsas)', codigos: ['3006.91.90'] },
    { item: 55, descricao: 'Bolsas para uso em medicina (hemodiálise e semelhantes)', codigos: ['3926.90.30'] },
    { item: 56, descricao: 'Artigos exclusivamente de laboratório de análises clínicas', codigos: ['3926.90.40'] },
    { item: 57, descricao: 'Acessórios de plástico para linhas de sangue (hemodiálise)', codigos: ['3926.90.50'] },
    { item: 58, descricao: 'Luvas cirúrgicas e de procedimento', codigos: ['4015.1'] },
    { item: 59, descricao: 'Seringas, mesmo com agulhas', codigos: ['9018.31'] },
    { item: 60, descricao: 'Agulhas tubulares de metal e para suturas', codigos: ['9018.32'] },
    { item: 61, descricao: 'Agulhas (exceto metal e sutura)', codigos: ['9018.39.10'] },
    { item: 62, descricao: 'Sondas, cateteres e cânulas', codigos: ['9018.39.2'] },
    { item: 63, descricao: 'Lancetas para vacinação e cautérios', codigos: ['9018.39.30'] },
    { item: 64, descricao: 'Instrumentos semelhantes a seringas/agulhas/cateteres/cânulas', codigos: ['9018.39.9'] },
    { item: 65, descricao: 'Brocas para odontologia', codigos: ['9018.49.1'] },
    { item: 66, descricao: 'Limas (odontológicas)', codigos: ['9018.49.20'] },
    { item: 67, descricao: 'Grampos e clipes, aplicadores e extratores', codigos: ['9018.90.95'] },
    { item: 68, descricao: 'Outros instrumentos p/ medicina, cirurgia e odontologia', codigos: ['9018.39.99', '9018.90.99'] },
    { item: 69, descricao: 'Mesas de operação/exames e camas hospitalares', codigos: ['9402.90'] },
    { item: 70, descricao: 'Fotocoagulador a laser', codigos: ['9018.20.10'] },
    { item: 71, descricao: 'Bisturi elétrico', codigos: ['9018.90.21'] },
    { item: 72, descricao: 'Aparelho de anestesia com monitor multiparâmetros', codigos: ['9018.90.99'] },
    { item: 73, descricao: 'Autoclave', codigos: ['8419.81.10'] },
    { item: 74, descricao: 'Retinógrafo', codigos: ['9018.50.90'] },
    { item: 75, descricao: 'Meios de cultura', codigos: ['3821.00.00'] },
    { item: 76, descricao: 'Termocicladores (diagnóstico/pesquisa)', codigos: ['8419.89.99'] },
    { item: 77, descricao: 'Partes e peças de termocicladores', codigos: ['8419.90.40'] },
    { item: 78, descricao: 'Pipetadores laboratoriais (diagnóstico/pesquisa)', codigos: ['8479.89.12'] },
    { item: 79, descricao: 'Cromatógrafo de fase líquida', codigos: ['9027.20.12'] },
    { item: 80, descricao: 'Sequenciadores automáticos de ADN (eletroforese capilar)', codigos: ['9027.20.21'] },
    { item: 81, descricao: 'Aparelhos de eletroforese (diagnóstico/pesquisa)', codigos: ['9027.20.29'] },
    { item: 82, descricao: 'Analisadores por espectrofotometria (diagnóstico/pesquisa)', codigos: ['9027.30'] },
    { item: 83, descricao: 'Analisadores por fotometria (diagnóstico/pesquisa)', codigos: ['9027.50.20'] },
    { item: 84, descricao: 'Citômetro de fluxo', codigos: ['9027.50.50'] },
    { item: 85, descricao: 'Analisadores por radiações ópticas (diagnóstico/pesquisa)', codigos: ['9027.50.90'] },
    { item: 86, descricao: 'Outros analisadores para diagnóstico e pesquisa científica', codigos: ['9027.89.99'] },
    { item: 87, descricao: 'Espectrômetro de massa', codigos: ['9027.81.00'] },
    { item: 89, descricao: 'Micrótomo', codigos: ['9027.90.10'] },
    { item: 90, descricao: 'Partes e peças de equipamentos analisadores laboratoriais', codigos: ['9027.90.9'] },
    { item: 91, descricao: 'Preservativo', codigos: ['4014.10.00'] },
    { item: 92, descricao: 'Dispositivo intrauterino (DIU)', codigos: ['9018.90.99'] },
    { item: 93, descricao: 'Substância para conservação de órgãos e tecidos', codigos: ['3824.99.89'] },
    { item: 94, descricao: 'Introdutor de punção para implante de eletrodo endocárdico', codigos: ['9021.90.91'] },
    { item: 95, descricao: 'Enxerto tubular de PTFE', codigos: ['9021.90.99'] },
    { item: 96, descricao: 'Enxerto arterial e venoso tubular inorgânico', codigos: ['9021.90.99'] },
    { item: 97, descricao: 'Botão para crânio', codigos: ['9021.90.99'] },
    { item: 98, descricao: 'Guia metálico p/ introdução de cateter duplo lumen', codigos: ['9018.39.29'] },
    { item: 99, descricao: 'Dilatador para implante de cateter duplo lumen', codigos: ['9018.39.29'] },
    { item: 100, descricao: 'Guia de troca para angioplastia', codigos: ['9018.39.29'] },
    { item: 101, descricao: 'Introdutor para cateter com e sem válvula', codigos: ['9018.39.29'] },
    { item: 102, descricao: 'Kit cânula', codigos: ['9018.39.99', '9018.39.91'] },
    { item: 103, descricao: 'Dreno para sucção', codigos: ['9018.39.29'] },
    { item: 104, descricao: 'Sistema de drenagem mediastinal', codigos: ['9018.39.29'] },
    { item: 105, descricao: 'Conjunto descartável de balão intra-aórtico', codigos: ['9018.90.99'] },
  ],
  observacao: 'Quando o comprador é órgão da administração pública ou entidade de saúde imune/CEBAS ligada ao SUS, a alíquota é zero (cClassTrib 200005) em vez de redução de 60% (200030) — confira quem está comprando antes de usar a sugestão. Existe também o Anexo XII, uma lista DIFERENTE de dispositivos médicos, ainda não mapeada aqui.',
};

// Array pra permitir acrescentar outros Anexos (medicamentos, dispositivos
// médicos, insumos agropecuários etc.) no futuro, sem mudar quem usa isso.
// A ORDEM importa: Anexos mais específicos primeiro, os que "ressalvam" os
// outros (ex: Anexo VII reserva pro Anexo I) vêm depois.
const BENEFICIOS_FISCAIS_NCM = [
  ANEXO_I_CESTA_BASICA,
  ANEXO_XV_HORTICOLAS_FRUTAS_OVOS,
  ANEXO_VII_ALIMENTOS_CONSUMO_HUMANO,
  ANEXO_IX_INSUMOS_AGROPECUARIOS,
  ANEXO_VIII_HIGIENE_LIMPEZA,
  ANEXO_IV_DISPOSITIVOS_MEDICOS,
];

function normalizarCodigoNcm(codigo) {
  return String(codigo || '').replace(/\D/g, '');
}

/* Devolve a sugestão de classificação pro NCM informado, ou null se esse NCM
   não cair em nenhum Anexo já mapeado aqui (nesse caso é 100% manual mesmo). */
/* Regra geral da reforma (LC 214/2025, art. 10): na ausência de qualquer
   benefício específico, a operação é tributada integralmente. Isso cobre
   automaticamente todo NCM que não cair em nenhum Anexo já mapeado acima —
   mas é a sugestão mais "fraca" das duas (não foi conferida item a item
   contra uma lista oficial, é só a regra padrão), por isso o aviso na tela é
   mais cauteloso pra esse caso. */
const CLASSIFICACAO_PADRAO = {
  cClassTrib: '000001',
  cst: '000',
  fundamento: 'LC 214/2025, regra geral (Art. 10) — Tributação integral (nenhum benefício específico encontrado nos Anexos já mapeados)',
  generico: true,
};

function sugerirClassificacaoPorNcm(ncmBruto) {
  const ncm = normalizarCodigoNcm(ncmBruto);
  if (ncm.length !== 8) return null;

  for (const anexo of BENEFICIOS_FISCAIS_NCM) {
    for (const item of anexo.itens) {
      const corresponde = item.codigos.some((c) => ncm.startsWith(normalizarCodigoNcm(c)));
      if (!corresponde) continue;
      const ehExcecao = (item.excecoes || []).some((c) => ncm.startsWith(normalizarCodigoNcm(c)));
      if (ehExcecao) continue;
      return {
        cClassTrib: anexo.cClassTrib,
        cst: anexo.cst,
        fundamento: anexo.fundamento,
        item: item.item,
        descricao: item.descricao,
        observacao: anexo.observacao || null,
      };
    }
  }
  return { ...CLASSIFICACAO_PADRAO, item: null, descricao: null };
}
