import { readFile } from 'node:fs/promises';
import * as csstree from 'css-tree';

const css = await readFile(new URL('../css/main.css', import.meta.url), 'utf8');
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
