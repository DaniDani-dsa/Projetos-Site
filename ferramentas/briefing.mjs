#!/usr/bin/env node
// Briefing guiado: faz as perguntas na ordem certa (nome e logomarca primeiro),
// cria a pasta do cliente a partir do _modelo e grava o cliente.json.
// Uso: node ferramentas/briefing.mjs
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from 'node:fs';
import { resolve, join, basename, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gerarTema } from './gerar-tema.mjs';
import { ESTILOS, estiloSugerido, FORMAS } from './fundos.mjs';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const rl = stdin.isTTY ? createInterface({ input: stdin, output: stdout }) : null;
const linhas = stdin.isTTY ? null : readFileSync(0, 'utf8').split('\n'); // respostas por arquivo: node briefing.mjs < respostas.txt
let iLinha = 0;
async function perguntar(texto, { padrao = '', obrigatorio = false, validar } = {}) {
  for (;;) {
    const rotulo = `${texto}${padrao ? ` [${padrao}]` : ''}: `;
    let r;
    if (linhas) { r = (linhas[iLinha++] ?? '').trim(); stdout.write(rotulo + r + '\n'); }
    else r = (await rl.question(rotulo)).trim();
    if (!r) r = padrao;
    if (!r && obrigatorio) { console.log('  Obrigatório.'); if (linhas && iLinha >= linhas.length) process.exit(1); continue; }
    const erro = r && validar ? validar(r) : null;
    if (erro) { console.log('  ' + erro); if (linhas && iLinha >= linhas.length) process.exit(1); continue; }
    return r;
  }
}
const simNao = async (t, p = 's') => /^s/i.test(await perguntar(`${t} (s/n)`, { padrao: p }));
const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const titulo = (t) => console.log(`\n── ${t} ${'─'.repeat(Math.max(0, 50 - t.length))}`);
const arquivoExiste = (p) => (existsSync(resolve(p)) ? null : `Arquivo não encontrado: ${p}`);
const ehImagem = (p) => (['.svg', '.png', '.webp', '.jpg', '.jpeg'].includes(extname(p).toLowerCase()) ? null : 'Use SVG (melhor), PNG, WEBP ou JPG.');

console.log(`
Briefing do site
Responda o que souber agora. Enter vazio deixa o campo como pendente.
Nunca digite senhas aqui: acessos são sempre por convite.`);

const pendencias = [];
const c = JSON.parse(readFileSync(join(RAIZ, 'clientes', '_modelo', 'cliente.json'), 'utf8'));

// 1. Nome
titulo('1. Nome da marca');
const nome = await perguntar('Nome da marca (como aparece para o cliente)', { obrigatorio: true });
const id = await perguntar('Nome da pasta do cliente', { padrao: slug(nome) , validar: (v) => (/^[a-z0-9-]+$/.test(v) ? null : 'Só letras minúsculas, números e hífen.') });
const pasta = join(RAIZ, 'clientes', id);
if (existsSync(join(pasta, 'cliente.json')) && !(await simNao(`A pasta clientes/${id} já existe. Sobrescrever o cliente.json?`, 'n'))) { console.log('Nada foi alterado.'); process.exit(0); }
mkdirSync(join(pasta, 'marca'), { recursive: true });
c.marca.nome = nome;
c.marca.razaoSocial = await perguntar('Razão social', { padrao: nome });
c.contato.cnpj = await perguntar('CNPJ (opcional)');

// 2. Logomarca
titulo('2. Logomarca');
console.log('Envie de preferência em vetor (SVG). Sem vetor: PNG transparente com 2000 px de largura ou mais.');
const copiar = (orig, nomeDestino) => {
  const destino = join(pasta, 'marca', nomeDestino + extname(orig).toLowerCase());
  copyFileSync(resolve(orig), destino);
  return 'marca/' + basename(destino);
};
const temLogo = await simNao('O cliente já mandou o arquivo da logomarca?', 'n');
if (temLogo) {
  const claro = await perguntar('Caminho do logo para FUNDO CLARO (vazio se não tiver)', { validar: (v) => arquivoExiste(v) || ehImagem(v) });
  const escuro = await perguntar('Caminho do logo para FUNDO ESCURO / versão branca (vazio se não tiver)', { validar: (v) => arquivoExiste(v) || ehImagem(v) });
  if (claro) c.marca.logo = copiar(claro, 'logo-claro'); else delete c.marca.logo;
  if (escuro) c.marca.logoEscuro = copiar(escuro, 'logo-escuro'); else delete c.marca.logoEscuro;
  if (!claro && escuro) console.log('  Só a versão branca: no tema claro o logo é mostrado em preto automaticamente.');
  if (!claro && !escuro) pendencias.push('Logomarca: arquivos não informados');
  else if (!/\.svg$/i.test(claro || escuro)) pendencias.push('Logomarca: pedir a versão em vetor (SVG)');
  if (!claro || !escuro) pendencias.push('Logomarca: pedir a versão para ' + (!claro ? 'fundo claro' : 'fundo escuro'));
  const simb = await perguntar('Caminho do símbolo / favicon 512 x 512 (vazio se não tiver)', { validar: (v) => arquivoExiste(v) || ehImagem(v) });
  if (simb) c.marca.simbolo = copiar(simb, 'simbolo'); else { delete c.marca.simbolo; pendencias.push('Favicon / símbolo 512 x 512'); }
} else {
  delete c.marca.logo; delete c.marca.logoEscuro; delete c.marca.simbolo;
  const partes = nome.split(' ');
  const sugestao = partes.length > 1 ? `${partes.slice(0, -1).join(' ')} | ${partes.at(-1)}` : nome;
  const lt = await perguntar('Logo em texto enquanto o arquivo não chega. Separe a parte colorida com "|"', { padrao: sugestao });
  c.marca.logoTexto = lt.split('|').map((s) => s.trim()).filter(Boolean);
  pendencias.push('Logomarca: arquivo não recebido (usando logo em texto, combinar por escrito)');
}

// 3. Segmento e descrição
titulo('3. Empresa e segmento');
c.marca.segmento = await perguntar('Segmento (ex.: contabilidade, clínica, energia solar, software)', { obrigatorio: true });
c.marca.descricao = await perguntar('O que a empresa faz, para quem e onde (1 ou 2 frases)');
if (!c.marca.descricao) pendencias.push('Descrição da empresa');
c.marca.slogan = await perguntar('Slogan (opcional)');
c.site.areaAtendida = await perguntar('Cidades, estados ou países atendidos', { padrao: 'Brasil' });

// 4. Identidade visual
titulo('4. Cores e estilo');
const cor = await perguntar('Cor principal em hexadecimal (ex.: #1D4ED8)', { obrigatorio: true, validar: (v) => (/^#?[0-9a-f]{3}([0-9a-f]{3})?$/i.test(v) ? null : 'Use hexadecimal, ex.: #1D4ED8') });
c.tema.cor = cor.startsWith('#') ? cor.toUpperCase() : '#' + cor.toUpperCase();
const { relatorio, cores } = gerarTema({ cor: c.tema.cor });
console.log(`  Texto do botão: ${cores.onBrand === '#FFFFFF' ? 'branco' : 'escuro (cor clara)'} · marca como texto: ${cores.inkLight} (claro) e ${cores.inkDark} (escuro)`);
relatorio.filter((r) => !r.ok).forEach((r) => console.log('  ' + r.linha));
c.tema.padrao = /^e/i.test(await perguntar('Tema principal: claro ou escuro', { padrao: 'claro' })) ? 'escuro' : 'claro';
c.tema.botaoTema = await simNao('Mostrar o botão de trocar tema?');
c.tema.forma = await perguntar(`Forma dos botões (${Object.keys(FORMAS).join(', ')})`, { padrao: 'pilula', validar: (v) => (FORMAS[v] ? null : 'Opção inválida.') });
const sug = estiloSugerido(c.marca.segmento);
c.tema.fundo.estilo = await perguntar(`Fundo (${ESTILOS.join(', ')})`, { padrao: sug, validar: (v) => (ESTILOS.includes(v) ? null : 'Estilo inválido.') });
c.tema.fundo.semente = nome;
c.tema.fundo.brilho = await perguntar('Brilho do fundo (suave, forte, nenhum)', { padrao: 'suave', validar: (v) => (['suave', 'forte', 'nenhum'].includes(v) ? null : 'Opção inválida.') });
c.tema.raio = { pilula: 22, arredondado: 16, reto: 10 }[c.tema.forma];

// 5. Contato
titulo('5. Contato');
const zap = await perguntar('WhatsApp comercial com DDD (ex.: 11 91234-5678)');
c.contato.whatsapp = zap ? (zap.replace(/\D/g, '').startsWith('55') ? '' : '55') + zap.replace(/\D/g, '') : '';
if (!zap) pendencias.push('WhatsApp comercial');
c.contato.telefoneExibido = await perguntar('Telefone exibido no site (opcional)');
c.contato.telefone = c.contato.telefoneExibido ? '55' + c.contato.telefoneExibido.replace(/\D/g, '') : '';
c.contato.email = await perguntar('E-mail comercial', { validar: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? null : 'E-mail inválido.') });
if (!c.contato.email) pendencias.push('E-mail comercial');
c.contato.cidade = await perguntar('Cidade e estado (opcional)');
const dom = await perguntar('Domínio do site (ex.: empresa.com.br)');
c.site.url = dom ? 'https://' + dom.replace(/^https?:\/\//, '').replace(/\/$/, '') : '';
if (!dom) pendencias.push('Domínio do site');
for (const rede of ['instagram', 'linkedin', 'youtube', 'facebook', 'tiktok']) c.redes[rede] = await perguntar(`Link do ${rede} (opcional)`);
c.redes.x = '';

// Ajustes de textos que dependem do nome
c.whatsapp.mensagem = `Olá! Sou {nome}, da {empresa}. Vim pelo site da ${nome} e quero saber mais.`;
c.whatsapp.mensagemSimples = `Olá! Vim pelo site da ${nome} e quero saber mais.`;
c.pagina.id = id;
c.pagina.nome = nome;
c.rodape.texto = c.marca.descricao;
c.rodape.links = [{ nome: 'Política de Privacidade', url: '/politica-de-privacidade/' }];
pendencias.push('Textos das seções, serviços, perguntas frequentes e SEO (campos com [...] no cliente.json)');
pendencias.push('Destino dos leads (formulario.acao) e acessos por convite (GA4, GTM, Search Console, CRM)');

writeFileSync(join(pasta, 'cliente.json'), JSON.stringify(c, null, 2) + '\n');
const md = `# Briefing: ${nome}

Gerado em ${new Date().toISOString().slice(0, 10)} pelo \`ferramentas/briefing.mjs\`.

## Pendências

${pendencias.map((p) => `- [ ] ${p}`).join('\n')}

Peça o restante pelo \`BRIEFING-DO-CLIENTE.md\` (seções 5 a 15).
`;
writeFileSync(join(pasta, 'PENDENCIAS.md'), md);
rl?.close();

console.log(`
Pronto. Criado clientes/${id}/cliente.json e clientes/${id}/PENDENCIAS.md

Pendências (${pendencias.length}):
${pendencias.map((p) => '  - ' + p).join('\n')}

Próximo passo:
  node ferramentas/montar.mjs clientes/${id}/cliente.json
`);
