/* Núcleo white label · site.js · v3.0.0 · sem bibliotecas */
(function () {
  'use strict';
  var d = document, html = d.documentElement, w = window;
  w.dataLayer = w.dataLayer || [];
  function evento(nome, dados) { var o = { event: nome }; for (var k in dados || {}) o[k] = dados[k]; w.dataLayer.push(o); }
  function guardar(area, k, v) { try { w[area].setItem(k, v); } catch (e) {} }
  function ler(area, k) { try { return w[area].getItem(k); } catch (e) { return null; } }
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var celular = w.matchMedia('all'); // menu em tela cheia em todas as larguras

  /* Tema claro/escuro */
  $$('[data-wl-tema]').forEach(function (b) {
    function rotulo() { b.setAttribute('aria-label', html.classList.contains('wl-escuro') ? 'Usar tema claro' : 'Usar tema escuro'); }
    rotulo();
    b.addEventListener('click', function () {
      var escuro = !html.classList.contains('wl-escuro');
      html.classList.toggle('wl-escuro', escuro); html.classList.toggle('wl-claro', !escuro);
      guardar('localStorage', 'wl_tema', escuro ? 'escuro' : 'claro');
      var meta = $('meta[name="theme-color"]'); if (meta && meta.dataset[escuro ? 'escuro' : 'claro']) meta.content = meta.dataset[escuro ? 'escuro' : 'claro'];
      rotulo(); evento('theme_change', { theme: escuro ? 'dark' : 'light' });
    });
  });

  /* Menu e submenus */
  var nav = $('#wl-nav'), burger = $('#wl-burger');
  var subs = $$('.wl-nav__abrir');
  function fecharSubs(exceto) {
    subs.forEach(function (b) { if (b !== exceto) { b.setAttribute('aria-expanded', 'false'); d.getElementById(b.getAttribute('aria-controls')).hidden = true; } });
  }
  subs.forEach(function (b) {
    var sub = d.getElementById(b.getAttribute('aria-controls'));
    sub.hidden = true;
    function abrir(sim) { fecharSubs(b); b.setAttribute('aria-expanded', String(sim)); sub.hidden = !sim; }
    b.addEventListener('click', function () { abrir(b.getAttribute('aria-expanded') !== 'true'); });
    var item = b.parentNode, t;
    item.addEventListener('mouseenter', function () { if (!celular.matches && w.matchMedia('(hover: hover)').matches) { clearTimeout(t); abrir(true); } });
    item.addEventListener('mouseleave', function () { if (!celular.matches && w.matchMedia('(hover: hover)').matches) t = setTimeout(function () { abrir(false); }, 160); });
    sub.addEventListener('click', function (e) { if (e.target.closest('a')) { abrir(false); if (celular.matches) menu(false); } });
  });
  d.addEventListener('click', function (e) { if (!e.target.closest('.wl-nav__item')) fecharSubs(); });

  function menu(abrir) {
    if (!nav || !burger) return;
    nav.hidden = !abrir; burger.setAttribute('aria-expanded', String(abrir));
    burger.setAttribute('aria-label', abrir ? 'Fechar menu' : 'Abrir menu');
    $('.wl-ico--menu', burger).style.display = abrir ? 'none' : '';
    $('.wl-ico--fechar', burger).style.display = abrir ? '' : 'none';
    d.body.style.overflow = abrir ? 'hidden' : '';
    if (abrir) { var primeiro = $('a', nav); if (primeiro) primeiro.focus(); }
  }
  // Tab no último link do menu volta para o botão de fechar (o foco não escapa para a página)
  if (nav) nav.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab' || nav.hidden) return;
    var links = $$('a', nav), ultimo = links[links.length - 1];
    if (!e.shiftKey && d.activeElement === ultimo) { e.preventDefault(); burger.focus(); }
    else if (e.shiftKey && d.activeElement === links[0]) { e.preventDefault(); burger.focus(); }
  });
  function ajustarMenu() { if (!nav) return; if (celular.matches) menu(false); else { nav.hidden = false; d.body.style.overflow = ''; } }
  if (burger) burger.addEventListener('click', function () { menu(nav.hidden); });
  if (nav) nav.addEventListener('click', function (e) { var a = e.target.closest('a'); if (a && celular.matches && !a.closest('.wl-sub')) menu(false); });
  ajustarMenu();
  (celular.addEventListener ? celular.addEventListener('change', ajustarMenu) : celular.addListener(ajustarMenu));
  d.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var aberto = subs.filter(function (b) { return b.getAttribute('aria-expanded') === 'true'; })[0];
    if (aberto) { fecharSubs(); aberto.focus(); return; }
    if (burger && celular.matches && !nav.hidden) { menu(false); burger.focus(); }
  });

  /* Cabeçalho ao rolar e barra do celular */
  var cab = $('.wl-cab'), barra = $('.wl-barra'), topo = $('.wl-topo');
  function aoRolar() {
    var y = w.scrollY || w.pageYOffset;
    if (cab) cab.classList.toggle('is-rolado', y > 8);
    if (barra && topo) barra.classList.toggle('is-visivel', y > topo.offsetTop + topo.offsetHeight - 80);
  }
  var barraProg = $('.wl-progresso');
  function progresso() {
    if (!barraProg) return;
    var h = d.documentElement.scrollHeight - w.innerHeight;
    barraProg.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, (w.scrollY || 0) / h) : 0) + ')';
  }
  w.addEventListener('scroll', function () { aoRolar(); progresso(); }, { passive: true }); aoRolar(); progresso();

  /* Seção atual marcada no menu */
  var linksPag = $$('.wl-nav__pag a');
  if (linksPag.length && 'IntersectionObserver' in w) {
    var spy = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        linksPag.forEach(function (a) { if (a.getAttribute('href') === '#' + e.target.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    linksPag.forEach(function (a) { var s = d.getElementById(a.getAttribute('href').slice(1)); if (s) spy.observe(s); });
  }

  /* Entrada dos blocos */
  var rv = $$('.rv');
  if ('IntersectionObserver' in w) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-visto'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add('is-visto'); });

  /* Abas (serviços) */
  $$('[data-wl-abas]').forEach(function (box) {
    var lista = $('[role="tablist"]', box), abas = $$('[role="tab"]', box), paineis = $$('[data-wl-painel]', box);
    var largo = w.matchMedia('(min-width: 1024px)'), atual = 0;
    // Computador: abas. Celular: todos os serviços empilhados, sem precisar tocar em nada.
    function modo() {
      var abasLigadas = largo.matches;
      lista.hidden = !abasLigadas;
      box.classList.toggle('is-abas', abasLigadas);
      paineis.forEach(function (p, i) {
        if (abasLigadas) { p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', abas[i].id); p.tabIndex = 0; p.hidden = i !== atual; }
        else { p.removeAttribute('role'); p.removeAttribute('aria-labelledby'); p.removeAttribute('tabindex'); p.hidden = false; }
      });
    }
    function ativar(i, foco) {
      atual = i;
      abas.forEach(function (a, j) { a.setAttribute('aria-selected', String(i === j)); a.tabIndex = i === j ? 0 : -1; paineis[j].hidden = i !== j; });
      if (foco) abas[i].focus();
    }
    modo();
    (largo.addEventListener ? largo.addEventListener('change', modo) : largo.addListener(modo));
    abas.forEach(function (a, i) {
      a.addEventListener('click', function () { ativar(i); });
      a.addEventListener('keydown', function (e) {
        var n = abas.length, k = e.key, j = null;
        if (k === 'ArrowDown' || k === 'ArrowRight') j = (i + 1) % n;
        else if (k === 'ArrowUp' || k === 'ArrowLeft') j = (i - 1 + n) % n;
        else if (k === 'Home') j = 0; else if (k === 'End') j = n - 1;
        if (j !== null) { e.preventDefault(); ativar(j, true); }
      });
    });
  });

  /* Faixa de clientes: pausa */
  $$('[data-wl-pausa]').forEach(function (b) {
    var m = d.getElementById(b.getAttribute('aria-controls'));
    b.addEventListener('click', function () {
      var p = m.classList.toggle('is-pausado');
      b.setAttribute('aria-pressed', String(p));
      b.setAttribute('aria-label', p ? 'Retomar animação dos clientes' : 'Pausar animação dos clientes');
      $('.wl-ico--pausa', b).style.display = p ? 'none' : ''; $('.wl-ico--play', b).style.display = p ? '' : 'none';
    });
  });

  /* Origem do lead (UTM, gclid, fbclid) */
  var CHAVES = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid'];
  var qs = new URLSearchParams(w.location.search);
  CHAVES.forEach(function (k) { if (qs.get(k)) guardar('sessionStorage', 'wl_' + k, qs.get(k)); });
  if (!ler('sessionStorage', 'wl_referrer')) guardar('sessionStorage', 'wl_referrer', d.referrer || '');
  function origem() {
    var o = { page_url: w.location.href, referrer: ler('sessionStorage', 'wl_referrer') || '', wl_js: 'ok' };
    CHAVES.forEach(function (k) { o[k] = ler('sessionStorage', 'wl_' + k) || ''; });
    return o;
  }

  /* Máscara de telefone (BR) */
  function mascara(v) {
    v = v.replace(/\D/g, '').slice(0, 11);
    if (v.length > 10) return v.replace(/(\d{2})(\d{5})(\d{0,4})/, '($1) $2-$3');
    if (v.length > 6) return v.replace(/(\d{2})(\d{4})(\d{0,4})/, '($1) $2-$3');
    if (v.length > 2) return v.replace(/(\d{2})(\d{0,5})/, '($1) $2');
    return v.replace(/(\d{0,2})/, v.length ? '($1' : '');
  }
  $$('input[type="tel"]').forEach(function (i) { i.addEventListener('input', function () { i.value = mascara(i.value); }); });

  // Valida um campo e mostra a mensagem logo abaixo dele
  function checar(c) {
    var v = c.value.trim(), msg = '';
    var rotulo = ((c.form.querySelector('label[for="' + c.id + '"]') || {}).textContent || 'este campo').replace(/\s*\(opcional\)/, '');
    if (c.required && !v) msg = c.tagName === 'SELECT' ? 'Escolha uma opção em "' + rotulo + '".' : 'Preencha o campo "' + rotulo + '".';
    else if (v && c.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) msg = 'Digite um e-mail válido, como nome@empresa.com.br.';
    else if (v && c.type === 'tel' && v.replace(/\D/g, '').length < 10) msg = 'Digite o WhatsApp com DDD (10 ou 11 números).';
    var id = c.id + '-erro', el = d.getElementById(id);
    if (msg) {
      if (!el) { el = d.createElement('p'); el.id = id; el.className = 'wl-campo__erro'; c.parentNode.appendChild(el); }
      el.textContent = msg; c.setAttribute('aria-invalid', 'true'); c.setAttribute('aria-describedby', id);
    } else {
      if (el) el.remove(); c.removeAttribute('aria-invalid'); c.removeAttribute('aria-describedby');
    }
    return !msg;
  }
  function validar(form) {
    var erros = $$('input:not([type="hidden"]):not([name="website_confirm"]), select', form).filter(function (c) { return !checar(c); });
    if (!form.dataset.tentou) {
      form.dataset.tentou = '1';
      // Depois da primeira tentativa, cada campo se corrige enquanto a pessoa digita
      $$('input, select', form).forEach(function (c) { c.addEventListener(c.tagName === 'SELECT' ? 'change' : 'input', function () { checar(c); }); });
    }
    form.dataset.erros = erros.length;
    return erros[0] || null;
  }
  function preencherOrigem(form) {
    var o = origem();
    for (var k in o) {
      var c = form.querySelector('input[name="' + k + '"]');
      if (!c) { c = d.createElement('input'); c.type = 'hidden'; c.name = k; form.appendChild(c); }
      c.value = o[k];
    }
  }
  function enviarSegundoPlano(acao, dados) {
    if (!acao || acao === '#') return;
    try {
      var fd = new FormData(); for (var k in dados) fd.append(k, dados[k]);
      if (navigator.sendBeacon) navigator.sendBeacon(acao, fd);
      else fetch(acao, { method: 'POST', body: fd, mode: 'no-cors', keepalive: true });
    } catch (e) {}
  }

  /* Formulário principal */
  $$('form[data-wl-form]').forEach(function (form) {
    var ok = $('[data-wl-ok]', form.parentNode), err = $('[data-wl-erro]', form.parentNode), btn = $('button[type="submit"]', form);
    if (qs.get('enviado') === '1' && ok) { ok.hidden = false; evento('lead_success', { form: 'principal' }); }
    if (qs.get('erro') && err) err.hidden = false;
    form.addEventListener('submit', function (e) {
      var campo = validar(form);
      if (campo) {
        e.preventDefault(); var n = +form.dataset.erros; err.textContent = n > 1 ? 'Faltam ' + n + ' campos. Veja as indicações abaixo de cada um.' : 'Falta 1 campo. Veja a indicação abaixo dele.';
        err.hidden = false; campo.focus(); return;
      }
      err.hidden = true; preencherOrigem(form);
      evento('form_submit', { form: 'principal' });
      btn.disabled = true; btn.setAttribute('aria-busy', 'true');
      var dados = {}; new FormData(form).forEach(function (v, k) { dados[k] = v; });
      guardar('localStorage', 'wl_lead', JSON.stringify({ nome: dados.nome, email: dados.email, whatsapp: dados.whatsapp, empresa: dados.empresa || '' }));
      var acao = form.getAttribute('action');
      if (!acao || acao === '#') { // demonstração: sem servidor
        e.preventDefault();
        setTimeout(function () { form.hidden = true; ok.hidden = false; ok.focus(); evento('lead_success', { form: 'principal' }); }, 500);
      }
    });
  });

  /* WhatsApp com pop-up de lead */
  var modal = $('#wl-wa'), ultimoFoco = null, linkPendente = null;
  function linkWa(base, lead) {
    var msg = modal ? (lead && lead.nome ? modal.dataset.msg : modal.dataset.msgSimples) : '';
    msg = (msg || '').replace(/\{nome\}/g, lead && lead.nome ? lead.nome.split(' ')[0] : '').replace(/\{empresa\}/g, lead && lead.empresa ? lead.empresa : 'minha empresa');
    var u = base.split('?')[0];
    return msg ? u + '?text=' + encodeURIComponent(msg) : base;
  }
  function abrirWa(href, lead) {
    evento('whatsapp_click', {});
    w.open(linkWa(href, lead), '_blank', 'noopener');
  }
  function fecharModal() {
    modal.hidden = true; d.body.style.overflow = '';
    if (ultimoFoco) ultimoFoco.focus();
  }
  if (modal) {
    d.addEventListener('click', function (e) {
      var a = e.target.closest('a[href*="wa.me/"]');
      if (!a || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      var lead = null; try { lead = JSON.parse(ler('localStorage', 'wl_lead') || 'null'); } catch (x) {}
      if (lead && lead.nome) { abrirWa(a.href, lead); return; }
      linkPendente = a.href; ultimoFoco = a;
      modal.hidden = false; d.body.style.overflow = 'hidden';
      evento('whatsapp_popup', {});
      var p = $('input', modal); if (p) p.focus();
    });
    $$('[data-wl-fechar]', modal).forEach(function (b) { b.addEventListener('click', fecharModal); });
    modal.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { fecharModal(); return; }
      if (e.key !== 'Tab') return;
      var f = $$('button, input, select, a[href]', modal).filter(function (x) { return !x.disabled && x.offsetParent; });
      var p = f[0], u = f[f.length - 1];
      if (e.shiftKey && d.activeElement === p) { e.preventDefault(); u.focus(); }
      else if (!e.shiftKey && d.activeElement === u) { e.preventDefault(); p.focus(); }
    });
    var fw = $('form', modal);
    fw.addEventListener('submit', function (e) {
      e.preventDefault();
      var campo = validar(fw), err = $('[data-wl-erro]', modal);
      if (campo) { err.textContent = 'Preencha nome, e-mail e WhatsApp para continuar.'; err.hidden = false; campo.focus(); return; }
      var dados = { origem: 'whatsapp', pagina: fw.dataset.pagina || '', lang: html.lang };
      new FormData(fw).forEach(function (v, k) { dados[k] = v; });
      var o = origem(); for (var k in o) dados[k] = o[k];
      var lead = { nome: dados.nome, email: dados.email, whatsapp: dados.whatsapp, empresa: dados.empresa || '' };
      guardar('localStorage', 'wl_lead', JSON.stringify(lead));
      if (!dados.website_confirm) enviarSegundoPlano(fw.getAttribute('action'), dados);
      evento('whatsapp_lead', {});
      fecharModal(); abrirWa(linkPendente, lead);
    });
  }

  /* Eventos dos botões */
  d.addEventListener('click', function (e) {
    var el = e.target.closest('[data-track]');
    if (el) evento(el.dataset.track, { label: (el.textContent || '').trim().slice(0, 60), href: el.getAttribute('href') || '' });
  });
})();
