// Builds the plugin with the TypeScript compiler of the monorepo only (no bundler is an authorised
// dependency yet, P-005 §8): each module is transpiled to CommonJS and linked into one script, since
// the Figma sandbox and the inline UI script cannot load modules. Only relative imports are supported.
//   node apps/figma-plugin/build.config.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = dirname(fileURLToPath(import.meta.url));
const src = resolve(root, 'src');
const dist = resolve(root, 'dist');
const UI_MARKER = '/* charta:ui-script */';

function transpile(file) {
  const output = ts.transpileModule(readFileSync(file, 'utf8'), {
    fileName: file,
    reportDiagnostics: true,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2017,
      strict: true,
      importHelpers: false,
    },
  });
  if (output.diagnostics?.length) {
    const text = ts.formatDiagnostics(output.diagnostics, {
      getCanonicalFileName: (name) => name,
      getCurrentDirectory: () => root,
      getNewLine: () => '\n',
    });
    throw new Error(text);
  }
  return output.outputText;
}

function bundle(entry) {
  const modules = new Map();
  const visit = (file) => {
    const id = relative(src, file).replaceAll('\\', '/');
    if (modules.has(id)) return id;
    modules.set(id, '');
    const code = transpile(file).replace(/require\("([^"]+)"\)/gu, (_, specifier) => {
      if (!specifier.startsWith('.') || !specifier.endsWith('.js')) {
        throw new Error(`${id}: only relative ".js" imports can be bundled, got "${specifier}"`);
      }
      const dependency = resolve(dirname(file), specifier.replace(/\.js$/u, '.ts'));
      return `require(${JSON.stringify(visit(dependency))})`;
    });
    modules.set(id, code);
    return id;
  };
  const entryId = visit(resolve(src, entry));
  const table = [...modules]
    .map(([id, code]) => `${JSON.stringify(id)}: function (exports, require) {\n${code}\n}`)
    .join(',\n');
  return [
    '(function () {',
    `var definitions = {\n${table}\n};`,
    'var cache = {};',
    'function load(id) {',
    '  if (cache[id]) return cache[id].exports;',
    '  var module = (cache[id] = { exports: {} });',
    '  definitions[id](module.exports, load);',
    '  return module.exports;',
    '}',
    `load(${JSON.stringify(entryId)});`,
    '})();',
    '',
  ].join('\n');
}

mkdirSync(dist, { recursive: true });
writeFileSync(resolve(dist, 'code.js'), bundle('code.ts'));

const template = readFileSync(resolve(root, 'ui.html'), 'utf8');
if (!template.includes(UI_MARKER)) throw new Error(`ui.html lacks the ${UI_MARKER} marker`);
// "</" would close the inline <script> early.
const uiScript = bundle('ui.ts').replaceAll('</', '<\\/');
writeFileSync(
  resolve(dist, 'ui.html'),
  template.replace(UI_MARKER, () => uiScript),
);
console.log(`Figma plugin built in ${relative(process.cwd(), dist) || dist}`);
