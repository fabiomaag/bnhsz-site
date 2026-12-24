// Monta a página do site (index.html) juntando as partes.
// Uso: node montar.mjs [pasta-de-saida]   (padrão: publicar/)
// (monta também a página do chat do BNH: chat/pagina.html vira chat/index.html)
// - "<!--@incluir css/-->" vira o conteúdo de todos os arquivos da pasta css/, em ordem alfabética
// - "<!--@incluir js/arquivo.js-->" vira o conteúdo do arquivo
// - "@embutir/img/nome.png" vira a imagem embutida (data:...;base64,...)
import { readFileSync, readdirSync, writeFileSync, mkdirSync, statSync, copyFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = dirname(fileURLToPath(import.meta.url));
const saida = process.argv[2] || join(raiz, 'publicar');
const TIPOS = { png: 'image/png', gif: 'image/gif', webp: 'image/webp', woff2: 'font/woff2', jpg: 'image/jpeg', svg: 'image/svg+xml' };

function ler(caminho) {
  const c = join(raiz, caminho);
  if (statSync(c).isDirectory()) {
    return readdirSync(c).filter(n => !n.startsWith('.')).sort().map(n => readFileSync(join(c, n), 'utf8')).join('');
  }
  return readFileSync(c, 'utf8');
}

function montar(pagina) {
  let html = ler(pagina);
  html = html.replace(/<!--@incluir ([^>]+?)-->/g, (_, caminho) => ler(caminho.trim()));
  html = html.replace(/@embutir\/([A-Za-z0-9_\-\/]+)\.([a-z0-9]+)/g, (_, nome, ext) => {
    const tipo = TIPOS[ext];
    if (!tipo) throw new Error('Tipo de arquivo não suportado: ' + nome + '.' + ext);
    return 'data:' + tipo + ';base64,' + readFileSync(join(raiz, nome + '.' + ext)).toString('base64');
  });
  if (/<!--@incluir|@embutir\//.test(html)) throw new Error('Sobrou marcação sem trocar');
  return html;
}

mkdirSync(join(saida, 'chat'), { recursive: true });
const html = montar('pagina.html');
writeFileSync(join(saida, 'index.html'), html);
console.log('index.html montado em ' + saida + ' (' + html.length + ' caracteres)');
// página do chat do BNH (bnhsz.com.br/chat/) + os arquivos que deixam instalar como aplicativo
writeFileSync(join(saida, 'chat', 'index.html'), montar('chat/pagina.html'));
for (const n of ['app.json', 'icone-192.png', 'icone-512.png']) copyFileSync(join(raiz, 'chat', n), join(saida, 'chat', n));
