# Manual de construção de sites white label

Este manual explica como construir sites de serviço **white label**: um núcleo único (design, componentes, funcionalidades, acessibilidade, SEO) que vira um site personalizado para cada cliente, com a marca, as cores, a fonte, os textos, os contatos e as integrações dele.

O núcleo não tem nenhuma marca. Cada cliente recebe um site que parece feito só para ele, e cada melhoria no núcleo chega a todos os clientes.

O kit que acompanha este manual funciona sem WordPress: o montador gera HTML estático, e as páginas abrem em qualquer hospedagem.

---

## Sumário

1. Como usar o kit (começo rápido)
2. O modelo white label: quatro camadas
3. Briefing: o que pedir a cada cliente
4. Identidade do cliente: tema, fundo, fonte e logo
5. Configuração do cliente (`cliente.json`)
6. Seções disponíveis e ordem da página
7. Design system do núcleo
8. Funcionalidades
9. Formulário e leads
10. Idiomas
11. Acessibilidade (WCAG 2.2 AA)
12. Desempenho
13. SEO, GEO e AEO
14. Blog
15. Do kit para o projeto real (Astro, Next ou outro)
16. Organização com vários clientes
17. Redação
18. Testes
19. Checklist de entrega por cliente

---

## 1. Como usar o kit (começo rápido)

```text
kit-white-label/
  nucleo/                igual para todos os clientes (não leva marca)
    css/base.css         componentes e temas claro/escuro
    css/blog.css         blog
    js/site.js           menu, tema, formulário, pop-up do WhatsApp, eventos
    js/blog.js           barra de leitura, sumário, copiar link
    fonts/               fonte padrão (Plus Jakarta Sans, licença OFL)
  ferramentas/
    gerar-tema.mjs       cor da marca → tema.css com contraste conferido
    fundos.mjs           fundo (9 estilos, desenho único por cliente) e forma dos botões
    montar.mjs           cliente.json → site pronto do cliente
    icones.mjs           ícones de linha, de marca e bandeiras
    testes/testar.cjs    estouro lateral, erros de JS, acessibilidade e capturas
  clientes/
    _modelo/cliente.json configuração vazia, para copiar
    aurora-contabil/     exemplo (azul, tema claro)
    raiz-solar/          exemplo (verde, tema escuro)
    ambar-logistica/     exemplo (âmbar, cor clara com texto escuro)
  demos/                 cada cliente em arquivo único, para abrir no navegador
    galeria-de-fundos/   os 9 estilos de fundo, para mostrar ao cliente
  prints/                capturas geradas pelos testes e as galerias de fundo
  BRIEFING-DO-CLIENTE.md briefing para enviar a cada cliente
```

Os três exemplos são empresas fictícias. Servem para mostrar que o mesmo núcleo vira sites diferentes: cada um tem cor, fundo, brilho e forma de botão próprios (pontos e botões arredondados; círculos e botões em cápsula; diagonais e botões retos).

### Novo cliente em 5 passos

Antes: envie o `BRIEFING-DO-CLIENTE.md` e a galeria de fundos, e receba o pacote de marca (seção 3).

```bash
npm install
```

```bash
cp -r clientes/_modelo clientes/nome-do-cliente
```

Edite `clientes/nome-do-cliente/cliente.json` com o briefing (seções 3 e 5) e monte:

```bash
node ferramentas/montar.mjs clientes/nome-do-cliente/cliente.json
```

Teste:

```bash
node ferramentas/testes/testar.cjs demos/nome-do-cliente.html
```

O resultado fica em `clientes/nome-do-cliente/dist/` (`index.html`, fonte, `robots.txt`, `sitemap.xml` e `llms.txt`) e em `demos/nome-do-cliente.html` (arquivo único para mostrar ao cliente).

Só as cores, sem montar a página (o fundo e a forma dos botões são gerados pelo `montar.mjs`):

```bash
node ferramentas/gerar-tema.mjs --cor "#1D4ED8" --saida clientes/nome-do-cliente/tema.css
```

---

## 2. O modelo white label: quatro camadas

| Camada | O que é | Onde fica | Quem muda |
| --- | --- | --- | --- |
| **Núcleo** | componentes, temas claro e escuro, JavaScript, acessibilidade, SEO técnico, testes | `nucleo/` e `ferramentas/` | só a agência, com versão |
| **Tema** | cor da marca e cores derivadas, fonte, fundo (estilo, semente, brilho), forma dos botões, arredondamento, tema padrão | `clientes/<cliente>/tema.css` (gerado) e o SVG do fundo na página | gerado a partir do `cliente.json` |
| **Configuração** | nome, logo, contatos, WhatsApp, redes, menu, formulário, integrações, SEO | `clientes/<cliente>/cliente.json` | a agência, com o briefing |
| **Conteúdo** | textos das seções, perguntas frequentes, números, equipe, posts, imagens | `cliente.json` (ou o CMS, no projeto real) | a agência ou o cliente |

### Regras do white label

1. **O núcleo não conhece nenhum cliente.** Nenhuma cor, nome, texto ou endereço de cliente entra em `nucleo/`. Se um cliente precisa de algo novo, vira opção do núcleo, disponível para todos.
2. **O site do cliente não mostra a agência.** Sem "desenvolvido por", sem nome da agência no código, nos comentários, nos nomes de classe, nas chaves do navegador ou nos eventos de analytics. O kit usa o prefixo neutro `wl-` e eventos genéricos (`cta_click`, `whatsapp_click`, `form_submit`). Crédito no rodapé só se o contrato prever.
3. **Nada passa de um cliente para outro.** Textos, números, logos de clientes, depoimentos, fotos, matérias e dados estruturados são de cada cliente. Ao copiar um cliente como ponto de partida, comece sempre do `_modelo`, nunca de outro cliente.
4. **Contas no nome do cliente.** Domínio, hospedagem, e-mail de envio, Google Analytics, Tag Manager, Search Console, CRM e planilha de leads ficam na conta do cliente, com a agência como usuária convidada. Na saída do cliente, nada fica preso à agência.
5. **Contraste garantido por código.** A cor da marca nunca é usada direto como cor de texto. O gerador calcula as versões que passam no contraste (seção 4).
6. **Visual próprio para cada cliente.** Além da cor e da fonte, cada cliente tem fundo, brilho, forma dos botões e uma "semente" que desenha o fundo só para ele. Nenhum cliente sai com o mesmo desenho de outro, nem com o desenho padrão do núcleo. Antes de publicar, compare com os outros clientes (seção 4, "Fundo e forma").

---

## 3. Briefing: o que pedir a cada cliente

Envie ao cliente o arquivo **`BRIEFING-DO-CLIENTE.md`** (ou converta em formulário ou documento compartilhado), junto com:

1. uma **pasta compartilhada** no nome do projeto, com as subpastas `marca`, `fotos`, `conteudo` e `documentos`;
2. a imagem **`prints/01-galeria-de-fundos-claro.jpg`** (e a versão escura), para ele escolher o fundo;
3. o **prazo** para devolver o briefing e o nome de **um responsável** do lado dele.

O briefing tem 15 blocos: empresa e **segmento**, objetivo do site, **pacote de marca** (logo em vetor e versões, cores, fontes com licença, grafismos, favicon, fotos, vídeos, materiais), estilo visual (sites de referência, tema, forma dos botões, **fundo**), serviços e páginas, provas (números, clientes, depoimentos, certificações, imprensa), equipe, perguntas frequentes, contato, formulário e destino dos leads, idiomas, contas e acessos (sempre por convite, nunca por senha), site atual, jurídico e LGPD, prazos e aprovação.

### Do briefing para o `cliente.json`

| Resposta do briefing | Campo |
| --- | --- |
| Nome, razão social, CNPJ | `marca.nome`, `marca.razaoSocial`, `contato.cnpj` |
| Segmento | `marca.segmento` (sugere o fundo e orienta a linguagem) |
| O que a empresa faz, para quem, onde | `marca.descricao`, `site.areaAtendida` |
| Logo claro e escuro | `marca.logo`, `marca.logoEscuro` (ou `marca.logoTexto` enquanto não chega) |
| Cor principal | `tema.cor` |
| Fonte com licença para web | `tema.fonte`, `tema.fonteArquivo`, `tema.fontePesos` |
| Grafismo da marca ou estilo escolhido na galeria | `tema.fundo.estilo` (ou um SVG próprio, seção 4) |
| Tema claro ou escuro, botão de tema | `tema.padrao`, `tema.botaoTema` |
| Forma dos botões | `tema.forma` |
| WhatsApp, mensagem, telefone, e-mail, cidade, redes | `contato.*`, `whatsapp.*`, `redes.*` |
| Perguntas de qualificação e opções | `formulario.campos` |
| Destino dos leads (e-mail, CRM, planilha) | configuração da função que recebe o formulário (`formulario.acao`) |
| Serviços e páginas | `menu.servicos` e uma configuração por página |
| Termo que o cliente busca no Google | `seo.fraseChave`, H1, título e descrição |
| Entregas, passos, preço, provas, equipe, perguntas | `pagina.secoes` (`cartoes`, `passos`, `preco`, `prova`, `pessoas`, `faq`) |
| Política de privacidade | `site.privacidade` |

### Antes de começar a montar

- [ ] Logo em vetor recebido (ou combinado o logo em texto, por escrito)
- [ ] Cor principal confirmada em hexadecimal
- [ ] Segmento e estilo de fundo definidos
- [ ] Números e provas com fonte
- [ ] Acessos por convite pedidos

## 4. Identidade do cliente: tema, fundo, fonte e logo

### Tema a partir de uma cor

O cliente informa **uma cor**. O `gerar-tema.mjs` calcula o resto e confere o contraste da WCAG 2.2 AA:

| Variável | O que é | Como é calculada |
| --- | --- | --- |
| `--brand` | cor da marca | a cor informada |
| `--on-brand` | texto sobre a cor da marca (botões, topo, faixas) | branco ou quase preto, o que tiver 4,5:1 com a marca |
| `--brand-hover` | botão com o mouse em cima | 12% mais escura (ou mais clara, se o texto do botão for escuro), mantendo 4,5:1 |
| `--brand-strong` | degradês e faixas | 22% mais escura |
| `--brand-deep` | sombras e fundos escuros com a cor | 55% mais escura |
| `--brand-soft` | brilhos, bordas e detalhes | 30% mais clara |
| `--brand-alt` | 2ª cor de degradês com texto em cima | a versão clara mais próxima que ainda tem 4,5:1 com `--on-brand` |
| `--ink-brand-light` | marca usada como **texto** no tema claro (links, números, etiquetas) | escurecida até 4,5:1 sobre branco e sobre os tons claros da marca |
| `--ink-brand-dark` | marca usada como **texto** no tema escuro | clareada até 4,5:1 sobre todos os fundos escuros |
| `--hl-on-brand` | trecho destacado do título no topo claro | tom escuro ou claro da marca com 3:1 sobre a cor (título grande) |
| `--focus-light` | contorno de foco do teclado no tema claro | quase preto, com o tom da marca |
| `--wa` | botão de WhatsApp | verde escuro `#0B7A3B` (ajustado se a cor pedida não tiver 4,5:1 com o branco) |
| `--radius` | arredondamento de cartões e quadros | padrão 22 px (os exemplos usam 22, 16 e 10) |

Os tons claros e escuros de fundo (cartões, etiquetas, bordas, seções alternadas) saem da cor da marca no próprio CSS, com `color-mix()`. Por isso o `tema.css` de cada cliente tem só cerca de 15 linhas.

O topo do arquivo gerado traz o relatório de contraste. Se algum par não passar, o script avisa. Exemplo:

```text
ok    4.96:1  Texto do botão sobre a marca (#FFFFFF sobre #1D4ED8)
ok    5.11:1  Marca como texto no tema escuro (#6385E4 sobre #09090D)
ok    9.38:1  Texto do botão sobre a marca (#111114 sobre #F59E0B)   ← cor clara: texto escuro automático
```

**Cores claras** (amarelo, âmbar, verde-limão): o texto sobre a marca vira escuro sozinho, e a marca como texto no tema claro vira um tom mais escuro da mesma cor. O exemplo `ambar-logistica` mostra isso.

**Duas cores de marca:** o núcleo usa uma cor principal. Uma segunda cor de destaque pode entrar como variável extra no `tema.css`, sem mexer no núcleo, mas só em detalhes (ícones, bordas). Teste o contraste de novo.

**Neutros:** fundos, textos e bordas neutros são do núcleo e servem para todos. Se um cliente pedir outro tom (por exemplo, um bege no lugar do branco), sobrescreva a variável no fim do `tema.css` dele, em `.wl-claro` ou `.wl-escuro`, e ajuste os fundos de referência no `gerar-tema.mjs` para o contraste continuar certo.

### Fundo e forma

O fundo do topo e da faixa final é o elemento que mais marca a identidade da página. Por isso ele **muda por cliente**, em três camadas:

1. **Estilo**: o tipo de desenho, escolhido pelo cliente na galeria ou sugerido pelo segmento.
2. **Semente**: um texto (por padrão, o nome da marca) que define espaçamento, ângulo, posição e densidade do desenho. Dois clientes com o mesmo estilo recebem desenhos diferentes. A mesma semente gera sempre o mesmo desenho.
3. **Brilho**: as manchas de luz da cor da marca no topo, com posição sorteada pela semente e força `suave`, `forte` ou `nenhum`.

| Estilo (`tema.fundo.estilo`) | Desenho | Sugerido para os segmentos |
| --- | --- | --- |
| `pontos` | matriz de pontos com desvanecimento | contabilidade, finanças, crédito, educação |
| `grade` | quadriculado fino com células em destaque | tecnologia, software, dados, consultoria |
| `diagonais` | linhas diagonais com faixas mais fortes | logística, transporte, varejo, automotivo |
| `circulos` | círculos concêntricos a partir de um canto | energia, eventos, marketing, comunicação |
| `ondas` | faixas onduladas preenchidas, suaves | saúde, bem-estar, alimentação |
| `hexagonos` | colmeia de linhas finas | indústria, química, metalurgia |
| `topografia` | curvas de nível irregulares | agronegócio, construção, imobiliário, arquitetura |
| `contornos` | linhas onduladas paralelas | serviços em geral |
| `liso` | sem desenho, só o brilho | jurídico, seguros, marcas sóbrias |

Sem `tema.fundo.estilo`, o montador usa o sugerido para `marca.segmento`. A galeria com os 9 estilos está em `prints/01-galeria-de-fundos-claro.jpg` e `-escuro.jpg`, e em `demos/galeria-de-fundos/`.

```json
"tema": {
  "cor": "#15803D",
  "forma": "pilula",
  "fundo": { "estilo": "circulos", "semente": "Raiz Solar", "brilho": "forte", "intensidade": 0.2 }
}
```

| Campo | Valores | Padrão |
| --- | --- | --- |
| `fundo.estilo` | um dos 9 estilos | sugerido pelo segmento |
| `fundo.semente` | qualquer texto; troque para gerar outro desenho | nome da marca |
| `fundo.brilho` | `suave`, `forte`, `nenhum` | `suave` |
| `fundo.intensidade` | opacidade do desenho, de 0 a 1 (0,12 a 0,25 é o recomendado) | conforme o estilo |
| `forma` | `pilula` (botões em cápsula), `arredondado` (12 px), `reto` (4 px) | `pilula` |

**Grafismo próprio do cliente:** se o pacote de marca trouxer um padrão em vetor, ele pode substituir o desenho gerado. Exporte em SVG com `viewBox="0 0 1400 520"`, traços e preenchimentos em `currentColor` (assim ele pega a cor certa em cada tema) e adicione como um novo estilo em `ferramentas/fundos.mjs`.

**Regra:** antes de publicar, abra a página do cliente ao lado das dos outros clientes. Se dois ficarem parecidos (mesmo estilo, cores próximas), troque a semente, o estilo ou o brilho.

### Tema padrão e botão claro/escuro

- `"padrao": "claro"` ou `"escuro"` define como o site abre.
- `"botaoTema": false` tira o botão. Com o botão, a escolha do visitante fica no navegador (chave `wl_tema`).

### Fonte

- Padrão: **Plus Jakarta Sans** (licença OFL, pode ser usada e distribuída).
- Fonte do cliente: use só fontes com licença para web (Google Fonts são OFL ou Apache). Baixe o arquivo `woff2` variável, só o subconjunto latino, coloque na pasta do cliente e informe no `cliente.json`:

```json
"tema": { "cor": "#0F766E", "fonte": "Inter", "fonteArquivo": "fonts/inter-latin-wght-normal.woff2", "fontePesos": "100 900" }
```

- Nunca carregue a fonte direto do Google Fonts: é uma requisição externa e um ponto de atenção na LGPD.
- Depois de trocar a fonte, confira os títulos grandes: algumas fontes são mais largas e quebram linhas de outro jeito.

### Logo

- `"logo"` e `"logoEscuro"`: arquivos para fundo claro e escuro. O núcleo mostra o certo conforme o tema.
- Sem arquivo ainda: `"logoTexto": ["Aurora", "Contábil"]` monta um logo em texto, com a segunda parte na cor da marca.
- O link do logo anuncia "Nome: página inicial" para leitores de tela, começando pelo texto visível do logo.

---

## 5. Configuração do cliente (`cliente.json`)

O arquivo `clientes/_modelo/cliente.json` tem todos os campos, com marcadores `[...]`. Resumo:

| Bloco | Campos | Para quê |
| --- | --- | --- |
| `marca` | `nome`, `segmento`, `logoTexto`, `logo`, `logoEscuro`, `slogan`, `descricao`, `razaoSocial` | cabeçalho, rodapé, dados estruturados, `llms.txt`, fundo sugerido |
| `tema` | `cor`, `padrao`, `botaoTema`, `raio`, `forma`, `fundo` (`estilo`, `semente`, `brilho`, `intensidade`), `fonte`, `fonteArquivo`, `fontePesos`, `wa` | geração do `tema.css` e do desenho de fundo |
| `site` | `url`, `idioma`, `privacidade`, `areaAtendida` | canonical, sitemap, dados estruturados, links legais |
| `contato` | `whatsapp` (só números, com DDI), `telefone`, `email`, `cidade`, `cnpj` | botões, rodapé, dados estruturados |
| `redes` | `instagram`, `linkedin`, `youtube`, `facebook`, `tiktok`, `x` | ícones do rodapé e `sameAs` |
| `whatsapp` | `mensagem` (com `{nome}` e `{empresa}`), `mensagemSimples`, `popup` | pop-up e links do WhatsApp |
| `formulario` | `acao` (endereço que recebe o lead), `titulo`, `subtitulo`, `botao`, `sucesso`, `campos` | formulário do topo |
| `menu` | `servicos` (nome, desc, url, icone, atual), `links`, `cta` | menu "Serviços", links e botão |
| `seo` | `titulo`, `descricao`, `fraseChave`, `imagem`, `tituloSocial`, `descricaoSocial` | `<title>`, descrição, Open Graph |
| `rodape` | `texto`, `tituloLinks`, `links` | rodapé |
| `pagina` | `id`, `nome`, `caminho`, `aviso`, `secoes` | conteúdo da página (seção 6) |

Textos aceitam `**negrito**` e `[link](/endereco/)`. Todo o resto é escapado (sem HTML solto vindo da configuração).

Campos do formulário (`formulario.campos`): `{ "nome", "rotulo", "tipo": "text|url|email|tel|select", "opcoes", "placeholder", "autocomplete" }`. Nome, e-mail e WhatsApp já vêm sempre.

---

## 6. Seções disponíveis e ordem da página

Cada seção é um bloco em `pagina.secoes`, na ordem em que aparece. A propriedade `menu` coloca a seção em "Nesta página"; `fundo: "alt"` alterna o fundo; `id` define a âncora.

| Tipo | Componente | Conteúdo |
| --- | --- | --- |
| `topo` | hero com formulário | título com `destaque`, texto de resposta, selo, 4 benefícios, botões, selos de prova |
| `prova` | números + faixa de clientes | 4 números, lista de clientes (com botão de pausa) |
| `definicao` | o que é + resumo "em 30 segundos" | definição, parágrafos, quadro de resumo |
| `sinais` | para quem é | 3 a 6 sinais com ícone |
| `cartoes` | entregas | cartões com ícone, texto e link |
| `tabela` | comparativo ou conceitos | tabela com legenda; `comparativo: true` destaca a última coluna |
| `passos` | como funciona (seção escura) | texto fixo à esquerda, passos numerados, prazo |
| `pessoas` | equipe | foto (ou ícone), cargo, etiquetas, texto, LinkedIn |
| `preco` | investimento | fatores que mudam o preço, faixa de chamada; `min` e `max` entram nos dados estruturados |
| `faq` | perguntas frequentes | perguntas e respostas (também viram `FAQPage`) |
| `chamada` | chamada final | frase, texto, botões |

### Ordem recomendada (página de serviço)

`topo` → `prova` → `definicao` → `sinais` → `cartoes` → `tabela` → `passos` → `pessoas` → `preco` → `faq` → `chamada`.

A ordem segue a jornada: entender, confiar, comparar, decidir. Corte o que o cliente não tiver: sem preço público, tire `preco`; sem equipe para mostrar, tire `pessoas`.

### Seções que existem no núcleo mas não no montador de referência

O `base.css` também tem: vídeo com fachada, faixa "Na mídia" e matérias de imprensa, selos de certificação, depoimento com números grandes, vagas ("trabalhe conosco"), conteúdos do blog, soluções lado a lado e faixa de destaque. Para usar, crie a função da seção no montador (ou o componente no projeto real) com o mesmo HTML.

---

## 7. Design system do núcleo

### Temas

O `<html>` recebe `wl wl-claro` ou `wl wl-escuro`. Os componentes usam só variáveis; os temas trocam as variáveis.

| Variável neutra | Claro | Escuro |
| --- | --- | --- |
| `--bg` | `#FFFFFF` | `#09090D` |
| `--bg-alt` | tom 4% da marca sobre branco | `#0F0F15` |
| `--surface` | `#FFFFFF` | `#14141B` |
| `--text` | `#121218` | `#F5F5F7` |
| `--muted` | `#55555F` | `#A9A9B6` |
| `--line` | tom 6% da marca sobre cinza claro | `rgba(255,255,255,.08)` |

### Tipografia

| Elemento | Tamanho | Linha | Espaçamento |
| --- | --- | --- | --- |
| Texto | `1.0625rem` | 1.65 | normal |
| H1 do topo | `clamp(2.3rem, 1.15rem + 4.5vw, 4.35rem)` | 1.04 | `-.034em` |
| H2 de seção | `clamp(1.85rem, 1.15rem + 2.5vw, 3rem)` | 1.1 | `-.03em` |
| H3 de cartão | `1.1875rem` | 1.12 | `-.02em` |
| Etiqueta | `.78rem`, 800, maiúsculas | | `.06em` |

### Grade e espaço

- Conteúdo com até 1200 px e 20 px de margem lateral.
- Seções com 88 px em cima e embaixo.
- Pontos de quebra: 640, 768, 1024 e 1200 px (menu completo a partir de 1200 px).
- Botões em pílula, com 40, 48 ou 56 px de altura.
- Ícones de linha em SVG inline (24 × 24, traço 2), sempre com texto junto.

### Animação

Blocos `.rv` entram com fade quando aparecem na tela. Desligada com `prefers-reduced-motion`.

---

## 8. Funcionalidades

| Função | Como funciona |
| --- | --- |
| Menu | Serviços (com ícone e descrição) · Nesta página · links · botão. Submenus abrem com clique, toque, teclado e, no computador, com o mouse. Sem JS, ficam abertos |
| Menu do celular | botão com rótulo "Abrir menu" / "Fechar menu"; Esc fecha |
| Cabeçalho | fixo, com fundo sólido depois de rolar |
| Barra do celular | botão principal e WhatsApp, depois que o visitante passa do topo |
| Tema | botão claro/escuro; escolha guardada no navegador; aplicada antes de a página aparecer |
| WhatsApp | todo link `wa.me` abre o pop-up que pede nome, e-mail, WhatsApp e empresa, salva o lead em segundo plano e abre o WhatsApp com a mensagem preenchida. Quem já preencheu vai direto |
| Formulário | máscara de telefone em português, botão bloqueado depois do clique, mensagem de sucesso e de erro |
| Origem do lead | UTM, `gclid` e `fbclid` guardados na sessão e enviados com o lead |
| Eventos | `dataLayer`: `cta_click`, `whatsapp_click`, `whatsapp_popup`, `whatsapp_lead`, `form_submit`, `lead_success`, `theme_change`, `video_play`, `share`. Cada botão tem `data-track` |
| Links externos | nova aba com `rel="noopener"`; WhatsApp e compartilhamento com `nofollow` |

---

## 9. Formulário e leads

### Contrato do envio

O formulário faz `POST` para `formulario.acao` com estes campos:

| Campo | Conteúdo |
| --- | --- |
| `nome`, `email`, `whatsapp` | sempre |
| campos extras | os de `formulario.campos` |
| `pagina`, `lang` | página e idioma de origem |
| `origem` | `whatsapp` quando vem do pop-up |
| `utm_*`, `gclid`, `fbclid`, `page_url`, `referrer` | origem do visitante |
| `wl_js` | `ok` quando o JavaScript rodou |
| `website_confirm` | campo-isca: precisa vir vazio |

### O que o servidor precisa fazer

1. Validar de novo: nome, e-mail válido, telefone com 10 dígitos ou mais, campos obrigatórios.
2. Antispam sem CAPTCHA: descartar se `website_confirm` vier preenchido (respondendo como se fosse sucesso); marcar se `wl_js` vier vazio; limitar a 5 envios a cada 10 minutos por IP.
3. Gravar o lead (banco, planilha ou CRM) **antes** de enviar o e-mail.
4. Enviar o e-mail para o comercial do cliente, com `Reply-To` do lead.
5. Enviar para o CRM ou webhook do cliente, com novas tentativas se falhar.
6. Responder com redirecionamento para `?enviado=1#contato` (sucesso) ou `?erro=campos#contato` (erro). O pop-up do WhatsApp envia em segundo plano e não espera resposta.

Fora do WordPress, isso é uma função serverless (Netlify, Vercel, Cloudflare) ou um backend próprio, com um serviço de e-mail transacional (Resend, Amazon SES, Brevo) e o domínio do cliente com SPF e DKIM.

### LGPD

O cliente é o **controlador** dos dados dos leads; a agência é **operadora**. O contrato precisa dizer isso. Os leads ficam nas contas do cliente. O texto "Ao enviar, você concorda com a Política de Privacidade" aponta para a política do cliente.

---

## 10. Idiomas

- Texto-mestre em um idioma; traduções em arquivos por idioma (`"texto original": "tradução"`), com frases que têm negrito ou link traduzidas inteiras.
- Cada idioma tem endereço próprio (`/en/...`, `/es/...`), seletor com bandeiras na barra do topo e `hreflang` com `x-default`.
- Título, descrição, imagem de compartilhamento e dados estruturados próprios por idioma.
- Glossário fixo dos termos do cliente em cada idioma, revisado por alguém do cliente.
- O montador de referência gera um idioma por configuração. Para vários idiomas, gere uma configuração por idioma e ligue os endereços no `hreflang`.

---

## 11. Acessibilidade (WCAG 2.2 AA)

Meta: **0 violações no axe-core** (WCAG 2.0, 2.1 e 2.2 A e AA, mais boas práticas), nos temas claro e escuro, no computador e no celular. Os três exemplos do kit passam.

| Item | Como o núcleo resolve |
| --- | --- |
| Pular para o conteúdo | primeiro link da página; `<main id="conteudo" tabindex="-1">` |
| Regiões | `aside` com nome (barra do topo, atalhos), `header`, `nav` com nome, `main`, `footer` |
| Títulos | um H1, H2 por seção, H3 dentro |
| Contraste | calculado por cliente no `gerar-tema.mjs` |
| Foco | contorno de 3 px com cor própria em cada fundo |
| Movimento | botão de pausa na faixa de clientes; `prefers-reduced-motion` |
| Menu e pop-up | `aria-expanded`, `aria-controls`, `role="dialog"`, foco preso no pop-up, Esc fecha |
| Formulário | rótulo visível, `autocomplete`, erro com `role="alert"`, sucesso com `role="status"` |
| Tabelas | legenda, `scope` e modo cartão no celular |
| Rótulo no nome | o nome acessível dos links começa pelo texto visível (logo em texto incluído) |

---

## 12. Desempenho

- CSS inteiro inline no `<head>` (cerca de 65 KB, 14 KB com gzip) e JS inline no fim (13 KB, 5 KB com gzip), sem bibliotecas.
- Uma fonte `woff2`, com `preload`.
- Nenhuma requisição externa ao abrir a página.
- Imagens em `webp`, com `width` e `height`, e `loading="lazy"` abaixo da dobra.
- Páginas de exemplo montadas: de 120 a 140 KB de HTML com CSS e JS (cerca de 30 KB com gzip), sem imagens.
- Meta: Lighthouse 90+ em desempenho no celular e 100 em acessibilidade, boas práticas e SEO.

---

## 13. SEO, GEO e AEO

### O que o montador gera para cada cliente

| Item | Origem |
| --- | --- |
| `<title>`, descrição, canonical | `seo` e `site.url` |
| Open Graph e Twitter | `seo` (imagem 1200 × 630 por página) |
| `theme-color` | cor da marca |
| JSON-LD | `Organization` + `ProfessionalService`, `WebSite`, `WebPage`, `BreadcrumbList`, `Service` (com faixa de preço quando houver) e `FAQPage` |
| `robots.txt` | libera tudo e aponta o sitemap |
| `sitemap.xml` | endereço da página com a data |
| `llms.txt` | resumo da empresa, serviços, a definição da página e as perguntas frequentes, para as IAs |

### Regras de conteúdo

- **Frase-chave** no H1, no primeiro parágrafo, no título, na descrição, no endereço e em 30% a 75% dos H2 e H3.
- **Título** com até 60 caracteres, começando pela frase-chave. **Descrição** com 120 a 156 caracteres.
- **AEO:** H2 em forma de pergunta real ("O que é…?", "Quanto custa…?"), com a resposta completa na primeira frase.
- **GEO:** parágrafos que se entendem sozinhos, fatos com número e fonte, quadro "em 30 segundos" em `<dl>`.
- **Robôs de IA liberados** no CDN e no `robots.txt` (GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, Google-Extended, Applebot-Extended, Bingbot). Confira no CDN de cada cliente: bloqueio por limite de taxa é comum.

---

## 14. Blog

O núcleo traz `blog.css` e `blog.js` para o post e a listagem. O montador de referência não gera blog; no projeto real, o blog é uma coleção de conteúdo (Markdown) ou um CMS.

Post: banner do topo · caminho · categoria · título · autor, datas e tempo de leitura · caixa "Em resumo" · imagem · sumário · texto com banner no meio · serviço relacionado · compartilhar · autor · relacionados · anterior e próximo · chamada final. Coluna lateral de 300 px com sumário fixo e banners.

Banners: topo 1200 × 300 (celular 800 × 400), meio 1520 × 500, lateral 300 × 600 e 300 × 250, todos com `nofollow`.

---

## 15. Do kit para o projeto real (Astro, Next ou outro)

O `montar.mjs` é uma **implementação de referência**: mostra como cada seção vira HTML e como o `cliente.json` alimenta tudo. No projeto de produção:

| No kit | No projeto real |
| --- | --- |
| função `SECOES.topo`, `SECOES.faq`… | um componente por seção (`Topo.astro`, `Faq.astro`…) com o mesmo HTML |
| `cliente.json` | arquivo de configuração por cliente, ou o CMS (Decap, Sanity, Strapi, ou WordPress só como CMS) |
| `gerar-tema.mjs` | roda no build e grava o `tema.css` do cliente |
| `base.css` e `site.js` | importados como estão, inline no `<head>` e no fim do `<body>` |
| `dist/` | saída do build, publicada na CDN |
| `formulario.acao` | endereço da função serverless do cliente |

**Pilha recomendada:** Astro (HTML estático, sem JavaScript extra, rotas por idioma, coleções de conteúdo para o blog e geração de sitemap) + o CSS e o JS do núcleo + funções serverless para os leads.

### Se o cliente já tem um site no ar

Antes de trocar: liste todos os endereços antigos e faça **redirecionamento 301** de cada um para o novo, mantenha títulos e descrições que já funcionam, e acompanhe os erros 404 no Search Console nas semanas seguintes. Sem isso, o cliente perde posições no Google.

---

## 16. Organização com vários clientes

### Repositórios

| Modelo | Quando usar |
| --- | --- |
| **Um repositório do núcleo + um por cliente** | recomendado. O cliente pode receber o repositório dele na saída, sem ver os outros clientes |
| Um repositório com pasta por cliente | equipes pequenas, todos os sites com o mesmo processo de deploy. Na saída de um cliente, é preciso separar o histórico |

### Versão do núcleo

- O núcleo tem versão (`1.0.0`, `1.1.0`…). Cada cliente registra a versão que usa.
- Correção: versão do meio ou do fim (`1.0.1`), aplicada em todos.
- Mudança que pode alterar o visual: versão nova; atualize cada cliente, rode os testes e compare as capturas antes de publicar.
- Nenhuma alteração de cliente entra no núcleo sem virar opção configurável.

### Por cliente, sempre

- Pasta própria com `cliente.json`, `tema.css` gerado, fonte, logos e imagens.
- Contas próprias (seção 2, regra 4).
- Capturas e resultado dos testes guardados a cada entrega.

---

## 17. Redação

- Frases curtas, voz ativa, segunda pessoa.
- Benefício concreto em vez de adjetivo ("resposta em até 1 dia útil", não "atendimento ágil").
- Títulos em caixa de frase, sem ponto final.
- Sem travessão: use vírgula, dois-pontos ou ponto.
- Termos técnicos explicados na primeira vez.
- Só números, clientes, preços, prazos e garantias confirmados pelo cliente, por escrito.
- Nada de depoimento, avaliação ou caso inventado. Os exemplos do kit dizem que são fictícios.
- Estrutura de cada seção: etiqueta, H2 em pergunta ou promessa, parágrafo que responde, prova (tabela, cartões, números ou passos), link ou botão.

---

## 18. Testes

```bash
node ferramentas/testes/testar.cjs demos/nome-do-cliente.html
```

Para cada página, em 1440 e 390 px e nos temas claro e escuro:

| Teste | Esperado |
| --- | --- |
| Estouro lateral | 0 |
| Erros de JavaScript | nenhum |
| axe-core (WCAG 2.2 AA + boas práticas) | 0 violações |
| Capturas | salvas em `prints/` para revisão visual |

Depois, à mão:

- [ ] Formulário: enviar incompleto (bloqueia), enviar completo (chega no e-mail, no CRM ou planilha e fica gravado).
- [ ] Pop-up do WhatsApp: número e mensagem do cliente certos.
- [ ] Dados estruturados no Teste de pesquisa aprimorada do Google.
- [ ] Lighthouse no celular.
- [ ] Página com JavaScript desligado: conteúdo, menu e formulário funcionam.
- [ ] Nenhum vestígio de outro cliente: busque no HTML final pelo nome, telefone e domínio dos outros clientes.

---

## 19. Checklist de entrega por cliente

**Identidade**

- [ ] `tema.css` gerado sem avisos de contraste
- [ ] Fundo (estilo, semente, brilho) e forma definidos e diferentes dos outros clientes
- [ ] Logo claro e escuro (ou logo em texto, combinado com o cliente)
- [ ] Fonte com licença para web, servida pelo próprio site
- [ ] Favicon e imagem de compartilhamento 1200 × 630

**Conteúdo**

- [ ] Nenhum marcador `[...]` no `cliente.json`
- [ ] Números, clientes, preços e prazos confirmados por escrito
- [ ] Logos de clientes e fotos com autorização

**Funcionamento**

- [ ] Leads chegando no e-mail e no CRM ou planilha do cliente
- [ ] Antispam ativo (campo-isca, verificação de JS, limite por IP)
- [ ] WhatsApp, telefone e e-mail do cliente em todos os botões
- [ ] GTM e GA4 do cliente; aviso de cookies; política de privacidade

**SEO, GEO e AEO**

- [ ] Título, descrição e canonical
- [ ] JSON-LD validado
- [ ] `robots.txt`, `sitemap.xml` e `llms.txt` no domínio do cliente
- [ ] Robôs de busca e de IA liberados no CDN
- [ ] Search Console com o sitemap enviado
- [ ] Redirecionamentos 301, se substituir um site existente

**White label**

- [ ] Nenhuma menção à agência no HTML, CSS, JS ou metadados (salvo crédito contratado)
- [ ] Nenhum vestígio de outro cliente
- [ ] Visual comparado lado a lado com os outros clientes
- [ ] Contas no nome do cliente, com acesso da agência como convidada

**Qualidade**

- [ ] `testar.cjs` sem falhas
- [ ] Lighthouse 90+ no celular
- [ ] Revisão visual das capturas nos dois temas
