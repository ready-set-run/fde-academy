/**
 * Unit-economics calculator. Every price is an input.
 * Defaults are sample placeholders, not a vendor's current price list.
 */

export const SAMPLE_RATES = {
  inputPerMillion: 3,
  outputPerMillion: 15,
  cachedInputPerMillion: 0.3,
  smallInputPerMillion: 0.25,
  smallOutputPerMillion: 1.25,
  note: "Sample placeholders. Replace with the current rates on your provider's price page before you use the numbers with a customer.",
};

export function estimate(input) {
  const volume = num(input.volume);
  const calls = num(input.callsPerTask);
  const inputTokens = num(input.inputTokens);
  const outputTokens = num(input.outputTokens);
  const cacheFrac = clamp(num(input.cacheFraction), 0, 1);
  const smallFrac = clamp(num(input.smallFraction), 0, 1);
  const humanMinutes = num(input.humanMinutes);
  const hourly = num(input.hourlyCost);

  const largeShare = 1 - smallFrac;
  const cachedTokens = inputTokens * cacheFrac;
  const freshTokens = inputTokens - cachedTokens;

  const largeUnit =
    (freshTokens / 1e6) * num(input.inputPerMillion) +
    (cachedTokens / 1e6) * num(input.cachedInputPerMillion) +
    (outputTokens / 1e6) * num(input.outputPerMillion);
  const smallUnit =
    (freshTokens / 1e6) * num(input.smallInputPerMillion) +
    (cachedTokens / 1e6) * num(input.cachedInputPerMillion) * 0.5 +
    (outputTokens / 1e6) * num(input.smallOutputPerMillion);

  const costPerCall = largeShare * largeUnit + smallFrac * smallUnit;
  const costPerTask = costPerCall * calls;
  const humanCostPerTask = (humanMinutes / 60) * hourly;
  const prefillMs = num(input.prefillBaseMs) + inputTokens * num(input.msPerInputToken);
  const decodeMs = outputTokens * num(input.msPerOutputToken);

  return {
    costPerCall,
    costPerTask,
    costPerMonth: costPerTask * volume,
    humanCostPerTask,
    humanCostPerMonth: humanCostPerTask * volume,
    ratio: humanCostPerTask > 0 ? costPerTask / humanCostPerTask : null,
    prefillMs,
    decodeMs,
    totalMs: prefillMs + decodeMs,
    cachedTokens,
    freshTokens,
  };
}

function num(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function clamp(n, lo, hi) {
  return Math.min(hi, Math.max(lo, n));
}
