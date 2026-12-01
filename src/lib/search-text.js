// Text normalisation shared by the search-index builder and the site.
export const STOPWORDS = new Set(`a about above after again against all also am an and any are as at be because been before being
below between both but by can could did do does doing down during each else ever every few for from further had has have having he
her here hers herself him himself his how however i if in into is it its itself just let may me might more most much must my myself
no nor not now of off on once one only or other ought our ours ourselves out over own same say said says shall she should since so
some such than that the their theirs them themselves then there therefore these they thing things this those though through thus
thy thee thou to too under unto until up upon us very was we were what when where whether which while who whom whose why will with
would ye yet you your yours yourself yourselves hath doth art wherefore hence even also yea nay`.split(/\s+/));

/** Lower-case, strip accents, light plural stemming. Returns null for stopwords / short tokens. */
export function normTerm(w) {
  let t = w.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, '');
  if (t.length < 3 || STOPWORDS.has(t)) return null;
  if (t.length > 4 && t.endsWith('ies')) t = `${t.slice(0, -3)}y`;
  else if (t.length > 3 && t.endsWith('s') && !/(ss|us|is|ys)$/.test(t)) t = t.slice(0, -1);
  return t;
}

export function tokenize(text) {
  const out = [];
  for (const w of String(text).split(/[^A-Za-zÀ-ɏ']+/)) {
    const t = normTerm(w.replace(/'s$/i, '').replace(/'/g, ''));
    if (t) out.push(t);
  }
  return out;
}

/** Shard key for a term (index files are split by the first two letters). */
export const shardOf = (t) => t.slice(0, 2);
