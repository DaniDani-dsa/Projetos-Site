# Kit de sites white label

Núcleo único de componentes, temas e funcionalidades que vira um site personalizado para cada cliente.

- **Manual completo:** `MANUAL-WHITE-LABEL.md`
- **Briefing para enviar ao cliente:** `BRIEFING-DO-CLIENTE.md`
- **Exemplo pronto:** abra `demos/cyberbridge.html` no navegador (Cyber Bridge, a partir do site atual da empresa)

## Começo rápido

```bash
npm install
```

Faça o briefing guiado. Ele pergunta primeiro o **nome da marca** e a **logomarca** (arquivos para fundo claro e escuro, ou logo em texto enquanto o arquivo não chega), depois segmento, cor, estilo e contato. No fim, cria `clientes/<cliente>/cliente.json` e a lista `PENDENCIAS.md`:

```bash
node ferramentas/briefing.mjs
```

Complete os textos do `cliente.json` (campos com `[...]`) e monte:

```bash
node ferramentas/montar.mjs clientes/nome-do-cliente/cliente.json
```

```bash
node ferramentas/testes/testar.cjs demos/nome-do-cliente.html
```

Saída: `clientes/nome-do-cliente/dist/` (site para publicar) e `demos/nome-do-cliente.html` (arquivo único para mostrar ao cliente).

Requisitos: Node.js 20 ou mais novo. Para os testes: `npx playwright install chromium` (ou `CHROMIUM_PATH=/caminho/do/chrome` para usar um Chromium já instalado).

## O que tem no kit

| Pasta | Conteúdo |
| --- | --- |
| `nucleo/css/base.css` | design system: temas claro/escuro, topo com a ponte, menu em tela cheia, serviços em abas, seção de contato com formulário, rodapé, pop-up |
| `nucleo/js/site.js` | menu e submenus, tema, formulário com máscara, origem do lead (UTM), pop-up do WhatsApp, eventos `dataLayer` |
| `nucleo/fonts/` | Instrument Sans e Instrument Serif (OFL) |
| `ferramentas/briefing.mjs` | briefing guiado: nome, logomarca, cor, estilo, contato |
| `ferramentas/gerar-tema.mjs` | cor da marca → `tema.css` com contraste WCAG AA conferido |
| `ferramentas/fundos.mjs` | 9 estilos de fundo, desenho único por cliente (semente) e forma dos botões |
| `ferramentas/montar.mjs` | `cliente.json` → `index.html`, `robots.txt`, `sitemap.xml`, `llms.txt` e demo |
| `ferramentas/testes/testar.cjs` | estouro lateral, erros de JS, axe-core e capturas (1440 e 390 px, claro e escuro) |
| `clientes/_modelo/` | configuração vazia para copiar |
| `clientes/cyberbridge/` | primeiro cliente |

Ainda não feito (está no manual): `blog.css`/`blog.js`, galeria de fundos e os exemplos fictícios.
