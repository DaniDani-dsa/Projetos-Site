// Fundos do topo e da faixa final: 9 estilos, desenho único por cliente (semente).
// Tudo em currentColor, viewBox 1400 x 520, para pegar a cor certa em cada tema.

export const ESTILOS = ['pontos', 'grade', 'diagonais', 'circulos', 'ondas', 'hexagonos', 'topografia', 'contornos', 'liso'];

const SUGESTAO = {
  pontos: ['contabilidade', 'finanças', 'financas', 'crédito', 'credito', 'educação', 'educacao', 'escola'],
  grade: ['tecnologia', 'ti', 'software', 'dados', 'consultoria', 'cibersegurança', 'ciberseguranca', 'segurança da informação', 'informática', 'informatica'],
  diagonais: ['logística', 'logistica', 'transporte', 'transportadora', 'varejo', 'automotivo'],
  circulos: ['energia', 'energia solar', 'eventos', 'marketing', 'comunicação', 'comunicacao'],
  ondas: ['saúde', 'saude', 'clínica', 'clinica', 'odontologia', 'bem-estar', 'alimentação', 'alimentacao'],
  hexagonos: ['indústria', 'industria', 'química', 'quimica', 'metalurgia'],
  topografia: ['agronegócio', 'agronegocio', 'agro', 'construção', 'construcao', 'imobiliário', 'imobiliario', 'arquitetura'],
  liso: ['jurídico', 'juridico', 'advocacia', 'seguros'],
};

export function estiloSugerido(segmento = '') {
  const s = segmento.toLowerCase();
  for (const [estilo, lista] of Object.entries(SUGESTAO)) if (lista.some((p) => s.includes(p))) return estilo;
  return 'contornos';
}

// Gerador pseudoaleatório com semente (mesma semente = mesmo desenho).
function hash(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return h >>> 0;
}
export function aleatorio(semente) {
  let a = hash(String(semente));
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const n = (v) => Math.round(v * 10) / 10;

const W = 1400, H = 520;
const DESENHOS = {
  pontos(r) {
    const passo = 18 + Math.floor(r() * 14);
    const raio = 1.2 + r() * 1.3;
    const cx = r() * W, cy = r() * H, alcance = 520 + r() * 520;
    let s = '';
    for (let x = passo / 2; x < W; x += passo)
      for (let y = passo / 2; y < H; y += passo) {
        const d = Math.hypot(x - cx, y - cy);
        const o = Math.max(0, 1 - d / alcance);
        if (o > 0.04) s += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(raio)}" opacity="${n(o)}"/>`;
      }
    return `<g fill="currentColor">${s}</g>`;
  },
  grade(r) {
    const passo = 40 + Math.floor(r() * 32);
    let s = '';
    for (let x = 0; x <= W; x += passo) s += `M${x} 0V${H}`;
    for (let y = 0; y <= H; y += passo) s += `M0 ${y}H${W}`;
    let cel = '';
    const qtd = 6 + Math.floor(r() * 8);
    for (let i = 0; i < qtd; i++) {
      const x = Math.floor(r() * (W / passo)) * passo, y = Math.floor(r() * (H / passo)) * passo;
      cel += `<rect x="${x}" y="${y}" width="${passo}" height="${passo}" opacity="${n(0.25 + r() * 0.5)}"/>`;
    }
    return `<path d="${s}" stroke="currentColor" stroke-width="1" fill="none" opacity=".7"/><g fill="currentColor">${cel}</g>`;
  },
  diagonais(r) {
    const passo = 22 + Math.floor(r() * 26);
    const ang = 30 + r() * 30;
    const dx = H / Math.tan((ang * Math.PI) / 180);
    let s = '', fortes = '';
    let i = 0;
    for (let x = -dx; x < W + passo; x += passo, i++) {
      const d = `M${n(x)} ${H}L${n(x + dx)} 0`;
      if (r() < 0.12) fortes += d; else s += d;
    }
    return `<path d="${s}" stroke="currentColor" stroke-width="1" fill="none" opacity=".6"/><path d="${fortes}" stroke="currentColor" stroke-width="${n(6 + r() * 10)}" fill="none" opacity=".35"/>`;
  },
  circulos(r) {
    const cantos = [[0, 0], [W, 0], [0, H], [W, H]];
    const [cx, cy] = cantos[Math.floor(r() * 4)];
    const passo = 26 + Math.floor(r() * 28);
    let s = '';
    for (let raio = passo; raio < 1500; raio += passo) s += `<circle cx="${cx}" cy="${cy}" r="${raio}" opacity="${n(Math.max(0.15, 1 - raio / 1500))}"/>`;
    return `<g fill="none" stroke="currentColor" stroke-width="1.2">${s}</g>`;
  },
  ondas(r) {
    const faixas = 4 + Math.floor(r() * 3);
    let s = '';
    for (let i = 0; i < faixas; i++) {
      const base = H * (0.35 + (i / faixas) * 0.75);
      const amp = 20 + r() * 50, fase = r() * Math.PI * 2, freq = 1 + r() * 1.6;
      let d = `M0 ${H}L0 ${n(base)}`;
      for (let x = 0; x <= W; x += 20) d += `L${x} ${n(base + Math.sin((x / W) * Math.PI * 2 * freq + fase) * amp)}`;
      s += `<path d="${d}L${W} ${H}Z" opacity="${n(0.25 + i * 0.12)}"/>`;
    }
    return `<g fill="currentColor">${s}</g>`;
  },
  hexagonos(r) {
    const R = 22 + r() * 22;
    const w = Math.sqrt(3) * R, h = 1.5 * R;
    const cx0 = r() * W, cy0 = r() * H, alcance = 600 + r() * 500;
    let s = '';
    for (let row = -1; row * h < H + R; row++)
      for (let col = -1; col * w < W + w; col++) {
        const x = col * w + (row % 2 ? w / 2 : 0), y = row * h;
        if (Math.hypot(x - cx0, y - cy0) > alcance) continue;
        let d = '';
        for (let k = 0; k < 6; k++) {
          const a = (Math.PI / 3) * k + Math.PI / 6;
          d += `${k ? 'L' : 'M'}${n(x + R * Math.cos(a))} ${n(y + R * Math.sin(a))}`;
        }
        s += d + 'Z';
      }
    return `<path d="${s}" fill="none" stroke="currentColor" stroke-width="1"/>`;
  },
  topografia(r) {
    const centros = Array.from({ length: 2 + Math.floor(r() * 2) }, () => [r() * W, r() * H]);
    let s = '';
    for (const [cx, cy] of centros) {
      const fases = [r() * 6, r() * 6, r() * 6];
      for (let k = 1; k < 14; k++) {
        const base = k * (28 + r() * 6);
        let d = '';
        for (let a = 0; a <= 360; a += 8) {
          const t = (a * Math.PI) / 180;
          const rr = base * (1 + 0.18 * Math.sin(3 * t + fases[0]) + 0.1 * Math.sin(5 * t + fases[1]) + 0.06 * Math.cos(2 * t + fases[2]));
          d += `${a ? 'L' : 'M'}${n(cx + rr * Math.cos(t) * 1.4)} ${n(cy + rr * Math.sin(t))}`;
        }
        s += d + 'Z';
      }
    }
    return `<path d="${s}" fill="none" stroke="currentColor" stroke-width="1.1"/>`;
  },
  contornos(r) {
    const linhas = 14 + Math.floor(r() * 10);
    const amp = 18 + r() * 40, freq = 0.8 + r() * 1.4, fase = r() * 6, inc = 0.15 + r() * 0.3;
    let s = '';
    for (let i = 0; i < linhas; i++) {
      const base = (H / linhas) * i + 10;
      let d = '';
      for (let x = 0; x <= W; x += 20) d += `${x ? 'L' : 'M'}${x} ${n(base + Math.sin((x / W) * Math.PI * 2 * freq + fase + i * inc) * amp)}`;
      s += d;
    }
    return `<path d="${s}" fill="none" stroke="currentColor" stroke-width="1.1"/>`;
  },
  liso() { return ''; },
};

const INTENSIDADE_PADRAO = { pontos: 0.22, grade: 0.12, diagonais: 0.14, circulos: 0.16, ondas: 0.1, hexagonos: 0.16, topografia: 0.16, contornos: 0.16, liso: 0 };

// Devolve o SVG do desenho e as variáveis de CSS do brilho (posições sorteadas pela semente).
export function gerarFundo({ estilo = 'contornos', semente = 'cliente', brilho = 'suave', intensidade } = {}) {
  if (!ESTILOS.includes(estilo)) throw new Error(`Estilo de fundo desconhecido: ${estilo}. Use: ${ESTILOS.join(', ')}`);
  const r = aleatorio(`${semente}|${estilo}`);
  const desenho = DESENHOS[estilo](r);
  const op = intensidade ?? INTENSIDADE_PADRAO[estilo];
  const svg = desenho
    ? `<svg class="wl-fundo__desenho" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false" style="opacity:${op}">${desenho}</svg>`
    : '';
  const rb = aleatorio(`${semente}|brilho`);
  const forca = { nenhum: 0, suave: 0.16, forte: 0.3 }[brilho] ?? 0.16;
  const vars = `--g1x:${Math.round(rb() * 40 + 55)}%;--g1y:${Math.round(rb() * 40)}%;--g2x:${Math.round(rb() * 35)}%;--g2y:${Math.round(rb() * 40 + 60)}%;--glow:${forca}`;
  return { svg, vars };
}

export const FORMAS = { pilula: '999px', arredondado: '12px', reto: '4px' };
export const cssForma = (forma = 'pilula') => `:root{--btn-radius:${FORMAS[forma] ?? FORMAS.pilula}}`;
