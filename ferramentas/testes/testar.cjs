#!/usr/bin/env node
// Testa páginas montadas: estouro lateral, erros de JS, axe-core (WCAG 2.2 AA + boas práticas) e capturas.
// Uso: node ferramentas/testes/testar.cjs demos/cliente.html [outra.html ...]
const { chromium } = require('playwright');
const path = require('node:path');
const fs = require('node:fs');

const RAIZ = path.resolve(__dirname, '..', '..');
const axePath = require.resolve('axe-core/axe.min.js', { paths: [RAIZ] });
const AXE = fs.readFileSync(axePath, 'utf8');
const LARGURAS = [1440, 390];
const TEMAS = ['claro', 'escuro'];

(async () => {
  const arquivos = process.argv.slice(2);
  if (!arquivos.length) { console.error('Uso: node ferramentas/testes/testar.cjs demos/cliente.html'); process.exit(1); }
  fs.mkdirSync(path.join(RAIZ, 'prints'), { recursive: true });
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  let falhas = 0;

  for (const arq of arquivos) {
    const nome = path.basename(arq, '.html');
    const url = 'file://' + path.resolve(arq);
    console.log(`\n${nome}`);
    for (const largura of LARGURAS) for (const tema of TEMAS) {
      const ctx = await browser.newContext({ viewport: { width: largura, height: 900 }, deviceScaleFactor: 1 });
      await ctx.addInitScript((t) => { try { localStorage.setItem('wl_tema', t); } catch (e) {} }, tema);
      const page = await ctx.newPage();
      const erros = [];
      page.on('pageerror', (e) => erros.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); });
      await page.goto(url, { waitUntil: 'load' });
      await page.addStyleTag({ content: '*,*::before,*::after{transition:none!important;animation:none!important}' });
      await page.evaluate(() => document.querySelectorAll('.rv').forEach((e) => e.classList.add('is-visto')));
      await page.waitForTimeout(300);

      const estouro = await page.evaluate(() => {
        const w = document.documentElement.clientWidth;
        return [...document.querySelectorAll('body *')].filter((el) => {
          if (el.closest('.wl-marquee, .wl-isca, .wl-fundo__camada, .wl-bloco__fundo, [hidden], .wl-sr')) return false;
          const r = el.getBoundingClientRect();
          return r.width && (r.right > w + 1 || r.left < -1);
        }).slice(0, 5).map((el) => el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''));
      });

      await page.addScriptTag({ content: AXE });
      const axe = await page.evaluate(async () => {
        const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } });
        return r.violations.map((v) => `${v.id} (${v.nodes.length}): ${v.help} → ${v.nodes[0].target.join(' ')}`);
      });

      const print = path.join(RAIZ, 'prints', `${nome}-${largura}-${tema}.jpg`);
      await page.screenshot({ path: print, fullPage: true, type: 'jpeg', quality: 70 });

      const ok = !estouro.length && !erros.length && !axe.length;
      if (!ok) falhas++;
      console.log(`  ${ok ? 'ok   ' : 'FALHA'} ${String(largura).padStart(4)}px ${tema.padEnd(6)} estouro: ${estouro.length}  erros JS: ${erros.length}  axe: ${axe.length}`);
      estouro.forEach((e) => console.log('        estouro: ' + e));
      erros.forEach((e) => console.log('        js: ' + e));
      axe.forEach((e) => console.log('        axe: ' + e));
      await ctx.close();
    }
  }
  await browser.close();
  console.log(falhas ? `\n${falhas} combinação(ões) com falha.` : '\nTudo certo. Capturas em prints/.');
  process.exit(falhas ? 1 : 0);
})();
