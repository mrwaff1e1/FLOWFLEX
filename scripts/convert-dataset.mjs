import fs from 'node:fs';
import path from 'node:path';

const WORKSPACE_ROOT = process.cwd();
const DEFAULT_HTML_PATH = path.join(WORKSPACE_ROOT, 'public/assets/aistudio/Sheet1_5c2053b2.html');
const OUTPUT_JSON_PATH = path.join(WORKSPACE_ROOT, 'src/data/models.json');

const NAMED_ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  times: '×',
  divide: '÷',
  plusmn: '±',
  ge: '≥',
  le: '≤',
  approx: '≈',
};

function decodeHtmlEntities(str) {
  return str.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (full, entity) => {
    if (entity.startsWith('#x') || entity.startsWith('#X')) {
      const code = Number.parseInt(entity.slice(2), 16);
      return Number.isNaN(code) ? full : String.fromCodePoint(code);
    }
    if (entity.startsWith('#')) {
      const code = Number.parseInt(entity.slice(1), 10);
      return Number.isNaN(code) ? full : String.fromCodePoint(code);
    }
    return NAMED_ENTITIES[entity] ?? full;
  });
}

function stripTagsAndClean(htmlCell) {
  const withoutTags = htmlCell.replace(/<[^>]+>/g, '');
  return decodeHtmlEntities(withoutTags).replace(/\s+/g, ' ').trim();
}

function parseOptionalNumber(raw) {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.toLowerCase() === 'n/a') {
    return null;
  }
  const normalized = trimmed.replace(/,/g, '');
  if (!/^-?\d+(\.\d+)?$/.test(normalized)) {
    return null;
  }
  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

function extractReleaseYear(releaseDate) {
  if (!releaseDate || releaseDate.toLowerCase() === 'n/a') {
    return null;
  }
  const match = releaseDate.match(/\b(19\d{2}|20\d{2})\b/);
  return match ? Number(match[1]) : null;
}

function main() {
  const inputPath = process.argv[2]
    ? path.resolve(WORKSPACE_ROOT, process.argv[2])
    : DEFAULT_HTML_PATH;

  if (!fs.existsSync(inputPath)) {
    console.error(`Input dataset file not found: ${inputPath}`);
    process.exit(1);
  }

  const html = fs.readFileSync(inputPath, 'utf8');
  const tbodyMatch = html.match(/<tbody>([\s\S]*?)<\/tbody>/i);
  if (!tbodyMatch) {
    console.error('Could not find <tbody> in HTML dataset.');
    process.exit(1);
  }

  const rowRegex = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
  const cellRegex = /<td\b[^>]*>([\s\S]*?)<\/td>/gi;

  const rows = [];
  let rowMatch;
  while ((rowMatch = rowRegex.exec(tbodyMatch[1])) !== null) {
    const rowHtml = rowMatch[1];
    const cells = [];
    let cellMatch;
    cellRegex.lastIndex = 0;
    while ((cellMatch = cellRegex.exec(rowHtml)) !== null) {
      cells.push(stripTagsAndClean(cellMatch[1]));
    }
    if (cells.length > 0) {
      rows.push(cells);
    }
  }

  if (rows.length < 2) {
    console.error(`Expected header + data rows, found ${rows.length} rows.`);
    process.exit(1);
  }

  const expectedHeaders = [
    'Model',
    'Provider',
    'Release date',
    'Context tokens',
    'Params',
    'Input $ / 1M',
    'Output $ / 1M',
    'SWE-bench Verified %',
    'GPQA Diamond %',
    'MMLU-Pro %',
    'AIME 2025 %',
    'LiveCodeBench %',
    'Notes',
  ];

  const headerRow = rows[0];
  for (let i = 0; i < expectedHeaders.length; i++) {
    if (headerRow[i] !== expectedHeaders[i]) {
      console.error(`Header mismatch at column ${i}: expected "${expectedHeaders[i]}", got "${headerRow[i]}"`);
      process.exit(1);
    }
  }

  const models = [];
  for (let i = 1; i < rows.length; i++) {
    const cells = rows[i];
    if (cells.length !== 13) {
      console.error(`Row ${i + 1} has ${cells.length} columns instead of 13: ${JSON.stringify(cells)}`);
      process.exit(1);
    }

    const [
      model,
      provider,
      releaseDate,
      contextRaw,
      params,
      inputPriceRaw,
      outputPriceRaw,
      sweRaw,
      gpqaRaw,
      mmluProRaw,
      aimeRaw,
      liveCodeBenchRaw,
      notes,
    ] = cells;

    if (!model) {
      continue;
    }

    const contextTokens = parseOptionalNumber(contextRaw);
    models.push({
      id: i,
      model,
      provider,
      releaseDate,
      releaseYear: extractReleaseYear(releaseDate),
      contextTokens,
      contextRaw,
      params,
      inputPrice: parseOptionalNumber(inputPriceRaw),
      outputPrice: parseOptionalNumber(outputPriceRaw),
      sweBench: parseOptionalNumber(sweRaw),
      gpqaDiamond: parseOptionalNumber(gpqaRaw),
      mmluPro: parseOptionalNumber(mmluProRaw),
      aime2025: parseOptionalNumber(aimeRaw),
      liveCodeBench: parseOptionalNumber(liveCodeBenchRaw),
      notes,
    });
  }

  fs.mkdirSync(path.dirname(OUTPUT_JSON_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_JSON_PATH, JSON.stringify(models, null, 2) + '\n', 'utf8');

  const sweCount = models.filter((m) => m.sweBench !== null).length;
  const providers = new Set(models.map((m) => m.provider));
  console.log(`Converted ${models.length} models (${providers.size} providers, ${sweCount} with SWE-bench) -> ${path.relative(WORKSPACE_ROOT, OUTPUT_JSON_PATH)}`);
  console.log(`First: ${models[0].model} (${models[0].provider})`);
  if (models[498]) {
    console.log(`Row 500 (index 498): ${models[498].model} (${models[498].provider})`);
  }
  console.log(`Last: ${models[models.length - 1].model} (${models[models.length - 1].provider})`);
}

main();
