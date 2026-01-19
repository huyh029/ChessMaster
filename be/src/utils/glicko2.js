// =========================
// GLICKO-2 CONSTANTS
// =========================
const SCALE = 173.7178;
const DEFAULT_RATING = 1500;
const DEFAULT_RD = 350;
const DEFAULT_VOLATILITY = 0.06;
const MIN_RD = 30;
const MAX_RD = 350;
const TAU = 0.5;
const EPSILON = 0.0001;
const MAX_ITER = 400;

// =========================
// SCALE CONVERSION
// =========================
const toGlicko = (rating, rd) => ({
  mu: (rating - DEFAULT_RATING) / SCALE,
  phi: rd / SCALE,
});

const fromGlicko = (mu, phi) => ({
  rating: mu * SCALE + DEFAULT_RATING,
  rd: phi * SCALE,
});

// =========================
// CORE FUNCTIONS
// =========================
const g = (phi) => 1 / Math.sqrt(1 + (3 * phi * phi) / (Math.PI ** 2));
const E = (mu, muJ, phiJ) => 1 / (1 + Math.exp(-g(phiJ) * (mu - muJ)));

const clampRd = (rd) => Math.min(MAX_RD, Math.max(MIN_RD, rd));

// =========================
// FORMAT & STATE HELPERS
// =========================
export const formatGlickoRank = (state) => {
  const rating = Number(((state?.rating ?? DEFAULT_RATING)).toFixed(0));
  const rd = Math.round(state?.ratingDeviation ?? DEFAULT_RD);
  return `Glicko-2 ${rating} (RD ${rd})`;
};

export const ensureGlickoState = (entity) => {
  if (entity.rating === undefined || entity.rating === null) {
    entity.rating = DEFAULT_RATING;
  }
  if (entity.ratingDeviation === undefined || entity.ratingDeviation === null) {
    entity.ratingDeviation = DEFAULT_RD;
  }
  if (entity.ratingVolatility === undefined || entity.ratingVolatility === null) {
    entity.ratingVolatility = DEFAULT_VOLATILITY;
  }
  return entity;
};

// =========================
// MAIN UPDATE FUNCTION
// =========================
export const updateGlicko2Rating = (state, matches = []) => {
  let rating = state?.rating ?? DEFAULT_RATING;
  let rd = state?.ratingDeviation ?? DEFAULT_RD;
  let sigma = state?.ratingVolatility ?? DEFAULT_VOLATILITY;

  // Convert to Glicko-2 scale
  let { mu, phi } = toGlicko(rating, rd);

  // ======================================
  // CASE 1: NO MATCHES
  // ======================================
  if (matches.length === 0) {
    const phiPrime = Math.sqrt(phi * phi + sigma * sigma);
    const next = fromGlicko(mu, phiPrime);
    return {
      rating: rating, // rating stays the same
      ratingDeviation: clampRd(next.rd),
      ratingVolatility: sigma,
    };
  }

  // ======================================
  // CASE 2: HAS MATCHES
  // ======================================
  let vInv = 0;
  let deltaSum = 0;

  for (const m of matches) {
    const oppR = m.opponentRating ?? DEFAULT_RATING;
    const oppRD = m.opponentRatingDeviation ?? DEFAULT_RD;
    const score = typeof m.score === "number" ? m.score : 0.5;

    const { mu: muJ, phi: phiJ } = toGlicko(oppR, oppRD);

    const gPhi = g(phiJ);
    const expScore = E(mu, muJ, phiJ);

    vInv += gPhi * gPhi * expScore * (1 - expScore);
    deltaSum += gPhi * (score - expScore);
  }

  const v = 1 / vInv;
  const delta = v * deltaSum;

  const a = Math.log(sigma * sigma);

  // ======================================
  // STEP: Solve for sigma' using Glickman eq.
  // ======================================
  const f = (x) => {
    const eX = Math.exp(x);
    const num = eX * (delta * delta - phi * phi - v - eX);
    const denom = 2 * (phi * phi + v + eX) ** 2;
    return num / denom - (x - a) / (TAU * TAU);
  };

  let A = a;
  let B;

  if (delta * delta > phi * phi + v) {
    B = Math.log(delta * delta - phi * phi - v);
  } else {
    let k = 1;
    let safety = 0;
    while (f(a - k * TAU) > 0 && safety < MAX_ITER) {
      k++;
      safety++;
    }
    B = a - k * TAU;
  }

  let fA = f(A);
  let fB = f(B);

  let iter = 0;
  while (Math.abs(B - A) > EPSILON && iter < MAX_ITER) {
    iter++;
    const C = A + (A - B) * (fA / (fB - fA));
    const fC = f(C);

    if (fC * fB < 0) {
      A = C;
      fA = fC;
    } else {
      B = C;
      fB = fC;
    }
  }

  if (iter >= MAX_ITER) {
    console.warn("glicko iter limit", { rating, rd, sigma, matchesCount: matches.length });
  }

  const sigmaPrime = Math.exp(A / 2);

  // ======================================
  // New phi*, phi', mu'
  // ======================================
  const phiStar = Math.sqrt(phi * phi + sigmaPrime * sigmaPrime);
  const phiPrime = 1 / Math.sqrt((1 / (phiStar * phiStar)) + (1 / v));
  const muPrime = mu + phiPrime * phiPrime * deltaSum;

  const next = fromGlicko(muPrime, phiPrime);

  const result = {
    rating: Number(next.rating.toFixed(2)),
    ratingDeviation: clampRd(Number(next.rd.toFixed(2))),
    ratingVolatility: Number(sigmaPrime.toFixed(5)),
  };

  const ratingChange = Number((result.rating - rating).toFixed(4));
  // Keep warning if not converging
  if (iter >= MAX_ITER) {
    console.warn("glicko iter limit", { rating, rd, sigma, matchesCount: matches.length });
  }

  return result;
};

// =========================
// DEFAULTS
// =========================
export const GLICKO_DEFAULTS = {
  rating: DEFAULT_RATING,
  ratingDeviation: DEFAULT_RD,
  ratingVolatility: DEFAULT_VOLATILITY,
};
