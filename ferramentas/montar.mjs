#!/usr/bin/env node
// Montador de referência: cliente.json -> site estático do cliente.
// Uso: node ferramentas/montar.mjs clientes/<cliente>/cliente.json
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync, rmSync } from 'node:fs';
import { dirname, resolve, basename, extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gerarTema } from './gerar-tema.mjs';
import { gerarFundo, estiloSugerido, cssForma } from './fundos.mjs';
import { icone } from './icones.mjs';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const NUCLEO = join(RAIZ, 'nucleo');
const VERSAO_NUCLEO = JSON.parse(readFileSync(join(RAIZ, 'package.json'), 'utf8')).version;

// ---------- utilidades ----------
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const externo = (u) => /^https?:\/\//.test(u);
function attrsLink(url, { nofollow = false } = {}) {
  if (!externo(url)) return `href="${esc(url)}"`;
  const rel = ['noopener', nofollow || /wa\.me/.test(url) ? 'nofollow' : ''].filter(Boolean).join(' ');
  return `href="${esc(url)}" target="_blank" rel="${rel}"`;
}
// Texto com **negrito** e [link](/endereco/). Todo o resto é escapado.
function fmt(s = '') {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[(.+?)\]\((.+?)\)/g, (_, t, u) => `<a ${attrsLink(u.replace(/&amp;/g, '&'))}>${t}</a>`);
}
const semFmt = (s = '') => String(s).replace(/\*\*(.+?)\*\*/g, '$1').replace(/\[(.+?)\]\((.+?)\)/g, '$1');
const slug = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const dataUri = (arq) => `data:${MIME[extname(arq).toLowerCase()] || 'application/octet-stream'};base64,${readFileSync(arq).toString('base64')}`;
const marcador = (v) => typeof v === 'string' && /\[[^\]]*\.\.\.?[^\]]*\]|\[preencher|\[a confirmar/i.test(v);

function procurarMarcadores(obj, caminho = '', lista = []) {
  if (typeof obj === 'string') { if (marcador(obj)) lista.push(caminho); }
  else if (Array.isArray(obj)) obj.forEach((v, i) => procurarMarcadores(v, `${caminho}[${i}]`, lista));
  else if (obj && typeof obj === 'object') for (const [k, v] of Object.entries(obj)) procurarMarcadores(v, caminho ? `${caminho}.${k}` : k, lista);
  return lista;
}

// ---------- montagem ----------
export function montar(arquivoConfig) {
  const cfgPath = resolve(arquivoConfig);
  const pasta = dirname(cfgPath);
  const c = JSON.parse(readFileSync(cfgPath, 'utf8'));
  const id = c.pagina?.id || basename(pasta);
  const m = c.marca || {}, t = c.tema || {}, site = c.site || {}, ct = c.contato || {}, wa = c.whatsapp || {};
  if (!m.nome) throw new Error('marca.nome é obrigatório.');
  if (!t.cor) throw new Error('tema.cor é obrigatório (hexadecimal, ex.: #1D4ED8).');

  const pendentes = procurarMarcadores(c);
  const caminhoArq = (p) => (p ? resolve(pasta, p) : null);

  // Tema
  const tema = gerarTema({ cor: t.cor, raio: t.raio ?? 22, wa: t.wa });
  writeFileSync(join(pasta, 'tema.css'), tema.css);
  const estilo = t.fundo?.estilo || estiloSugerido(m.segmento);
  const fundo = gerarFundo({ estilo, semente: t.fundo?.semente || m.nome, brilho: t.fundo?.brilho || 'suave', intensidade: t.fundo?.intensidade });

  // Fonte
  const fonteArq = t.fonteArquivo ? caminhoArq(t.fonteArquivo) : join(NUCLEO, 'fonts', 'instrument-sans-latin-wght-normal.woff2');
  if (!existsSync(fonteArq)) throw new Error(`Fonte não encontrada: ${fonteArq}`);
  const pesos = t.fontePesos || '400 700';
  // Fonte dos títulos (serifada): a do cliente em tema.fonteTitulo, ou a do núcleo
  const serifArqs = t.fonteTituloArquivo ? [[caminhoArq(t.fonteTituloArquivo), 'normal']] : [[join(NUCLEO, 'fonts', 'instrument-serif-latin-400-normal.woff2'), 'normal'], [join(NUCLEO, 'fonts', 'instrument-serif-latin-400-italic.woff2'), 'italic']];

  const css = readFileSync(join(NUCLEO, 'css', 'base.css'), 'utf8');
  const js = readFileSync(join(NUCLEO, 'js', 'site.js'), 'utf8');

  const numeroWa = String(ct.whatsapp || '').replace(/\D/g, '');
  const linkWa = numeroWa ? `https://wa.me/${numeroWa}` : null;
  const padrao = t.padrao === 'escuro' ? 'escuro' : 'claro';
  const botaoTema = t.botaoTema !== false;
  const urlBase = (site.url || '').replace(/\/$/, '');
  const caminho = c.pagina?.caminho || '/';
  const urlPagina = urlBase + caminho;
  const secoes = c.pagina?.secoes || [];

  // Os dois destinos: dist/ (arquivos separados) e demo (arquivo único).
  function html(modo) {
    const unico = modo === 'demo';
    const arq = (p, destino) => {
      if (!p) return null;
      const abs = caminhoArq(p);
      if (!existsSync(abs)) { console.warn(`  aviso: arquivo não encontrado: ${p}`); return null; }
      return unico ? dataUri(abs) : destino;
    };
    const fonteUrl = unico ? dataUri(fonteArq) : `fonts/${basename(fonteArq)}`;
    const serifCss = serifArqs.map(([a, estilo]) => `@font-face{font-family:'Titulo';src:url(${unico ? dataUri(a) : `'fonts/${basename(a)}'`}) format('woff2');font-weight:400;font-style:${estilo};font-display:swap}`).join('\n');
    const logoClaro = arq(m.logo, `marca/${m.logo && basename(m.logo)}`);
    const logoEscuro = arq(m.logoEscuro, `marca/${m.logoEscuro && basename(m.logoEscuro)}`);
    const favicon = arq(m.favicon || m.simbolo, `marca/${basename(m.favicon || m.simbolo || '')}`);

    // ---- logo ----
    function logo() {
      const textoLogo = (m.logoTexto || [m.nome]).join(' ');
      let dentro;
      if (logoClaro || logoEscuro) {
        const imgs = [];
        if (logoClaro) imgs.push(`<img src="${logoClaro}" alt="${esc(textoLogo)}" width="${m.logoLargura || 160}" height="34" data-tema="claro">`);
        if (logoEscuro) imgs.push(`<img src="${logoEscuro}" alt="${esc(textoLogo)}" width="${m.logoLargura || 160}" height="34" ${logoClaro ? 'data-tema="escuro"' : 'class="wl-logo--mono"'}>`);
        dentro = imgs.join('');
      } else {
        const [a, ...b] = m.logoTexto || [m.nome];
        dentro = `<span class="wl-logo__simbolo">${icone(m.icone || 'escudo', { tamanho: 18 })}</span><span>${esc(a)}${b.length ? ` <span class="wl-logo__b">${esc(b.join(' '))}</span>` : ''}</span>`;
      }
      return `<a class="wl-logo" href="${esc(caminho)}" aria-label="${esc(textoLogo)}: página inicial">${dentro}</a>`;
    }

    // ---- cabeçalho e menu em tela cheia ----
    const menuServ = c.menu?.servicos || [];
    const nestaPagina = secoes.filter((s) => s.menu).map((s) => ({ nome: s.menu, url: `#${s.id || slug(s.menu)}` }));
    if (!secoes.some((s) => s.tipo === 'contato')) nestaPagina.push({ nome: 'Contato', url: '#contato' });
    const cta = c.menu?.cta || (linkWa ? { texto: 'Falar no WhatsApp', url: linkWa } : null);
    // Botão: rótulo + círculo com a seta
    const btn = (classe, url, texto, { track = 'cta_click', ico = '' } = {}) => {
      const ext = externo(url);
      return `<a class="wl-btn ${classe}${ext ? ' wl-btn--ext' : ''}" ${attrsLink(url)} data-track="${track}">${ico ? ico.replace('class="wl-ico"', 'class="wl-ico wl-btn__ico"') : ''}<span>${esc(texto)}</span><span class="wl-btn__ar">${icone(ext ? 'externo' : 'seta')}</span></a>`;
    };
    const btnCta = (extra = '') => cta ? btn(`wl-btn--tinta ${extra}`, cta.url, cta.texto) : '';
    const cabecalho = `<header class="wl-cab"><div class="wl-wrap wl-cab__in">
${logo()}
<div class="wl-cab__acoes">
${botaoTema ? `<button class="wl-icobtn" type="button" data-wl-tema aria-label="Trocar tema"><span class="wl-tema__sol">${icone('sol')}</span><span class="wl-tema__lua">${icone('lua')}</span></button>` : ''}
<span class="wl-cab__cta">${btnCta('wl-btn--sm')}</span>
<button class="wl-icobtn wl-burger" id="wl-burger" type="button" aria-expanded="false" aria-controls="wl-nav" aria-label="Abrir menu">${icone('menu', { classe: 'wl-ico wl-ico--menu' })}${icone('fechar', { classe: 'wl-ico wl-ico--fechar' }).replace('<svg', '<svg style="display:none"')}<span class="wl-burger__t" aria-hidden="true">Menu</span></button>
</div></div><span class="wl-progresso" aria-hidden="true"></span></header>
<nav class="wl-nav" id="wl-nav" aria-label="Principal"><div class="wl-wrap wl-nav__in">
<div><p class="wl-nav__tit">Nesta página</p><ul class="wl-nav__pag">${nestaPagina.map((i) => `<li><a href="${esc(i.url)}">${esc(i.nome)}</a></li>`).join('')}</ul></div>
<div>${menuServ.length ? `<p class="wl-nav__tit">Serviços</p><ul class="wl-nav__serv">${menuServ.map((i) => `<li><a ${attrsLink(i.url)}>${i.icone ? icone(i.icone) : ''}${esc(i.nome)}</a></li>`).join('')}</ul>` : ''}
${(c.menu?.links || []).length || cta ? `<ul class="wl-nav__links">${(c.menu?.links || []).map((l) => `<li><a ${attrsLink(l.url)}>${icone(externo(l.url) ? 'externo' : 'seta')}${esc(l.nome)}</a></li>`).join('')}${linkWa ? `<li><a ${attrsLink(linkWa)} data-track="whatsapp_click">${icone('whatsapp')}WhatsApp</a></li>` : ''}</ul>` : ''}</div>
</div></nav>`;

    // ---- seções ----
    const botao = (b, i = 0) => {
      let est = b.estilo || (i === 0 ? 'tinta' : 'contorno');
      if (est === 'ghost' || est === 'linha') est = 'contorno';
      if (est === 'brand') est = 'tinta';
      const ehWa = /wa\.me/.test(b.url) || b.url === 'whatsapp';
      const url = b.url === 'whatsapp' ? linkWa : b.url;
      if (!url) return '';
      return btn(`wl-btn--${est}`, url, b.texto, { track: ehWa ? 'whatsapp_click' : 'cta_click', ico: ehWa ? icone('whatsapp') : '' });
    };
    const nn = (n) => String(n).padStart(2, '0');
    // Em títulos, **trecho** vira destaque em itálico.
    const titulo = (s) => fmt(s).replace(/<strong>(.+?)<\/strong>/g, '<em>$1</em>');
    const cab = (s, { centro = false } = {}) => (s.etiqueta || s.titulo) ? `<div class="wl-cab-sec${centro ? ' wl-cab-sec--centro' : ''} rv">${s.etiqueta ? `<p class="wl-sobre">${esc(s.etiqueta)}</p>` : ''}${s.titulo ? `<h2 class="wl-h2" id="${s._id}-t">${titulo(s.titulo)}</h2>` : ''}${s.texto ? `<p>${fmt(s.texto)}</p>` : ''}</div>` : '';
    const secao = (s, corpo, extraClasse = '') => `<section class="wl-sec${s.fundo === 'alt' ? ' wl-sec--alt' : ''}${extraClasse}" id="${s._id}"${s.titulo ? ` aria-labelledby="${s._id}-t"` : ` aria-label="${esc(s.menu || s.tipo)}"`}><div class="wl-wrap">${corpo}</div></section>`;

    const campoHtml = (f, prefixo) => {
      const idc = `${prefixo}-${f.nome}`;
      const req = f.obrigatorio === false ? '' : ' required';
      const ac = f.autocomplete ? ` autocomplete="${esc(f.autocomplete)}"` : '';
      const rot = `${esc(f.rotulo)}${f.obrigatorio === false ? ' <span class="wl-opc">(opcional)</span>' : ''}`;
      if (f.tipo === 'select') return `<div class="wl-campo"><label for="${idc}">${rot}</label><select id="${idc}" name="${esc(f.nome)}"${req}><option value="">Selecione</option>${(f.opcoes || []).map((o) => `<option>${esc(o)}</option>`).join('')}</select></div>`;
      return `<div class="wl-campo"><label for="${idc}">${rot}</label><input id="${idc}" name="${esc(f.nome)}" type="${esc(f.tipo || 'text')}"${f.placeholder ? ` placeholder="${esc(f.placeholder)}"` : ''}${ac}${req}${f.tipo === 'tel' ? ' inputmode="tel"' : ''}></div>`;
    };
    const CAMPOS_BASE = [
      { nome: 'nome', rotulo: 'Nome', tipo: 'text', autocomplete: 'name', placeholder: 'Seu nome' },
      { nome: 'email', rotulo: 'E-mail', tipo: 'email', autocomplete: 'email', placeholder: 'voce@empresa.com.br' },
      { nome: 'whatsapp', rotulo: 'WhatsApp', tipo: 'tel', autocomplete: 'tel', placeholder: '(00) 00000-0000' },
    ];
    const camposHtml = (lista, prefixo) => {
      const out = [];
      for (let i = 0; i < lista.length; i++) {
        if (lista[i].nome === 'email' && lista[i + 1]?.nome === 'whatsapp') { out.push(`<div class="wl-form__dupla">${campoHtml(lista[i], prefixo)}${campoHtml(lista[i + 1], prefixo)}</div>`); i++; }
        else out.push(campoHtml(lista[i], prefixo));
      }
      return out.join('\n');
    };
    const f = c.formulario || {};
    const privacidade = site.privacidade ? `<a ${attrsLink(site.privacidade)}>Política de Privacidade</a>` : 'Política de Privacidade';
    const isca = `<div class="wl-isca" aria-hidden="true"><label for="%id%-confirm">Não preencha</label><input id="%id%-confirm" name="website_confirm" type="text" tabindex="-1" autocomplete="off"></div>`;
    const btnEnviar = (classe, texto, ico = '') => `<button class="wl-btn ${classe} wl-btn--block" type="submit">${ico ? ico.replace('class="wl-ico"', 'class="wl-ico wl-btn__ico"') : ''}<span>${esc(texto)}</span><span class="wl-btn__ar">${icone('seta')}</span></button>`;

    // A ponte do topo: arco (curva quadrática), tirantes e o pulso que atravessa.
    function ponte(rotulos) {
      const yArco = (t) => (1 - t) ** 2 * 150 + 2 * (1 - t) * t * -60 + t ** 2 * 150;
      const tir = [0.2, 0.4, 0.6, 0.8].map((t) => { const x = 10 + 980 * t; return `<line class="wl-ponte__tir" x1="${x}" y1="${yArco(t).toFixed(1)}" x2="${x}" y2="150"/>`; }).join('');
      return `<div class="wl-ponte" aria-hidden="true"><div class="wl-ponte__nos"><span>${esc(rotulos[0])}</span><span>${esc(rotulos[1])}</span></div>
<svg viewBox="0 0 1000 170" focusable="false"><path class="wl-ponte__arco" d="M10 150 Q 500 -60 990 150"/>${tir}<line class="wl-ponte__deck" x1="10" y1="150" x2="990" y2="150"/><line class="wl-ponte__deck" x1="10" y1="150" x2="10" y2="168"/><line class="wl-ponte__deck" x1="990" y1="150" x2="990" y2="168"/><circle class="wl-ponte__pulso" r="5"/></svg></div>`;
    }

    const SECOES = {
      topo: (s) => `<section class="wl-topo" id="${s._id}" aria-labelledby="${s._id}-t" style="${fundo.vars}"><div class="wl-wrap">
${s.selo ? `<p class="wl-sobre">${semFmt(s.selo) === s.selo ? esc(s.selo) : esc(semFmt(s.selo))}</p>` : ''}
<h1 id="${s._id}-t">${esc(s.titulo)}${s.destaque ? ` <em class="wl-hl">${esc(s.destaque)}</em>` : ''}</h1>
${s.texto ? `<p class="wl-topo__lead">${fmt(s.texto)}</p>` : ''}
${s.botoes?.length ? `<div class="wl-botoes">${s.botoes.map(botao).join('')}</div>` : ''}
${ponte(s.ponte || ['Sua empresa', m.nome])}
${s.beneficios?.length ? `<ul class="wl-pilares">${s.beneficios.slice(0, 4).map((b) => `<li>${fmt(b)}</li>`).join('')}</ul>` : ''}
${s.provas?.length ? `<ul class="wl-provas">${s.provas.map((p) => `<li>${icone(p.icone || 'check-circulo')}${fmt(p.texto || p)}</li>`).join('')}</ul>` : ''}
</div></section>`,

      prova: (s) => secao(s, `${cab(s, { centro: true })}
${s.numeros?.length ? `<div class="wl-numeros rv">${s.numeros.map((n) => `<div class="wl-num"><strong>${esc(n.valor)}</strong><span>${fmt(n.rotulo)}</span>${n.fonte ? `<small>${esc(n.fonte)}</small>` : ''}</div>`).join('')}</div>` : ''}
${s.clientes?.length ? `<div class="wl-clientes rv"><p class="wl-clientes__titulo">${esc(s.clientesTitulo || 'Quem confia')}</p><div class="wl-marquee" id="${s._id}-mq"><ul>${[...s.clientes, ...s.clientes].map((x, i) => `<li${i >= s.clientes.length ? ' aria-hidden="true"' : ''}>${esc(x)}</li>`).join('')}</ul></div><button class="wl-icobtn" type="button" data-wl-pausa aria-controls="${s._id}-mq" aria-pressed="false" aria-label="Pausar animação dos clientes">${icone('pausa', { classe: 'wl-ico wl-ico--pausa' })}${icone('play', { classe: 'wl-ico wl-ico--play' }).replace('<svg', '<svg style="display:none"')}</button></div>` : ''}`),

      definicao: (s) => {
        const [primeiro, ...resto] = s.paragrafos || [];
        return secao(s, `${cab({ ...s, texto: null }, { centro: true })}
${primeiro ? `<p class="wl-manifesto rv">${fmt(primeiro)}</p>` : ''}
${resto.length ? `<div class="wl-def__cols rv">${resto.map((p) => `<p>${fmt(p)}</p>`).join('')}</div>` : ''}
${s.resumo ? `<p class="wl-glossario__t" id="${s._id}-g">${esc(s.resumo.titulo || 'Em 30 segundos')}</p><dl class="wl-glossario rv" aria-labelledby="${s._id}-g">${s.resumo.itens.map((i) => `<div><dt>${esc(i.termo)}</dt><dd>${fmt(i.def)}</dd></div>`).join('')}</dl>` : ''}`);
      },

      sinais: (s) => secao(s, `<div class="wl-bloco rv">${fundo.svg ? `<div class="wl-bloco__fundo" aria-hidden="true">${fundo.svg}</div>` : ''}${cab(s)}<ul class="wl-sintomas">${(s.itens || []).map((i) => `<li>${icone('alerta')}<span>${fmt(i.texto)}</span></li>`).join('')}</ul></div>`),

      cartoes: (s) => {
        const itens = s.itens || [];
        return secao(s, `${cab(s)}<div class="wl-abas rv" data-wl-abas>
<div class="wl-abas__lista" role="tablist" aria-label="${esc(s.etiqueta || 'Itens')}" hidden>${itens.map((i, n) => `<button class="wl-aba" type="button" role="tab" id="${s._id}-aba-${n}" aria-controls="${s._id}-p-${n}" aria-selected="${n === 0}"${n ? ' tabindex="-1"' : ''}><span class="wl-aba__n">${nn(n + 1)}</span>${esc(i.titulo)}${icone('seta', { classe: 'wl-ico wl-aba__seta' })}</button>`).join('')}</div>
<div>${itens.map((i, n) => `<div class="wl-painel" id="${s._id}-p-${n}" data-wl-painel data-n="${nn(n + 1)}"><span class="wl-painel__ico">${icone(i.icone || 'check')}</span><h3>${esc(i.titulo)}</h3><p>${fmt(i.texto)}</p>${i.link ? `<div class="wl-botoes">${btn('wl-btn--contorno', i.link.url, i.link.texto)}</div>` : ''}</div>`).join('')}</div>
</div>`);
      },

      tabela: (s) => {
        const [, colA, colB] = s.colunas;
        const lado = (col, idx, classe, ico) => `<div class="wl-lado wl-lado--${classe} rv"><h3>${icone(ico)}${esc(col)}</h3><dl>${s.linhas.map((l) => `<div><dt>${fmt(l[0])}</dt><dd>${fmt(l[idx])}</dd></div>`).join('')}</dl></div>`;
        return secao(s, `${cab(s)}${s.legenda ? `<p class="wl-sr">${esc(s.legenda)}</p>` : ''}<div class="wl-versus">${lado(colA, 1, 'antes', 'fechar')}${lado(colB, 2, 'depois', 'check')}</div>`);
      },

      passos: (s) => secao(s, `${cab(s, { centro: true })}<ol class="wl-tempo">${(s.itens || []).map((i) => `<li class="wl-marco rv"><h3>${esc(i.titulo)}</h3><p>${fmt(i.texto)}</p>${i.prazo ? `<span class="wl-marco__prazo">${icone('relogio')}${esc(i.prazo)}</span>` : ''}</li>`).join('')}</ol>${s.botao ? `<div class="wl-botoes">${botao(s.botao)}</div>` : ''}`),

      pessoas: (s) => secao(s, `${cab(s, { centro: true })}<div class="wl-pessoas">${(s.itens || []).map((p) => {
        const foto = p.foto ? arq(p.foto, `fotos/${basename(p.foto)}`) : null;
        return `<article class="wl-pessoa rv">${foto ? `<img class="wl-pessoa__foto" src="${foto}" alt="" width="112" height="112" loading="lazy">` : `<span class="wl-pessoa__foto">${icone('usuario')}</span>`}<h3>${esc(p.nome)}</h3><p class="wl-pessoa__cargo">${esc(p.cargo)}</p>${p.tags?.length ? `<ul class="wl-tags">${p.tags.map((t2) => `<li>${esc(t2)}</li>`).join('')}</ul>` : ''}<p>${fmt(p.texto || '')}</p>${p.linkedin ? `<a ${attrsLink(p.linkedin)}>LinkedIn de ${esc(p.nome)}</a>` : ''}</article>`;
      }).join('')}</div>`),

      preco: (s) => secao(s, `${cab(s)}<div class="wl-preco"><ul class="wl-fatores">${(s.fatores || []).map((x) => `<li class="rv">${icone(x.icone || 'cifrao')}<div><strong>${esc(x.titulo)}</strong><span>${fmt(x.texto)}</span></div></li>`).join('')}</ul>${s.faixa ? `<div class="wl-faixa rv"><p class="wl-faixa__rot">${esc(s.faixa.rotulo || 'Investimento')}</p><p class="wl-faixa__valor">${esc(s.faixa.valor)}</p>${s.faixa.texto ? `<p>${fmt(s.faixa.texto)}</p>` : ''}${s.faixa.botao ? btn('', s.faixa.botao.url === 'whatsapp' ? linkWa : s.faixa.botao.url, s.faixa.botao.texto) : ''}</div>` : ''}</div>`),

      faq: (s) => secao(s, `<div class="wl-duvidas">${cab(s)}<div class="wl-faq">${(s.itens || []).map((q, i) => `<details class="rv"${i === 0 ? ' open' : ''}><summary><h3>${esc(q.pergunta)}</h3><span class="wl-faq__x" aria-hidden="true"></span></summary><div class="wl-faq__resp"><p>${fmt(q.resposta)}</p></div></details>`).join('')}</div></div>`),

      chamada: (s) => `<section class="wl-sec wl-chamada" id="${s._id}" aria-labelledby="${s._id}-t"><div class="wl-wrap rv">${s.etiqueta ? `<p class="wl-sobre">${esc(s.etiqueta)}</p>` : ''}<h2 class="wl-chamada__frase" id="${s._id}-t">${titulo(s.titulo)}</h2>${s.texto ? `<p>${fmt(s.texto)}</p>` : ''}${s.botoes?.length ? `<div class="wl-botoes">${s.botoes.map((b, i) => botao({ ...b, estilo: i === 0 ? 'tinta' : 'contorno' }, i)).join('')}</div>` : ''}</div></section>`,

      contato: (s) => `<section class="wl-sec wl-sec--alt" id="contato" aria-labelledby="contato-t"><div class="wl-wrap wl-contato">
<div class="wl-contato__info rv"><p class="wl-sobre">${esc(s.etiqueta || 'Contato')}</p><h2 class="wl-h2" id="contato-t">${titulo(s.titulo || f.titulo || 'Vamos conversar')}</h2>${f.subtitulo ? `<p>${fmt(f.subtitulo)}</p>` : ''}
<ul class="wl-canais">${linkWa ? `<li><a ${attrsLink(linkWa)} data-track="whatsapp_click">${icone('whatsapp')}WhatsApp</a></li>` : ''}${ct.telefone ? `<li><a href="tel:+${esc(String(ct.telefone).replace(/\D/g, ''))}">${icone('telefone')}${esc(ct.telefoneExibido || ct.telefone)}</a></li>` : ''}${ct.email ? `<li><a href="mailto:${esc(ct.email)}">${icone('email')}${esc(ct.email)}</a></li>` : ''}${ct.cidade ? `<li><span>${icone('mapa')}${esc(ct.cidade)}</span></li>` : ''}</ul>
${f.depois?.length ? `<div class="wl-depois"><p class="wl-depois__t">O que acontece depois</p><ol>${f.depois.map((x) => `<li>${fmt(x)}</li>`).join('')}</ol></div>` : ''}</div>
<div class="wl-cartao-form rv">
<h3>${esc(f.etiqueta || 'Formulário de contato')}</h3><p>Preencha e um especialista responde.</p>
<form class="wl-form" data-wl-form method="post" action="${esc(f.acao || '#')}" novalidate>
${camposHtml([...CAMPOS_BASE, ...(f.campos || [])], 'f')}
<input type="hidden" name="pagina" value="${esc(id)}"><input type="hidden" name="lang" value="${esc(site.idioma || 'pt-BR')}">
${isca.replace(/%id%/g, 'f')}
<div class="wl-msg wl-msg--erro" role="alert" data-wl-erro hidden></div>
${btnEnviar('wl-btn--tinta', f.botao || 'Enviar').replace('type="submit"', 'type="submit" data-track="form_submit"')}
<p class="wl-form__legal">Ao enviar, você concorda com a ${privacidade}.</p>
</form>
<div class="wl-msg wl-msg--ok" role="status" tabindex="-1" data-wl-ok hidden>${fmt(f.sucesso || 'Recebemos o seu contato. Respondemos em breve.')}</div>
</div>
</div></section>`,
    };

    const lista = secoes.some((s) => s.tipo === 'contato') ? secoes : [...secoes, { tipo: 'contato' }];
    const usados = new Set();
    const corpo = lista.map((s) => {
      if (!SECOES[s.tipo]) throw new Error(`Tipo de seção desconhecido: ${s.tipo}`);
      let base = s.id || (s.menu ? slug(s.menu) : s.tipo), idS = base, k = 2;
      while (usados.has(idS)) idS = `${base}-${k++}`;
      usados.add(idS);
      return SECOES[s.tipo]({ ...s, _id: idS });
    }).join('\n');

    // ---- rodapé ----
    const redes = Object.entries(c.redes || {}).filter(([, u]) => u && !marcador(u));
    const NOMES_REDE = { instagram: 'Instagram', linkedin: 'LinkedIn', youtube: 'YouTube', facebook: 'Facebook', tiktok: 'TikTok', x: 'X' };
    const rodape = `<footer class="wl-rod"><div class="wl-wrap"><div class="wl-rod__topo">
<div class="wl-rod__sobre">${logo()}<p>${fmt(c.rodape?.texto || m.descricao || '')}</p>
${redes.length ? `<ul class="wl-redes">${redes.map(([r, u]) => `<li><a ${attrsLink(u)} aria-label="${NOMES_REDE[r] || r} de ${esc(m.nome)}">${icone(r)}</a></li>`).join('')}</ul>` : ''}</div>
<div><h2>Contato</h2><ul>
${linkWa ? `<li><a ${attrsLink(linkWa)} data-track="whatsapp_click">${icone('whatsapp')}WhatsApp</a></li>` : ''}
${ct.telefone ? `<li><a href="tel:+${esc(String(ct.telefone).replace(/\D/g, ''))}">${icone('telefone')}${esc(ct.telefoneExibido || ct.telefone)}</a></li>` : ''}
${ct.email ? `<li><a href="mailto:${esc(ct.email)}">${icone('email')}${esc(ct.email)}</a></li>` : ''}
${ct.cidade ? `<li><span>${icone('mapa')}${esc(ct.cidade)}</span></li>` : ''}
</ul></div>
<div><h2>${esc(c.rodape?.tituloLinks || 'Links')}</h2><ul>${(c.rodape?.links || []).map((l) => `<li><a ${attrsLink(l.url)}>${esc(l.nome)}</a></li>`).join('')}</ul></div>
</div>
<div class="wl-rod__base"><p>© ${new Date().getFullYear()} ${esc(m.razaoSocial || m.nome)}${ct.cnpj ? ` · CNPJ ${esc(ct.cnpj)}` : ''}. Todos os direitos reservados.</p>${site.privacidade ? `<p><a ${attrsLink(site.privacidade)}>Política de Privacidade</a></p>` : ''}</div>
</div></footer>`;

    // ---- barra do celular e pop-up ----
    const barra = linkWa || cta ? `<aside class="wl-barra" aria-label="Atalhos de contato"><a class="wl-btn wl-btn--tinta" href="#contato" data-track="cta_click"><span>${esc(f.botaoCurto || 'Pedir contato')}</span></a>${linkWa ? `<a class="wl-btn wl-btn--wa" ${attrsLink(linkWa)} data-track="whatsapp_click">${icone('whatsapp').replace('class="wl-ico"', 'class="wl-ico wl-btn__ico"')}<span>WhatsApp</span></a>` : ''}</aside>` : '';
    const popup = linkWa && wa.popup !== false ? `<div class="wl-modal" id="wl-wa" role="dialog" aria-modal="true" aria-labelledby="wl-wa-t" hidden data-msg="${esc(wa.mensagem || 'Olá! Sou {nome}, da {empresa}. Vim pelo site e quero saber mais.')}" data-msg-simples="${esc(wa.mensagemSimples || 'Olá! Vim pelo site e quero saber mais.')}">
<div class="wl-modal__fundo" data-wl-fechar></div>
<div class="wl-modal__caixa"><div class="wl-modal__topo"><span class="wl-modal__marca">${icone('whatsapp')}WhatsApp · ${esc(m.nome)}</span><button class="wl-icobtn" type="button" data-wl-fechar aria-label="Fechar">${icone('fechar')}</button></div>
<div class="wl-modal__corpo"><h2 id="wl-wa-t">Antes de abrir a conversa</h2><p>Deixe seus dados para a gente já saber com quem está falando.</p>
<form class="wl-form" method="post" action="${esc(f.acao || '#')}" data-pagina="${esc(id)}" novalidate>
${camposHtml([...CAMPOS_BASE, { nome: 'empresa', rotulo: 'Empresa', tipo: 'text', autocomplete: 'organization', placeholder: 'Nome da empresa', obrigatorio: false }], 'w')}
${isca.replace(/%id%/g, 'w')}
<div class="wl-msg wl-msg--erro" role="alert" data-wl-erro hidden></div>
${btnEnviar('wl-btn--wa', 'Abrir o WhatsApp', icone('whatsapp'))}
<p class="wl-form__legal">Ao continuar, você concorda com a ${privacidade}.</p>
</form></div></div></div>` : '';
    // ---- dados estruturados ----
    const faqs = secoes.filter((s) => s.tipo === 'faq').flatMap((s) => s.itens || []);
    const preco = secoes.find((s) => s.tipo === 'preco' && (s.min || s.max));
    const sameAs = redes.map(([, u]) => u);
    const orgId = `${urlBase}/#organizacao`;
    const grafo = [
      { '@type': ['Organization', 'ProfessionalService'], '@id': orgId, name: m.nome, legalName: m.razaoSocial || undefined, description: semFmt(m.descricao || ''), url: urlBase + '/', ...(ct.email && { email: ct.email }), ...(ct.telefone && { telephone: '+' + String(ct.telefone).replace(/\D/g, '') }), ...(ct.cidade && { address: { '@type': 'PostalAddress', addressLocality: ct.cidade, addressCountry: 'BR' } }), ...(site.areaAtendida && { areaServed: site.areaAtendida }), ...(sameAs.length && { sameAs }), ...(ct.cnpj && { taxID: ct.cnpj }) },
      { '@type': 'WebSite', '@id': `${urlBase}/#site`, url: urlBase + '/', name: m.nome, inLanguage: site.idioma || 'pt-BR', publisher: { '@id': orgId } },
      { '@type': 'WebPage', '@id': `${urlPagina}#pagina`, url: urlPagina, name: c.seo?.titulo, description: c.seo?.descricao, isPartOf: { '@id': `${urlBase}/#site` }, inLanguage: site.idioma || 'pt-BR' },
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Início', item: urlBase + '/' }, ...(caminho !== '/' ? [{ '@type': 'ListItem', position: 2, name: c.pagina?.nome || m.nome, item: urlPagina }] : [])] },
      ...menuServ.length || c.pagina?.nome ? [{ '@type': 'Service', name: c.pagina?.nome || m.nome, provider: { '@id': orgId }, ...(site.areaAtendida && { areaServed: site.areaAtendida }), ...(preco && { offers: { '@type': 'AggregateOffer', priceCurrency: 'BRL', ...(preco.min && { lowPrice: preco.min }), ...(preco.max && { highPrice: preco.max }) } }) }] : [],
      ...(faqs.length ? [{ '@type': 'FAQPage', mainEntity: faqs.map((q) => ({ '@type': 'Question', name: q.pergunta, acceptedAnswer: { '@type': 'Answer', text: semFmt(q.resposta) } })) }] : []),
    ];
    const jsonld = JSON.stringify({ '@context': 'https://schema.org', '@graph': grafo }).replace(/</g, '\\u003c');

    const seo = c.seo || {};
    const imgSocial = seo.imagem ? (externo(seo.imagem) ? seo.imagem : urlBase + '/' + seo.imagem.replace(/^\//, '')) : null;
    const scriptTema = `(function(h){h.className=h.className.replace('no-js','js');${botaoTema ? `var t;try{t=localStorage.getItem('wl_tema')}catch(e){}if(t==='claro'||t==='escuro'){h.classList.remove('wl-claro','wl-escuro');h.classList.add('wl-'+t)}` : ''}})(document.documentElement)`;
    const corTemaClaro = '#FFFFFF', corTemaEscuro = '#09090D';

    return `<!doctype html>
<html lang="${esc(site.idioma || 'pt-BR')}" class="wl wl-${padrao} no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(seo.titulo || m.nome)}</title>
<meta name="description" content="${esc(seo.descricao || semFmt(m.descricao || ''))}">
${urlBase ? `<link rel="canonical" href="${esc(urlPagina)}">` : ''}
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="theme-color" content="${padrao === 'escuro' ? corTemaEscuro : corTemaClaro}" data-claro="${corTemaClaro}" data-escuro="${corTemaEscuro}">
<meta property="og:type" content="website">
<meta property="og:locale" content="${esc((site.idioma || 'pt-BR').replace('-', '_'))}">
<meta property="og:site_name" content="${esc(m.nome)}">
<meta property="og:title" content="${esc(seo.tituloSocial || seo.titulo || m.nome)}">
<meta property="og:description" content="${esc(seo.descricaoSocial || seo.descricao || '')}">
${urlBase ? `<meta property="og:url" content="${esc(urlPagina)}">` : ''}
${imgSocial ? `<meta property="og:image" content="${esc(imgSocial)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:image" content="${esc(imgSocial)}">` : ''}
<meta name="twitter:card" content="summary_large_image">
${favicon ? `<link rel="icon" href="${favicon}"${(m.favicon || m.simbolo || '').endsWith('.svg') ? ' type="image/svg+xml"' : ''}>` : ''}
${unico ? '' : `<link rel="preload" href="${fonteUrl}" as="font" type="font/woff2" crossorigin>`}
<script>${scriptTema}</script>
<style>@font-face{font-family:'Marca';src:url(${unico ? fonteUrl : `'${fonteUrl}'`}) format('woff2');font-weight:${esc(pesos)};font-style:normal;font-display:swap}
${serifCss}
${css}
${tema.css}
${cssForma(t.forma)}</style>
<script type="application/ld+json">${jsonld}</script>
</head>
<body>
<a class="wl-pular" href="#conteudo">Pular para o conteúdo</a>
${c.pagina?.aviso ? `<aside class="wl-aviso" aria-label="Aviso">${fmt(c.pagina.aviso)}</aside>` : ''}
${cabecalho}
<main id="conteudo" tabindex="-1">
${corpo}
</main>
${rodape}
${barra}
${popup}
<script>${js}</script>
</body>
</html>
`;
  }

  // ---- gravação ----
  const dist = join(pasta, 'dist');
  rmSync(dist, { recursive: true, force: true });
  mkdirSync(join(dist, 'fonts'), { recursive: true });
  writeFileSync(join(dist, 'index.html'), html('dist'));
  copyFileSync(fonteArq, join(dist, 'fonts', basename(fonteArq)));
  for (const [a] of serifArqs) copyFileSync(a, join(dist, 'fonts', basename(a)));
  for (const p of [m.logo, m.logoEscuro, m.favicon || m.simbolo].filter(Boolean)) {
    const abs = caminhoArq(p);
    if (existsSync(abs)) { mkdirSync(join(dist, 'marca'), { recursive: true }); copyFileSync(abs, join(dist, 'marca', basename(p))); }
  }
  for (const s of secoes.filter((s) => s.tipo === 'pessoas')) for (const p of s.itens || []) if (p.foto && existsSync(caminhoArq(p.foto))) { mkdirSync(join(dist, 'fotos'), { recursive: true }); copyFileSync(caminhoArq(p.foto), join(dist, 'fotos', basename(p.foto))); }

  const hoje = new Date().toISOString().slice(0, 10);
  writeFileSync(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\n# Robôs de busca e de IA liberados\nUser-agent: GPTBot\nAllow: /\nUser-agent: OAI-SearchBot\nAllow: /\nUser-agent: ClaudeBot\nAllow: /\nUser-agent: PerplexityBot\nAllow: /\nUser-agent: Google-Extended\nAllow: /\nUser-agent: Applebot-Extended\nAllow: /\nUser-agent: Bingbot\nAllow: /\n${urlBase ? `\nSitemap: ${urlBase}/sitemap.xml\n` : ''}`);
  writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${esc(urlPagina)}</loc><lastmod>${hoje}</lastmod></url>\n</urlset>\n`);
  const def = secoes.find((s) => s.tipo === 'definicao');
  const faqs = secoes.filter((s) => s.tipo === 'faq').flatMap((s) => s.itens || []);
  const llms = [`# ${m.nome}`, '', `> ${semFmt(m.descricao || m.slogan || '')}`, '',
    site.areaAtendida ? `Área atendida: ${[].concat(site.areaAtendida).join(', ')}` : '',
    ct.email ? `Contato: ${ct.email}${numeroWa ? ` · WhatsApp +${numeroWa}` : ''}` : '', '',
    (c.menu?.servicos || []).length ? '## Serviços\n\n' + c.menu.servicos.map((s) => `- [${s.nome}](${externo(s.url) ? s.url : urlBase + s.url})${s.desc ? `: ${s.desc}` : ''}`).join('\n') : '',
    def ? `\n## ${semFmt(def.titulo)}\n\n${(def.paragrafos || []).map(semFmt).join('\n\n')}` : '',
    faqs.length ? '\n## Perguntas frequentes\n\n' + faqs.map((q) => `### ${q.pergunta}\n\n${semFmt(q.resposta)}`).join('\n\n') : '',
  ].filter((l) => l !== null).join('\n').replace(/\n{3,}/g, '\n\n');
  writeFileSync(join(dist, 'llms.txt'), llms.trim() + '\n');

  mkdirSync(join(RAIZ, 'demos'), { recursive: true });
  const demo = join(RAIZ, 'demos', `${id}.html`);
  writeFileSync(demo, html('demo'));

  // Registro da versão do núcleo usada pelo cliente
  writeFileSync(join(pasta, 'versao-nucleo.txt'), `${VERSAO_NUCLEO}\n`);

  return { id, dist, demo, tema, estilo, pendentes };
}

// CLI
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const arq = process.argv[2];
  if (!arq) { console.error('Uso: node ferramentas/montar.mjs clientes/<cliente>/cliente.json'); process.exit(1); }
  try {
    const r = montar(arq);
    console.log(`\nCliente: ${r.id}  (núcleo ${VERSAO_NUCLEO}, fundo "${r.estilo}")`);
    r.tema.relatorio.forEach((x) => console.log('  ' + x.linha));
    if (r.tema.avisos) console.log(`  ${r.tema.avisos} aviso(s) de contraste: revise a cor.`);
    if (r.pendentes.length) {
      console.log(`\n  PENDENTE (${r.pendentes.length} campo(s) com marcador [...]): não publique antes de resolver.`);
      r.pendentes.forEach((p) => console.log('   - ' + p));
    }
    console.log(`\n  Site:  ${relative(process.cwd(), r.dist)}/`);
    console.log(`  Demo:  ${relative(process.cwd(), r.demo)}\n`);
  } catch (e) {
    console.error('Erro: ' + e.message);
    process.exit(1);
  }
}
