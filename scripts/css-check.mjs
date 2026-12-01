import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import * as csstree from 'css-tree';

const target = process.argv[2] ? resolve(process.cwd(), process.argv[2]) : new URL('../css/main.css', import.meta.url);
const css = await readFile(target, 'utf8');
const errors = [];
csstree.parse(css, {
  positions: true,
  onParseError(error) { errors.push(error); }
});
if (errors.length) {
  for (const e of errors.slice(0, 20)) {
    console.log(`line ${e.line}:${e.column} — ${e.message}`);
  }
  process.exit(1);
}
console.log('CSS parsed without errors');
