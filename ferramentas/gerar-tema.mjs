#!/usr/bin/env node
// Gera o tema.css de um cliente a partir de UMA cor, com contraste WCAG 2.2 AA conferido.
// Uso: node ferramentas/gerar-tema.mjs --cor "#1D4ED8" [--raio 22] [--saida clientes/x/tema.css]
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const BRANCO = '#FFFFFF';
const QUASE_PRETO = '#111114';
const FUNDOS_ESCUROS = ['#0B0C0A', '#111310', '#171A16'];
const FUNDOS_CLAROS = ['#FFFFFF', '#F5F4EF', '#ECEBE4'];

export function hexParaRgb(hex) {
  let h = String(hex).trim().replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (!/^[0-9a-fA-F]{6}$/.test(h)) throw new Error(`Cor inválida: "${hex}". Use hexadecimal, ex.: #1D4ED8`);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}
export const rgbParaHex = (rgb) =>
  '#' + rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('').toUpperCase();

export function misturar(a, b, t) {
  const A = hexParaRgb(a), B = hexParaRgb(b);
  return rgbParaHex(A.map((v, i) => v + (B[i] - v) * t));
}
function luminancia(hex) {
  const [r, g, b] = hexParaRgb(hex).map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contraste(a, b) {
  const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}
const passaEmTodos = (cor, fundos, min) => fundos.every((f) => contraste(cor, f) >= min);

// Anda da cor até o alvo (preto ou branco) até passar no contraste pedido.
function ajustar(cor, alvo, fundos, min) {
  for (let t = 0; t <= 1.0001; t += 0.01) {
    const c = misturar(cor, alvo, t);
    if (passaEmTodos(c, fundos, min)) return c;
  }
  return alvo;
}

export function gerarTema({ cor, raio = 22, wa = '#0B7A3B' }) {
  const brand = rgbParaHex(hexParaRgb(cor));
  const onBrand = contraste(BRANCO, brand) >= 4.5 ? BRANCO
    : contraste(QUASE_PRETO, brand) >= 4.5 ? QUASE_PRETO
    : contraste(BRANCO, brand) >= contraste(QUASE_PRETO, brand) ? BRANCO : QUASE_PRETO;
  const textoClaro = onBrand === QUASE_PRETO; // cor clara: texto escuro no botão

  // Se nem branco nem preto passam, a cor do botão é ajustada (o resto continua usando a cor original).
  const brandBotao = contraste(onBrand, brand) >= 4.5 ? brand : ajustar(brand, textoClaro ? BRANCO : '#000000', [onBrand], 4.5);
  let hover = misturar(brandBotao, textoClaro ? BRANCO : '#000000', 0.12);
  if (contraste(onBrand, hover) < 4.5) hover = ajustar(hover, textoClaro ? BRANCO : '#000000', [onBrand], 4.5);

  const strong = misturar(brand, '#000000', 0.22);
  const deep = misturar(brand, '#000000', 0.55);
  const soft = misturar(brand, BRANCO, 0.3);

  // 2ª cor de degradê: a mais "clara" (ou escura) possível que ainda tem 4,5:1 com o texto do botão.
  let alt = brandBotao;
  for (let t = 0.02; t <= 0.6; t += 0.02) {
    const c = misturar(brandBotao, textoClaro ? '#000000' : BRANCO, t);
    if (contraste(onBrand, c) >= 4.5) alt = c; else break;
  }

  const tomClaro = misturar(brand, BRANCO, 0.9);
  const inkLight = ajustar(brand, '#000000', [...FUNDOS_CLAROS, tomClaro, misturar(brand, '#F5F4EF', 0.9)], 4.5);
  const tomEscuro = misturar(brand, '#0B0C0A', 0.82); // etiquetas e ícones no escuro
  const cartaoEscuro = misturar(brand, '#171A16', 0.92); // quadros tingidos
  const inkDark = ajustar(brand, BRANCO, [...FUNDOS_ESCUROS, tomEscuro, cartaoEscuro], 4.5);

  const hlEscuro = misturar(brand, '#000000', 0.6);
  const hlClaro = misturar(brand, BRANCO, 0.78);
  const hlOnBrand = contraste(hlEscuro, brand) >= contraste(hlClaro, brand) ? hlEscuro : hlClaro;
  const focusLight = misturar(brand, '#000000', 0.82);

  let waCor = rgbParaHex(hexParaRgb(wa));
  if (contraste(BRANCO, waCor) < 4.5) waCor = ajustar(waCor, '#000000', [BRANCO], 4.5);

  const pares = [
    ['Texto do botão sobre a marca', onBrand, brandBotao, 4.5],
    ['Texto do botão sobre o hover', onBrand, hover, 4.5],
    ['Texto do botão sobre a 2ª cor', onBrand, alt, 4.5],
    ['Marca como texto no tema claro', inkLight, '#F5F4EF', 4.5],
    ['Marca como texto sobre linha clara', inkLight, '#ECEBE4', 4.5],
    ['Marca como texto sobre tom claro', inkLight, tomClaro, 4.5],
    ['Marca como texto no tema escuro', inkDark, '#0B0C0A', 4.5],
    ['Marca como texto sobre cartão escuro', inkDark, '#171A16', 4.5],
    ['Marca como texto sobre quadro tingido', inkDark, cartaoEscuro, 4.5],
    ['Destaque sobre a marca (título grande)', hlOnBrand, brand, 3],
    ['Foco no tema claro', focusLight, BRANCO, 3],
    ['Foco no tema escuro', inkDark, '#0B0C0A', 3],
    ['Texto do botão WhatsApp', BRANCO, waCor, 4.5],
  ];
  const relatorio = pares.map(([nome, a, b, min]) => {
    const r = contraste(a, b);
    return { ok: r >= min, linha: `${r >= min ? 'ok   ' : 'FALHA'} ${r.toFixed(2).padStart(5)}:1  ${nome} (${a} sobre ${b})` };
  });
  const avisos = relatorio.filter((r) => !r.ok).length;

  const css = `/* Tema gerado por gerar-tema.mjs. Não edite à mão: rode o montador de novo.
${relatorio.map((r) => '   ' + r.linha).join('\n')}
   ${avisos ? avisos + ' AVISO(S) DE CONTRASTE' : 'Todos os pares passam na WCAG 2.2 AA.'}
*/
:root {
  --brand: ${brand};
  --brand-btn: ${brandBotao};
  --on-brand: ${onBrand};
  --brand-hover: ${hover};
  --brand-strong: ${strong};
  --brand-deep: ${deep};
  --brand-soft: ${soft};
  --brand-alt: ${alt};
  --ink-brand-light: ${inkLight};
  --ink-brand-dark: ${inkDark};
  --hl-on-brand: ${hlOnBrand};
  --focus-light: ${focusLight};
  --wa: ${waCor};
  --radius: ${Number(raio)}px;
}
`;
  return { css, relatorio, avisos, cores: { brand, onBrand, inkLight, inkDark } };
}

// CLI
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = Object.fromEntries(process.argv.slice(2).join(' ').split('--').filter(Boolean).map((p) => {
    const [k, ...v] = p.trim().split(' ');
    return [k, v.join(' ').replace(/^"|"$/g, '')];
  }));
  if (!args.cor) {
    console.error('Uso: node ferramentas/gerar-tema.mjs --cor "#1D4ED8" [--raio 22] [--saida caminho/tema.css]');
    process.exit(1);
  }
  const { css, relatorio, avisos } = gerarTema({ cor: args.cor, raio: args.raio || 22 });
  relatorio.forEach((r) => console.log(r.linha));
  if (args.saida) {
    mkdirSync(dirname(args.saida), { recursive: true });
    writeFileSync(args.saida, css);
    console.log(`\nGravado em ${args.saida}`);
  } else console.log('\n' + css);
  if (avisos) process.exitCode = 2;
}
