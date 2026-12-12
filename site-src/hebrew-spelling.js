// Search only. Keep the spelling of every source, citation and Lean witness.
// These word pairs occur in Wikisource law titles and their redirects.
// Removing every yod or vav would also conflate words such as צוואה and צואה.
const pairs = [
  ["מסים", "מיסים"], ["גביה", "גבייה"], ["קניה", "קנייה"],
  ["רשיון", "רישיון"], ["רשיונות", "רישיונות"], ["זכיון", "זיכיון"],
  ["בטחון", "ביטחון"], ["חרום", "חירום"], ["אויר", "אוויר"],
  ["תכנית", "תוכנית"], ["תכניות", "תוכניות"], ["בניה", "בנייה"],
  ["עיריה", "עירייה"], ["תעשיה", "תעשייה"], ["חניה", "חנייה"],
  ["ענין", "עניין"], ["עניני", "ענייני"], ["ענינים", "עניינים"],
  ["גמלה", "גימלה"], ["גמלאות", "גימלאות"], ["קצבה", "קיצבה"],
  ["קצבאות", "קיצבאות"], ["זקנה", "זיקנה"], ["הריון", "היריון"],
  ["נישואין", "נשואין"], ["עזבון", "עיזבון"], ["יעוץ", "ייעוץ"],
  ["נקיון", "ניקיון"], ["זכרון", "זיכרון"], ["שתיה", "שתייה"]
];

const alternates = new Map();
for (const [a, b] of pairs) {
  alternates.set(a, b);
  alternates.set(b, a);
}

/** @param {string} word */
export function spellings(word) {
  // Try the complete word before stripping an attached preposition or article.
  for (let i = 0; i <= 3; i++) {
    const other = alternates.get(word.slice(i));
    if (other) return [word, word.slice(0, i) + other];
    if (!"ובכלמשה".includes(word[i])) break;
  }
  return [word];
}

/** Return a literal query with alternatives only for known Hebrew words.
 * @param {string} text
 */
export function spellingPattern(text) {
  let changed = false;
  const source = text.replace(/[.*+?$^{}()|[\]\\]/g, "\\$&").replace(/[א-ת]+/g, word => {
    const forms = spellings(word);
    if (forms.length === 1) return word;
    changed = true;
    return "(?:" + forms.join("|") + ")";
  });
  return changed ? source : null;
}
