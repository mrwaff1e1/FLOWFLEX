import test from 'node:test';
import assert from 'node:assert/strict';
import modelsRaw from '../data/models.json' with { type: 'json' };
import type { AIModel } from '../types/model';
import {
  computeDatasetStats,
  computeModelBenchmarkRanks,
  DEFAULT_FILTERS,
  filterModels,
  formatContext,
  formatDate,
  formatPrice,
  formatScore,
  getBenchmarkCoverageStats,
  getBestCompareModelIds,
  getCheapestCapableModels,
  getContextDistributionStats,
  getProviderCounts,
  getTopModelsByBenchmark,
  getYearReleaseCounts,
  sortModels,
} from './modelStats';
import {
  buildTargetedModelPayload,
  getMissingRemoteTargetIds,
  sanitizeDisplayName,
  toggleTargetIdList,
} from './targets';

const models = modelsRaw as AIModel[];

test('dataset integrity matches exact source spreadsheet rows', () => {
  assert.equal(models.length, 1919);
  assert.equal(models[0].model, 'GPT-6 Luna');
  assert.equal(models[0].provider, 'OpenAI');
  assert.equal(models[0].contextTokens, 1050000);
  assert.equal(models[0].inputPrice, 0.1);
  assert.equal(models[0].outputPrice, 0.5);
  assert.equal(models[0].sweBench, null);
  assert.equal(models[0].gpqaDiamond, 90.5);

  // Row 500 in spreadsheet (header = 1, model 499 = index 498)
  const kimi = models.find((m) => m.model === 'Kimi k1.5-short');
  assert.ok(kimi);
  assert.equal(kimi.provider, 'Moonshot AI');

  // Last row
  assert.equal(models[models.length - 1].model, 'LongT5-tglobal-xl');
});

test('formatting helpers render n/a as dash and format prices/context accurately', () => {
  assert.equal(formatPrice(null), '—');
  assert.equal(formatPrice(0), '$0.00');
  assert.equal(formatPrice(0.1), '$0.10');
  assert.equal(formatPrice(0.5), '$0.50');
  assert.equal(formatPrice(0.0375), '$0.0375');
  assert.equal(formatScore(null), '—');
  assert.equal(formatScore(96.2), '96.2%');
  assert.equal(formatContext(1050000, '1050000'), '1.05M');
  assert.equal(formatContext(128000, '128000'), '128K');
  assert.equal(formatContext(null, 'Infinite (no fixed cap)'), 'Infinite');
  assert.equal(formatContext(null, 'n/a'), '—');
  assert.equal(formatDate('n/a'), '—');
});

test('stats strip computes live counts accurately', () => {
  const stats = computeDatasetStats(models);
  assert.equal(stats.totalModels, 1919);
  assert.equal(stats.totalProviders, 310);
  assert.equal(stats.sweBenchCount, 160);
  assert.ok(stats.newestModel);
  assert.equal(stats.newestModel.releaseDate, '2026-11-17');
  assert.ok(stats.cheapestPaidModel);
  assert.equal(stats.cheapestPaidModel.inputPrice, 0.01);
});

test('search matches model name and provider case-insensitively', () => {
  const deepseek = filterModels(models, { ...DEFAULT_FILTERS, search: 'deepseek' });
  assert.ok(deepseek.length > 0);
  assert.ok(
    deepseek.every(
      (m) =>
        m.model.toLowerCase().includes('deepseek') ||
        m.provider.toLowerCase().includes('deepseek')
    )
  );

  const claude = filterModels(models, { ...DEFAULT_FILTERS, search: 'claude' });
  assert.ok(claude.length > 0);
  assert.ok(
    claude.every(
      (m) =>
        m.model.toLowerCase().includes('claude') ||
        m.provider.toLowerCase().includes('claude')
    )
  );
  assert.ok(!claude.some((m) => m.model.startsWith('GPT-')));

  const alibaba = filterModels(models, { ...DEFAULT_FILTERS, search: 'alibaba' });
  assert.ok(alibaba.some((m) => m.model.includes('Qwen')));
});

test('provider filter counts match filtered results and combinable filters compose', () => {
  const providerCounts = getProviderCounts(models);
  const openAiEntry = providerCounts.find((p) => p.provider === 'OpenAI');
  assert.ok(openAiEntry);

  const openAiFiltered = filterModels(models, { ...DEFAULT_FILTERS, provider: 'OpenAI' });
  assert.equal(openAiFiltered.length, openAiEntry.count);

  const freeModels = filterModels(models, { ...DEFAULT_FILTERS, price: 'free' });
  assert.ok(freeModels.length > 0);
  assert.ok(freeModels.every((m) => m.inputPrice === 0));

  const over1M = filterModels(models, { ...DEFAULT_FILTERS, context: 'over_1m' });
  assert.ok(over1M.length > 0);
  assert.ok(
    over1M.every(
      (m) =>
        (m.contextTokens !== null && m.contextTokens > 1_000_000) ||
        m.contextRaw.toLowerCase().includes('infinite')
    )
  );
});

test('sorting keeps null/n/a values at the bottom for both asc and desc', () => {
  const defaultSorted = sortModels(models, 'sweBench', 'desc');
  assert.notEqual(defaultSorted[0].sweBench, null);
  assert.equal(defaultSorted[159].sweBench !== null, true);
  assert.equal(defaultSorted[160].sweBench, null);
  assert.equal(defaultSorted[defaultSorted.length - 1].sweBench, null);

  const priceAsc = sortModels(models, 'inputPrice', 'asc');
  assert.equal(priceAsc[0].inputPrice, 0);
  const lastPriceAsc = priceAsc[priceAsc.length - 1];
  assert.equal(lastPriceAsc.inputPrice, null);
});

test('leaderboards and benchmark ranks exclude n/a and compute exact ranks', () => {
  const topSwe = getTopModelsByBenchmark(models, 'sweBench', 10);
  assert.equal(topSwe.length, 10);
  assert.ok(topSwe.every((m) => m.sweBench !== null));
  assert.ok((topSwe[0].sweBench as number) >= (topSwe[9].sweBench as number));

  const cheapestCapable = getCheapestCapableModels(models, 50, 10);
  assert.equal(cheapestCapable.length, 10);
  assert.ok(
    cheapestCapable.every(
      (m) => m.sweBench !== null && m.sweBench > 50 && m.inputPrice !== null
    )
  );

  const topModel = topSwe[0];
  const ranks = computeModelBenchmarkRanks(models, topModel);
  const sweRank = ranks.find((r) => r.key === 'sweBench');
  assert.ok(sweRank);
  assert.equal(sweRank.rank, 1);
  assert.equal(sweRank.totalWithScore, 160);
});

test('compare highlights best values per row cleanly', () => {
  const gpt5 = models.find((m) => m.model === 'GPT-5')!;
  const gemini3Flash = models.find((m) => m.model === 'Gemini 3 Flash')!;
  assert.ok(gpt5 && gemini3Flash);

  const bestInput = getBestCompareModelIds([gpt5, gemini3Flash], 'inputPrice');
  assert.ok(bestInput.has(gemini3Flash.id));
  assert.ok(!bestInput.has(gpt5.id));

  const bestSwe = getBestCompareModelIds([gpt5, gemini3Flash], 'sweBench');
  assert.ok(bestSwe.has(gemini3Flash.id));
});

test('targeted model list helpers toggle, merge, and bound payloads safely', () => {
  let ids: number[] = [];
  ids = toggleTargetIdList(ids, 1);
  ids = toggleTargetIdList(ids, 42);
  assert.deepEqual(ids, [42, 1]);

  // Removing an existing target preserves order of remaining items
  ids = toggleTargetIdList(ids, 1);
  assert.deepEqual(ids, [42]);

  // Local targets not yet in remote are detected without duplicates
  const missing = getMissingRemoteTargetIds([42, 7, 42, 99], [42]);
  assert.deepEqual(missing, [7, 99]);

  // Display name fallback & clamping
  assert.equal(sanitizeDisplayName(null, 'alex@example.com'), 'alex');
  assert.equal(sanitizeDisplayName('  ', null), 'Flow Flex Member');
  assert.equal(sanitizeDisplayName('A'.repeat(150), null).length, 100);

  // Blueprint-bounded payload
  const payload = buildTargetedModelPayload('user_123', models[0]);
  assert.equal(payload.ownerId, 'user_123');
  assert.equal(payload.modelId, models[0].id);
  assert.ok(payload.modelName.length <= 200);
  assert.ok(payload.provider.length <= 120);
});

test('benchmark coverage, context distribution, and year release counts match filtered totals', () => {
  const coverage = getBenchmarkCoverageStats(models);
  assert.equal(coverage.length, 5);
  const swe = coverage.find((c) => c.key === 'sweBench');
  assert.ok(swe);
  assert.equal(swe.count, 160);
  assert.ok(swe.topModel);

  const dist = getContextDistributionStats(models);
  assert.equal(
    dist.under128k,
    filterModels(models, { ...DEFAULT_FILTERS, context: 'under_128k' }).length
  );
  assert.equal(
    dist.range128kTo1m,
    filterModels(models, { ...DEFAULT_FILTERS, context: '128k_1m' }).length
  );
  assert.equal(
    dist.over1m,
    filterModels(models, { ...DEFAULT_FILTERS, context: 'over_1m' }).length
  );
  assert.equal(
    dist.freeCount,
    filterModels(models, { ...DEFAULT_FILTERS, price: 'free' }).length
  );

  const years = getYearReleaseCounts(models);
  assert.ok(years.length >= 4);
  assert.ok(years[0].year >= years[years.length - 1].year);
  assert.ok(years.every((y) => y.count > 0));
});

