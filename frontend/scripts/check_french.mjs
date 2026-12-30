// Finds texts of the website without French, and French that nothing uses:
//
//     node scripts/check_french.mjs
//
// It reads what is given to t and rich. Texts that are kept elsewhere first, such as the names of
// settings, are looked for in DECLARED.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const { parse } = createRequire(import.meta.url)('@babel/parser');
const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
const BACKEND = path.join(SRC, '..', '..', 'backend');
const ENGLISH_ONLY = ['pages/legal', 'testComponents']; // not shown yet, or never

// Constants that hold texts for t
const DECLARED = ['FIELDS', 'PASSWORD_RULES', 'PASSWORD_ERROR', 'PAGES', 'NAMES', 'TOPIC_HELP', 'features', 'activities',
  'TEXT_SIZES', 'KEY_HINTS', 'GOALS', 'SOUNDS', 'PUZZLES', 'SORTINGS', 'PASSAGE_LENGTHS', 'LAYOUTS',
  'HANDS', 'FINGER_NAMES', 'WHERE', 'tipFor'];
const isText = (text) => /[A-Za-z]{2}/.test(text) && (/ /.test(text) || /^[A-Z]/.test(text));

const wanted = new Map(); // text -> where
const everything = new Set(); // any string at all
const add = (text, where) => wanted.has(text) || wanted.set(text, where);

const visit = (node, file, isKey) => {
  if (!node?.type) return;
  const where = `${file}:${node.loc?.start.line}`;
  if (node.type === 'StringLiteral') {
    everything.add(node.value);
    if (isKey) add(node.value, where);
    return;
  }
  if (node.type === 'TemplateElement') everything.add(node.value.cooked);
  if (node.type === 'CallExpression' && ['t', 'rich'].includes(node.callee.name)) {
    const [text, ...rest] = node.arguments;
    const choices = text.type === 'ConditionalExpression' ? [text.consequent, text.alternate] : [text];
    choices.forEach((choice) => visit(choice, file, choice.type === 'StringLiteral'));
    rest.forEach((argument) => visit(argument, file));
    return;
  }
  if (node.type === 'VariableDeclarator' && DECLARED.includes(node.id.name)) {
    JSON.stringify(node.init, (key, value) => {
      if (value?.type === 'StringLiteral' && isText(value.value)) add(value.value, where);
      if (value?.type === 'ObjectProperty' && isText(value.key.name || value.key.value || '')) add(value.key.name || value.key.value, where);
      return key === 'loc' ? undefined : value;
    });
  }
  Object.entries(node).forEach(([name, child]) => {
    if (name === 'loc') return;
    (Array.isArray(child) ? child : [child]).forEach((item) => visit(item, file));
  });
};

fs.readdirSync(SRC, { recursive: true }).filter((file) => /\w\.jsx?$/.test(file) && fs.statSync(path.join(SRC, file)).isFile()).forEach((file) => {
  if (ENGLISH_ONLY.some((folder) => file.startsWith(folder))) return;
  visit(parse(fs.readFileSync(path.join(SRC, file), 'utf8'), { sourceType: 'module', plugins: ['jsx'] }).program, file);
});
// The pages' names in main.jsx, and what stories.json says about each story
[...fs.readFileSync(path.join(SRC, 'main.jsx'), 'utf8').matchAll(/(?:page\(ROUTES\.\w+(?:\(\))?, |title: )'([^']+)'/g)]
  .filter(([, title]) => !['Terms of Use', 'Privacy Policy', 'Test'].includes(title)).forEach(([, title]) => add(title, 'main.jsx'));
JSON.parse(fs.readFileSync(path.join(SRC, 'pages/stories/stories.json'), 'utf8')).forEach(({ id, genre, description }) => {
  add(genre, id);
  add(description, id);
});
['left', 'right'].forEach((hand) => ['little', 'ring', 'middle', 'index'].forEach((finger) => add(`${hand} ${finger} finger`, 'puzzles.js')));

const server = fs.readdirSync(BACKEND, { recursive: true }).filter((file) => file.endsWith('.py') && !file.includes('test'))
  .map((file) => fs.readFileSync(path.join(BACKEND, file), 'utf8')).join('\n').replace(/['"]\s*\n\s*['"]/g, '');
// Every sentence that logging in and signing up can answer with
const auth = fs.readFileSync(path.join(BACKEND, 'namespaces/auth.py'), 'utf8').replace(/['"]\s*\n\s*['"]/g, '');
[...auth.matchAll(/(?:'message': |[A-Z_]+ = \(?|Exception': \()(?:'([^'\n]+\.)'|"([^"\n]+\.)")/g)].forEach(([, one, two]) => add(one || two, 'auth.py'));
const french = JSON.parse(fs.readFileSync(path.join(SRC, 'i18n/fr.json'), 'utf8'));
const missing = [...wanted].filter(([text]) => !(text in french));
const unused = Object.keys(french).filter((text) => !wanted.has(text) && !everything.has(text) && !server.includes(text));
const names = (text) => [...text.matchAll(/\{(\w+)\}/g)].map(([, name]) => name).sort().join();
const different = Object.entries(french).filter(([text, translation]) =>
  [...new Set(names(text).split(','))].join() !== [...new Set(names(translation).split(','))].join());

missing.forEach(([text, where]) => console.log(`${where}\tno French: ${JSON.stringify(text)}`));
unused.forEach((text) => console.log(`fr.json\tnot used: ${JSON.stringify(text)}`));
different.forEach(([text]) => console.log(`fr.json\tother {names}: ${JSON.stringify(text)}`));
console.log(`${wanted.size} texts, ${missing.length} without French, ${unused.length} not used, ${different.length} with other names`);
process.exitCode = missing.length + unused.length + different.length ? 1 : 0;
