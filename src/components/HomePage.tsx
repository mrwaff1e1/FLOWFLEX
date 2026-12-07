import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';
import { ArrowDown, ArrowRight, Check, Star } from 'lucide-react';
import type { AIModel, BenchmarkKey, DatasetStats } from '../types/model';
import {
  formatDate,
  formatNumber,
  formatPrice,
  formatScore,
  getBenchmarkCoverageStats,
  getCheapestCapableModels,
  getContextDistributionStats,
  getProviderCounts,
  getTopModelsByBenchmark,
  getYearReleaseCounts,
} from '../utils/modelStats';
import type { AppView } from './Header';
import { Leaderboards } from './Leaderboards';
import { MotionVisual } from './MotionVisual';

interface HomePageProps {
  allModels: AIModel[];
  stats: DatasetStats;
  targetCount: number;
  animationsEnabled?: boolean;
  isTargeted: (modelId: number) => boolean;
  onNavigate: (view: AppView) => void;
  onSelectModel: (model: AIModel) => void;
  onToggleTarget: (model: AIModel) => void;
  onExploreProvider?: (provider: string) => void;
}

const HERO_IMAGE = '/src/assets/images/hero_ai_neural_core_1796605361264.jpg';
const COMPARE_IMAGE = '/src/assets/images/compare_ai_displays_1796605361315.jpg';
const SILICON_IMAGE = '/src/assets/images/benchmark_silicon_die_1796605360192.jpg';
const CLUSTER_IMAGE = '/src/assets/images/compute_gpu_cluster_1796605360220.jpg';
const HORIZON_IMAGE = '/src/assets/images/frontier_data_horizon_1796605361986.jpg';

const BENCHMARK_DESCRIPTIONS: Record<BenchmarkKey, { domain: string; summary: string }> = {
  sweBench: {
    domain: 'Software Engineering',
    summary:
      'Evaluates real-world GitHub repository issue resolution and verified pull-request patch generation.',
  },
  gpqaDiamond: {
    domain: 'PhD-Level Science',
    summary:
      'Graduate-level physics, molecular biology, and chemistry reasoning questions designed to resist memorization.',
  },
  mmluPro: {
    domain: 'Broad Knowledge & STEM',
    summary:
      'Expanded 10-option multi-task evaluation testing deeper reasoning across engineering, law, math, and science.',
  },
  aime2025: {
    domain: 'Olympiad Mathematics',
    summary:
      '2025 American Invitational Mathematics Examination problems requiring exact multi-step symbolic proof and integer precision.',
  },
  liveCodeBench: {
    domain: 'Competitive Coding',
    summary:
      'Contamination-free algorithmic programming problems sourced after model training cutoffs.',
  },
};

export function HomePage({
  allModels,
  stats,
  targetCount,
  animationsEnabled = true,
  isTargeted,
  onNavigate,
  onSelectModel,
  onToggleTarget,
  onExploreProvider,
}: HomePageProps) {
  const prefersReducedMotion = useReducedMotion();
  const disableMotion = Boolean(prefersReducedMotion) || !animationsEnabled;

  const heroRef = useRef<HTMLElement | null>(null);
  const stickyStageRef = useRef<HTMLDivElement | null>(null);
  const siliconRef = useRef<HTMLElement | null>(null);
  const costRef = useRef<HTMLElement | null>(null);
  const benchmarksRef = useRef<HTMLElement | null>(null);
  const ecosystemRef = useRef<HTMLElement | null>(null);
  const horizonRef = useRef<HTMLElement | null>(null);

  // Chapter 1: Hero scroll-out parallax
  const { scrollYProgress: heroRaw } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroProgress = useSpring(heroRaw, { stiffness: 140, damping: 24, mass: 0.25 });
  const heroVisualScale = useTransform(heroProgress, [0, 1], [1, 1.2]);
  const heroVisualY = useTransform(heroProgress, [0, 1], [0, -56]);
  const heroVisualRotateY = useTransform(heroProgress, [0, 1], [0, -12]);
  const heroVisualRotateX = useTransform(heroProgress, [0, 1], [0, 8]);
  const heroCopyY = useTransform(heroProgress, [0, 1], [0, 48]);
  const heroCopyOpacity = useTransform(heroProgress, [0, 0.75, 1], [1, 0.45, 0.15]);

  // Chapter 2: Pinned 3D sticky scrub stage
  const { scrollYProgress: stickyRaw } = useScroll({
    target: stickyStageRef,
    offset: ['start end', 'end start'],
  });
  const stickyProgress = useSpring(stickyRaw, { stiffness: 130, damping: 24, mass: 0.25 });
  const centerScale = useTransform(stickyProgress, [0.05, 0.45, 0.65, 0.95], [0.74, 1.06, 1.06, 0.85]);
  const centerRotateX = useTransform(stickyProgress, [0.05, 0.45, 0.75, 0.95], [16, 0, 0, -8]);
  const centerOpacity = useTransform(stickyProgress, [0.04, 0.25, 0.8, 0.96], [0.2, 1, 1, 0.25]);
  const leftReasonX = useTransform(stickyProgress, [0.12, 0.4, 0.68, 0.92], [-32, 0, 0, -16]);
  const leftReasonY = useTransform(stickyProgress, [0.12, 0.4, 0.68, 0.92], [36, 0, 0, -20]);
  const leftReasonOpacity = useTransform(stickyProgress, [0.12, 0.34, 0.74, 0.92], [0, 1, 1, 0.1]);
  const rightReasonX = useTransform(stickyProgress, [0.18, 0.46, 0.72, 0.94], [32, 0, 0, 16]);
  const rightReasonY = useTransform(stickyProgress, [0.18, 0.46, 0.72, 0.94], [36, 0, 0, -20]);
  const rightReasonOpacity = useTransform(stickyProgress, [0.18, 0.4, 0.76, 0.94], [0, 1, 1, 0.1]);

  // Chapter 3A: Precision Silicon spread
  const { scrollYProgress: siliconRaw } = useScroll({
    target: siliconRef,
    offset: ['start end', 'end start'],
  });
  const siliconProgress = useSpring(siliconRaw, { stiffness: 130, damping: 24, mass: 0.25 });
  const siliconImgX = useTransform(siliconProgress, [0.05, 0.42, 0.8, 1], [-28, 0, 0, -14]);
  const siliconImgY = useTransform(siliconProgress, [0.05, 0.42, 0.8, 1], [44, 0, 0, -20]);
  const siliconImgScale = useTransform(siliconProgress, [0.05, 0.42, 0.8, 1], [0.86, 1.02, 1, 0.92]);
  const siliconImgRotateY = useTransform(siliconProgress, [0.05, 0.42, 0.85], [14, 0, -4]);
  const siliconTextX = useTransform(siliconProgress, [0.08, 0.44, 0.82, 1], [28, 0, 0, 14]);
  const siliconTextY = useTransform(siliconProgress, [0.08, 0.44, 0.82, 1], [36, 0, 0, -16]);
  const siliconOpacity = useTransform(siliconProgress, [0.05, 0.32, 0.78, 0.98], [0.15, 1, 1, 0.2]);

  // Chapter 3B: Compute Cluster & Cost-vs-Intelligence spread
  const { scrollYProgress: costRaw } = useScroll({
    target: costRef,
    offset: ['start end', 'end start'],
  });
  const costProgress = useSpring(costRaw, { stiffness: 130, damping: 24, mass: 0.25 });
  const costTextX = useTransform(costProgress, [0.05, 0.42, 0.8, 1], [-28, 0, 0, -14]);
  const costTextY = useTransform(costProgress, [0.05, 0.42, 0.8, 1], [36, 0, 0, -16]);
  const costImgX = useTransform(costProgress, [0.08, 0.44, 0.82, 1], [28, 0, 0, 14]);
  const costImgY = useTransform(costProgress, [0.08, 0.44, 0.82, 1], [44, 0, 0, -20]);
  const costImgScale = useTransform(costProgress, [0.08, 0.44, 0.82, 1], [0.86, 1.03, 1, 0.92]);
  const costImgRotateY = useTransform(costProgress, [0.08, 0.44, 0.85], [-14, 0, 4]);
  const costOpacity = useTransform(costProgress, [0.05, 0.32, 0.78, 0.98], [0.15, 1, 1, 0.2]);

  // Chapter 3C: Benchmark Specifications scroll motion
  const { scrollYProgress: benchRaw } = useScroll({
    target: benchmarksRef,
    offset: ['start end', 'end start'],
  });
  const benchProgress = useSpring(benchRaw, { stiffness: 130, damping: 24, mass: 0.25 });
  const benchY = useTransform(benchProgress, [0.05, 0.38, 0.82, 1], [42, 0, 0, -20]);
  const benchOpacity = useTransform(benchProgress, [0.05, 0.28, 0.82, 0.98], [0.2, 1, 1, 0.25]);

  // Chapter 4A: Ecosystem & Context Horizon scroll motion
  const { scrollYProgress: ecoRaw } = useScroll({
    target: ecosystemRef,
    offset: ['start end', 'end start'],
  });
  const ecoProgress = useSpring(ecoRaw, { stiffness: 130, damping: 24, mass: 0.25 });
  const ecoLeftY = useTransform(ecoProgress, [0.05, 0.4, 0.82, 1], [40, 0, 0, -16]);
  const ecoRightY = useTransform(ecoProgress, [0.08, 0.44, 0.84, 1], [56, 0, 0, -24]);
  const ecoOpacity = useTransform(ecoProgress, [0.05, 0.3, 0.82, 0.98], [0.2, 1, 1, 0.25]);

  // Chapter 5: Full-bleed horizon parallax zoom
  const { scrollYProgress: horizonRaw } = useScroll({
    target: horizonRef,
    offset: ['start end', 'end start'],
  });
  const horizonProgress = useSpring(horizonRaw, { stiffness: 130, damping: 24, mass: 0.25 });
  const horizonScale = useTransform(horizonProgress, [0, 0.55, 1], [1.22, 1, 1.08]);
  const horizonTextY = useTransform(horizonProgress, [0.1, 0.5, 0.9], [48, 0, -24]);

  const benchmarkCoverage = getBenchmarkCoverageStats(allModels);
  const contextDistribution = getContextDistributionStats(allModels);
  const yearCounts = getYearReleaseCounts(allModels).slice(0, 6);
  const topProviders = getProviderCounts(allModels).slice(0, 8);
  const cheapestCapable = getCheapestCapableModels(allModels, 50, 5);
  const maxYearCount = Math.max(...yearCounts.map((y) => y.count), 1);

  const comparisonPoints = [
    {
      dimension: 'Missing benchmark metrics',
      flowFlex: 'Marked honestly as — so you never mistake unmeasured for zero',
      others: 'Zero-filled, estimated, or silently dropped from rankings',
    },
    {
      dimension: 'Breadth of dataset',
      flowFlex: `${formatNumber(stats.totalModels)} models across ${formatNumber(stats.totalProviders)} providers in one open index`,
      others: 'Vendor blogs showing only 8–15 cherry-picked flagship releases',
    },
    {
      dimension: 'Search & combinable filters',
      flowFlex: 'Sub-100ms live search stacked with provider, year, price, context & 5 benchmarks',
      others: 'Slow spreadsheets or single-axis tables behind paywalls',
    },
    {
      dimension: 'Decision workflow',
      flowFlex: 'Star Targeted models, view exact ranks, and auto-highlight 3-way compare winners',
      others: 'Static screenshots or manually copying numbers across tabs',
    },
  ];

  const workflowSteps = [
    {
      step: '01 · Instant Discovery',
      title: 'Press / anywhere to search',
      detail: `Match any model name or provider across ${formatNumber(stats.totalModels)} entries in under 100ms, stack provider + context + price + benchmark gates, and press Esc to reset.`,
    },
    {
      step: '02 · Curated Shortlist',
      title: 'Star contenders into Targeted models',
      detail:
        'Build a personal shortlist as you explore leaderboards or filter results. Your starred contenders stay saved in your browser for quick inspection and comparison.',
    },
    {
      step: '03 · Decision Verification',
      title: 'Inspect all 13 columns & 3-way compare',
      detail:
        'Click any model row for exact percentile/rank standing across all five benchmarks, or select up to 3 models to highlight the winner on every metric side by side.',
    },
  ];

  return (
    <div className="space-y-24 sm:space-y-36 pb-12">
      {/* Chapter 1: Open-Void Asymmetric 3D Hero */}
      <section
        ref={heroRef}
        aria-label="Flow Flex hero"
        className="min-h-[78vh] flex items-center pt-4 sm:pt-8 ff-perspective"
      >
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <motion.div
            style={disableMotion ? undefined : { y: heroCopyY, opacity: heroCopyOpacity }}
            className="lg:col-span-6 space-y-6"
          >
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-neutral-400">
              <span>{formatNumber(stats.totalModels)} models</span>
              <span aria-hidden="true">·</span>
              <span>{formatNumber(stats.totalProviders)} providers</span>
              <span aria-hidden="true">·</span>
              <span>No paywalls</span>
            </div>

            <h1 className="text-[clamp(2.5rem,4.8vw,4.5rem)] font-bold tracking-tight text-white leading-[1.03] [text-wrap:balance]">
              Every AI model. Zero guesswork.
            </h1>

            <p className="text-base sm:text-lg text-neutral-300 leading-relaxed max-w-xl">
              Most benchmark trackers cherry-pick winners, guess missing numbers, or lock data
              behind subscriptions. Flow Flex puts all {formatNumber(stats.totalModels)} models, five
              real engineering and reasoning benchmarks, context windows, and exact token pricing
              in one fast 3D research space.
            </p>

            <div className="flex flex-wrap items-center gap-6 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('search')}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-semibold ff-btn-primary-3d whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white"
              >
                <span>Explore Model search</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('targets')}
                className="inline-flex items-center gap-2 py-2 text-sm font-medium text-neutral-200 hover:text-white border-b border-white/30 hover:border-white transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white"
              >
                <Star
                  className="w-4 h-4"
                  fill={targetCount > 0 ? 'currentColor' : 'none'}
                  aria-hidden="true"
                />
                <span>
                  Targeted models{targetCount > 0 ? ` (${targetCount})` : ''}
                </span>
              </button>
            </div>

            <a
              href="#why-flow-flex"
              className="inline-flex items-center gap-2 pt-4 text-xs text-neutral-400 hover:text-white transition-colors"
            >
              <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Scroll to explore why researchers switch to Flow Flex</span>
            </a>
          </motion.div>

          <motion.div
            style={
              disableMotion
                ? undefined
                : {
                    scale: heroVisualScale,
                    y: heroVisualY,
                    rotateY: heroVisualRotateY,
                    rotateX: heroVisualRotateX,
                    transformStyle: 'preserve-3d',
                  }
            }
            className="lg:col-span-6"
          >
            <MotionVisual
              src={HERO_IMAGE}
              alt="Glowing monochrome 3D AI neural network core surrounded by orbital data pathways"
              aspectClass="aspect-video"
              priority
            />
          </motion.div>
        </div>
      </section>

      {/* Chapter 2: Pinned Sticky 3D Scrub Showcase */}
      <section
        id="why-flow-flex"
        ref={stickyStageRef}
        aria-label="Why Flow Flex stands apart"
        className="relative md:h-[220vh]"
      >
        <div className="md:sticky md:top-16 md:h-[calc(100vh-4rem)] flex items-center py-8 md:py-0 ff-perspective">
          <div className="w-full space-y-10 md:space-y-0 md:grid md:grid-cols-12 md:gap-8 md:items-center">
            <motion.div
              style={
                disableMotion
                  ? undefined
                  : { x: leftReasonX, y: leftReasonY, opacity: leftReasonOpacity }
              }
              className="md:col-span-3 space-y-3 border-t border-white/25 pt-4"
            >
              <div className="text-xs text-neutral-400">01. Radical Honesty</div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white [text-wrap:balance]">
                Missing scores stay —, never 0.
              </h2>
              <p className="text-sm text-neutral-300 leading-relaxed">
                Only {formatNumber(stats.sweBenchCount)} of {formatNumber(stats.totalModels)} models
                have a verified SWE-bench score. We never fabricate numbers to look complete.
              </p>
            </motion.div>

            <motion.div
              style={
                disableMotion
                  ? undefined
                  : {
                      scale: centerScale,
                      rotateX: centerRotateX,
                      opacity: centerOpacity,
                      transformStyle: 'preserve-3d',
                    }
              }
              className="md:col-span-6"
            >
              <MotionVisual
                src={COMPARE_IMAGE}
                alt="Three holographic glass telemetry panels displaying AI benchmark comparison curves"
                aspectClass="aspect-video"
              />
              <div className="text-center mt-4 text-xs sm:text-sm text-neutral-400">
                Built for side-by-side three-way AI benchmark comparison without noise
              </div>
            </motion.div>

            <motion.div
              style={
                disableMotion
                  ? undefined
                  : { x: rightReasonX, y: rightReasonY, opacity: rightReasonOpacity }
              }
              className="md:col-span-3 space-y-3 border-t border-white/25 pt-4"
            >
              <div className="text-xs text-neutral-400">02. Sub-100ms Filtering</div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white [text-wrap:balance]">
                Five filters stacked at once.
              </h2>
              <p className="text-sm text-neutral-300 leading-relaxed">
                Combine {formatNumber(stats.totalProviders)} providers, release year, input token
                price, 1M+ context windows, and live benchmark gates in a single keystroke.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Chapter 3A: Precision Silicon Spread — All 5 #1 Benchmark Leaders */}
      <section
        ref={siliconRef}
        aria-label="Exact benchmark rankings"
        className="ff-perspective pt-4"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <motion.div
            style={
              disableMotion
                ? undefined
                : {
                    x: siliconImgX,
                    y: siliconImgY,
                    scale: siliconImgScale,
                    rotateY: siliconImgRotateY,
                    opacity: siliconOpacity,
                    transformStyle: 'preserve-3d',
                  }
            }
            className="lg:col-span-6"
          >
            <MotionVisual
              src={SILICON_IMAGE}
              alt="Precision AI processor silicon microchip and optical circuit wafer in black space"
              aspectClass="aspect-[4/3]"
            />
          </motion.div>

          <motion.div
            style={
              disableMotion
                ? undefined
                : { x: siliconTextX, y: siliconTextY, opacity: siliconOpacity }
            }
            className="lg:col-span-6 space-y-6"
          >
            <div className="text-xs text-neutral-400">03. Dataset Rankings</div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white [text-wrap:balance]">
              See exact placement across every major benchmark.
            </h2>
            <p className="text-sm sm:text-base text-neutral-300 leading-relaxed">
              Click any row across {formatNumber(stats.totalModels)} models to inspect all 13 raw
              columns, full release notes, and its exact #1–#N rank across all five verified suites.
            </p>

            <div className="divide-y divide-white/15 border-t border-b border-white/15">
              {benchmarkCoverage.map((item) => {
                const leader = item.topModel;
                if (!leader) return null;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onSelectModel(leader)}
                    className="w-full py-3.5 flex items-center justify-between gap-4 text-left hover:bg-white/[0.04] transition-colors group"
                  >
                    <div className="min-w-0">
                      <div className="text-xs text-neutral-400">
                        {item.label} · Rank #1 of {formatNumber(item.count)}
                      </div>
                      <div className="text-sm sm:text-base font-semibold text-white group-hover:underline underline-offset-4 truncate">
                        {leader.model} · {leader.provider}
                      </div>
                    </div>
                    <span className="font-mono tabular-nums text-base font-bold text-white shrink-0">
                      {formatScore(leader[item.key])}
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Chapter 3B: Cost vs Intelligence Spread */}
      <section ref={costRef} aria-label="Cost versus capability" className="ff-perspective">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <motion.div
            style={
              disableMotion ? undefined : { x: costTextX, y: costTextY, opacity: costOpacity }
            }
            className="lg:col-span-6 space-y-6 order-2 lg:order-1"
          >
            <div className="text-xs text-neutral-400">04. Cost vs. Intelligence</div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white [text-wrap:balance]">
              Stop overpaying 50x for flagship labels.
            </h2>
            <p className="text-sm sm:text-base text-neutral-300 leading-relaxed">
              Surface models clearing 50%+ SWE-bench Verified for pennies per million tokens, star
              them directly into Targeted models, and compare price-to-performance ratios cleanly.
            </p>

            <div className="divide-y divide-white/15 border-t border-b border-white/15">
              {cheapestCapable.map((model) => {
                const targeted = isTargeted(model.id);
                return (
                  <div
                    key={model.id}
                    className="py-3 flex items-center justify-between gap-3 hover:bg-white/[0.04] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectModel(model)}
                      className="flex-1 text-left min-w-0 group focus-visible:outline-2 focus-visible:outline-white"
                    >
                      <div className="text-sm font-semibold text-white group-hover:underline underline-offset-4 truncate">
                        {model.model}
                      </div>
                      <div className="text-xs text-neutral-400 truncate">
                        {model.provider} · SWE {formatScore(model.sweBench)} · Context{' '}
                        {model.contextTokens ? `${Math.round(model.contextTokens / 1000)}K` : model.contextRaw}
                      </div>
                    </button>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono tabular-nums text-sm font-bold text-white">
                        {formatPrice(model.inputPrice)} / 1M
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleTarget(model)}
                        aria-pressed={targeted}
                        aria-label={
                          targeted
                            ? `Remove ${model.model} from targeted models`
                            : `Add ${model.model} to targeted models`
                        }
                        className={`p-2 transition-colors focus-visible:outline-2 focus-visible:outline-white ${
                          targeted ? 'bg-white text-black' : 'text-neutral-400 hover:text-white'
                        }`}
                      >
                        <Star
                          className="w-3.5 h-3.5"
                          fill={targeted ? 'currentColor' : 'none'}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>

          <motion.div
            style={
              disableMotion
                ? undefined
                : {
                    x: costImgX,
                    y: costImgY,
                    scale: costImgScale,
                    rotateY: costImgRotateY,
                    opacity: costOpacity,
                    transformStyle: 'preserve-3d',
                  }
            }
            className="lg:col-span-6 order-1 lg:order-2"
          >
            <MotionVisual
              src={CLUSTER_IMAGE}
              alt="AI supercomputer server blades with glowing white fiber-optic token data streams"
              aspectClass="aspect-[4/3]"
            />
          </motion.div>
        </div>
      </section>

      {/* Chapter 3C: Inside the 5 Benchmarks (Live Coverage & Methodology) */}
      <section
        ref={benchmarksRef}
        aria-label="Inside the five verified benchmarks"
        className="space-y-10"
      >
        <motion.div
          style={disableMotion ? undefined : { y: benchY, opacity: benchOpacity }}
          className="space-y-10"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-3 max-w-2xl">
              <div className="text-xs text-neutral-400">05. Evaluation Methodology</div>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white [text-wrap:balance]">
                What the five verified benchmarks actually measure.
              </h2>
              <p className="text-sm sm:text-base text-neutral-300 leading-relaxed">
                Every model in Flow Flex carries up to five standardized benchmark columns. Here is
                what each suite tests and how many of the {formatNumber(stats.totalModels)} models
                publish verified scores today.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('search')}
              className="self-start md:self-auto inline-flex items-center gap-2 py-2 text-xs sm:text-sm font-medium text-white border-b border-white/40 hover:border-white transition-colors whitespace-nowrap"
            >
              <span>Filter by benchmark in Model search</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="border-t border-white/20 divide-y divide-white/12">
            {benchmarkCoverage.map((item) => {
              const info = BENCHMARK_DESCRIPTIONS[item.key];
              const pct = ((item.count / Math.max(stats.totalModels, 1)) * 100).toFixed(1);
              return (
                <div
                  key={item.key}
                  className="py-5 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 items-center"
                >
                  <div className="md:col-span-3 space-y-1">
                    <div className="text-xs text-neutral-400">{info.domain}</div>
                    <div className="text-base font-bold text-white">{item.label}</div>
                  </div>
                  <p className="md:col-span-6 text-sm text-neutral-300 leading-relaxed">
                    {info.summary}
                  </p>
                  <div className="md:col-span-3 flex md:flex-col md:items-end justify-between gap-2">
                    <div className="font-mono tabular-nums text-sm font-bold text-white">
                      {formatNumber(item.count)} verified ({pct}%)
                    </div>
                    <div className="w-28 md:w-36 h-1 bg-white/15 overflow-hidden">
                      <div
                        className="h-full bg-white"
                        style={{ width: `${Math.min(100, Math.max(4, Number(pct)))}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      </section>

      {/* Chapter 4A: Ecosystem, Providers & Release Timeline */}
      <section
        ref={ecosystemRef}
        aria-label="Provider and release landscape"
        className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 pt-2"
      >
        <motion.div
          style={disableMotion ? undefined : { y: ecoLeftY, opacity: ecoOpacity }}
          className="lg:col-span-6 space-y-6"
        >
          <div className="space-y-2">
            <div className="text-xs text-neutral-400">06. Top Providers Indexed</div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Leading labs by model count
            </h2>
            <p className="text-sm text-neutral-300 leading-relaxed">
              Select any lab to jump straight into Model search filtered to their releases.
            </p>
          </div>

          <div className="border-t border-b border-white/15 divide-y divide-white/10">
            {topProviders.map((entry, idx) => (
              <button
                key={entry.provider}
                type="button"
                onClick={() =>
                  onExploreProvider ? onExploreProvider(entry.provider) : onNavigate('search')
                }
                className="w-full py-3 flex items-center justify-between gap-4 text-left hover:bg-white/[0.04] transition-colors group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono tabular-nums text-xs text-neutral-500 w-5">
                    0{idx + 1}
                  </span>
                  <span className="text-sm font-semibold text-white group-hover:underline underline-offset-4 truncate">
                    {entry.provider}
                  </span>
                </div>
                <span className="font-mono tabular-nums text-xs sm:text-sm text-neutral-300 shrink-0">
                  {formatNumber(entry.count)} models
                </span>
              </button>
            ))}
          </div>
        </motion.div>

        <motion.div
          style={disableMotion ? undefined : { y: ecoRightY, opacity: ecoOpacity }}
          className="lg:col-span-6 space-y-8"
        >
          <div className="space-y-2">
            <div className="text-xs text-neutral-400">07. Timeline &amp; Context Scale</div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Release velocity &amp; token windows
            </h2>
            <p className="text-sm text-neutral-300 leading-relaxed">
              Verified release breakdown across recent years alongside memory window tiers and zero-cost models.
            </p>
          </div>

          <div className="space-y-3 border-t border-white/15 pt-4">
            {yearCounts.map((item) => {
              const barPct = Math.round((item.count / maxYearCount) * 100);
              return (
                <div key={item.year} className="grid grid-cols-12 items-center gap-3">
                  <span className="col-span-2 font-mono tabular-nums text-xs font-semibold text-white">
                    {item.year}
                  </span>
                  <div className="col-span-8 h-1.5 bg-white/10 overflow-hidden">
                    <div className="h-full bg-white" style={{ width: `${barPct}%` }} />
                  </div>
                  <span className="col-span-2 text-right font-mono tabular-nums text-xs text-neutral-300">
                    {formatNumber(item.count)}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 pt-4 border-t border-white/15">
            <div>
              <div className="text-xs text-neutral-400 mb-1">Under 128K</div>
              <div className="font-mono tabular-nums text-xl font-bold text-white">
                {formatNumber(contextDistribution.under128k)}
              </div>
            </div>
            <div>
              <div className="text-xs text-neutral-400 mb-1">128K–1M ctx</div>
              <div className="font-mono tabular-nums text-xl font-bold text-white">
                {formatNumber(contextDistribution.range128kTo1m)}
              </div>
            </div>
            <div>
              <div className="text-xs text-neutral-400 mb-1">Over 1M ctx</div>
              <div className="font-mono tabular-nums text-xl font-bold text-white">
                {formatNumber(contextDistribution.over1m)}
              </div>
            </div>
            <div>
              <div className="text-xs text-neutral-400 mb-1">$0 Free input</div>
              <div className="font-mono tabular-nums text-xl font-bold text-white">
                {formatNumber(contextDistribution.freeCount)}
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Chapter 4B: Why Flow Flex Beats Alternatives + Open Dataset Proof */}
      <section aria-label="Comparison against other AI model trackers" className="space-y-14">
        <div className="space-y-3 max-w-2xl">
          <div className="text-xs text-neutral-400">Why Choose Flow Flex</div>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white [text-wrap:balance]">
            Built for researchers tired of broken model lists.
          </h2>
        </div>

        <div className="border-t border-white/20">
          <div className="hidden md:grid md:grid-cols-12 gap-6 py-3 border-b border-white/15 text-xs text-neutral-400">
            <div className="md:col-span-3">Dimension</div>
            <div className="md:col-span-5 text-white font-semibold">Flow Flex</div>
            <div className="md:col-span-4">Typical trackers &amp; blogs</div>
          </div>

          <div className="divide-y divide-white/10">
            {comparisonPoints.map((row) => (
              <div
                key={row.dimension}
                className="grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 py-5 items-baseline"
              >
                <div className="md:col-span-3 text-sm font-medium text-neutral-400">
                  {row.dimension}
                </div>
                <div className="md:col-span-5 text-sm sm:text-base font-medium text-white flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-white shrink-0 mt-1" aria-hidden="true" />
                  <span>{row.flowFlex}</span>
                </div>
                <div className="md:col-span-4 text-sm text-neutral-400">{row.others}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Open Hairline Dataset Ledger */}
        <div
          aria-label="Dataset summary statistics"
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-y-8 gap-x-6 pt-10 border-t border-white/15"
        >
          <div>
            <div className="text-xs text-neutral-400 mb-1">Total models</div>
            <div className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-white">
              {formatNumber(stats.totalModels)}
            </div>
          </div>

          <div>
            <div className="text-xs text-neutral-400 mb-1">Providers</div>
            <div className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-white">
              {formatNumber(stats.totalProviders)}
            </div>
          </div>

          <div>
            <div className="text-xs text-neutral-400 mb-1">With SWE-bench</div>
            <div className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-white">
              {formatNumber(stats.sweBenchCount)}
            </div>
          </div>

          <div>
            <div className="text-xs text-neutral-400 mb-1">Newest release</div>
            {stats.newestModel ? (
              <button
                type="button"
                onClick={() => onSelectModel(stats.newestModel!)}
                className="text-left group focus-visible:outline-2 focus-visible:outline-white"
              >
                <div className="text-sm sm:text-base font-bold text-white group-hover:underline underline-offset-4 truncate">
                  {stats.newestModel.model}
                </div>
                <div className="font-mono tabular-nums text-xs text-neutral-400 mt-0.5">
                  {formatDate(stats.newestModel.releaseDate)}
                </div>
              </button>
            ) : (
              <div className="font-mono text-sm text-neutral-500">—</div>
            )}
          </div>

          <div className="col-span-2 sm:col-span-1">
            <div className="text-xs text-neutral-400 mb-1">Cheapest paid input</div>
            {stats.cheapestPaidModel ? (
              <button
                type="button"
                onClick={() => onSelectModel(stats.cheapestPaidModel!)}
                className="text-left group focus-visible:outline-2 focus-visible:outline-white"
              >
                <div className="text-sm sm:text-base font-bold text-white group-hover:underline underline-offset-4 truncate">
                  {stats.cheapestPaidModel.model}
                </div>
                <div className="font-mono tabular-nums text-xs text-neutral-400 mt-0.5">
                  {formatPrice(stats.cheapestPaidModel.inputPrice)} / 1M
                </div>
              </button>
            ) : (
              <div className="font-mono text-sm text-neutral-500">—</div>
            )}
          </div>
        </div>
      </section>

      {/* Chapter 5: Full-Bleed Frontier Horizon Finale */}
      <section
        ref={horizonRef}
        aria-label="Start exploring Flow Flex"
        className="relative overflow-hidden py-16 sm:py-24 ff-perspective"
      >
        <motion.div
          style={disableMotion ? undefined : { scale: horizonScale }}
          className="absolute inset-0 pointer-events-none"
        >
          <MotionVisual
            src={HORIZON_IMAGE}
            alt="Luminous monochrome wireframe neural data landscape and orbital rings"
            aspectClass="w-full h-full"
            edgeFade={false}
            className="w-full h-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/65 to-black/50" />
        </motion.div>

        <motion.div
          style={disableMotion ? undefined : { y: horizonTextY }}
          className="relative z-10 max-w-2xl mx-auto text-center px-4 space-y-6"
        >
          <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-white [text-wrap:balance]">
            Search all {formatNumber(stats.totalModels)} models now.
          </h2>
          <p className="text-sm sm:text-base text-neutral-300 leading-relaxed">
            Jump straight into live search, target the contenders that matter to your workload, and
            compare benchmarks side by side.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('search')}
              className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold ff-btn-primary-3d whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white"
            >
              <span>Open Model search</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('targets')}
              className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold ff-btn-secondary-3d whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white"
            >
              <Star
                className="w-4 h-4"
                fill={targetCount > 0 ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
              <span>Targeted models{targetCount > 0 ? ` (${targetCount})` : ''}</span>
            </button>
          </div>
        </motion.div>
      </section>

      {/* Chapter 6: Curated Open Leaderboards */}
      <Leaderboards
        models={allModels}
        isTargeted={isTargeted}
        onSelectModel={onSelectModel}
        onToggleTarget={onToggleTarget}
      />

      {/* Chapter 7: Researcher Workflow Playbook */}
      <section aria-label="How to get the most out of Flow Flex" className="space-y-8 pt-4">
        <div className="space-y-2 max-w-2xl">
          <div className="text-xs text-neutral-400">Researcher Workflow</div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            From 1,919 options to one clear choice in under a minute.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-6 border-t border-white/15">
          {workflowSteps.map((item) => (
            <div key={item.step} className="space-y-2.5">
              <div className="text-xs font-mono text-neutral-400">{item.step}</div>
              <h3 className="text-lg font-bold text-white">{item.title}</h3>
              <p className="text-sm text-neutral-300 leading-relaxed">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
