// Hebrew alphabet data. `sound` is the Biblical/Modern-neutral approximation.
const LETTERS = [
  { ch: 'א', name: 'Alef',   sound: 'silent (glottal stop)', note: 'A silent carrier of a vowel; sounds like the catch in "uh-oh".' },
  { ch: 'ב', name: 'Bet',    sound: 'b / v', note: 'With a dot (בּ) it is "b"; without, "v".' },
  { ch: 'ג', name: 'Gimel',  sound: 'g' },
  { ch: 'ד', name: 'Dalet',  sound: 'd', note: 'Has a sharp corner; compare ר (Resh), which is rounded.' },
  { ch: 'ה', name: 'He',     sound: 'h', note: 'Has a gap at the top-left; compare ח (Chet), which is closed.' },
  { ch: 'ו', name: 'Vav',    sound: 'v / o / u', note: 'A simple vertical stroke with a hook. Also a vowel letter (o/u).' },
  { ch: 'ז', name: 'Zayin',  sound: 'z', note: 'Like Vav with a cap on top.' },
  { ch: 'ח', name: 'Chet',   sound: 'ch (as in Bach)', note: 'Closed top; compare ה (He).' },
  { ch: 'ט', name: 'Tet',    sound: 't' },
  { ch: 'י', name: 'Yod',    sound: 'y', note: 'The smallest letter — a tiny hook at the top of the line.' },
  { ch: 'כ', name: 'Kaf',    sound: 'k / kh', final: 'ך', note: 'Rounded, like a "C"; compare ב (Bet), which has a flat base.' },
  { ch: 'ל', name: 'Lamed',  sound: 'l', note: 'The only letter that rises above the line.' },
  { ch: 'מ', name: 'Mem',    sound: 'm', final: 'ם' },
  { ch: 'נ', name: 'Nun',    sound: 'n', final: 'ן', note: 'Rounded base; compare ג (Gimel).' },
  { ch: 'ס', name: 'Samekh', sound: 's', note: 'Fully rounded; compare final ם (Mem).' },
  { ch: 'ע', name: 'Ayin',   sound: 'silent / guttural', note: 'Originally a throaty sound; often silent in modern reading.' },
  { ch: 'פ', name: 'Pe',     sound: 'p / f', final: 'ף', note: 'With a dot (פּ) it is "p"; without, "f".' },
  { ch: 'צ', name: 'Tsade',  sound: 'ts', final: 'ץ' },
  { ch: 'ק', name: 'Qof',    sound: 'q (hard k)', note: 'Descends below the line; compare כ (Kaf).' },
  { ch: 'ר', name: 'Resh',   sound: 'r', note: 'Rounded corner; compare ד (Dalet).' },
  { ch: 'ש', name: 'Shin',   sound: 'sh / s', note: 'Dot on the right (שׁ) is "sh"; dot on the left (שׂ) is "s".' },
  { ch: 'ת', name: 'Tav',    sound: 't', note: 'Has a foot on the left; compare ה (He) and ח (Chet).' },
];

// Sofit (final) forms appear only at the end of a word.
const ALL = [];
for (const l of LETTERS) {
  ALL.push({ ...l, isFinal: false });
}
for (const l of LETTERS) {
  if (l.final) {
    ALL.push({
      ch: l.final, name: 'Final ' + l.name, sound: l.sound.split(' /')[0],
      isFinal: true, base: l.ch,
      note: `The form of ${l.name} (${l.ch}) used at the end of a word.`,
    });
  }
}

// Letters people commonly mix up — used to build tricky quiz distractors.
const CONFUSABLE = [
  ['ב', 'כ'], ['ד', 'ר', 'ך'], ['ה', 'ח', 'ת'], ['ו', 'ז', 'ן', 'י'],
  ['ג', 'נ'], ['ם', 'ס'], ['ע', 'צ'], ['כ', 'ס'], ['ט', 'מ'], ['ף', 'ץ', 'ך'],
];
