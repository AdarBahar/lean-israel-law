// Search suggestions only. Preserve source spellings, IDs and Lean witnesses.
// tools/hebrew_spelling.py builds the evidence and vocabulary for each snapshot.
const prefixes = "ובכלמשה";

/** @param {string} word */
function* edits(word) {
  // Bound the work per token and retain both anchors and grammatical endings.
  if (word.length < 4 || word.length > 32) return;
  for (let i = 1; i < word.length; i++) {
    const end = word.slice(i);
    const start = word.slice(0, i);
    // Same ending guards as shorter_forms in the index builder.
    const allowed = (letter, tail) => tail.length > 1 ||
      (!("תםן".includes(tail) && word[i-1] !== letter) && !(letter === "י" && "וי".includes(tail)));
    for (const letter of "יו") {
      if (allowed(letter, end)) yield start + letter + end;
    }
    if (word.length > 4 && end.length > 1 && "יו".includes(word[i]) &&
        allowed(word[i], end.slice(1))) yield start + end.slice(1);
  }
}

/** @param {{pairs: string[][], words: string, protected: string}} data */
export function createSpellingSearch(data) {
  const known = new Set(data.words.split(" "));
  const rare = new Set(data.protected.split(" "));
  const evidence = new Map();
  for (const [a, b] of data.pairs) {
    for (const [word, alternative] of [[a, b], [b, a]]) {
      if (!evidence.has(word)) evidence.set(word, new Set());
      evidence.get(word).add(alternative);
    }
  }

  /** @param {string} word */
  function spellings(word) {
    // Check both the whole word and stems with attached prepositions or articles.
    const forms = new Set([word]);
    for (let i = 0; i <= 3; i++) {
      const stem = word.slice(i);
      const alternatives = evidence.get(stem);
      if (alternatives) {
        for (const other of alternatives) forms.add(word.slice(0, i) + other);
      }
      if (stem.length <= 4 || !prefixes.includes(stem[0])) break;
    }
    // Only guess for an unobserved spelling. Require a single real candidate,
    // even when a query has several possible insertion or deletion positions.
    if (forms.size > 1 || known.has(word) || rare.has(word)) return [...forms];
    let candidate;
    for (const other of edits(word)) {
      if (!known.has(other)) continue;
      if (candidate && other !== candidate) return [word];
      candidate = other;
    }
    return candidate ? [word, candidate] : [word];
  }

  /** @param {string} text */
  function spellingPattern(text) {
    let changed = false;
    const source = text.replace(/[.*+?$^{}()|[\]\\]/g, "\\$&").replace(/[א-ת]+/g, word => {
      const forms = spellings(word);
      if (forms.length === 1) return word;
      changed = true;
      return "(?:" + forms.join("|") + ")";
    });
    return changed ? source : null;
  }
  return { spellings, spellingPattern };
}
