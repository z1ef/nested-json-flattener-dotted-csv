// Fastest Nested JSON Flattener to Dotted CSV (make.fun program/v1).
//
// File channel only: read the single /input/<id>.in file (the directory
// is MAKEFUN_INPUT_DIR when set, as grade-local's process driver hands
// it over) and write the table to /output/<id>.out (MAKEFUN_OUTPUT_DIR
// likewise). Grading closes standard input and never reads standard
// output, so nothing here touches either.
//
// Semantics, pinned by the kit RULES and reference outputs:
// - Each row object's nested plain objects flatten into dotted column
//   names (user.name, a.b.c); arrays, strings, numbers, booleans and
//   null are leaves. An empty object names no column.
// - Columns are every leaf name any row has, sorted with JavaScript's
//   default string sort (UTF-16 code units, whole names compared).
// - A string cell is its decoded text; a number is String(number),
//   which is JSON.stringify's form for every finite number; booleans
//   are true/false; null and missing fields are empty cells; an array
//   cell is JSON.stringify(array), compact and never flattened.
// - A field is quoted exactly when it holds a comma, a double quote,
//   an LF or a CR, with inner quotes doubled. Every line ends with LF,
//   including the last; the header line is always written.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

let id = '';
for (const name of readdirSync(inDir)) {
  if (name.endsWith('.in')) {
    id = name.slice(0, -3);
    break;
  }
}

const rows = JSON.parse(readFileSync(inDir + '/' + id + '.in', 'utf8'));

// Quote a CSV field exactly when it holds a comma, a double quote, an
// LF or a CR; double any inner double quote. Nothing else is quoted.
function quote(s) {
  if (
    s.indexOf(',') < 0 &&
    s.indexOf('"') < 0 &&
    s.indexOf('\n') < 0 &&
    s.indexOf('\r') < 0
  ) {
    return s;
  }
  return '"' + (s.indexOf('"') < 0 ? s : s.replaceAll('"', '""')) + '"';
}

// Array text comes from JSON.stringify, which escapes every control
// character, so it can never hold a raw LF or CR: only a quote (from a
// string or key inside) or a comma (more than one element somewhere)
// can force quoting.
function quoteArray(s) {
  if (s.indexOf('"') >= 0) return '"' + s.replaceAll('"', '""') + '"';
  return s.indexOf(',') >= 0 ? '"' + s + '"' : s;
}

// One leaf value in its exact cell form. Numbers and booleans can
// never need quoting, so they skip the scan entirely.
function formatLeaf(v) {
  if (v === null) return '';
  const t = typeof v;
  if (t === 'string') return quote(v);
  if (t === 'number') return String(v);
  if (t === 'boolean') return v ? 'true' : 'false';
  return quoteArray(JSON.stringify(v));
}

// Column registry: dotted name -> discovery index. A Map keeps names
// like __proto__ and constructor safe as keys.
const colIdx = new Map();
const colNames = [];

// Every leaf of every row, in row order: its column's discovery index
// and its formatted cell. rowStart[r]..rowStart[r+1] is row r's slice.
// Storing leaves flat avoids a Map or object per row.
const leafCol = [];
const leafTxt = [];
const rowStart = [0];

function walk(obj, prefix) {
  const keys = Object.keys(obj);
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const v = obj[k];
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      walk(v, prefix + k + '.');
    } else {
      const name = prefix + k;
      let idx = colIdx.get(name);
      if (idx === undefined) {
        idx = colNames.length;
        colIdx.set(name, idx);
        colNames.push(name);
      }
      leafCol.push(idx);
      leafTxt.push(formatLeaf(v));
    }
  }
}

for (let r = 0; r < rows.length; r++) {
  walk(rows[r], '');
  rowStart.push(leafCol.length);
}

// Header order is JavaScript's default string sort. Sorting colNames
// in place is safe: colIdx still maps each name to its discovery
// index. posOf maps a discovery index to its header position.
colNames.sort();
const ncols = colNames.length;
const posOf = new Array(ncols);
for (let i = 0; i < ncols; i++) posOf[colIdx.get(colNames[i])] = i;

// Header fields go straight into the output pieces, comma-separated,
// with no intermediate header string.
const pieces = [];
for (let i = 0; i < ncols; i++) {
  if (i) pieces.push(',');
  pieces.push(quote(colNames[i]));
}
pieces.push('\n');
const scratch = new Array(ncols).fill('');
const avgLeaves = rows.length ? leafCol.length / rows.length : 0;

if (ncols >= 64 && avgLeaves * 3 < ncols) {
  // Wide and sparse: most cells are empty, so joining a full-width
  // scratch row wastes time visiting empty slots. Instead sort each
  // row's filled positions (a typed array sorts natively, with no
  // comparator calls) and emit runs of commas as slices of one
  // prebuilt comma string.
  const commas = ','.repeat(ncols + 1);
  let posBuf = new Int32Array(1024);
  for (let r = 0; r < rows.length; r++) {
    const s = rowStart[r];
    const e = rowStart[r + 1];
    const m = e - s;
    if (m > posBuf.length) posBuf = new Int32Array(m * 2);
    for (let j = s; j < e; j++) {
      const p = posOf[leafCol[j]];
      scratch[p] = leafTxt[j];
      posBuf[j - s] = p;
    }
    const touched = posBuf.subarray(0, m);
    touched.sort();
    let last = -1;
    for (let t = 0; t < m; t++) {
      const p = touched[t];
      pieces.push(commas.slice(0, last < 0 ? p : p - last), scratch[p]);
      last = p;
    }
    pieces.push(
      commas.slice(0, ncols > 0 ? ncols - 1 - Math.max(last, 0) : 0),
      '\n',
    );
  }
} else {
  // Dense or narrow: place the row's cells into a scratch row and let
  // one native join produce the commas; reset only the touched slots.
  for (let r = 0; r < rows.length; r++) {
    const s = rowStart[r];
    const e = rowStart[r + 1];
    for (let j = s; j < e; j++) scratch[posOf[leafCol[j]]] = leafTxt[j];
    pieces.push(scratch.join(','), '\n');
    for (let j = s; j < e; j++) scratch[posOf[leafCol[j]]] = '';
  }
}

writeFileSync(outDir + '/' + id + '.out', pieces.join(''));
