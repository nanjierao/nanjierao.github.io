// Pattern rules for `npm run check:privacy` (D39, D31) and the build-time filter on fetched
// text. Pure functions so Vitest can exercise them with obviously fictional samples
// (555-01xx phone numbers, example.com addresses). tests/unit/privacy-corpus.ts holds the labeled
// sentences (both directions) that every rule below is measured against.
//
// How the rules are built (fourth review, October 2026):
// - Phone numbers, email and street addresses stay high-recall: they are checked in every file.
// - facts.md §15 terms are precision first: a finding should be about the site owner. A rule needs
//   a first-person anchor (I, I'm, my; 我, 我的), a CV-style label at the start of a line, the
//   owner's name with a possessive, or a status token with no other meaning (H-1B, OPT EAD,
//   h-index). Unambiguous immigration words count anywhere, because the site doesn't discuss
//   immigration at all.
// - Chinese has no word boundaries, so each Chinese term lists the compounds it must not match.
//
// Fifth review (October 2026), after five held-out probes:
// - The /ask answers speak of Jimmy in the third person. In a sentence that names the owner, and
//   anywhere in a Q&A answer (YAML `a: >-` blocks, `a: "…"`, JSON "a"/"answer" values), he/his/him
//   and the owner's name are read as I/my/me (see ownerView), so every first-person rule applies.
//   Third-person people elsewhere ("Daniel Example, 52, a bus driver and father of two") are not.
// - Chinese narrative forms (拿到了 offer, 投了简历, 当了爸爸) need 我 in the clause or an elided
//   subject at the start of a clause, and the gap after 我 may not pass through another person or
//   a research object (ZH_SELF_GAP): "我带的学生明年入职" and "我身边拿到 offer 的同学" are not about
//   the author.
// - Amounts without a currency sign ("128k", "50k") count as pay only next to words that always
//   mean pay (salary, stipend, TC), never next to "base" or "offer".
//
// Sixth review (October 2026), after the final five probes:
// - The owner view rewrites words, not characters: "He holds" reads "I hold", "Jimmy's married"
//   "I'm married", "He's been" "I've been", and a finding maps back to the whole original words.
//   A he/his/him stays third person when another man or role is nearer before it in the sentence
//   ("Jimmy interviewed a father about how his daughter…") or the sentence is about a synthetic
//   person. Q&A answers are also found in CRLF files, 'He''s' strings, "\nHe" JSON escapes,
//   &quot;-encoded island props and FAQPage JSON-LD.
// - Some rules take a per-match `accept` check: pay for others ("a $1,200 stipend for each
//   teacher"), and a Chinese clause that carries another person's subject over a comma ("我一个朋友在
//   大厂，年薪 50 万") or gives general advice ("投了简历之后，一般…").
// - CV labels may sit inside Markdown or HTML emphasis and definition lists ("**Availability:**",
//   "<dt>GPA</dt><dd>3.9").

export interface Finding {
  category: string;
  match: string;
  index: number;
}

// ---------------------------------------------------------------- normalization

/**
 * Turn look-alike characters into the ASCII the rules are written for, so "I’m", "I&#39;m",
 * "I&rsquo;m", "H‑1B" (non-breaking hyphen), "H&#8209;1B", "１３８" and "jane&#64;uni.edu" match
 * like their plain forms. First the soft hyphen and the zero-width characters (U+00AD,
 * U+200B–U+200D, U+2060, U+FEFF) are removed, before NFKC, so a removal can't leave a pair that NFKC
 * would then compose. NFKC handles full-width digits and punctuation; then curly and modifier
 * apostrophes become ', U+2010/U+2011 hyphens become -, and the HTML/URL escapes for ', ", @, those
 * hyphens and a non-breaking space are decoded (Astro writes every " in an attribute or an island
 * prop as &quot;). Each decoded character is plain ASCII that can't start another escape (&amp; is
 * not decoded), so nothing decodes twice. Line breaks are kept, so line numbers stay right.
 * Idempotent: scripts/check-privacy.ts normalizes before calling the rules, and the rules normalize
 * again, so match positions must not drift.
 */
export function normalizeForScan(text: string): string {
  return text
    .replace(/[\u00AD\u200B-\u200D\u2060\uFEFF]/g, '')
    .normalize('NFKC')
    .replace(/[\u2018\u2019\u02BC]/g, "'")
    .replace(/[\u2010\u2011]/g, '-')
    .replace(/&#0*39;|&#x0*27;|&apos;|&[lr]squo;|&#0*821[67];|&#x0*201[89];/gi, "'")
    .replace(/&#0*64;|&#x0*40;|&commat;|%40/gi, '@')
    .replace(/&#0*820[89];|&#x0*201[01];|&hyphen;/gi, '-')
    .replace(/&nbsp;|&#0*160;|&#x0*a0;/gi, ' ')
    .replace(/&quot;|&#0*34;|&#x0*22;/gi, '"');
}

// ---------------------------------------------------------------- shared pieces

const MONTH_OR_SEASON = String.raw`(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec|Spring|Summer|Fall|Autumn|Winter)\b`;

/**
 * Where a CV-style label sits: the start of a line, or right after an HTML tag, a quote or a
 * Markdown table pipe ("<li>Availability: …", "| Salary: |", "note: 'Compensation: …'"), then an
 * optional list bullet and an optional Markdown emphasis ("**Availability:** …"). An apostrophe
 * counts as a quote only when no letter comes before it, so the possessive in "Teachers' stipend:
 * $300" is not a label start. Needs the m flag.
 */
const LABEL_START = String.raw`(?:^|(?<=[>"\`|])|(?<=(?:^|[\s(\[=:])'))[ \t]*(?:[-*•][ \t]*)?(?:\*\*|__|\*|_)?`;
/**
 * A label's colon, also inside emphasis ("**Label:** v", "<strong>Label:</strong> v", "**Label**:
 * v") or as a definition list or table cell ("<dt>Label</dt><dd>v").
 */
const LABEL_COLON = String.raw`(?:[:：](?:\*\*|__|\*|_)?(?:\s*<\/(?:strong|b|em|i|span)>)?|(?:\*\*|__|\*|_)[:：]|\s*<\/(?:dt|th)>\s*<(?:dd|td)[^>]*>)`;
/**
 * One of `terms` at a CV-label position. A rule keeps its label forms in one group, so LABEL_START
 * (lookbehinds tried at every position) runs once per position, not once per form.
 */
const atLabel = (terms: string[]) => String.raw`${LABEL_START}(?:${terms.join('|')})`;

/** One Chinese clause. normalizeForScan has already turned ，；！？（） into ASCII. */
const ZH_CLAUSE = String.raw`[^,。!?;\n]`;
/**
 * A character between 我 and a term. Never another 我: the next 我 starts its own match, so the gaps
 * after a run of 我 never overlap and a long text is scanned once.
 */
const ZH_GAP_CHAR = String.raw`[^,。!?;\n我]`;
/**
 * 我 as the speaker: not 自我 (self-), not the institutional 我国/我校/我院/我系 or 我们班/我们学校/
 * 我们实验室, and not an opinion or a research topic (我觉得, 我认为, 我研究).
 */
const ZH_I = String.raw`(?<!自)我(?![国校院系司方军省市])(?!们?(?:觉得|认为|听说|看到|发现|猜|相信|建议|研究))(?!们(?:班|学校|系|院|专业|年级|组|实验室|那届|这届|公司|团队))`;
/**
 * The words between 我 and a term, when they may not pass through another person, a teaching
 * role, a course one teaches or a research object: "我带的学生明年入职", "我身边拿到 offer 的同学", "我一个
 * 学长拒了年薪百万的 offer", "我教的学生托福平均 95 分", "我这门课的平均分是 80", "我研究的孩子被诊断为…" are
 * not about the author.
 */
const ZH_SELF_GAP = (n: number) =>
  String.raw`(?:(?!朋友|同学|学生|本科生|研究生|孩子|室友|舍友|同事|同门|学长|学姐|学弟|学妹|师兄|师姐|师弟|师妹|搭档|队友|认识的|合作者|博士后|导师|老师|家人|父母|父亲|母亲|妈妈|爸爸|老婆|老公|儿子|女儿|他|她|们|身边|周围|研究|数据|模型|项目|带的|教的|出的|批的|改的|推荐的|(?:的|这门|那门|上的|开的|讲的|助教)课(?!程)|课程评价|评教)${ZH_GAP_CHAR}){0,${n}}?`;
/** A Chinese term standing as its own clause: a title, a tag or a CV field ("求职", "年薪30万"). */
const ZH_ALONE_BEFORE = String.raw`(?:^|(?<=[,。!?;:\n>|"'(“「]))[ \t]*(?:[-*•][ \t]*)?`;
const ZH_ALONE_AFTER = String.raw`[ \t]*(?=$|[,。!?;\n<|"')”」])`;
/**
 * An elided subject at the start of a clause, for Chinese narrative verbs whose subject is the
 * author ("拿到了 offer，开心", "今年投了 30 份简历"). Not "很多同学拿到了 offer" or "评论区好多求内推的".
 */
const ZH_ELIDED_I = String.raw`${ZH_ALONE_BEFORE}(?:今年|去年|最近|刚刚?|已经|终于|也|又|还|昨天|今天|上周|这周|前几天)?(?:秋招|春招|校招)?(?:只|才|一共|总共|最后|最终)?`;
/**
 * 我, then within the clause one of `terms` (through `gap`, by default ZH_SELF_GAP(12)), or one of
 * `exact` right after 我. One shared gap for all the terms of a rule: a separate gap per term made a
 * 200 KB run of 我 take most of a second.
 */
const zhAfterI = (terms: string[], exact: string[] = [], gap = ZH_SELF_GAP(12)) =>
  String.raw`${ZH_I}(?:${gap}(?:${terms.join('|')})${exact.map((e) => `|${e}`).join('')})`;

const OWNER_POSSESSIVE = String.raw`\b(?:Jimmy|Nanjie|Rao)'s\s+(?:[\w-]+\s+)?`;

/**
 * The text already reported, so several patterns matching the same place report it once. Kept
 * spans never overlap and are sorted, so a lookup is a binary search and a file with thousands of
 * findings stays fast. Spans added while one pattern runs are merged in by `commit()`.
 */
class ReportedSpans {
  private starts: number[] = [];
  private ends: number[] = [];
  private pending: Array<[number, number]> = [];

  overlaps(start: number, end: number): boolean {
    let lo = 0;
    let hi = this.starts.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.starts[mid]! < end) lo = mid + 1;
      else hi = mid;
    }
    // Disjoint and sorted: only the last span starting before `end` can reach past `start`.
    return lo > 0 && this.ends[lo - 1]! > start;
  }

  add(start: number, end: number): void {
    this.pending.push([start, end]);
  }

  commit(): void {
    if (this.pending.length === 0) return;
    const starts: number[] = [];
    const ends: number[] = [];
    let i = 0;
    for (const [start, end] of this.pending) {
      while (i < this.starts.length && this.starts[i]! < start) {
        starts.push(this.starts[i]!);
        ends.push(this.ends[i]!);
        i++;
      }
      starts.push(start);
      ends.push(end);
    }
    for (; i < this.starts.length; i++) {
      starts.push(this.starts[i]!);
      ends.push(this.ends[i]!);
    }
    this.starts = starts;
    this.ends = ends;
    this.pending = [];
  }
}

/**
 * Run patterns over normalized text; report each place once per category. A match in the owner
 * view (see ownerView) is reported with the text it was rewritten from (a match that starts or
 * ends inside a rewritten word covers the whole word), and never when it runs from one part of the
 * view into another.
 */
function collect(
  text: string,
  patterns: ReadonlyArray<Pick<TermRule, 'category' | 'pattern' | 'accept'>>,
  view: OwnerView | null = null,
): Finding[] {
  const findings: Finding[] = [];
  const reported = new Map<string, ReportedSpans>();
  for (const { category, pattern, accept } of patterns) {
    let spans = reported.get(category);
    if (!spans) reported.set(category, (spans = new ReportedSpans()));
    for (const m of text.matchAll(pattern)) {
      const start = m.index ?? 0;
      const end = start + m[0].length;
      if (spans.overlaps(start, end)) continue;
      if (accept && !accept(text, start, m[0].length)) continue;
      spans.add(start, end);
      findings.push({ category, match: m[0], index: start });
    }
    spans.commit();
    if (!view) continue;
    for (const m of view.text.matchAll(pattern)) {
      const at = view.toText(m.index ?? 0, m[0].length);
      if (!at) continue;
      const [start, end] = at;
      if (spans.overlaps(start, end)) continue;
      if (accept && !accept(view.text, m.index ?? 0, m[0].length)) continue;
      spans.add(start, end);
      findings.push({ category, match: text.slice(start, end), index: start });
    }
    spans.commit();
  }
  return findings;
}

// ---------------------------------------------------------------- the owner in the third person

/** Separates the parts of an owner view. No rule matches it. */
const BLANK = '\u0000';
/** The owner's name, not as a cited author ("Rao et al.", "Rao, N.", "Rao (2024)"). */
const OWNER_NAME = String.raw`(?:Nanjie\s+\(Jimmy\)\s+Rao|Nanjie\s+Rao|Jimmy\s+Rao|Jimmy|Nanjie|Rao(?!\s+et\s+al\b|\s*&|,\s*[A-Z]\.|\s*\(\d{4}))\b`;
/** Where a name or a pronoun starts: a word start, or right after a JSON escape ("…\nHe has…"). */
const WORD_START = String.raw`(?:(?<=\\[nrt])|\b)`;
const OWNER_NAME_RE = new RegExp(`${WORD_START}${OWNER_NAME}`, 'g');
/**
 * Where a sentence ends: . ! ? before a space (not after Ph.D, Dr, e.g. or an initial), 。, a blank
 * line (also with CRLF line ends), a new list item, YAML key or table row, and block-level HTML
 * tags.
 */
const SENTENCE_END =
  /(?<!\b(?:Ph\.D|Dr|Mr|Ms|Mrs|Prof|e\.g|i\.e|U\.S|vs|etc|al|St|Jr|Sr|No|Fig|Inc|[A-Z]))[.!?](?=["'”’)\]]*(?:\s|$))|[。!?]|\n[ \t\r]*\n|\n(?=[ \t]*(?:[-*•][ \t]|\d+\.[ \t]|[\w"'-]+:[ \t]|\||<))|<\/?(?:p|li|ul|ol|div|h[1-6]|br|td|th|tr|dt|dd|blockquote|section|article|figcaption)\b[^>]*>/g;
/** A Q&A answer: a YAML key a:/answer:/answer_en: (block scalar, quoted or plain; LF or CRLF). */
const QA_KEY = /^([ \t]*(?:-[ \t]+)?)(?:[Aa]|[Aa]nswer(?:_en)?)[ \t]*:[ \t]*([^\r\n]*)\r?$/gm;
/**
 * A JSON answer: an "a"/"answer"/"answer_en" string, also as an Astro island prop ("a":[0,"…"]),
 * and the text of a schema.org FAQPage acceptedAnswer.
 */
const QA_JSON = [
  /"(?:a|answer(?:_en)?)"\s*:\s*(?:\[\s*0\s*,\s*)?"((?:[^"\\\n]|\\.)*)"/g,
  /"acceptedAnswer"\s*:\s*\{[^{}]{0,200}?"text"\s*:\s*"((?:[^"\\\n]|\\.)*)"/g,
];

/** An apostrophe, also doubled inside a single-quoted YAML string ('He''s married'). */
const APOS = `(?:''|')`;
const ADVERB = String.raw`(?:(?:also|still|currently|now|only|often|usually|mainly|mostly|already|actually|really|sometimes|always|never|rarely|recently|just|even)\s+)?`;
/** Words ending in s after "He" that are not a verb ("He always…", "He thus…"). */
const NOT_A_VERB = String.raw`(?!(?:is|was|has|does|thus|perhaps|always|sometimes|unless|less|yes|this|his|its|us|as|plus|towards|afterwards|besides|whereas|nevertheless|nonetheless|news|ethics|physics|mathematics|statistics|series|species|politics|analytics|robotics|graphics|economics|linguistics|regardless)\b)`;
const SUBJECT = String.raw`(?:${OWNER_NAME}|[Hh]e\b)`;
const BE_HAVE_DO: Record<string, string> = {
  is: 'am',
  "isn't": 'am not',
  has: 'have',
  "hasn't": "haven't",
  does: 'do',
  "doesn't": "don't",
};

/**
 * Third person to first person, tried in this order where the owner's name or a he/his/him
 * starts: "He is" → "I am", "He's been" → "I've been", "Jimmy's married" → "I'm married", "He's"
 * → "I'm", "Jimmy's" → "my", "He holds" → "I hold", "He" → "I", "his" → "my", "him" → "me".
 */
const TO_FIRST_PERSON: Array<[RegExp, (m: RegExpExecArray) => string]> = [
  [
    new RegExp(
      String.raw`${SUBJECT}(\s+${ADVERB})(is|isn't|was|wasn't|has|hasn't|had|does|doesn't)\b`,
      'y',
    ),
    (m) => `I${m[1]}${BE_HAVE_DO[m[2]!] ?? m[2]}`,
  ],
  [new RegExp(String.raw`${SUBJECT}${APOS}s(?=\s+(?:been|got|gotten|had)\b)`, 'y'), () => "I've"],
  [
    new RegExp(
      String.raw`${OWNER_NAME}${APOS}s(?=\s+(?:married|engaged|divorced|single|pregnant|expecting|on|in|currently|now|still|also|looking|available|open|not|a|an|the)(?![-\w']))`,
      'y',
    ),
    () => "I'm",
  ],
  [new RegExp(String.raw`[Hh]e${APOS}s\b`, 'y'), () => "I'm"],
  [new RegExp(String.raw`[Hh]e${APOS}(ll|d)\b`, 'y'), (m) => `I'${m[1]}`],
  [new RegExp(String.raw`${OWNER_NAME}${APOS}s\b`, 'y'), () => 'my'],
  [
    new RegExp(
      String.raw`${SUBJECT}(\s+${ADVERB})${NOT_A_VERB}([a-z]{2,}?)(ies|sses|shes|ches|xes|zes|oes|s)\b`,
      'y',
    ),
    ([, gap, stem, end]) =>
      `I${gap}${end === 'ies' ? `${stem}y` : end === 's' ? stem : stem! + end!.slice(0, -2)}`,
  ],
  [new RegExp(SUBJECT, 'y'), () => 'I'],
  [/[Hh]is\b/y, () => 'my'],
  [/himself\b/y, () => 'myself'],
  [/him\b/y, () => 'me'],
];
const FIRST_PERSON_START = new RegExp(
  String.raw`${WORD_START}(?:${OWNER_NAME}|[Hh]e\b|[Hh]is\b|him(?:self)?\b)`,
  'g',
);
const PRONOUN = /^(?:[Hh]e|[Hh]is|him(?:self)?)\b/;

/** Words that are not a person's name at the start of a capitalized word. */
const NOT_A_NAME = String.raw`(?:He|His|Him|She|Her|They|Their|It|Its|The|This|That|These|Those|There|A|An|In|On|At|When|While|If|After|Before|During|Since|Because|For|With|And|But|Or|So|Then|Our|My|We|You|Your|Each|Every|Some|Many|Most|All|Both|One|Two|Jimmy|Nanjie|Rao)\b`;
/**
 * Another person in the sentence, so a later he/his/him is probably theirs: a man or boy, a role
 * ("a teacher", "his co-author", "a participant", "an undergraduate who"), a title ("Dr. Example"),
 * a name with a possessive ("Malik's posts"), an age ("Omar Sample, 38,") or a verb ("Sam Example
 * lists").
 */
const OTHER_PERSON = new RegExp(
  String.raw`\b(?:(?:grand|step|god)?(?:father|son|dad|daddy|papa|man|men|boy|brother|husband|uncle|nephew|grandpa|gentleman|guy)s?|(?:teacher|student|participant|parent|colleague|labmate|teammate|classmate|roommate|friend|mentor|mentee|advisor|adviser|co-?author|collaborator|principal|undergrad(?:uate)?|member|puppeteer|engineer|researcher|professor|reviewer|child|kid|learner|tutor|coach|volunteer|interviewee|respondent|cook|chef|tinkerer|hobbyist|runner|nurse|driver|farmer|worker|retiree|musician|artist|writer|doctor|patient|neighbou?r|player|founder|person|someone|who|whose|whom)s?)\b|\b(?-i:(?:RA|TA|Dr|Prof|Mr|Mx))\b\.?\s+(?-i:[A-Z])|\b(?!${NOT_A_NAME})(?-i:[A-Z][a-z]+)(?:'s\b|(?=,\s*\d{1,2}\s*,)|(?=\s+(?-i:[a-z]{2,}s)\b))`,
  'gi',
);
/** The owner as an object ("A participant told Jimmy that his kids…"). */
const OBJECT_VERB_BEFORE =
  /\b(?:told|tells|asked|asks|showed|shows|gave|gives|sent|sends|thanked|thanks|emailed|reminded|warned|taught|teaches|introduced|helped|helps|interviewed|called|met|visited|wrote\s+to|said\s+to)\s+$/i;
/** A sentence about a made-up person, or one followed by "(Sample person, synthetic data.)". */
const SYNTHETIC =
  /\b(?:synthetic|fictional|hypothetical|made-up|sample (?:person|people|records?|data|profiles?|users?))\b/i;
const SYNTHETIC_NOTE_AFTER = /^\s*\([^)\n]{0,60}\b(?:synthetic|sample|fictional)/i;

interface Rewrite {
  start: number;
  end: number;
  text: string;
}

/**
 * The first-person rewrites inside one part of the text, with `ends` the sentence ends. The
 * owner's name is always his; a he/his/him is read as his unless another person (OTHER_PERSON) is
 * nearer before it in the sentence, or the sentence is about a synthetic person.
 */
function firstPersonRewrites(text: string, start: number, end: number, ends: number[]): Rewrite[] {
  // Search a copy of the part, so a search never runs on past its end.
  const words = text.slice(start, end);
  const others = [...words.matchAll(OTHER_PERSON)].map((m) => start + (m.index ?? 0));
  const rewrites: Rewrite[] = [];
  let sentence = -1;
  let sentenceStart = 0;
  let sentenceEnd = 0;
  let synthetic = false;
  let last: 'owner' | 'other' | null = null;
  let ownerEnd = -1;
  let oi = 0;
  const enter = (at: number) => {
    if (at < sentenceEnd && sentence >= 0) return;
    let lo = 0;
    let hi = ends.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (ends[mid]! <= at) lo = mid;
      else hi = mid - 1;
    }
    sentence = lo;
    sentenceStart = ends[lo]!;
    sentenceEnd = ends[lo + 1] ?? text.length;
    // Only the sentence's words inside this part: a text without sentence ends is one sentence.
    synthetic =
      SYNTHETIC.test(text.slice(Math.max(sentenceStart, start), Math.min(sentenceEnd, end))) ||
      SYNTHETIC_NOTE_AFTER.test(text.slice(sentenceEnd, sentenceEnd + 80));
    last = null;
  };
  FIRST_PERSON_START.lastIndex = 0;
  for (let c = FIRST_PERSON_START.exec(words); c; c = FIRST_PERSON_START.exec(words)) {
    const at = start + c.index;
    for (; oi < others.length && others[oi]! < at; oi++) {
      enter(others[oi]!);
      const isWho = /^who/i.test(text.slice(others[oi]!, others[oi]! + 3));
      if (
        isWho &&
        ownerEnd >= sentenceStart &&
        /^\s*,?\s*$/.test(text.slice(ownerEnd, others[oi]!))
      )
        continue;
      last = 'other';
    }
    enter(at);
    let rewrite: Rewrite | null = null;
    for (const [pattern, replace] of TO_FIRST_PERSON) {
      pattern.lastIndex = at;
      const m = pattern.exec(text);
      if (!m || at + m[0].length > end) continue;
      // After a JSON escape ("\nHe"), a space keeps the new word a word of its own.
      const space = /\w/.test(text[at - 1] ?? '') ? ' ' : '';
      rewrite = { start: at, end: at + m[0].length, text: space + replace(m) };
      break;
    }
    if (!rewrite) continue;
    FIRST_PERSON_START.lastIndex = rewrite.end - start;
    if (PRONOUN.test(c[0])) {
      if (synthetic || last === 'other') continue;
      last = 'owner';
    } else {
      // A possessive or object mention of the owner after another person doesn't take over:
      // "A grandfather in Jimmy's study said his grandson…", "A participant told Jimmy that his…".
      const possessive = /'s$/.test(text.slice(at, rewrite.end)) && rewrite.text.endsWith('my');
      const object = OBJECT_VERB_BEFORE.test(text.slice(Math.max(sentenceStart, at - 24), at));
      if (!(last === 'other' && (possessive || object))) last = 'owner';
      ownerEnd = rewrite.end;
    }
    rewrites.push(rewrite);
  }
  return rewrites;
}

interface OwnerView {
  /** The rewritten parts, each after BLANK (and a line break when the part starts a line). */
  text: string;
  /**
   * Where a match at `index` in `text` sits in the scanned text, as [start, end), widened to whole
   * rewritten words; null when it leaves its part.
   */
  toText(index: number, length: number): [number, number] | null;
}

/**
 * The parts of the text that are about the owner, as he would say them: every sentence that names
 * him and every Q&A answer (the /ask library is written in the third person), with he/his/him and
 * his name read as I/my/me (see firstPersonRewrites). A part where nothing changes is left out,
 * since the rules have already seen it. Null when no part changes.
 */
function ownerView(text: string): OwnerView | null {
  const spans: Array<[number, number]> = [];
  // Where each line starts, how far it is indented, and whether it is blank, so a block scalar
  // ("a: >-" and the more indented lines after it) is found without copying lines.
  const lineStart: number[] = [];
  const indent: number[] = [];
  const blank: boolean[] = [];
  for (const m of text.matchAll(QA_KEY)) {
    if (lineStart.length === 0) {
      for (let at = 0; at <= text.length;) {
        let i = at;
        while (text[i] === ' ' || text[i] === '\t') i++;
        let next = text.indexOf('\n', i);
        if (next < 0) next = text.length;
        lineStart.push(at);
        indent.push(i - at);
        blank.push(text.slice(i, next).trim() === '');
        at = next + 1;
      }
    }
    const column = m[1]!.length;
    const lineEnd = (m.index ?? 0) + m[0].length;
    const valueEnd = lineEnd - (m[0].endsWith('\r') ? 1 : 0);
    let lo = 0;
    let hi = lineStart.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (lineStart[mid]! <= (m.index ?? 0)) lo = mid;
      else hi = mid - 1;
    }
    let end = valueEnd;
    for (let line = lo + 1; line < lineStart.length; line++) {
      if (blank[line]) continue;
      if (indent[line]! <= column) break;
      end = line + 1 < lineStart.length ? lineStart[line + 1]! - 1 : text.length;
    }
    spans.push([valueEnd - m[2]!.length, end]);
  }
  for (const pattern of QA_JSON) {
    for (const m of text.matchAll(pattern)) {
      const start = (m.index ?? 0) + m[0].length - m[1]!.length - 1;
      spans.push([start, start + m[1]!.length]);
    }
  }
  const names = [...text.matchAll(OWNER_NAME_RE)].map((m) => m.index ?? 0);
  if (spans.length === 0 && names.length === 0) return null;
  const ends = [0, ...[...text.matchAll(SENTENCE_END)].map((m) => (m.index ?? 0) + m[0].length)];
  ends.push(text.length);
  let i = 0;
  for (const at of names) {
    while (i + 1 < ends.length && ends[i + 1]! <= at) i++;
    spans.push([ends[i]!, ends[i + 1]!]);
  }
  spans.sort((a, b) => a[0] - b[0]);
  // The view: copied stretches and rewritten words, each part after BLANK. For every segment, where
  // it starts in the view and in the text, how long it is in each, and which part it belongs to.
  let view = '';
  const viewAt: number[] = [];
  const textAt: number[] = [];
  const textLength: number[] = [];
  const copied: boolean[] = [];
  const part: number[] = [];
  const segment = (piece: string, from: number, length: number, copy: boolean, p: number) => {
    viewAt.push(view.length);
    textAt.push(from);
    textLength.push(length);
    copied.push(copy);
    part.push(p);
    view += piece;
  };
  let parts = 0;
  let done = 0;
  for (let k = 0; k < spans.length; k++) {
    const start = Math.max(spans[k]![0], done);
    let end = spans[k]![1];
    while (k + 1 < spans.length && spans[k + 1]![0] < end) end = Math.max(end, spans[++k]![1]);
    if (end <= start) continue;
    done = end;
    const rewrites = firstPersonRewrites(text, start, end, ends);
    if (rewrites.length === 0) continue;
    parts++;
    segment(BLANK + (text[start - 1] === '\n' ? '\n' : ''), -1, 0, false, parts);
    let pos = start;
    for (const r of rewrites) {
      if (r.start > pos) segment(text.slice(pos, r.start), pos, r.start - pos, true, parts);
      segment(r.text, r.start, r.end - r.start, false, parts);
      pos = r.end;
    }
    if (end > pos) segment(text.slice(pos, end), pos, end - pos, true, parts);
  }
  if (parts === 0) return null;
  const find = (index: number) => {
    let lo = 0;
    let hi = viewAt.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (viewAt[mid]! <= index) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  };
  return {
    text: view,
    toText(index, length) {
      const first = find(index);
      const lastIndex = index + Math.max(length, 1) - 1;
      const last = find(lastIndex);
      if (textAt[first]! < 0 || textAt[last]! < 0 || part[first] !== part[last]) return null;
      const start = copied[first] ? textAt[first]! + index - viewAt[first]! : textAt[first]!;
      const end = copied[last]
        ? textAt[last]! + lastIndex - viewAt[last]! + 1
        : textAt[last]! + textLength[last]!;
      return [start, Math.max(end, start)];
    },
  };
}

// ---------------------------------------------------------------- phone numbers

// Separators inside a number: ASCII hyphen plus Unicode hyphens, dashes (U+2010 to U+2015) and
// minus, because people paste numbers from word processors.
const DASH = String.raw`\-\u2010-\u2015\u2212`;
// Next to a number only hyphens and minus join it to something else ("ID-138…", "−212…"). An en
// or em dash is punctuation: "Phone—352-…", "联系我——138…".
const HYPHEN = String.raw`\-\u2010\u2011\u2212`;
// After a number: not a letter, digit or hyphen, and not a decimal part ("312.512 1024.75").
const END = String.raw`(?![\w${HYPHEN}]|\.\d)`;
/** Words after a number that make it a count, a size or a duration ("212 145 1024 tokens"). */
const UNIT_AFTER = String.raw`(?!\s*(?:(?i:bytes?|tokens?|parameters?|params|ms|seconds?|steps?|samples?|records?|rows?|lines?|words?|items?|points?|pixels?|px|visits?|posts?|downloads?|views?|people|nuclei|cells?|requests?)\b|[元种维个台层块次条张位字行页份人名项篇帧像参词万亿]|分辨率))`;
/** Image, model and network sizes that come in runs ("256 512 1024", "512 768 1024"). */
const ML_SIZES = new Set([
  '128',
  '256',
  '512',
  '768',
  '1024',
  '1536',
  '2048',
  '3072',
  '4096',
  '8192',
]);

interface PhoneRule {
  pattern: RegExp;
  category?: string;
  /** Extra check on the match and its surroundings, to keep code and data out. */
  accept?: (match: RegExpMatchArray, text: string) => boolean;
}

const digitsOf = (s: string) => s.replace(/\D/g, '');
const isPowerOfTwo = (digits: string) => {
  const n = Number(digits);
  return Number.isSafeInteger(n) && n > 1 && Number.isInteger(Math.log2(n));
};
/** SVG geometry ("d", "points", "viewBox", "transform") is long runs of plain numbers. */
const IN_SVG_ATTRIBUTE =
  /\b(?:d|points|viewBox|transform|stroke-dash\w*|values|keyTimes|keySplines|gradientTransform)\s*=\s*["'][^"'<>]*$/;

function before(m: RegExpMatchArray, text: string, length: number): string {
  const start = m.index ?? 0;
  return text.slice(Math.max(0, start - length), start);
}
function after(m: RegExpMatchArray, text: string, length: number): string {
  const end = (m.index ?? 0) + m[0].length;
  return text.slice(end, end + length);
}
/** Inside SVG geometry, on the same line. */
const inSvgGeometry = (m: RegExpMatchArray, text: string) =>
  IN_SVG_ATTRIBUTE.test(before(m, text, 300).split('\n').pop() ?? '');
/** One piece of a longer run of plain numbers (a matrix, a polyline, a table row). */
const inNumberRun = (m: RegExpMatchArray, text: string) =>
  /\d[\s,]{1,3}$/.test(before(m, text, 4)) || /^[\s,]{1,3}\d/.test(after(m, text, 4));

const PHONE_RULES: PhoneRule[] = [
  {
    // North American with a parenthesized area code: (352) 555-0123, (352)-555-0123,
    // (352)5550123, +1 (352) 555-0123. Not "f(100)-200-3000" (no area code starts with 0 or 1).
    pattern: new RegExp(
      String.raw`(?<![\w.+/${HYPHEN}])(?:\+?1[\s.${DASH}]?)?\([2-9]\d{2}\)\s{0,2}[${DASH}]?\s{0,2}\d{3}[\s.${DASH}]?\d{4}${END}${UNIT_AFTER}`,
      'g',
    ),
  },
  {
    // North American with separators: 352-555-0123, 352.555.0123, 352/555-0123, 352 – 555 – 0123,
    // +1 352 555 0123, 1-352-555-0123. A leading "1" counts only before a space or hyphen
    // ("1.677.697.6962" is SVG path data). Left out: runs of sizes (256 512 1024), a page range
    // plus a year (312–318 2024), numbers after "pp."/"ID", inside SVG geometry, and — with
    // spaces only — numbers that are part of a longer run of numbers.
    pattern: new RegExp(
      String.raw`(?<![\w.+/${HYPHEN}])(?<!\b(?:pp?\.|[Pp]ages?|ID|Id|ISBN|ORCID|PIN|[Pp]asscode)[:#]?\s{1,2})(\+1[\s.${DASH}]?|1[\s${DASH}])?[2-9]\d{2}([\s./${DASH}]|\s{0,2}[${DASH}]\s{0,2})\d{3}([\s.${DASH}]|\s{0,2}[${DASH}]\s{0,2})\d{4}${END}${UNIT_AFTER}`,
      'g',
    ),
    accept: (m, text) => {
      const [, prefix, sep1 = '', sep2 = ''] = m;
      const groups = m[0].replace(/^\+?1(?=\D)/, '').match(/\d+/g) ?? [];
      if (groups.filter((g) => ML_SIZES.has(g)).length >= 2) return false;
      if (inSvgGeometry(m, text)) return false;
      // A page range and a year: "312–318 2024".
      if (
        /[\u2013\u2014-]/.test(sep1) &&
        /^\s+$/.test(sep2) &&
        /^(?:19|20)\d{2}$/.test(groups[2] ?? '')
      )
        return false;
      const spacesOnly = !prefix && /^\s+$/.test(sep1) && /^\s+$/.test(sep2);
      return !(spacesOnly && inNumberRun(m, text));
    },
  },
  {
    // International with a leading plus and at least one separator: +44 7700 900123,
    // +86-13800138000, +33 1 23 45 67 89. Not after ")", "]", "=", "[" or "," (minified code such
    // as "(x)+6777216" or "x=[+23456789,…"), not after "UTC"/"GMT", and not a count ("+23456−7890
    // lines"). Each digit group is matched atomically (?=(…))\1, so long digit runs don't backtrack.
    pattern: new RegExp(
      String.raw`(?<![\w+)\]=\[,])(?<!(?:UTC|GMT)\s?)\+[2-9]\d{0,2}[\s${DASH}]?\(?\d{1,4}\)?(?:[\s.${DASH}]?(?=(\d{2,8}))\1){1,4}${END}${UNIT_AFTER}`,
      'g',
    ),
    accept: (m) =>
      digitsOf(m[0]).length >= 8 &&
      !/^\+\d{1,3}\./.test(m[0]) &&
      /[\s().\-\u2010-\u2015\u2212]/.test(m[0].slice(1)),
  },
  {
    // E.164 without separators: +12125550123, +1 2125550123. Not string concatenation ("?t="+1234567890) or an
    // array of numbers ("[+23456789,+1380013800]").
    pattern: new RegExp(
      String.raw`(?<![\w+)\]=,\[])(?<!=["'])\+(?:\d{10,15}|1[\s.${DASH}]\d{10})(?!\d)${UNIT_AFTER}`,
      'g',
    ),
  },
  {
    // Mainland China mobiles, plain or grouped 3-4-4 with one kind of separator, with an optional
    // +86 / 0086 / (+86) prefix. "Tel.138…" and "手机/138…" count. Left out: digits next to letters
    // (hashes, IDs), after a dot that follows no letter ("-.189.4067.4067" in a minified SVG path,
    // "0.13800138000") or in a URL path, after an ID key ("id":…, Build …, 学号字段比如 183…),
    // after a count word (参数量是, 一共), before a unit (bytes, tokens, 条, 个), round numbers,
    // exact powers of two (byte counts), SVG geometry, and — with spaces only — a piece of a
    // longer run of numbers ("150 1200 1300" in a polyline).
    pattern: new RegExp(
      String.raw`(?<![\dA-Za-z+_${HYPHEN}])(?<![^A-Za-z]\.)(?<![\w.~%${HYPHEN}]/)(?<!(?:id|ID|Id|run|Run|build|Build|issue|answer|question)["']?\s{0,2}[:=#]?\s{0,2}["']?)(?<!(?:参数量|数量|总数|总量|一共|共计|总共|大约|约|count|total)\s{0,2}(?:是|为|有|:|=)?\s{0,2})(?<!(?:学号|工号|编号|单号|准考证号|学籍号)[^\d\n,。]{0,8})(?:(?:\+|00)86[\s${DASH}]?|\(\+86\)\s?)?1[3-9]\d([\s.${DASH}]?)\d{4}\1\d{4}(?![\dA-Za-z${HYPHEN}]|\.\d)${UNIT_AFTER}`,
      'g',
    ),
    accept: (m, text) => {
      const digits = digitsOf(m[0]).slice(-11);
      if (/0{6,}$/.test(digits) || isPowerOfTwo(digits) || inSvgGeometry(m, text)) return false;
      return !(/^\s+$/.test(m[1] ?? '') && inNumberRun(m, text));
    },
  },
  {
    // Mainland China landlines: 010-12345678, 0571-8888888, (010) 6275 1234, 010 6275 1234,
    // "Tel.010-…". Not after a letter, digit or hyphen ("ID0571-…", "x-010-…") or a decimal
    // ("v2.0571-…"), and not a date ("0571-20261027").
    pattern: new RegExp(
      String.raw`(?<![\w${HYPHEN}])(?<!\d\.)(?:0\d{2,3}[${DASH}]\d{7,8}|\(0\d{2,3}\)\s?\d{3,4}\s?\d{4}|0[1-9]\d{1,2}[\s${DASH}]\d{3,4}[\s${DASH}]\d{4})${END}${UNIT_AFTER}`,
      'g',
    ),
    accept: (m) =>
      !/[\s\-\u2010-\u2015\u2212](?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])$/.test(
        m[0],
      ),
  },
  {
    // Telephone links.
    pattern: /\btel:[+\d][\d ().-]{5,}/gi,
  },
  {
    // A number after a phone label: "Cell: 352 555 0123", "Phone 3525550123", "手机：…", "我的美国号
    // 3525550123", "号码 1 3 9 …" (digits spaced out to get past a filter), and data
    // keys ('"phone": "3525550123"', "phoneNumber: '…'", "phone_number: …"). Not a year range
    // ("Mobile: 2019—2024"), a date, a version, a thousands-grouped count ("Cell: 12 345 678
    // nuclei"), a journal volume ("Cell 179 (5) 1037–1050"), a conference ("Mobile 2025 (12–16
    // Sept.)"), a resolution, "telemetry: …", "phone_count: …" or a quoted "cell" key (a
    // spreadsheet cell).
    pattern: new RegExp(
      String.raw`(?:(?:\b|(?<=_))(?:(?:phone|tel(?:ephone)?|mobile|whatsapp)(?:[\s_-]*(?:number|num|no\.?|#))?["']?|cell(?:[\s_-]*(?:number|num|no\.?|#))?)|手机|电话|微信|(?:美国|国内|中国|我的?)(?=\s*(?:手机)?号(?!码?牌))|(?<![编学工单账序批型帐])(?=号码(?!牌)))\s*(?:手机)?(?:号码|号)?\s*[:：=]?\s*["']?\+?\d[\d\s().${DASH}]{5,}\d(?!\d)${UNIT_AFTER}`,
      'gi',
    ),
    accept: (m) => {
      const value = m[0].replace(/^\D*/, '');
      return (
        digitsOf(value).length >= 7 &&
        !new RegExp(String.raw`^\d{4}\s*[${DASH}~]\s*\d{2,4}\b`).test(value) &&
        !/^\d{4}-\d{2}-\d{2}/.test(value) &&
        !/^\d+(?:\.\d+){2,}$/.test(value) &&
        !/^\d{1,3}(?:[ ,]\d{3})+$/.test(value) &&
        !/^(?:19|20)\d{2}\s*\(/.test(value) &&
        !(/^\d/.test(value) && /\d\s?\(\d{1,3}\)/.test(value))
      );
    },
  },
  {
    // A mobile number in Chinese numerals after a phone word ("我电话：一三九 一二三四 五六七八",
    // "手机号是幺三九…"), another way past a site's number filter. Not "一二三四五六七八九十".
    pattern:
      /(?:手机|电话|号码|手机号|联系方式|打我)[^\n,。!?;]{0,6}?[一幺][三四五六七八九](?:\s?[一二三四五六七八九零〇幺两]){9}(?![一二三四五六七八九零〇幺两])/g,
  },
  // Messaging handles work like phone numbers: a WeChat ID or QQ number is a way to reach a
  // person. Only with a first-person or label cue ("加我微信 …", "我微信是 …", "微信号：…", "微信搜 …",
  // "我的 WeChat ID: …", "加V：…", "我的QQ：…", "QQ 87654321", "扣扣：…"); not "微信支付", "加我微信
  // 公众号", "WeChat: available on request", "微信：8.0.50" (a version), "我微信 Python 交流群", "QQ群：…"
  // (a group), "QQ 10000 人", "wx 是 weight_x" (a variable) or "// VX: envelope". Without a colon or
  // 是, or after a bare vx/wx, the handle must contain a digit, "_" or "-".
  {
    category: 'contact handle',
    pattern:
      /(?:加(?:我的?)?|我的)\s*(?:微信|[vV]信|[vV][xX]|wx|WX|[Ww]e[Cc]hat)号?\s*(?:[:：]|是|号是)?\s*[A-Za-z][-_A-Za-z0-9]{5,19}(?![\w-])/g,
  },
  {
    category: 'contact handle',
    pattern:
      /(?:微信号|微信\s*ID|微信id)\s*(?:[:：]|是)\s*[A-Za-z][-_A-Za-z0-9]{5,19}(?![\w-])|(?:微信号|微信\s*ID|微信id|微信(?:上)?搜(?:索)?)\s*[:：]?\s*[A-Za-z](?=[-_A-Za-z0-9]{5,19}(?![\w-]))[A-Za-z]*[\d_-][-_A-Za-z0-9]*|(?<![\w$.{,])(?:vx|VX|wx|WX)\s*[:：]\s*[A-Za-z](?=[-_A-Za-z0-9]{5,19}(?![\w-]))[A-Za-z]*[\d_-][-_A-Za-z0-9]*/g,
  },
  {
    category: 'contact handle',
    pattern:
      /(?:微信|[Ww]e[Cc]hat|威信|薇信|微xin)(?:\s*(?:ID|id|号))?(?:同号)?\s*[:：]\s*[A-Za-z](?=[-_A-Za-z0-9]{5,19}(?![\w-]))[A-Za-z]*[\d_-][-_A-Za-z0-9]*/g,
  },
  {
    category: 'contact handle',
    pattern:
      /(?<!自)我\s*(?:微信|[vV]信|[vV][xX]|wx|WX)号?\s*(?:(?:[:：]|是|号是)\s*[A-Za-z][-_A-Za-z0-9]{5,19}|\s[A-Za-z](?=[-_A-Za-z0-9]{5,19}(?![\w-]))[A-Za-z]*[\d_-][-_A-Za-z0-9]*)(?![\w-])/g,
  },
  {
    category: 'contact handle',
    pattern:
      /加(?:我的?)?\s*[vV][xX]?(?:\s*(?:[:：]|是)\s*[A-Za-z][-_A-Za-z0-9]{5,19}|\s+[A-Za-z](?=[-_A-Za-z0-9]{5,19}(?![\w-]))[A-Za-z]*[\d_-][-_A-Za-z0-9]*)(?![\w-])/g,
  },
  {
    category: 'contact handle',
    pattern:
      /(?:(?:(?<!自)我的?|加(?:我的?)?|个人)\s*(?:QQ|qq|扣扣|企鹅)\s*(?:号码?)?\s*(?:[:：]|是)?|(?<![A-Za-z])(?:QQ|qq|扣扣|企鹅)\s*(?:号码?)?\s*(?:[:：]|是)|(?<![A-Za-z])(?:QQ|扣扣)\s*(?:号码?)?)\s*\d{5,11}(?!\d)(?!\s*(?:[人个位条次万亿元]|用户|群))/g,
  },
];

/** 555-0100 through 555-0199 are reserved for fiction in North America. */
function isFictionalPhone(match: string): boolean {
  return /555\D?01\d{2}$/.test(match.replace(/[^\d\s.-]/g, ''));
}

export function findPhones(input: string): Finding[] {
  const text = normalizeForScan(input);
  const findings: Finding[] = [];
  // Several rules can match the same number; report it once.
  const spans = new ReportedSpans();
  for (const { pattern, accept, category = 'phone number' } of PHONE_RULES) {
    for (const m of text.matchAll(pattern)) {
      const start = m.index ?? 0;
      const end = start + m[0].length;
      if (isFictionalPhone(m[0]) || (accept && !accept(m, text))) continue;
      if (spans.overlaps(start, end)) continue;
      spans.add(start, end);
      findings.push({ category, match: m[0], index: start });
    }
    spans.commit();
  }
  return findings;
}

// ---------------------------------------------------------------- email addresses

// The start is anchored (no local-part character before it), so long runs of letters or digits
// are scanned once, not once per position. The end refuses "_" and digits, so hashed asset names
// ("figure@2x.fiajFXIo_Z1PDxhF.webp") aren't addresses; a hyphen may follow when it starts a dash
// or ends the word ("jane@uni.edu--I reply", "jane@uni.edu-欢迎来信").
const EMAIL =
  /(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}(?![A-Za-z0-9_]|-(?:[a-z0-9]|[A-Z][A-Za-z0-9]))/g;
// Addresses written to dodge spam bots: "jane [at] uni [dot] edu", "jane(at)uni.edu",
// "jane{at}uni.edu", "jane AT uni DOT edu". The bare " at … dot " form needs the word "dot", so
// "I worked at Google.com" and "look at the data dot plot" don't count.
const AT_WORD = String.raw`\s*(?:【\s*(?:at|AT|@)\s*】|\[\s*(?:at|AT|@)\s*\]|\(\s*(?:at|AT|@)\s*\)|\{\s*(?:at|AT|@)\s*\}|<\s*(?:at|AT)\s*>)\s*`;
const DOT_WORD = String.raw`(?:\s*(?:【\s*(?:dot|DOT|\.|点)\s*】|\[\s*(?:dot|DOT|\.)\s*\]|\(\s*(?:dot|DOT|\.)\s*\)|\{\s*(?:dot|DOT|\.)\s*\}|<\s*(?:dot|DOT)\s*>)\s*|\s+(?:dot|DOT)\s+)`;
const OBFUSCATED_TLD = String.raw`(?:edu|com|org|net|gov|io|me|cn|uk|ca|de|jp|info|dev|ai|us|EDU|COM|ORG|NET|GOV|IO|CN)`;
const OBFUSCATED_EMAIL = new RegExp(
  String.raw`(?<![\w.%+-])[A-Za-z0-9._%+-]+(?:${AT_WORD}[A-Za-z0-9-]+(?:(?:${DOT_WORD}|\.)[A-Za-z0-9-]+)*?(?:${DOT_WORD}|\.)|\s+(?:at|AT)\s+[A-Za-z0-9-]+(?:${DOT_WORD}[A-Za-z0-9-]+)*?${DOT_WORD})${OBFUSCATED_TLD}\b`,
  'g',
);
const FILE_LIKE_TLD =
  /\.(?:png|jpe?g|gif|svg|webp|avif|ico|js|mjs|cjs|ts|tsx|css|json|md|html?|woff2?|mp4|webm|mov|m4v|vtt|glb|gltf|wasm|task|pdf|var)$/i;
/** Retina asset names: logo@2x.png, figure@1.5x.webp. */
const RETINA = /@\d+(?:\.\d+)?x\./i;
/** Reserved names, and local network names that can't receive mail (pi@raspberrypi.local). */
const RESERVED_DOMAINS =
  /@(?:[\w-]+\.)*(?:example\.(?:com|org|net)|[\w-]+\.(?:test|example|invalid|local|localhost|localdomain|lan|internal|home\.arpa))$/i;
/** A login after ssh, scp and friends ("ssh ubuntu@ec2-3-80-1-1.compute.amazonaws.com"). */
const LOGIN_COMMAND = /(?:^|[^\w-])(?:ssh|scp|sftp|rsync|mosh|ssh-copy-id)$/;
function afterLoginCommand(before: string): boolean {
  const words = before.split(/\s+/);
  if (words.length < 2 || words.pop() !== '') return false;
  while (words.length && words[words.length - 1]!.startsWith('-')) words.pop();
  return words.length > 0 && LOGIN_COMMAND.test(words[words.length - 1]!);
}
/** After a loose address: a sentence-ending period is fine, "jane AT uni.edu.cn/x" is not. */
const LOOSE_END = String.raw`(?![/\w-]|\.[\w/-])`;
/**
 * Addresses written for people, not bots: "jane AT uni.edu." (capital AT), "Email: jane at
 * uni.edu", "My email is jane at uni.edu", "邮箱：jane at gmail.com" (after an email cue), "jane
 * &lt;at&gt; uni.edu" (an escaped <at> in built HTML), "jane#gmail.com（#换成@）", "jane # 163.com",
 * "jane 艾特 gmail 点 com" and "jane @ gmail.com". Not "LOOK AT THE DATA", "Meet us AT CHI.2026",
 * "I worked at google.com", "C#.NET", "README#install.md", "this.#logger" or "x @ W.T".
 */
const LOOSE_EMAILS: Array<{ pattern: RegExp; address: (m: string) => string }> = [
  {
    pattern: new RegExp(
      String.raw`(?<![\w.%+-])[A-Za-z0-9._%+-]+\s+AT\s+[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.${OBFUSCATED_TLD}\b${LOOSE_END}`,
      'g',
    ),
    address: (m) => m.replace(/\s+AT\s+/, '@'),
  },
  {
    pattern: new RegExp(
      String.raw`(?:(?<=\b(?:(?:e-?mail(?: me)?|mail me|write to(?: me)?|contact(?: me)?|reach me|drop me a line)[ \t]{0,3}(?:at[ \t]{1,3}|[:：—–][ \t]{0,3})|e-?mail(?: address)? is[ \t]{1,3}))|(?<=(?:邮箱|邮件|电邮)(?:地址)?[ \t]{0,3}(?:是|[:：])?[ \t]{0,3}))[A-Za-z0-9._%+-]+[ \t]{1,3}at[ \t]{1,3}[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.${OBFUSCATED_TLD}\b${LOOSE_END}`,
      'gi',
    ),
    address: (m) => m.replace(/\s+at\s+/i, '@'),
  },
  {
    pattern: new RegExp(
      String.raw`(?<![\w.%+-])[A-Za-z0-9._%+-]+\s*&lt;\s*at\s*&gt;\s*[A-Za-z0-9-]+(?:(?:\s*&lt;\s*dot\s*&gt;\s*|\.)[A-Za-z0-9-]+)*?(?:\s*&lt;\s*dot\s*&gt;\s*|\.)${OBFUSCATED_TLD}\b`,
      'gi',
    ),
    address: (m) =>
      m.replace(/\s*&lt;\s*at\s*&gt;\s*/i, '@').replace(/\s*&lt;\s*dot\s*&gt;\s*/gi, '.'),
  },
  {
    pattern:
      /(?<![\w.%+\-/#])[A-Za-z0-9._%+-]*[A-Za-z0-9_%+-]\s?(?:#|\(#\)|\[#\]|\s?艾特\s?)\s?[A-Za-z0-9-]+(?:(?:\.|\s?点\s?)[A-Za-z0-9-]+)*?(?:\.|\s?点\s?)(?:com|cn|edu|net|org)\b/g,
    address: (m) => m.replace(/\s?(?:\(#\)|\[#\]|#|艾特)\s?/, '@').replace(/\s?点\s?/g, '.'),
  },
  {
    // Spaces around the @: "jane @ gmail.com", "邮件 jane @ 163.com". Not "x @ W.T" (no domain).
    pattern: new RegExp(
      String.raw`(?<![\w.%+-])[A-Za-z0-9._%+-]+[ \t]+@[ \t]+[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.${OBFUSCATED_TLD}\b${LOOSE_END}`,
      'g',
    ),
    address: (m) => m.replace(/\s+@\s+/, '@'),
  },
];
const ALWAYS_ALLOWED = [
  /@users\.noreply\.github\.com$/i,
  /^noreply@anthropic\.com$/i,
  // git over SSH: git clone git@github.com:owner/repo.git
  /^git@(?:github\.com|gitlab\.com|bitbucket\.org|gitee\.com|codeberg\.org|hf\.co)$/i,
];

function deobfuscate(match: string): string {
  return match
    .replace(new RegExp(`(?:${AT_WORD}|\\s+(?:at|AT)\\s+)`), '@')
    .replace(new RegExp(DOT_WORD, 'g'), '.')
    .toLowerCase();
}

export function findEmails(input: string, allowed: readonly string[] = []): Finding[] {
  const text = normalizeForScan(input);
  const allow = new Set(allowed.map((e) => e.toLowerCase()));
  const findings: Finding[] = [];
  const spans = new ReportedSpans();
  const consider = (match: string, address: string, index: number) => {
    if (FILE_LIKE_TLD.test(address) || RETINA.test(address)) return; // e.g. logo@2x.png
    if (RESERVED_DOMAINS.test(address)) return;
    if (ALWAYS_ALLOWED.some((re) => re.test(address))) return;
    if (allow.has(address.toLowerCase())) return;
    if (afterLoginCommand(text.slice(Math.max(0, index - 80), index))) return;
    if (spans.overlaps(index, index + match.length)) return;
    spans.add(index, index + match.length);
    findings.push({ category: 'email address', match, index });
  };
  for (const m of text.matchAll(EMAIL)) consider(m[0], m[0], m.index ?? 0);
  spans.commit();
  for (const m of text.matchAll(OBFUSCATED_EMAIL)) consider(m[0], deobfuscate(m[0]), m.index ?? 0);
  spans.commit();
  for (const { pattern, address } of LOOSE_EMAILS) {
    for (const m of text.matchAll(pattern))
      consider(m[0], address(m[0]).toLowerCase(), m.index ?? 0);
    spans.commit();
  }
  return findings;
}

// ---------------------------------------------------------------- street addresses

const STREET_TYPES =
  'Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Drive|Dr|Lane|Ln|Court|Ct|Way|Terrace|Ter|Place|Pl|Circle|Cir|Parkway|Pkwy|Highway|Hwy|Trail|Trl';
// "St" before a saint's name and "Dr" before a capitalized surname are not street types:
// "Minneapolis St. Paul", "Instructor Dr. Wang".
const STREET_TYPE = STREET_TYPES.replace(
  /\bSt\b/,
  String.raw`St(?!\.?\s+(?:Louis|Paul|Augustine|Petersburg|Pete|Johns?|Cloud|Joseph|Charles|George|Mary|Lucia|Kitts|Thomas|Andrews|Albans|Gallen|Martin|Helena|Kilda|Vincent)\b)`,
).replace(/\bDr\b/, String.raw`Dr(?!\.?\s+[A-Z][a-z])`);
// Codes that are also everyday words or abbreviations ("Study ID 20231", "Status OK 20000") need
// a comma before them to count as a state.
const WORD_LIKE_STATES = 'ID|IN|OR|ME|OK|HI|DE';
// Florida (FL, Florida, Fla.) is handled apart, because its ZIP codes are known: 32xxx–34xxx.
const OTHER_STATES =
  'AL|AK|AZ|AR|CA|CO|CT|GA|IL|IA|KS|KY|LA|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY|DC';
const ALL_STATES = `${OTHER_STATES}|${WORD_LIKE_STATES}|FL|Florida|Fla`;
const DIRECTIONAL = String.raw`(?:[NS]\.?\s?[EW]\.?|[NSEW]\.?|North|South|East|West|Northeast|Northwest|Southeast|Southwest)`;
const SHORT_DIRECTIONAL = String.raw`(?:[NS]\.?\s?[EW]\.?|[NSEW]\.?)`;
/** DIRECTIONAL for an i pattern: two-letter quadrants in any case, one letter in capitals only. */
const CASED_DIRECTIONAL = String.raw`(?:[NS]\.?\s?[EW]\.?|(?-i:[NSEW])\.?|North|South|East|West|Northeast|Northwest|Southeast|Southwest)`;
const ORDINAL = String.raw`\d{1,3}(?:st|nd|rd|th)`;
const YEAR = String.raw`(?:19|20)\d{2}`;
/**
 * Words before a number that make it a figure, unit, team, room or course number, or a numbered
 * sensor, station, route or scenario in a city model ("Sensor 4 Depot Avenue", "Route 13 Archer
 * Road"). Case-sensitive even inside an i pattern.
 */
const NOT_HOUSE_BEFORE = String.raw`(?<!(?-i:\b(?:Table|Tables|Figure|Figures|Fig\.|Week|Weeks|Chapter|Ch\.|Session|Sessions|Unit|Units|Lesson|Step|Steps|Top|Team|Teams|Grade|Season|Episode|Part|Section|Sec\.|Phase|Study|Studies|Room|Rm\.|Level|Round|Day|Days|Module|Lab|Slide|Slides|Page|Pages|Exercise|Problem|Question|Task|Tasks|Log|Saved|Group|Groups|No\.|Number|Version|Class|Period|Track|Stage|Wave|Cohort|Batch|Floor|Gate|Hall|Box|Rank|Ranked|Sprint|Iteration|Image|Video|Videos|Clip|Scene|Article|Item|Line|Volume|Vol\.|Issue|Hackathon|Won|won|ID|Course|Courses|Term|Year|Years|Station|Stations|Sensor|Sensors|Node|Nodes|Scenario|Scenarios|Route|Routes|Bus|Camera|Cameras|Stop|Stops|Zone|Zones|Layer|Layers|Segment|Segments|Site|Sites|Tract|Ward|Precinct|Exit)\s))(?<!(?-i:\b[A-Z]{2,4}\s))`;
// A house number: up to six digits, but a year-like number (2015) only before a short directional
// or an ordinal street ("2015 SW 16th Ave"), so "Since 2016 Google Drive", "1969 Sesame Street"
// and "Hackathon 2024 2nd Place" stay out.
const HOUSE_NUMBER = String.raw`${NOT_HOUSE_BEFORE}(?:(?!${YEAR}\b)\d{1,6}|${YEAR}(?=\s+(?:${SHORT_DIRECTIONAL}\s|${ORDINAL}\s+(?!Place\b))))`;
/** A street-name word: capitalized, and not a function word ("The Road Ahead", "Is The Way"). */
const NAME_WORD = String.raw`(?!(?:The|Is|Are|Our|Your|Own|My|His|Her|Their|Its|By|And|Of|For|To|In|On|At|With|From|Hosted|Instructor|Advisor|Professor|Prof)\b)[A-Z][a-z]+`;
// Title-case phrases that end in a street word but aren't streets.
const NOT_A_STREET = String.raw`(?!(?:One|Two|Three|Four|Five|N)[- ]Way\b|(?:Milky|Easy|Hard|Only|Right|Wrong|Other|Same|Long|Middle) Way\b|(?:[A-Z][a-z]+\s+){0,2}(?:Supreme|District|Circuit|Federal|Appeals|County|Family|High|Food|Tennis|Basketball|Volleyball|Squash|Badminton|Moot|Juvenile) Court\b|(?:[A-Z][a-z]+\s+){0,2}(?:First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth|Last|Top|Best|Final|Second-to-Last|\d{1,3}(?:st|nd|rd|th)) Place\b|(?:[A-Z][a-z]+\s+){0,2}(?:Google|Flash|Hard|Thumb|USB|Test|Disk|Shared|Network|Cloud|External|Solid|Team|One|Wheel|Motor|Belt|Gear|Stepper|Servo|Direct|Front|Rear|All|Differential|Chain) Drive\b|(?:[A-Z][a-z]+\s+){0,2}(?:Story|Reading|Sharing|Talking|Inner|Drum|Prayer|Learning|Quality|Social|Trust|Sewing|Peace|Talent) Circle\b|(?:[A-Z][a-z]+\s+){0,2}(?:Audit|Paper|Data|Digital) Trail\b|(?:Wall|Sesame|Silk|Abbey|Memory|Penny|Electric|Tobacco) (?:Street|Road|Lane|Avenue)\b)`;
/** A ZIP code that is really a count or a measurement ("SD 15210 ms", "AR 20000 台"). */
const ZIP_END = String.raw`(?:-\d{4})?\b(?!\s*(?:(?i:ms|steps?|posts?|pairs?|samples?|tokens?|iterations?|generations?|households?|residents?|people|participants?|rpm|ppm|hz|mah|windows?|images?|words?|rows?|records?)\b|[台代张个次条人份元]))`;

const ADDRESS_PATTERNS: RegExp[] = [
  // A house number and a street: 1234 NW Example Street, 7 Elm Street, 2015 SW 16th Ave. Not
  // "Table 2 One Way ANOVA", "Team 1 First Place", "Chapter 12 The Road Ahead", "EME 6458
  // Instructor Dr. Wang" or "64 Gigabyte Flash Drive".
  new RegExp(
    String.raw`\b${HOUSE_NUMBER}\s+(?:${DIRECTIONAL}\s+)?${NOT_A_STREET}(?:${ORDINAL}\s+|${NAME_WORD}\s+){1,3}(?:${STREET_TYPE})\b\.?`,
    'g',
  ),
  // A year-like house number before a plain street name counts only where an address starts —
  // at the start of a line, or after "at" or an address label ("1950 Oak Street") — and never for
  // the famous names, so "Since 1969 Sesame Street", "The 2008 Wall Street crisis" and "那首歌叫
  // 1969 Abbey Road" stay out.
  new RegExp(
    String.raw`(?:^|(?<=\b(?:at|At|[Aa]ddress)[:\s]\s?|地址:?\s?))${YEAR}\s+${NOT_A_STREET}(?:${NAME_WORD}\s+){1,2}(?:Street|Avenue|Road|Lane|Drive|Boulevard)\b\.?`,
    'gm',
  ),
  // Numbered streets with a quadrant, as Gainesville writes them, in any case and with or without
  // dots or an ordinal: 1234 SW 20TH AVE, 1234 S.W. 20th Ave., 1234 nw 13 st, 1234 SW 35th Loop.
  // A one-letter direction only in capitals ("Wait 30 s 2 way" is a time), and not after a figure
  // or sensor label ("Figure 12 NW 13th Street").
  new RegExp(
    String.raw`${NOT_HOUSE_BEFORE}\b(?!${YEAR}\b)\d{2,6}\s+${CASED_DIRECTIONAL}\s+(?:${ORDINAL}|\d{1,3})\s+(?:${STREET_TYPES}|Loop|Run|Path)\b\.?`,
    'gi',
  ),
  // P.O. Box 12, Apt 4B, Apartment #3, Suite #210; Unit only in an address (after a street type or
  // before "City, ST"), so "In Unit 3, students build…", "Unit #3: Sensors and Stories" and "Test
  // Suite 2, …" stay out.
  new RegExp(
    String.raw`\b(?:P\.?\s?O\.?\s?Box|Post Office Box|POB)\s*#?\s*\d+|\b(?:Apt|APT)\.?\s*#?\s*\d+[A-Z]?\b|\bApartment\s*(?:#\s*\d+[A-Z]?|\d+[A-Z]\b|\d+(?=,))|(?<=\b(?:${STREET_TYPES})\.?,?\s{1,2})(?:Suite|Ste\.?|Unit)\s*#?\s*\d+[A-Z]?\b|\b(?:Suite|Ste\.?|Unit)\s*#?\s*\d+[A-Z]?(?=,\s*[A-Z][a-z]+(?:\s[A-Z][a-z]+){0,2},\s*(?:${ALL_STATES})\b)|\bSuite\s*#\s*\d+`,
    'g',
  ),
  // City, state and ZIP code: "Gainesville, FL 32601", "Gainesville, Florida, 32611-1234",
  // "Pittsburgh, PA 15213". The city must be a capitalized word, so "ms, SD 15210 ms" and the
  // Chinese "台，AR 20000 台" stay out. Florida needs a Florida ZIP code (32xxx–34xxx).
  new RegExp(
    String.raw`\b[A-Z][A-Za-z]+(?:\s[A-Z][A-Za-z]+){0,2},\s*(?:(?:${OTHER_STATES}|${WORD_LIKE_STATES})\.?,?\s*\d{5}|(?:FL|Florida|Fla)\.?,?\s*3[2-4]\d{3})${ZIP_END}`,
    'g',
  ),
  // Without the comma, only Florida with a Florida ZIP code ("Gainesville FL 32611"): elsewhere
  // "Vanilla SD 20000 steps" and "Sample MA 10000 window" look the same.
  new RegExp(String.raw`\b[A-Z][A-Za-z]+\s+(?:FL|Florida|Fla\.),?\s+3[2-4]\d{3}${ZIP_END}`, 'g'),
  // An English street with a Chinese house number: "SW 20th Ave 1234 号".
  new RegExp(
    String.raw`\b(?:${DIRECTIONAL}\s+)?(?:${ORDINAL}|[A-Z][a-z]+)\s+(?:${STREET_TYPES})\.?\s*\d{1,6}\s?号(?![线楼门])`,
    'g',
  ),
  // Chinese addresses need an address shape, not just "路" and "号": a city or district before
  // the road (…市…区…路1037号; not "城市公交线路 3 号线" or "这条思路 1号方案"). The match is the road
  // and number; the city is checked by looking back from the road, which keeps long runs fast.
  /(?<=[一-龥](?:省|市|区|县|镇)[一-龥]{0,12})(?<![线思之])(?:路|街|大道|巷|胡同)\s?\d{1,5}\s?号(?![线位])/g,
  // An address label with a number in the same clause: "地址：某某小区5号楼", "家住…1234号".
  // Link labels (原文地址, 直播地址, GitHub地址…) and dates after a comma ("…，11号之前") are not
  // addresses, and neither are 大家住/回家住 or a date ("10月 27号", "寄到北京大概 5 号能到").
  /(?<!原文|直播|项目|网站|网页|下载|视频|仓库|代码|论文|主页|博客|会议|活动|报名|链接|源码|官网|回放|课程|数据集|问卷|网盘|直播间|大会|开会|投稿|演示|讲座|比赛|考场|报到|内存|虚拟|IP|Demo)(?:地址|住址|(?<![大回])家住|寄到|收货地址|收件地址|门牌号)\s*(?:是|在)?\s*:?\s*[^\n,。!?;()]{0,30}?(?<![\d月日]\s?)(?<!(?:大概|一般|预计|估计|最晚|最快|大约)\s?)\d{1,5}\s?号(?![线位教]|\s*(?:之前|以前|前|截止|统一|上午|下午|晚上|能|就|才|会|到|左右))/g,
  // Chinese numbered roads, the way Gainesville streets are written in Chinese: 西南20大道1234号.
  /(?:东南|东北|西南|西北|东|西|南|北)\s?第?\s?\d{1,3}\s?(?:大道|街|路|巷|道)\s?\d{1,5}\s?号(?![线楼门])/g,
  // "I live on … road N号": 我住在湖滨南路 88 号.
  /(?:住在|我住|住址|租的房子在)[^\n,。!?;]{0,20}?(?:路|街|大道|巷|胡同)\s?\d{1,5}\s?号(?![线门])/g,
  // A building with a room: 5号楼302室, 3栋2单元501, 5栋1102, B 座 1203 室, 我住3号楼2门301.
  // Not "A座203教室" or "5号楼302教室" (classrooms).
  /\d{1,4}\s?(?:号楼|栋|幢)\s?(?:\d{1,3}\s?(?:单元|门)\s?)?\d{2,5}\s?室|\d{1,3}\s?单元\s?\d{2,5}\s?室|\d{1,4}\s?(?:号楼|栋|幢)\s?\d{1,3}\s?(?:单元|门)\s?\d{2,5}|\d{1,3}\s?(?:栋|幢)\s?\d{3,5}(?!\s*[\d年月日号元万个次%])|[A-Z]\s?座\s?\d{3,5}\s?室|住[^\n,。!?;]{0,6}?\d{1,4}\s?号楼\s?\d{3,5}(?!\s*[\d年月日号元万个次%])/g,
];

export function findAddresses(input: string): Finding[] {
  const text = normalizeForScan(input);
  return collect(
    text,
    ADDRESS_PATTERNS.map((pattern) => ({ category: 'street address', pattern })),
  );
}

// ---------------------------------------------------------------- facts.md §15 terms

interface TermRule {
  category: string;
  pattern: RegExp;
  /** Skipped for bundled code (check-privacy's code mode): object keys look like quotations. */
  proseOnly?: boolean;
  /**
   * Extra check on a match at `index` (length `length`) in `source`: the scanned text, or the
   * owner view for a match found there. Runs once per match, so it can look around cheaply.
   */
  accept?: (source: string, index: number, length: number) => boolean;
}

/** Not a §15 category since D96: reported for review (warnings), never an error. */
const FAMILY = 'family members (D96: review)';
const HEALTH = '§15 health';
const GRADES = '§15 grades';
const IMMIGRATION = '§15 immigration or work authorization';
const JOB_SEARCH = '§15 job-search activity';
const AVAILABILITY = '§15 location or availability';
const COMPENSATION = '§15 compensation';
const PARTICIPANTS = '§15 participant data';
const CITATIONS = '§15 citation counts';

const rx = (parts: string[], flags: string) => new RegExp(parts.join('|'), flags);

/**
 * People a Chinese sentence can open with. A clause after a comma keeps that subject ("我一个朋友在
 * 大厂做推荐，年薪 50 万", "他读博期间，拿到了三家公司的实习 offer"), unless 我 comes back first.
 */
const ZH_OTHER_SUBJECT = new RegExp(
  String.raw`^[ \t]*(?:[-*•][ \t]*)?[^,。!?;\n]{0,8}?(?<![和跟与])(?:他|她|朋友|同学|学生|室友|舍友|同事|同门|师兄|师姐|师弟|师妹|学长|学姐|学弟|学妹|博士后|博后|工程师|老师|很多人|不少人|大家|有人|那位|这位|一位|有位|隔壁)`,
);
/** Narrative time words: "今年投了 30 份简历，一般都没回音" is still one's own story. */
const ZH_NARRATIVE_START =
  /^[ \t]*(?:[-*•][ \t]*)?(?:今年|去年|前年|最近|刚|已经|终于|昨天|今天|上周|这周|前几天|当年|那年|自从|自打)/;
/** After a subject-less clause: general advice ("投了简历之后，一般…", "拿到了 offer 也别急着…"). */
const ZH_ADVICE_AFTER =
  /^\s*(?:(?:之后|以后),?[^。!?;\n]{0,24}?(?:一般|通常|往往|会|别(?!的|人)|不要|记得)|也别|先别|就去|别急|记得)|^[^。!?;\n]*(?:的共识|结构性问题)/;

/**
 * A Chinese match is the author's own: it starts with 我, or its clause doesn't carry over another
 * person's subject from before a comma.
 */
function zhOwnClause(source: string, index: number): boolean {
  if (source[index] === '我') return true;
  const before = source.slice(Math.max(0, index - 120), index);
  if (!/,[ \t]*$/.test(before)) return true;
  const sentence = /[^。!?;\n]*$/.exec(before)?.[0] ?? '';
  const subject = ZH_OTHER_SUBJECT.exec(sentence);
  return !subject || sentence.slice(subject[0].length).includes('我');
}
/** As zhOwnClause, and a subject-less clause that isn't general advice. */
function zhOwnStory(source: string, index: number, length: number): boolean {
  if (!zhOwnClause(source, index)) return false;
  if (source[index] === '我' || ZH_NARRATIVE_START.test(source.slice(index, index + 8)))
    return true;
  const rest = source.slice(index + length, index + length + 80);
  return /^[^。!?;\n]*我/.test(rest) || !ZH_ADVICE_AFTER.test(rest);
}

// ------------------------------------------------ grades

const GPA = String.raw`(?:[cugCUG]?(?:GPA|gpa|Gpa)|G\.\s?P\.\s?A\.?|grade point average)`;
/** After a GPA value: a threshold or someone else's ("3.5 or above", "3.5 以上", "4.0 的学生"). */
const NOT_OWN_SCORE = String.raw`(?!(?:\s*\/\s*4\.0{1,2})?\s*(?:or\s+(?:above|higher|better|more|below|lower|less)\b|and\s+(?:above|higher)\b|(?:is|isn't|is\s+not)\s+(?:enough|good enough|competitive|too\s+low)\b|(?:does\s+not|doesn't)\s+rule\s+out\b|以上|以下|左右|起|\+|的(?:学生|同学|申请者|人)))`;
/**
 * Before a GPA: not someone else's ("his GPA was 3.2", "Leo's GPA of 3.2", "a student's GPA of
 * 3.9") or a hypothetical one ("whether a GPA of 3.0 is enough"). The owner's is still found: by
 * the owner rule ("Jimmy's GPA"), and in the owner view, where "his" reads "my".
 */
const GPA_NOT_OTHERS = String.raw`(?<!\b(?:[Hh]is|[Hh]er|[Tt]heir|[Ww]hose|[Ii]ts)\s+(?:[\w-]+\s+)?)(?<!\b(?!(?:[Mm]aster|[Bb]achelor|[Dd]octor|[Aa]ssociate)'s)[A-Za-z]+(?:'s|s')\s+(?:[\w-]+\s+)?)(?<!\b(?:[Ww]hether|[Ww]hy|[Ii]f)\s+(?:an?|the|your)\s+(?:[\w-]+\s+)?)`;
/**
 * Before a number and GPA: a person other than the author, or a hypothetical one. Both cases are
 * spelled out (here and in GPA_NOT_OTHERS) for the reason given at NOT_A_FIELD.
 */
const GPA_VALUE_NOT_OTHERS = String.raw`(?<!\b(?:[Ss]tudents?|[Aa]pplicants?|[Ss]omeone|[Aa]nyone|[Pp]erson|[Pp]eople|[Rr]eaders?|[Ll]earners?|[Cc]andidates?|[Tt]hose|[Kk]ids?|[Cc]hild|[Cc]hildren|[Uu]ndergraduates?|[Pp]articipants?)\s+with\s+an?\s)(?<!\b(?:[Ww]hy|[Ww]hether|[Ii]f|[Hh]ow)\s+an?\s)(?<!\b(?:[Hh]is|[Hh]er|[Tt]heir|[Ww]hose)\s)`;
const TEST_NAME = String.raw`(?-i:GRE|TOEFL|IELTS|GMAT)`;
const GRADE_RULES: TermRule[] = [
  {
    // A GPA of one's own: "my GPA", a GPA with a number ("GPA: 3.92/4.00", "cGPA 3.8", "| GPA |
    // 3.91 |", "<td>GPA</td><td>3.91</td>", "GPA (major): 3.95"), a number before GPA ("Graduated
    // with a 3.87 GPA"), test scores on a CV line or in the first person ("TOEFL: 112", "My GRE
    // score was 326"), a class rank. Not "prior GPA as a covariate", "Mean GPA was 3.2", "GPA of 2.0
    // or above", "Students with a 3.0 GPA or higher", "| GPA | M = 3.2 |", "International
    // applicants submit TOEFL or IELTS scores" or "Our demo ranked 2 out of 30 in the department
    // showcase".
    category: GRADES,
    pattern: rx(
      [
        String.raw`\bmy\s+(?:[\w-]+\s+)?${GPA}`,
        String.raw`${OWNER_POSSESSIVE}(?:${GPA}|grades)\b`,
        String.raw`\b(?=${GPA})(?<!\b(?:[Mm]ean|[Aa]verage|[Mm]edian|[Mm]inimum|[Mm]in\.?|[Pp]rior|[Rr]equired|[Cc]utoff|[Tt]ypical)\s(?:[\w-]+\s)?)${GPA_NOT_OTHERS}${GPA}\s*(?:\([^)\n]{1,20}\)\s*)?(?:${LABEL_COLON}|[=|]|of|was|is|[-–—]|<\/t[dh]>\s*<t[dh][^>]*>)?\s*[0-4](?:\.\d{1,2})?(?![\d.]*%|\w|\(\)|\.\d)${NOT_OWN_SCORE}`,
        String.raw`(?=[0-4]\.\d)(?<![\d.])(?<!\b(?:mean|average|median|minimum|min\.?|above|below|least|than|cutoff|threshold|required|requires?)\s(?:an?\s|of\s)?)${GPA_VALUE_NOT_OTHERS}[0-4]\.\d{1,2}\s+(?:(?:cumulative|overall|major|undergrad(?:uate)?|graduate|unweighted|weighted)\s+)?${GPA}(?!\s+(?:or\s+(?:higher|above|better|lower|below|less|more)|cutoff|threshold|requirement|minimum)\b)${NOT_OWN_SCORE}`,
        // A test score on a CV line: with a colon, or a number standing alone ("GRE 326", "TOEFL 112
        // (2021)", "GRE V160 Q168"), not "GRE 320 是一个分水岭".
        String.raw`${LABEL_START}(?:${TEST_NAME}|TOEFL\s+iBT)\b(?:\s+\(?(?:General|score|total|overall|quant(?:itative)?|verbal|math)\)?)?(?:\s*${LABEL_COLON}\s*(?-i:[VQ])?\s*\d{1,3}(?:\.\d)?(?![\d%])|\s*(?-i:[VQ])?\s*\d{1,3}(?:\.\d)?(?![\d%])(?=\s*(?:$|[,;.)(|/]|\((?-i:[VQ])|(?-i:[VQ])\d)))`,
        String.raw`\b(?:my|I\s+(?:got|scored|had|earned|received))\s+(?:an?\s+)?(?:[\w-]+\s+){0,2}?${TEST_NAME}\b[^.\n]{0,20}?(?<!\d)\d{2,3}(?:\.\d)?(?!\d)`,
        String.raw`\bI\s+(?:got|scored|earned|received)\s+(?:an?\s+)?\d{2,3}(?:\.\d)?\s+on\s+(?:the\s+)?${TEST_NAME}\b`,
        String.raw`\bclass\s+rank(?:ing)?\s*[:：]?\s*(?:top\s+)?\d`,
        // Letter grades of one's own: "I got straight A's", "I got a B+ in machine learning"; not "I
        // got an A-ha moment" or "I got a C in the output".
        String.raw`\bI\s+(?:got|earned|received|made|had)\s+(?:(?:straight|all)\s+(?-i:A)(?:'s|s)\b|an?\s+(?-i:[A-DF][+-]?)\s+(?:in|on|for)\s+(?!(?:the\s+)?(?:output|logs?|console|terminal|end|row|column|cell|grid)\b)\w)`,
        String.raw`\bmy\s+(?:(?:undergrad(?:uate)?|graduate|college|high[- ]school|university|master'?s|bachelor'?s|doctoral|Ph\.?D\.?|course|class)\s+)?grades\s+(?:were|was|are|in\s+(?:college|undergrad|high school|grad school))\b`,
        String.raw`\branked\s+(?:in\s+the\s+)?top\s+\d{1,3}\s*%\s+(?:of|in)\s+(?:my|our)\s+(?:class|major|cohort|department|program|year)\b`,
        String.raw`\branked\s+(?:top\s+)?\d{1,3}(?:st|nd|rd|th)?(?:\s*%|\s*\/\s*\d{2,4}|\s+(?:out\s+)?of\s+\d{2,4})\s+(?:students\s+)?in\s+(?:my|the|our)\s+(?:class|major|cohort|department|program|year)\b(?!\s+(?:showcase|hackathon|competition|contest|challenge|demo|poster|exhibition|fair|expo|awards?)\b)`,
        String.raw`\b(?:ranked|graduated|finished)\s+(?:\d{1,3}(?:st|nd|rd|th)|first|second|third|top)\s+(?:out\s+of\s+\d{2,4}\s+)?(?:in|of)\s+(?:my|our)\s+(?:class|major|cohort|department|program|year)\b`,
      ],
      'gim',
    ),
  },
  {
    // A score out of 4.0 is a GPA ("Overall 3.85/4.0"), unless a rating word comes first in the
    // clause ("Rubric scores averaged 3.2/4.0", "Course evaluation: 3.9/4.0"). Prose only: shader
    // code divides by 4.0 ("float(1.0 / 4.0 - 0.04)").
    category: GRADES,
    proseOnly: true,
    pattern: new RegExp(
      String.raw`(?<!\b(?:rubric|scores?|scored|quality|ratings?|rated|averag(?:e|ed)|mean|median|evaluations?|M\s?=)\b(?:[^.;\n]|\.(?=\d)){0,80})(?<![\d.])[0-4]\.\d{1,2}\s*\/\s*4\.0{1,2}(?![\d.])${NOT_OWN_SCORE}`,
      'gi',
    ),
  },
  {
    // Chinese: 绩点 with a number (not 业绩点评, 战绩点, 成绩点开, "绩点 3.5 以上就可以…"), and
    // 均分/排名/成绩/高考/GRE/托福/考研/六级 after 我 in the same clause ("我本科均分92", "我的成绩是年级
    // 第五", "我考研总分 401"), ranks and failed courses of one's own ("我排第 7", "我大一挂了高数"),
    // and CV fields ("均分 92，专业第一", "四级 580"). Not someone else's grade or rank: "我看了一下排名
    // 第1的回答", "我带的本科生成绩第一的那位", "我们班当年高考第一名", "我教的学生托福平均 95 分", "我的
    // GPU 排名第 3 的卡", "专业排名前10%的学生才有保研资格", "我是第 2 作者".
    category: GRADES,
    pattern: rx(
      [
        zhAfterI([
          String.raw`(?:GPA|gpa|绩点|均分|加权|学分绩|(?<!(?:GPU|显卡|模型|论文|学校|大学|QS|项目|回答|框架|仓库)\s?)排名|成绩|高考|GRE|托福|TOEFL|雅思|IELTS)${ZH_CLAUSE}{0,6}?(?:(?<!\d)\d+(?:\.\d+)?(?!\d|\.\d|\s*(?:年|月|日|号|届|名?\s*的))|第\s*[\d一二三四五六七八九十]+(?!\s*名?\s*的)|(?<=排名${ZH_CLAUSE}{0,4})[一二两三四五六七八九十百千万]{1,5}多?名(?!\s*的))`,
          String.raw`(?:考研|四级|六级|CET-?[46])${ZH_CLAUSE}{0,6}?(?<!\d)\d{2,4}(?:\.\d)?(?!\d|\s*[年月日号届级次])`,
          String.raw`(?:保研|专业|年级|班级)排名\s*(?:是|为)?\s*:?\s*(?:第\s*[\d一二三四五六七八九十]+|\d+\s*\/\s*\d+|前\s*(?:\d+(?:\.\d+)?\s*%|[\d一二三四五六七八九十]+\s*名?))(?![\d.%/一二三四五六七八九十])(?!\s*(?:的|是|才|就|可以|这种|这样|这类|以内))`,
          String.raw`挂(?:过|了)\s*[\d一二两三四五六七八九十几]*\s*(?:门|科)`,
          String.raw`考了\s*\d{2,3}(?:\.\d)?\s*(?:分|(?=$|[,。!?;\n]))`,
          String.raw`(?:是|考了?|排(?:在)?)(?:班里|班上|全班|年级|专业|全系|全院|全校|全省|全市|系里|我们(?:班|年级|专业|系))?\s*(?:第\s*[\d一二三四五六七八九十]+\s*名?|倒数第\s*[\d一二三四五六七八九十]+|前\s*[\d一二三四五六七八九十]+\s*名(?!\s*的))(?!\s*[个次篇年天届批位作代手章节轮期页])`,
          String.raw`(?:挂科|挂了${ZH_CLAUSE}{0,2}?(?:高数|线代|概率|大物|英语|数学|物理|化学|C语言|编程|课))`,
          String.raw`(?:资格考试|qualifying exam|博资考|中期考核)${ZH_CLAUSE}{0,6}?(?:挂|没过|没通过|fail)`,
        ]),
        String.raw`(?<![业战功政])绩点(?![评开击这名])\s*(?:\|\s*)?(?:是|为|只有|才|有)?\s*:?\s*\d+(?:\.\d+)?(?![\d.]|\s*(?:以上|以下|左右|起|\+|的(?:学生|同学|申请者|人)))`,
        String.raw`(?:${ZH_ALONE_BEFORE})(?:保研|专业|年级|班级)排名\s*(?:是|为)?\s*:?\s*(?:第\s*[\d一二三四五六七八九十]+|\d+\s*\/\s*\d+|前\s*(?:\d+(?:\.\d+)?\s*%|[\d一二三四五六七八九十]+\s*名?))(?![\d.%/一二三四五六七八九十])(?!\s*(?:的|是|才|就|可以|这种|这样|这类|以内))`,
        String.raw`(?:均分|加权(?:平均分?)?)\s*:?\s*\d{2}(?:\.\d{1,2})?\s*,\s*(?:专业|年级|班级)(?:排名)?\s*(?:第|前)`,
        String.raw`${ZH_ALONE_BEFORE}(?:专业|年级|班级|全班|全系)(?:排名)?\s*(?:第\s*[\d一二三四五六七八九十]+|前\s*\d+(?:\.\d+)?\s*%)\s*名?${ZH_ALONE_AFTER}`,
        String.raw`${ZH_ALONE_BEFORE}(?:本科|硕士|研究生|大学)(?:的)?\s*(?:GPA|绩点|均分|加权(?:平均分?)?|学分绩|排名)\s*(?:是|为)?\s*:?\s*\d`,
        String.raw`${ZH_ALONE_BEFORE}(?:四级|六级|CET-?[46])\s*:?\s*\d{3}${ZH_ALONE_AFTER}`,
        // Test and exam scores as a CV field ("托福 110，GRE 328（V160 Q168）", "高考 580 分"), not a
        // requirement ("常见门槛：托福 100，雅思 7") or a question ("高考 580 分在我们省能上什么学校？").
        String.raw`${ZH_ALONE_BEFORE}(?=托福|雅思|TOEFL|IELTS|GRE|GMAT)(?<!(?:要求|门槛|最低|至少|分数线|录取线|标准|建议|一般)[^\n]{0,14})(?:托福|雅思|TOEFL|IELTS|GRE|GMAT)(?:\s*(?:总分|成绩|口语|写作|阅读|听力))?\s*:?\s*\d{1,3}(?:\.\d)?(?=\s*\(|${ZH_ALONE_AFTER})`,
        String.raw`${ZH_ALONE_BEFORE}(?:高考|考研|中考)(?:总分|数学|语文|英语|成绩)?\s*(?:考了|只有|才|是)?\s*\d{3}\s*多?\s*分?${ZH_ALONE_AFTER}`,
        // A failed course or exam with the subject left out ("大二高数挂了，重修才过", "博资考我挂了一次").
        String.raw`(?:${ZH_ALONE_BEFORE}(?:今年|去年|当年|那年)?)(?:大[一二三四]|研一|高三|期末)?\s*(?:高数|线代|概率|大物|英语|数学|物理|化学|C语言|编程)挂了(?!\s*的)`,
        String.raw`(?:资格考试|qualifying exam|博资考|中期考核)${ZH_CLAUSE}{0,4}?我${ZH_CLAUSE}{0,4}?(?:挂|没过|没通过|fail)`,
      ],
      'gm',
    ),
    accept: zhOwnClause,
  },
];

// ------------------------------------------------ immigration and work authorization

const IMMIGRATION_RULES: TermRule[] = [
  {
    // Words that only mean immigration status. "green card" only with holder/status/process words,
    // "I hold/have a green card" or a possessive (not "a green card to signal I understand", "Each
    // child got a green card and a red card to vote", "I hold a green card in the voting game");
    // "I'm not / I became a U.S. citizen"; "permanent resident" only for one person (not
    // "Permanent residents and seasonal visitors face flood risks"); sponsorship only with
    // visa/employer words, a
    // first-person need or a CV label (not "without industry sponsorship", "I need sponsorship from
    // a teacher at each school"); OPT/CPT/EAD as a status ("Currently on OPT", "On OPT through
    // June 2028", "I hold an EAD"); citizenship as a CV field with a nationality, not a curriculum
    // heading ("Citizenship: students discuss who owns the data") or "I'm a digital citizen".
    category: IMMIGRATION,
    pattern: rx(
      [
        String.raw`\bimmigration\b`,
        String.raw`\b(?:work|employment)[-_ ]authori[sz]ation\b`,
        String.raw`\bgreencards?\b`,
        String.raw`\bgreen card(?:s)?\s+(?:holder|status|application|interview|lottery|process|backlog|sponsorship)\b`,
        String.raw`\b(?:my|a valid|getting a|got (?:a|my|the)|apply(?:ing)? for (?:a|the)|applied for (?:a|the))\s+green card\b(?!\s+(?:and|or)\s+an?\s+(?:red|yellow|blue|orange|white|black|pink|purple)\s+card|\s+to\s+(?:vote|hold|show|raise|signal))`,
        String.raw`\bI\s+(?:hold|have|had|got|received|obtained)\s+(?:a|my)\s+green card\b(?!\s+(?:and|or)\b|\s+(?:to|up|in|on)\b)`,
        String.raw`\b(?:a|an|my|U\.?S\.?|US|American|Canadian|lawful)\s+permanent resident\b(?!s)`,
        String.raw`\bpermanent resident (?:card|status)\b`,
        String.raw`\bSEVIS\b`,
        String.raw`\binternational student status\b`,
        String.raw`\bcap[- ]gap\b`,
        String.raw`\b(?:visa|employer|employment|work|H-?1-?B)\s+sponsorship\b`,
        String.raw`\bI(?:\s+(?:will|would|do|did|won't|don't|didn't|wouldn't)(?:\s+not)?|'ll|'d)?\s+(?:require|need)\s+(?:any\s+)?(?:visa\s+)?sponsorship\b(?!\s+(?:from|by)\s+(?:an?|my|the|our|each)\s+(?:[\w-]+\s+)?(?:teachers?|faculty|department|school|principal|district|professor|advisor|lab|club|member|sponsor|compan(?:y|ies)|organi[sz]ations?)\b)`,
        atLabel([
          String.raw`(?:(?:do(?:es)?|will|would)\s+not|don't|doesn't|won't|wouldn't)\s+(?:now\s+or\s+in\s+the\s+future\s+)?(?:require|need)\s+(?:visa\s+|employer\s+)?sponsorship\b`,
          String.raw`(?:work\s+permit|nationality|visa(?:\s+status)?|immigration\s+status)\s*[:：]`,
          String.raw`on\s+(?-i:(?:STEM\s+)?(?:OPT|CPT|F-?1|J-?1|H-?1-?B))\b(?![-\w])`,
          String.raw`citizenship\s*[:：]\s*(?:U\.?S\.?|dual|none|yes|no|(?-i:[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)(?=\s*(?:$|[,;.)|<(/]|and\b|or\b)))`,
        ]),
        String.raw`\bI\s+(?:(?:do(?:es)?|will|would)\s+not|don't|doesn't|won't|wouldn't)\s+(?:now\s+or\s+in\s+the\s+future\s+)?(?:require|need)\s+(?:visa\s+|employer\s+)?sponsorship\b`,
        String.raw`\bwork\s+(?:in\s+the\s+(?:US|U\.S\.|United States)\s+)?without\s+(?:visa\s+|employer\s+)?sponsorship\b`,
        String.raw`\b(?:visa\s+)?sponsorship\s+(?:is\s+)?(?:not\s+)?(?:required|needed)\b`,
        String.raw`\b(?:visa\s+)?sponsorship\s*[:：]\s*(?:yes|no|not|none|required|needed|n\/a)\b`,
        String.raw`\b(?:legally\s+)?(?:authori[sz]ed|eligible|permitted)\s+to\s+work\s+(?:in|for)\s+(?:the\s+)?(?:U\.?S\.?\b|USA?\b|United States|America|Canada|China)`,
        String.raw`\b(?:my|a valid|have a|hold a|need a)\s+work\s+permit\b`,
        String.raw`\bI(?:(?:'m| am)(?:\s+(?:not|now|also))?|(?:\s+(?:recently|finally|just))?\s+became|'ve become| have become)\s+an?\s+(?!(?:digital|good|active|engaged|responsible|model|corporate|global|private)\s)(?:[\w.]+\s+)?citizen\b(?!\s+of\s+(?:the|this|our|every)\s+(?:[\w-]+\s+)?(?:community|repo|repositor(?:y|ies)|internet|web|project))(?!\s+(?:scien|journal|sens|report|particip))`,
        String.raw`${OWNER_POSSESSIVE}(?:visa(?!-)|immigration|work authori[sz]ation|green card|OPT(?![-\s]+(?:\d|experiments?|baselines?|models?|runs?|results?|checkpoints?)))\b`,
        String.raw`\bcurrently\s+on\s+(?-i:(?:STEM\s+)?(?:OPT|CPT|F-?1|J-?1|H-?1-?B))\b(?![-\w])`,
        String.raw`\b(?:eligible for|hold an?|have an?|got (?:an?|my))\s+(?-i:(?:STEM\s+)?(?:OPT|CPT|EAD))\b(?![-\w])`,
      ],
      'gim',
    ),
  },
  {
    // Case-sensitive status tokens: H-1B (not the hypotheses "H1a and H1b"), I-20 and other form
    // numbers, NIW, EB-2 (not "EB1 and EB2 are the two electrode boards", not CSS "#eb1"), F-1/J-1
    // status (not "F1 score"), OPT and CPT with a status word or a possessive (not "results on
    // OPT, LLaMA" or "scores on CPT"), and "visa" (not the card network "Payments go through
    // Visa" or "a visa card reader"). None of them after #, $, a word character, a dot or an
    // operator, so minified code ("i-20", "eb1=0") stays out, and "visa" not as an object key
    // ("return{visa:!1}").
    category: IMMIGRATION,
    pattern: rx(
      [
        String.raw`(?<![\w$#.=+\-*/(,])H-?1-?B\b`,
        String.raw`(?<![\w$#.=+\-*/(,])I-(?:20|94|129|140|485|765|797|983)\b`,
        String.raw`\bDS-(?:160|2019)\b`,
        String.raw`(?<![\w$#.])NIW\b`,
        String.raw`(?<![\w$#.])EB-[123][A-C]?\b`,
        String.raw`(?<![\w$#.])EB[123][A-C]\b`,
        String.raw`(?<![-\w])visas?(?:\b|(?=_(?:status|type|class|category|expir)))(?!:[^\s]|\s*(?:信用)?卡|\s+(?:cards?|debit|credit|network|payments?)\b)`,
        String.raw`\b(?:[Ss]tudent|[Ww]ork|[Tt]ourist|H-?1-?B|F-?1|J-?1|O-1) [Vv]isa\b`,
        String.raw`\bVisa (?:status|application|interview|sponsorship|issues?|appointment|delays?|processing|renewal|denial|refusal|stamping|wait)\b`,
        String.raw`\b[FJ]-?1\s+(?:[Vv]isa|status|student|scholar|OPT|CPT|holder)\b(?![- ](?:teacher|model|network|distillation|score))`,
        String.raw`\b[Ss]tudent\s*\((?:F|J)-?1\)`,
        String.raw`\bOPT (?:EAD|extension|status|authori[sz]ation|application|period|start|unemployment|STEM)\b`,
        String.raw`\bCPT (?:status|authori[sz]ation|extension|application|period)\b`,
        String.raw`\bSTEM OPT\b`,
        String.raw`\b(?:[Mm]y|on (?:my|an?)|apply(?:ing)? for|applied for)\s+(?:STEM\s+)?(?:OPT|CPT|EAD)\b(?![-\w])(?!\s+(?:\d|experiments?|baselines?|models?|runs?|results?|checkpoints?|weights)\b)`,
        String.raw`\bI(?:'m| am| was|'ve been| have been)\s+(?:currently\s+|still\s+)?on\s+(?:an?\s+|my\s+)?(?:STEM\s+)?(?:OPT|CPT|F-?1|J-?1|H-?1-?B)\b(?![-\w])`,
        String.raw`\bEAD [Cc]ard\b`,
      ],
      'g',
    ),
  },
  {
    // Chinese immigration words count anywhere, with the compounds that mean something else left
    // out: 自签证书 (self-signed certificate), 人工签到/手工签名/员工签字, 数字/数码/数位移民 (digital
    // immigrants), 移民火星, 面签贷款合同, 学生签署/签了同意书, 身份证/身份认同, OPT the language model
    // ("我用 OPT 跑了一下 baseline"), PR the pull request ("拿到 PR 的 diff"), 国籍分布 in a sample.
    category: IMMIGRATION,
    pattern: rx(
      [
        String.raw`签证(?!书)`,
        String.raw`绿卡`,
        String.raw`(?<![人手员加施])工签(?![到名字收约署])`,
        String.raw`(?<!数字|数码|数位|数字化)移民(?!火星)`,
        String.raw`(?<![A-Za-z\d-])[FJM]-?1\s*(?:身份|学生签?|签证?|状态|快?过期|快?到期)`,
        String.raw`${ZH_I}(?:现在|目前)?(?:是|拿的是|持)\s*[FJM]-?1\b`,
        String.raw`\b(?:OPT|CPT)\b(?![-\w])\s*(?:期间|延期|申请|身份|工卡|卡|到期|过期|快到期|失业|开始|结束|批了|下来|实习)`,
        String.raw`(?:我的|申请|做|开始|明年|今年|拿到)\s*(?:STEM\s*)?(?:OPT|CPT)\b(?![-\w])`,
        String.raw`(?<![确担环])保身份(?![证信认验安])`,
        String.raw`(?:转|掉|黑)身份(?![证信认验])`,
        String.raw`维持(?:合法)?身份(?![证信认同验])`,
        String.raw`身份(?:黑了|快?过期|快?到期)`,
        String.raw`永久居留`,
        String.raw`sponsor\s*(?:我的?\s*)?身份(?![证认])`,
        String.raw`入了?\s*(?:美|加|英|澳|日|新)籍`,
        String.raw`[Ee][Bb]-?[123][A-Ca-c]?\s*的\s*(?:期|排期)`,
        String.raw`${ZH_I}(?:现在|目前)?(?:是|还)?\s*在\s*(?:STEM\s*)?(?:OPT|CPT)\s*(?:上|阶段|期间)?(?=$|[,。!?;\n])`,
        String.raw`${ZH_I}${ZH_CLAUSE}{0,6}?没有身份(?![信认证标验])`,
        String.raw`美签(?![名字约到收章署])`,
        String.raw`(?<![当见会])面签(?![字署名收约章合贷])`,
        String.raw`(?:学生|工作|旅游|探亲)签(?![名字约到收章署了订发])`,
        String.raw`回国续签|续美签`,
        String.raw`(?:签证|美签|面签|学生签)${ZH_CLAUSE}{0,6}?被\s*check`,
        String.raw`被\s*check\s*了?\s*[\d一二两三四五六七八九十百千几]+\s*(?:个月|周|天)`,
        String.raw`行政审查`,
        String.raw`\b221\s*\(?g\)?(?![\w])`,
        String.raw`等工卡|工卡(?:下来|批了|到手|过期|延期)`,
        String.raw`\bEAD\s*(?:卡|下来|批|到了)`,
        String.raw`(?:发了?|拿到了?|收到了?|新的?|签了?)\s*I-?20\b`,
        String.raw`\bI-?20\s*(?:表|上的|过期|延期|签字)`,
        String.raw`永居`,
        String.raw`${ZH_I}${ZH_CLAUSE}{0,6}?(?:入籍|永久居民)`,
        String.raw`抽签\s*(?:没中|没抽中|中了)(?!奖)`,
        String.raw`(?:[Hh]-?1-?[Bb]|[Ee][Bb]-?[123][A-Ca-c]?)\s*(?:抽签|抽中|排期|申请|绿卡|petition)`,
        String.raw`\b(?:OPT|CPT)\b(?![-\w])${ZH_CLAUSE}{0,8}?(?:到期|过期|延期|批了|批下来)`,
        String.raw`\b(?:OPT|CPT)\b(?![-\w])\s*(?:工作(?!流)|留(?:下|在)|找工作)`,
        String.raw`靠\s*(?:STEM\s*)?(?:OPT|CPT)\b(?![-\w])`,
        String.raw`\bSTEM\s*(?:OPT\s*)?(?:延期|extension)`,
        String.raw`(?:拿到|拿了|获得|申请)(?:了)?\s*(?:美国|加拿大|澳洲|澳大利亚|新加坡|新西兰)?\s*PR\b(?![-\w])(?!\s*(?:的|review|评审|权限|列表|链接|diff))`,
        String.raw`(?:美国|加拿大|澳洲|澳大利亚|新加坡|新西兰)\s*PR\b(?![-\w])`,
        String.raw`身份\s*(?:是|:)\s*(?:[FJMHL]-?1(?:-?[AB])?\b|H-?4\b|OPT\b|PR\b|绿卡|公民)`,
        String.raw`(?:申请|加入|放弃|拿到|获得|入了?|改了?|退出)(?:了)?\s*(?:美国|中国|加拿大|日本|英国|澳大利亚|新加坡)?\s*国籍`,
        String.raw`工作许可(?!证明)`,
        String.raw`(?:办|搞)身份(?!证)`,
      ],
      'g',
    ),
  },
];

// ------------------------------------------------ family members

const KID_NOUNS =
  'wife|husband|spouse|sons?|daughters?|kids?|child|children|bab(?:y|ies)|toddlers?|infants?|newborns?|parents?|mother|father|mom|mum|dad|twins|teen(?:ager)?s?|kiddos?|firstborn|step(?:sons?|daughters?|kids|children)';
const RELATIVES = String.raw`brothers?|sisters?|siblings?|grand(?:ma|pa|mother|father|parents?|sons?|daughters?|kids?|children)|cousins?|aunts?|uncles?|nephews?|nieces?|in-laws|(?:brother|sister|mother|father|son|daughter)s?-in-law`;
// Words after a family noun that make it something else: "my baby thermometer", "my child
// nodes", "my mother tongue", "my family of models", "my brother-in-arms", "my family name", "my
// child development course".
const NOT_FAMILY_AFTER =
  'thermometers?|monitors?|agenc(?:y|ies)|organi[sz]ations?|schools?|hospitals?|labs?|sites?|institutions?|friendly|participants?|stud(?:y|ies)|users?|data|products?|projects?|teachers?|universit(?:y|ies)|compan(?:y|ies)|nodes?|elements?|components?|props|containers?|widgets?|selectors?|scope|frames?|windows?|process(?:es)?|class(?:es)?|directory|tongue|tree|of|in-arms|boards?|city|district|museum|library|community|classroom|team|conferences?|journals?|papers?|repos?|apps?|pipelines?|version|survey|book|corpus|sample|prototypes?|names?|storytelling|literacy|learning|programs?|workshops?|nights?|development|psychology|literature|books|media|education|engagement|robots?';
/**
 * After a family noun: not one of the words above, not a hyphen compound ("child-robot study",
 * "family-friendly"; "-in-law" and "-to-be" still count), and not a classifier possessive
 * ("children's books", "kids' media").
 */
const NOT_FAMILY = String.raw`(?![-' ](?:${NOT_FAMILY_AFTER})\b)(?!-(?!in-law|to-be)\w)(?!'s?[-\s]+(?:books?|literature|media|museums?|librar(?:y|ies)|hospitals?|shows?|programs?|songs?|stories|storytelling|literacy|stud(?:y|ies)|research|games?|apps?|TV|television|theat(?:er|re)|rights|education|learning|development)\b)(?!\s+who\s+code)`;
const NUMBER_WORD = 'one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve';

// Chinese family nouns with the compounds they must not match: 老公司/老公众号/老公寓, 老婆饼,
// 对象存储/对象模型/对象数组/对象池/对象属性, 我爱人工智能/人机/人生/人间/人文/人类, 我先生成/生图/生个/
// 生活, 母亲河, 婆婆妈妈.
const ZH_PARTNER = String.raw`老婆(?![饼婆])|老公(?![司众寓园交开路共社])|媳妇(?!熬)|太太|妻子|丈夫|爱人(?![工类民机生间文性们如己])|女朋友|男朋友|女友|男友|未婚妻|未婚夫|对象(?![存被模池数属方实引类字键序映拷复创图树列])|先生(?![成产效存长动图个活吞搬出硬词])`;
const ZH_KIDS = String.raw`儿子|女儿|闺女|孩子(?!们)|宝宝(?!们)|小孩(?![子们])|娃(?![娃们])`;
const ZH_PARENTS = String.raw`父母|母亲(?![河节])|父亲(?!节)|爸爸(?![呀啊耶哟诶欸吖呦])|妈妈(?![呀啊耶哟诶欸吖呦])|爸妈|岳父|岳母|公公|婆婆(?!妈妈)`;
const ZH_AGE = String.raw`[\d一二两三四五六七八九十]+\s*(?:个|岁半?|个多?月)(?:大)?的?`;
/** "father of two", "mom of a toddler": not "parent of two nodes". */
const FATHER_OF = String.raw`(?:father|mother|dad|mom|mum|parent)\s+(?:of|to)\s+(?:two|three|four|five|six|\d|twins|an?\s+(?:toddler|newborn|baby|preschooler|teenager|\d+[- ](?:year|month)[- ]old))\b(?!\s+(?:nodes?|elements?|components?|processes|items|classes)\b)`;
const ZH_PARENT_WORD = String.raw`(?:爸爸|妈妈|父亲|母亲|爹|妈|奶爸|宝妈|新手爸爸|新手妈妈|二胎爸爸|二胎妈妈)`;

const FAMILY_RULES: TermRule[] = [
  {
    // A family member of one's own: "my wife", "my two kids", "my amazing wife", "my 3-year-old",
    // "our second child", "I have two kids", "I'm married", "Jimmy's wife", "my partner", and CV
    // lines ("Marital status: Married", "Spouse: Wei Lin", "Married, two kids"). "father of two"
    // only for the speaker, at a line start, after "As a" or near the owner's name: not the
    // synthetic people on /life ("Daniel Example, 52, a bus driver and father of two"). Not "our
    // children" or "their parents" (research language), "my research with children", "my target
    // children", "my 5-year-old laptop", "my two-week-old prototype", "my partner school", "my
    // partner on this project", "Jimmy's family of projects", "I had 24 children in the workshop".
    category: FAMILY,
    pattern: rx(
      [
        String.raw`\bmy\s+(?:ex-)?(?:${KID_NOUNS}|${RELATIVES}|family|girls|boys|little (?:ones?|guy|girl|boy|man|lady)|better half)\b${NOT_FAMILY}(?!\s+of\s+a\s+gun)`,
        String.raw`\bmy\s+(?!(?:research|study|studies|work|interview|interviews|participant|participants|target|student|students|lab|own|pilot|sample|survey|baby)\b)[\w-]+\s+(?:${KID_NOUNS}|${RELATIVES})\b${NOT_FAMILY}`,
        String.raw`\bmy\s+(?:\d+|${NUMBER_WORD})[- ](?:year|month|week)[- ]olds?\b(?!\s+(?:laptop|computer|car|phone|MacBook|bike|dog|cat|puppy|kitten|code|codebase|project|repo|paper|dataset|account|house|machine|PC|iPad|iPhone|thesis|prototypes?|robots?|devices?|boards?|build|demo|model|apps?|servers?|bug|kit|sensors?|branch|draft|notebooks?|plant|sourdough|starter|blog|website|site|tablet|printer|camera)\b)`,
        String.raw`\bour\s+(?:(?:first|second|third|fourth|new|newborn|little|baby|youngest|oldest|eldest|older|younger|two|three|\d+[- ](?:year|month)[- ]old)\s+)?(?:sons?|daughters?)\b${NOT_FAMILY}`,
        String.raw`\bour\s+(?:first|second|third|fourth|new|newborn)\s+(?:child|baby|kid)\b|\bour\s+(?:little ones?|firstborn)\b`,
        String.raw`\b(?:we're|we are|I'm|I am)\s+expecting\s+(?:a|our|my)\s+(?:\w+\s+)?(?:baby|child)\b`,
        String.raw`\bmy\s+(?!(?:research|lab|project|business|work|thesis|study|coding|hackathon|teaching|writing|industry|community|school|dance|tennis|debate|accountability|co-?author)\b)(?:[\w-]+\s+)?(?:partner|significant other|girlfriend|boyfriend|fianc[eé]e?)\b${NOT_FAMILY}(?!\s+(?:on|in|for|at|from|with)\s+(?:this|the|that|a|our|my)\s+(?:project|hackathon|team|competition|course|class|lab|study|paper|work)\b)`,
        String.raw`(?=(?:father|mother|dad|mom|mum|parent)\s)(?:(?<=\bI(?:'m| am)\s+(?:also\s+|now\s+)?(?:an?|the)\s+(?:[\w-]+\s+)?)|(?<=(?:^|[.!?;:]\s+)As\s+an?\s+(?:[\w-]+\s+)?)|(?<=\b(?:Jimmy|Nanjie)\b[^.\n]{0,40}))${FATHER_OF}`,
        String.raw`\b(?:I'm|I am)\s+an?\s+(?:new\s+|first-time\s+|working\s+|proud\s+|stay-at-home\s+|single\s+)?(?:dad|father|mom|mother|mum|parent)\b(?![- ](?:nodes?|class|elements?|components?|process|containers?|directory|window|frame)\b)`,
        String.raw`\bAs\s+an?\s+(?:single|first-time|working|stay-at-home)\s+(?:dad|father|mom|mother|parent)\b`,
        String.raw`${OWNER_POSSESSIVE}(?:wife|husband|spouse|partner|sons?|daughters?|kids?|children|bab(?:y|ies)|family|parents|mother|father|mom|dad|brothers?|sisters?|in-laws)\b${NOT_FAMILY}`,
        String.raw`\bI(?:'ve\s+got|\s+have\s+got|'ve|\s+have|\s+had)\s+(?:an?|one|two|three|four|five|six|twin)\s+(?:(?:little|young|grown|adult|teenage|baby|\w+-(?:year|month)-old)\s+)?(?:kids?|children|child|sons?|daughters?|bab(?:y|ies)|toddlers?|newborns?|infants?|twins|stepkids|stepsons?|stepdaughters?|grandchildren)\b(?![-']|\s+(?:in|from|per|who|participate|participated|test|tested|try|tried|use|used|play|played|for|each|with|participants?|users?|process(?:es)?|nodes?|elements?|class(?:es)?|themes?|mode|account|version|seats?|at\s+(?:the|a|an|each|our|this|that|one|two|three))\b)`,
        // Siblings: "I have a younger brother in Shenzhen", not "two sisters in the study".
        String.raw`\bI(?:'ve\s+got|\s+have\s+got|'ve|\s+have|\s+had)\s+(?:an?|one|two|three|four|twin)\s+(?:(?:younger|older|elder|big|little|baby|twin|half-|step)\s*)?(?:brothers?|sisters?|siblings?)\b(?!\s+(?:pairs?|dyads?|in\s+(?:the|my|our|each)\s+(?:study|studies|workshop|sample|session|class|pilot))\b)`,
        String.raw`\bI(?:'m| am| got| was)\s+(?:happily\s+|recently\s+|newly\s+)?(?:(?:married|divorced|widowed)\b(?!\s+to\s+(?:the|this|that|an?)\b)|engaged\b(?!\s+(?:in|with|by|on)\b|\s+to\s+(?:the|this|that|an?)\b))`,
        atLabel([
          String.raw`(?:proud\s+|busy\s+|single\s+|working\s+)?(?=(?:father|mother|dad|mom|mum|parent)\s+(?:of|to)\s)(?![^\n]{0,200}\b(?:synthetic|sample person|fictional)\b)${FATHER_OF}`,
          String.raw`(?:married|divorced)\s*(?:,|with\b|to\s+(?-i:[A-Z]))`,
          String.raw`(?:marital status|spouse|wife|husband|dependents|next of kin|family)\s*["']?\s*[:：]\s*["']?(?:(?:married|single|divorced|widowed|engaged)\b|(?-i:[A-Z][a-z]+\s+[A-Z][a-z]+)\b)`,
          String.raw`marital status\s*[:：]`,
        ]),
      ],
      'gim',
    ),
  },
  {
    // Chinese: spouse words anywhere (老婆说…, 老公做饭), and children, parents and relatives after
    // 我/我的/我和/我们的 ("我三岁的女儿", "我的两个孩子", "我们的女儿"), "我有两个孩子", "我当爹了",
    // "作为两个孩子的爸爸，我…", "我另一半也是博士", 我家 with family life (我们家的周末, 我家那位, 我家老大,
    // 我家里人), 我是独子, 我们俩去年领证了, 我还是单身. Not 我们的孩子 (our children in general), 我的孩子们
    // (my students), 我的妈呀 (an exclamation), 我家老板/导师/实验室 (my advisor, my lab), 我家乡, 我们
    // 家庭教育/家长群/家族, 我家的路由器/书架/网速/猫, 我的对象模型, 我有一个孩子气的想法, 我另一半时间在写代码,
    // 我领了驾驶证, "作为一个妈妈，她在访谈里…", or general advice ("当了爸爸以后时间会变少").
    category: FAMILY,
    pattern: rx(
      [
        zhAfterI(
          [
            String.raw`(?:也)?(?:当了|成为了?|做了)(?:一[个名位])?\s*(?:${ZH_AGE})?(?:[\d一二两三四五六七八九十]+\s*个)?(?:孩子的|娃的)?${ZH_PARENT_WORD}(?![们的妈爸])`,
          ],
          [
            String.raw`(?:们俩的|们的(?=女儿|儿子|宝宝|闺女)|们家的?|的|和|跟|与|家的?)?(?:${ZH_AGE}|刚出生的|大|小(?!孩子)|二)?(?:${ZH_KIDS}|${ZH_PARTNER}|${ZH_PARENTS})`,
            String.raw`(?:的)?(?:哥哥|姐姐|弟弟|妹妹|哥(?!们|儿们|伦)|姐(?!妹)|弟(?!子|兄)|妹(?!子)|奶奶|爷爷|外婆|外公|姥姥|姥爷|舅舅|舅妈|姑姑|姑父|姨妈|姨夫|叔叔|伯伯|表哥|表姐|表弟|表妹|堂哥|堂姐|堂弟|堂妹|侄子|侄女|外甥女?|公婆|老爸|老妈|爹(?![啊呀耶])|娘(?![啊呀耶])|妻(?!子)|孙子|孙女)`,
            String.raw`(?:的)?(?:妈|爸)(?![妈爸呀啊耶哟诶欸吖呦咧!?,。….])`,
            String.raw`(?:们)?家(?:的|里的?)?(?:周末|假期|日常|生活|晚饭|年夜饭|聚会|传统|规矩|家务|过年|春节|旅行|那位|那口子|领导|先生|太太|老人|长辈|老[大二三幺]|[大二三小]宝|几口|[三四五]口|人(?!工))`,
            String.raw`(?:已经|刚)?结婚(?:了|[\d一二两三四五六七八九十]+年)`,
            String.raw`(?:也|还)?有(?:了)?\s*(?:[\d一二两三四五六七八九十]+\s*个|个)\s*(?:${ZH_AGE})?(?:儿子|女儿|闺女|孩子(?![们气般似样])|宝宝|娃(?![娃们]))`,
            String.raw`(?:也)?(?:是|成了|当了?|当上了?)(?:一[个名位])?\s*(?:${ZH_AGE})?(?:[\d一二两三四五六七八九十]+\s*个)?(?:孩子的|娃的)?${ZH_PARENT_WORD}(?![们妈爸])`,
            String.raw`(?:的)?(?:内人|另一半(?![时的数代工精篇部章论份内样])|那口子|前妻|前夫|前女友|前男友|夫人)`,
            String.raw`(?:们|俩)?(?:夫妻俩?|两口子|小两口)(?!关系)`,
            String.raw`是(?:家里的)?(?:独生(?:子|女)|独子|独女)`,
            String.raw`(?:们俩?|俩)?${ZH_CLAUSE}{0,6}?领(?:了)?(?:结婚)?证(?![件书明])`,
            String.raw`${ZH_SELF_GAP(6)}(?:还是|一直|依然|目前|现在|已经)?(?:单身|离婚|离异|已婚|未婚)(?!率|家庭|案|诉讼|数据|研究|问题|相关|的(?:家庭|父母|孩子|人))`,
          ],
        ),
        String.raw`(?<!二次元|纸片人|没有)老婆(?![饼婆])`,
        String.raw`(?<!老)老公(?![司众寓园交开路共社])`,
        String.raw`媳妇(?!熬)`,
        String.raw`丈母娘`,
        String.raw`老丈人`,
        String.raw`岳父母`,
        String.raw`(?:孩子|娃)他(?:妈|爸)`,
        String.raw`(?:和|跟|与|陪)爱人(?![工类民机生间文性们如己])`,
        String.raw`(?:${ZH_ALONE_BEFORE}(?:自从|自打|等|在)?)(?:也)?(?:当了|成为了?|做了)(?:一[个名位])?\s*(?:${ZH_AGE})?(?:[\d一二两三四五六七八九十]+\s*个)?(?:孩子的|娃的)?${ZH_PARENT_WORD}(?![们的妈爸])`,
        String.raw`(?:作为|身为)(?:一[个名位])?\s*(?:[\d一二两三四五六七八九十]+\s*个)?(?:${ZH_AGE})?(?:孩子|娃|宝宝)的(?:爸爸|妈妈|父亲|母亲|爹|妈)(?=[^。!?\n]{0,20}我)`,
        String.raw`家有一儿一女`,
        String.raw`(?:一边|边)带娃`,
        // With the subject left out: "去年结婚了", "当爹以后…", "家里有两个娃", "儿子出生那天…", "娃刚满月",
        // "内人也是博士", "作为一个新手爸爸，我…". Not "当爹当妈都不容易", "家里有两个孩子的家庭", "儿子出生率",
        // "爱人如己", "作为一个妈妈，她在访谈里说我们的系统…".
        String.raw`(?:${ZH_ALONE_BEFORE}(?:今年|去年|已经|刚)?)(?:已经|刚)?结婚(?:了|[\d一二两三四五六七八九十]+年)`,
        String.raw`(?:作为|身为)(?:一[个名位])?\s*(?:新手|二胎|全职|单亲|职场)?(?:爸爸|奶爸|宝爸|父亲|老爸|妈妈|宝妈|母亲)(?=[^。!?\n]{0,20}我(?!们))`,
        String.raw`(?:${ZH_ALONE_BEFORE}(?:自从|自打)?)当(?:了)?爹(?:以后|之后|后|了|的(?:第|那))`,
        String.raw`${ZH_ALONE_BEFORE}(?:我)?家里(?:有|是)\s*(?:[\d一二两三四五六七八九十]+\s*个|个)\s*(?:娃|孩子|宝宝|儿子|女儿)(?!的)`,
        String.raw`(?:${ZH_ALONE_BEFORE}(?:今年|去年|上个月|上周|前几天|刚刚?)?)(?:儿子|女儿|闺女|娃|大宝|二宝)(?:今年|刚刚?|已经|上个月)?\s*(?:出生(?!率|人口|日期)|满月|满[\d一二两三四五六七八九十]+岁|上(?:幼儿园|小学|一年级|初中))(?![^,。!?;\n]*的(?:家长|妈妈|爸爸|父母|那位|参与者))`,
        String.raw`${ZH_ALONE_BEFORE}(?:内人|爱人)(?![工类民机生间文性们如己])`,
      ],
      'gm',
    ),
    accept: zhOwnStory,
  },
];

// ------------------------------------------------ health

const CONDITIONS = String.raw`ADHD|autism|depression|anxiety|cancer|diabetes|PTSD|OCD|bipolar(?: disorder)?|epilepsy|long COVID|COVID(?:-19)?|migraines?|insomnia|dyslexia|asthma|(?:a )?(?:mental|physical|learning) (?:illness|disability|disorder)|chronic \w+|an? eating disorder|a stroke\b(?!\s+of\b)|a heart attack|an? (?:panic|anxiety) disorder|leukemia|lupus|multiple sclerosis|(?:partial\s+)?hearing loss|tinnitus|a concussion|carpal tunnel(?: syndrome)?|tendinitis|repetitive strain injury`;
/** Conditions that "my …" names as one's own ("my asthma"); not "my anxiety about the talk". */
const MY_CONDITIONS = String.raw`asthma|diabetes|epilepsy|migraines?|insomnia|dyslexia|PTSD|OCD|bipolar(?: disorder)?|leukemia|lupus|multiple sclerosis|long COVID|hearing loss|tinnitus|concussion|eating disorder|health\s+(?:issues?|problems?|conditions?|scares?|crisis|struggles?)`;
const ZH_CONDITIONS = String.raw`抑郁|焦虑|双相|惊恐|强迫症|ADHD|多动症|自闭|癌|肿瘤|白血病|糖尿病|新冠|肺炎|心脏病|高血压|精神分裂|进食障碍|失眠症|偏头痛|甲状腺|胃溃疡|胃炎|带状疱疹|面瘫|哮喘|癫痫|腰椎间盘|颈椎病`;
const HEALTH_RULES: TermRule[] = [
  {
    // One's own health: "I have ADHD", "I've struggled with insomnia", "I have type 1 diabetes",
    // "I'm recovering from knee surgery", "I was diagnosed with…", "I'm autistic", "I'm on
    // antidepressants", "my therapist", "my surgery", "my doctor told me…", "I was on paternity
    // leave", "Medical leave of absence, Spring 2023", "for personal health reasons", "I am
    // pregnant". Not "Children diagnosed with ADHD", "my diagnosis: a cold solder joint", "the
    // child's medical history", "participants on parental leave were excluded", "Our pregnancy
    // app", "I had depression scores from the PHQ-9", "I've struggled with this bug", "I had a
    // stroke of luck", "My doctoral research" or "Jimmy's health-tech project".
    category: HEALTH,
    pattern: rx(
      [
        String.raw`\b(?:I was|I've been|I have been|I am|I'm|I got|I was recently|I've recently been)\s+diagnosed\b`,
        String.raw`我被\s*diagnosed`,
        String.raw`\bmy\s+diagnosis\s+(?:of|with)\s+(?:${CONDITIONS})\b`,
        String.raw`\bI(?:'ve|'d|'m| have| had| am| was)?(?:\s+been)?\s+(?:have|had|live with|lived with|living with|struggle with|struggled with|struggling with|suffer from|suffered from|suffering from|deal with|dealt with|dealing with|cope with|coped with|coping with|battle|battled|battling|fight|fought|fighting|got|caught|diagnosed with|treated for|being treated for|am being treated for|was treated for|recovering from|recovered from|started having|began having|keep having|get)\s+(?:an?\s+|chronic\s+|severe\s+|mild\s+|clinical\s+|major\s+|generali[sz]ed\s+|social\s+|type\s+[12]\s+|postpartum\s+|seasonal\s+)*(?:${CONDITIONS}|depressive disorder|panic attacks|a (?:back|knee|neck|shoulder|sports|head) injury|(?:knee|back|heart|eye|brain|hip|shoulder) surgery)\b(?![-\w])(?!\s+(?:scores?|patients?|items?|scales?|measures?|data|research|misinformation|surveys?|stud(?:y|ies)|detection|screening|apps?|participants?|groups?|prevention|awareness|simulat\w*|users?|students?|learners?|testers?)\b)`,
        String.raw`\bI\s+(?:broke|fractured|sprained|tore|dislocated|injured)\s+my\s+(?:left\s+|right\s+)?(?:wrist|arm|leg|ankle|hand|finger|thumb|back|knee|shoulder|collarbone|foot|toe|ACL|hip|rib|elbow|neck)s?\b`,
        String.raw`\bI(?:'m| am| was)\s+(?:autistic|disabled|neurodivergent|chronically ill|pregnant|hospitali[sz]ed)\b`,
        atLabel([
          String.raw`(?:living|dealing|coping|struggling)\s+with\s+(?:chronic\s+|severe\s+|clinical\s+|major\s+)*(?:${CONDITIONS})\b(?=[^.\n]{0,40}\bI\b)`,
          String.raw`(?:medical|sick|maternity|paternity|parental|mental[- ]health|health)\s+leave(?:\s+of\s+absence)?\s*[,:(—–-]\s*(?:${MONTH_OR_SEASON}|\d{4})`,
          String.raw`leave of absence\s*\((?:medical|health|personal)\)`,
        ]),
        String.raw`\bI(?:'m| am| was|'ve been| have been)\s+(?:also\s+|partially\s+|legally\s+)?(?:hard of hearing|deaf|blind|colou?r[- ]?blind|diabetic|dyslexic|epileptic|immunocompromised|in therapy|in treatment|in rehab|on (?:antidepressants|medication|meds|insulin|SSRIs?))\b(?!\s+(?:to|mode|research|design|studies|robots?|chatbots?)\b)`,
        String.raw`\bI\s+(?:see|saw|started seeing|have been seeing|'ve been seeing|go to|went to)\s+(?:a|my)\s+(?:therapist|psychiatrist|psychologist|counsel(?:l)?or)\b(?![-\s](?:robot|bot|chatbot|app|agent|training|workshop|conference|meeting|program|education|certification)\b)`,
        String.raw`\bI\s+(?:take|took|am taking|'m taking|started taking)\s+(?:(?:\w+\s+)?medication|meds|antidepressants|insulin|SSRIs?)\b(?!\s+(?:adherence|reminders?|apps?)\b)`,
        String.raw`\bmy\s+(?:therapist|therapy|psychiatrist|medications?|meds|surgery|illness|disability|chronic\s+\w+|depression|anxiety disorder|ADHD|autism|cancer|pregnancy|miscarriage|medical (?:leave|condition|history|records?))\b(?![-\w])`,
        String.raw`\bmy\s+(?:${MY_CONDITIONS})\b(?![-\w])(?!\s+(?:stud(?:y|ies)|research|apps?|datasets?|participants?|project|scores?|screening|dashboard|tracker|model|data|paper|simulat\w*)\b)`,
        String.raw`\bmy\s+(?:doctor|physician|GP|neurologist|cardiologist|oncologist|psychologist|counsel(?:l)?or|(?:back|knee|neck|shoulder|head|sports) injury|blood pressure|panic attacks)\b(?![- '](?:degree|program|studies|study|thesis|dissertation|course|students?|candidates?|research|al)\b)`,
        String.raw`\b(?:my|I was on|I am on|I'm on|I took|I'll be on|I will be on|I went on)\s+(?:a\s+)?(?:\w+\s+)?(?:maternity|paternity|parental|sick|medical|bereavement|mental[- ]health)\s+leave\b`,
        String.raw`请了?\s*(?:a\s+)?(?:medical|sick|maternity|paternity|parental)\s+leave`,
        String.raw`\b(?:took|take|taking|went on)\s+(?:a\s+)?(?:medical\s+)?leave of absence\b`,
        String.raw`(?:\bI\s+|${LABEL_START})(?:took|take|went on)\s+(?:a\s+)?(?:\w+\s+)?leave\s+(?:of absence\s+)?(?:for|due to)\s+(?:(?:personal|my|mental|family)\s+)?(?:health|medical|mental[- ]health)\b`,
        String.raw`\b(?:for|due to)\s+(?:personal|my own|my|family)\s+(?:health|medical|mental[- ]health)\s+reasons\b`,
        String.raw`\bdue\s+to\s+my\s+health\b`,
        String.raw`${OWNER_POSSESSIVE}(?:health(?![- ](?:tech|sensing|research|projects?|informatics|apps?|devices?|studies|study|data|thermometers?)\b)|illness|diagnosis|therapist|surgery|pregnancy|disability)\b`,
      ],
      'gim',
    ),
  },
  {
    // Chinese, after 我: 确诊/诊断/得了 a condition, 我有焦虑症, 我有 ADHD, 我是抑郁症患者, 我抑郁了, 住院,
    // 做了手术, 看心理医生, 心理咨询, 吃抗焦虑的药, 请病假, 因为身体原因休学, 怀孕, 陪产假. Not 我在研究抑郁症,
    // 我有一个抑郁症数据集, 我得了第一名, 我得了新冠研究的资助, 我做了个手术机器人的项目, 我的病人, 怀孕期间
    // 的饮食建议, 我身边很多朋友得了抑郁, 我的学生确诊了 ADHD, 我患有拖延症, 我晒太阳了.
    category: HEALTH,
    pattern: rx(
      [
        zhAfterI(
          [
            String.raw`(?:被)?(?:确诊|诊断|查出|患上|患有|得了|得过)(?:了|为|出|过|来)?${ZH_CLAUSE}{0,6}?(?:${ZH_CONDITIONS})(?![研数项论模课题资疫])`,
            String.raw`(?:看(?:了)?(?:心理医生|精神科)|做(?:了)?${ZH_CLAUSE}{0,4}?心理咨询|去(?:了)?${ZH_CLAUSE}{0,6}?(?:counseling|心理咨询中心)|counseling\s*center${ZH_CLAUSE}{0,6}?咨询)`,
            String.raw`吃(?:了|着|过)?${ZH_CLAUSE}{0,6}?(?:抗抑郁|抗焦虑|精神类|安眠|降压|降糖)(?:的)?药`,
            String.raw`住了[\d一二两三四五六七八九十几]+\s*(?:天|周|个月|次)(?:的)?院`,
            String.raw`(?:因为|由于)(?:抑郁症?|焦虑症|双相|癌症|心脏病)${ZH_CLAUSE}{0,4}?(?:休学|住院|请假|退学|延期)`,
            String.raw`做(?:了|过)?(?:个|一次|一个|两次)?${ZH_CLAUSE}{1,4}?手术(?!\s*的?(?:机器人|器械|视频|模拟|导航|规划|室|数据|记录))`,
            String.raw`吃${ZH_CLAUSE}{0,4}?药(?:来)?控制(?:血压|血糖|情绪|病情)`,
            String.raw`(?:请|休)了?${ZH_CLAUSE}{0,4}?病假`,
            String.raw`(?:因为|由于|因)(?:身体|健康)(?:原因|问题)`,
            String.raw`(?:因为|由于)(?:生病|生了(?:一场)?(?:大)?病|住院)`,
            String.raw`(?:住进了?(?:医院|精神科|ICU|急诊)|在\s*(?:ICU|医院|精神科)\s*住了)`,
            String.raw`(?:有过|想过|产生过|尝试过?)${ZH_CLAUSE}{0,2}?(?:自杀|轻生|自残)`,
            String.raw`休了?产假`,
          ],
          [
            String.raw`(?:也|一直)?有\s*(?:轻度|中度|重度|严重的|慢性)?\s*(?:抑郁症?|焦虑症?(?![型感的研])|双相|惊恐(?:障碍|发作)|强迫症|ADHD|多动症|糖尿病|心脏病|高血压|偏头痛|哮喘|癫痫|胃炎|胃溃疡)(?![研数项论模课题资])`,
            String.raw`(?:也|一直)?患有(?!拖延|懒癌|选择困难|社恐|中二)`,
            String.raw`(?:也|一直)?(?:是)?(?:一[名个位])?\s*(?:癌症|抑郁症|糖尿病|ADHD|双相|焦虑症|自闭症|心脏病)\s*(?:患者|病人|幸存者|人(?!群|数|工|口))`,
            String.raw`是(?:双相|抑郁症|焦虑症)`,
            String.raw`是(?:轻度|中度|重度)(?:双相|抑郁症?|焦虑症?)`,
            String.raw`(?:也|又|曾经?|一度)?抑郁(?:了|过)`,
            String.raw`(?:常年|长期|一直|经常|严重)失眠(?!的)`,
            String.raw`(?:自己)?(?:就)?是(?:${ZH_CLAUSE}{0,2})?(?:色弱|色盲)(?!用户|人群|患者的)`,
            String.raw`的(?:抑郁症?|焦虑症|双相|病|旧病)(?:又)?(?:复发|犯了|加重)`,
            String.raw`(?:也|曾|曾经|当时|后来|去年|今年|刚|又|已经)?(?:住院(?!医)|住了[\d一二两三四五六七八九十几]*\s*(?:天|周|个月)\s*(?:医院|ICU)|做了?(?:个|一次|一个)?手术(?!机器人|器械|视频|模拟|导航|规划|室)|做了?(?:个|一次)?(?:胃镜|肠镜)|开刀|做化疗|化疗|放疗|流产|怀孕|怀上了|(?:去)?看(?:了)?心理医生|在?吃抗抑郁药)`,
            String.raw`(?:也|又|终于|已经)?\s*(?:新冠)?(?<!太)阳了`,
            String.raw`(?:有)?(?:腰椎?间盘突出|颈椎病|甲亢|甲减)`,
            String.raw`(?:的)?(?:心理咨询师|心理医生|主治医生)`,
            String.raw`的病(?![人毒例历房床理])`,
          ],
        ),
        // With the subject left out: "去年查出了糖尿病", "去年做了个膝盖手术", "去看了精神科". Not "已经确诊的
        // 抑郁症患者", "确诊了焦虑症的学生", "去年做了个手术机器人的 demo".
        String.raw`(?:${ZH_ALONE_BEFORE}(?:今年|去年|最近|前段时间|上个月|已经)?)(?:被)?(?:确诊|查出|诊断出?)(?:了|为|来|出了)?(?!的)${ZH_CLAUSE}{0,6}?(?:${ZH_CONDITIONS})(?![研数项论模课题资疫])(?![^,。!?;\n]*的(?:学生|人|孩子|患者|家长|老师|参与者|用户))`,
        String.raw`(?:${ZH_ALONE_BEFORE}(?:今年|去年|最近|前段时间|上个月)?)做了?(?:个|一次|一个)?${ZH_CLAUSE}{0,4}?手术(?!\s*的?(?:机器人|器械|视频|模拟|导航|规划|室|数据|记录))`,
        String.raw`(?:${ZH_ALONE_BEFORE}(?:今年|去年|最近|后来|前段时间)?)去看了?(?:心理医生|精神科)(?!的)`,
        String.raw`(?:老婆|妻子|太太|媳妇|爱人|她)(?:已经|刚)?怀孕`,
        String.raw`怀孕(?:[\d一二两三四五六七八九十]+(?:周|个月))`,
        String.raw`陪产假`,
        String.raw`休学${ZH_CLAUSE}{0,6}?治病`,
        String.raw`舍曲林`,
        String.raw`氟西汀`,
        String.raw`帕罗西汀`,
        String.raw`艾司西酞普兰`,
        String.raw`文拉法辛`,
        String.raw`安非他酮`,
      ],
      'gm',
    ),
    accept: zhOwnStory,
  },
];

// ------------------------------------------------ compensation

/** $1,000+ or $Nk: a sum large enough to be pay. */
const AMOUNT_CUR = String.raw`(?:[$¥€£]\s?\d{1,3}(?:,\d{3})+(?:\.\d+)?|[$¥€£]\s?\d+(?:\.\d+)?\s?[kK]\b)`;
/** "120k" without a currency sign: also a context window, a token count or a sample size. */
const AMOUNT_K = String.raw`\b\d{2,3}(?:\.\d)?[kK]\b`;
const PER_PERIOD = String.raw`[$¥€£]\s?\d+(?:\.\d+)?\s*(?:\/|per\s+|an?\s+)(?:hour|hr|year|yr|month|mo)\b`;
/** Words that always mean pay; only these go with an amount that has no currency sign. */
const PAY_WORD = String.raw`(?:stipend|salary|salaries|base (?:pay|salary)|total comp(?:ensation)?|TC|signing bonus|sign-on bonus|RSUs?)`;
/** "base" only with pay around it ("base $150K + equity"), not a robot's mobile base. */
const BASE_PAY = String.raw`base(?=\s*(?:pay|salary|comp)\b|\s*(?:\+|plus\b|and\s+(?:equity|bonus|RSUs?|stock))|[^.;\n]{0,30}\b(?:equity|bonus|RSUs?|TC|stock)\b)`;
/** "offer", not a prize: "The offer of $1,000 in prize money". */
const OFFER_PAY = String.raw`offer(?!\s+of\s+[$¥€£]\s?[\d,]+(?:\.\d+)?\s*[kK]?\s+in\s+(?:prize|award|grant|funding|scholarship|travel))`;
const COMP_WORD = String.raw`(?:${PAY_WORD}|${BASE_PAY}|equity|${OFFER_PAY}|assistantship)`;
/** After a pay word: talk about pay in general ("salaries vary"). */
const NOT_PAY_TALK = String.raw`(?!\s+(?:vary|varies|differ|differs|range|ranges|depend|depends)\b)`;
/** The author as the one paid: "I", or "my" before the pay ("my research assistantship"). */
const OWN_PAY =
  /\bI\b|\bmy\s+(?:[\w-]+\s+){0,2}(?:stipend|salary|salaries|pay|compensation|offer|assistantship|fellowship|position|job|role|internship|income|wages?|base|RSUs?|TC)\b/i;
/** Someone else is paid: "for each teacher", "per family", "Teachers who joined … received". */
const PAY_RECIPIENT = new RegExp(
  String.raw`\b(?:for|per|to)\s+(?:(?:each|every|all|the|its|our|their)\s+(?:[\w-]+\s+)?|\d+\s+)?(?:teachers?|participants?|famil(?:y|ies)|students?|undergrad(?:uate)?s?|researchers?|partners?|parents?|children|child|kids?|interns?|fellows?|tutors?|volunteers?|educators?|librarians?|schools?|mentors?|coaches?)\b|\b(?:each|every)\s+(?:[\w-]+\s+)?(?:teacher|participant|student|researcher|partner|family|parent|child|kid|intern|fellow|tutor|volunteer|educator|undergraduate)\b|\b(?:teachers|participants|families|students|researchers|partners|parents|undergraduates|interns|fellows|tutors|volunteers|educators)\b(?:\s+who\b[^.;\n]{0,40}?)?\s+(?:received|receive|receives|were\s+(?:offered|paid|given|awarded)|got|earned|earn|earns)\b`,
  'i',
);
/** Right before the amount or pay word: another holder, a hypothetical or a funder. */
const PAY_NOT_OWN_BEFORE = new RegExp(
  String.raw`(?:\b(?:whose|his|her|their|its)\s+(?:[\w-]+\s+){0,2}|\b(?!(?:Jimmy|Nanjie|Rao)')[A-Za-z-]+(?:'s|s')\s+(?:[\w-]+\s+){0,2}|\b(?:why|whether|if|how)\s+(?:an?|the)\s+|\b(?:funded|funds|fund|covered|covers|budgeted|included|includes|provided|provides|supported|supports|awarded)\s+(?:an?\s+|the\s+)?)$`,
  'i',
);
/** Pay in a clause that is about someone other than the author (see the amount rule). */
function othersPay(source: string, index: number, length: number): boolean {
  const before = /[^.;!?\n。]*$/.exec(source.slice(Math.max(0, index - 160), index))?.[0] ?? '';
  const after = /^[^.;!?\n。]*/.exec(source.slice(index + length, index + length + 160))?.[0] ?? '';
  const clause = before + source.slice(index, index + length) + after;
  if (PAY_NOT_OWN_BEFORE.test(before)) return true;
  return !OWN_PAY.test(clause) && PAY_RECIPIENT.test(clause);
}
const ZH_AMOUNT = String.raw`(?:[$¥]\s*\d[\d,]*(?:\.\d+)?|[\d一二两三四五六七八九十百千几]+(?:[.,]\d+)?\s*(?:来|多)?\s*(?:万|千|k|K|w|W|刀|美元|美金|块|元)(?:刀|美元|美金|元)?)`;
/** An amount that is pay, not a quota or a bill ("20 万 token 的额度", "1200 刀房租", "20 刀订阅"). */
const ZH_PAY_AMOUNT = String.raw`${ZH_AMOUNT}(?!\s*(?:tokens?|字|步|行|次|人|个|条|篇|词|张|分钟|小时|依赖)|\s*(?:的)?\s*(?:房租|学费|生活费|开销|花销|保险|预算|租金|贷款|话费|会员|订阅|API|额度))`;

const COMPENSATION_RULES: TermRule[] = [
  {
    // Pay of one's own or on a CV: a pay label at the start of a line ("Salary: …",
    // "<dt>Compensation:", "Pay: $25/hr"), "my salary/stipend", "My RA position pays $25/hour",
    // "My summer internship at a tech company paid $55/hr", "I earn $28k", "signing bonus". Amounts
    // next to a pay word are the next rule. Not study payments ("Compensation: $20 gift card", "Compensation: $15 per family",
    // "Teachers' stipend: $300 for the workshop"), "my pay-as-you-go credits", "My salary-free side
    // project", "base pay on Prolific was $12 per hour", "teachers earn a median salary of
    // $50,000", "a 128k context window; its base model", "50k student essays to study equity" or
    // "The platform offered short courses to 30k learners".
    category: COMPENSATION,
    pattern: rx(
      [
        String.raw`${LABEL_START}(?:salary|salaries|compensation|expected (?:salary|compensation)|desired salary|pay(?:\s+rate)?|hourly rate|wages?|stipend|total comp(?:ensation)?|base salary)\s*(?:[:：]|[—–]\s)(?![^\n]{0,40}\b(?:gift ?cards?|vouchers?|participants?|participation|famil(?:y|ies)|child(?:ren)?|households?|volunteer(?:ed|s)?|none|per (?:session|participant|interview|survey|child|family|household|visit)|course credit|extra credit|raffle)\b)`,
        String.raw`(?<!\b(?:median|average|mean|typical|starting|minimum|annual|national|base)\s)\bsalary of\s*[$¥€£\d]`,
        String.raw`\b(?:expected|desired|asking)\s+(?:salary|salaries|compensation)\b`,
        String.raw`\bsalary\s+(?:expectations?|requirements?|negotiations?|history)\b`,
        String.raw`\bcompensation\s+(?:package|expectations?)\b`,
        String.raw`\bmy\s+(?:[\w-]+\s+)?(?:salary|salaries|compensation|pay(?![- ](?:as[- ]you[- ]go|rate|scale|gap|per|wall|-?off))|wages?|stipend|income|earnings|hourly rate|pay rate|offer letter)(?![-\w])`,
        String.raw`\bmy\s+(?:[\w-]+\s+){0,2}?(?:internship|assistantship|fellowship|position|job|RA(?:ship)?|TA(?:ship)?|GA(?:ship)?|role|appointment)(?:\s+(?:at|with|in|on)(?:\s+[\w&.-]+){1,4}?)?\s+(?:paid|pays|paying|pay)\s+(?:me\s+)?(?:about\s+|around\s+|only\s+)?[$¥€£]\s?\d`,
        String.raw`${OWNER_POSSESSIVE}(?:salary|stipend|pay|compensation|income|offer)\b`,
        String.raw`\b(?:signing|sign-on)\s+bonus\b`,
        String.raw`(?-i:\bRSUs\b)`,
        String.raw`\b(?:I make|I earn|I earned|I was paid|I get paid|I am paid|I'm paid|I got paid|I'm underpaid|I am underpaid|I was underpaid)\b[^.\n]{0,25}?(?:${AMOUNT_CUR}|${AMOUNT_K}|${PER_PERIOD})`,
        String.raw`\bpaid\s+${PER_PERIOD}\s+as\s+an?\s+(?:RA|TA|GA|intern|research assistant|teaching assistant|graduate assistant)\b`,
      ],
      'gim',
    ),
  },
  {
    // An amount of $1,000+ next to a pay word ("a $30,000 stipend", "$150k offer", "base $150K +
    // equity", "The salary is $95,000"), Nk next to a word that always means pay ("TC 250k"). Not
    // pay for others or for no one in particular (see othersPay): "a $1,200 stipend for each
    // teacher", "Undergraduate researchers received a $3,000 stipend", "a teacher whose salary is
    // $46,000", "why a $30,000 stipend goes further", "The NSF award funded a $25,000 graduate
    // assistantship"; and not "| Mobile base | $1,800 |", "The offer of $1,000 in prize money" or
    // "earned $150k and told him salaries vary".
    category: COMPENSATION,
    pattern: rx(
      [
        String.raw`${AMOUNT_CUR}[^.。!?;\n]{0,40}?\b${COMP_WORD}\b${NOT_PAY_TALK}`,
        String.raw`${AMOUNT_K}[^.。!?;\n]{0,40}?\b${PAY_WORD}\b${NOT_PAY_TALK}`,
        String.raw`(?<!\b(?:median|average|mean|typical|starting|minimum|national)\s)\b(?:${COMP_WORD}|offered)\b[^.。!?;\n]{0,25}?${AMOUNT_CUR}`,
        String.raw`(?<!\b(?:median|average|mean|typical|starting|minimum|national)\s)\b${PAY_WORD}\b[^.。!?;\n]{0,25}?${AMOUNT_K}`,
      ],
      'gim',
    ),
    accept: (source, index, length) => !othersPay(source, index, length),
  },
  {
    // Chinese: a pay word after 我 ("我的年薪", "我工资8000", "我的奖学金每年 3 万刀", "我第一份工作月薪
    // 8000", "我 RA 一个月 2300 刀", "我现在的 base 是 18 万刀"), a pay word with an amount standing as
    // its own clause ("年薪30万", "总包 45w", "RA 工资每月 2300 刀"), a pay label ("薪资：面议") and offer
    // amounts ("我拿了 25k 的 offer", "给我开了 25k*15"). Not general talk: "硅谷新人工程师的年薪20万美元
    // 左右", "月薪 3 万在北京也就是普通水平", "面试官问期望薪资的时候", "我系博士生补助 2000 元", "我们的薪资
    // 调查显示…", "我的工资计算器小程序", "很多同学拿到 30w 的 offer", "我一个月有 20 万 token 的额度", "我每
    // 月 1200 刀房租", "我的 package 有 300 个依赖".
    category: COMPENSATION,
    pattern: rx(
      [
        zhAfterI(
          [
            String.raw`(?:收入|奖学金|补助|补贴|津贴|stipend|工资|薪水)(?!计算器|条|表|数据|调查|模型|预测|小程序|系统)${ZH_CLAUSE}{0,8}?(?:${ZH_PAY_AMOUNT}|\d{3,})`,
            String.raw`(?:全奖|半奖)\s*,?\s*(?:一年|每年|一个月|每月|每个月)?\s*(?:大概|差不多|也就|才|有)?\s*${ZH_PAY_AMOUNT}`,
            String.raw`(?:年薪|月薪|时薪|总包|年包|签字费|月入(?!门)|年入)${ZH_CLAUSE}{0,8}?(?:${ZH_PAY_AMOUNT}|\d{3,})`,
            String.raw`(?:\bbase\b|\bTC\b|\bpackage\b|\bfellowship\b|\bstartup\b|\bstipend\b|(?<![A-Za-z])(?:RA|TA|GA)(?![A-Za-z]))(?:(?!预算|经费|电脑|设备|房租|学费|订阅|会员)${ZH_CLAUSE}){0,8}?${ZH_PAY_AMOUNT}`,
            String.raw`(?:一个月|每月|每个月|一年|每年|一小时|每小时)\s*(?:能|就|才|只有|大概|不到|差不多|也就)?\s*(?:拿|有|到手|赚|挣|税前|税后)\s*(?:能|就|才|只有|大概|不到|差不多)?\s*${ZH_PAY_AMOUNT}`,
            String.raw`(?:(?<![A-Za-z])(?:RA|TA|GA)(?![A-Za-z])|博后|postdoc|实习|上班|PhD|博士生?)${ZH_CLAUSE}{0,6}?(?:一个月|每月|每个月|一年|每年|一小时|每小时)\s*(?:能|就|才|只有|大概|不到|差不多)?\s*${ZH_PAY_AMOUNT}`,
            String.raw`(?:税前|税后)\s*(?:到手|能拿)?\s*(?:能|就|才|只有|大概|不到)?\s*${ZH_PAY_AMOUNT}`,
            String.raw`${ZH_PAY_AMOUNT}\s*(?:的|一年的|每年的)\s*(?:fellowship|stipend|奖学金|补助|补贴|津贴|工资|startup|offer|package|base|签字费)`,
            String.raw`offer\s*(?:给了|开了)\s*[\d一二两三四五六七八九十百千几]+`,
            String.raw`\d+(?:\.\d+)?\s*(?:k|K|w|W|万)\s*(?:刀\s*)?的\s*offer`,
          ],
          [
            String.raw`(?:的)?(?:年薪|月薪|工资|薪资|薪水|时薪)(?!计算器|条|表|数据|调查|模型|预测|小程序|系统)`,
            String.raw`(?:的)?(?:期望|预期)(?:薪资|年薪|月薪|工资)`,
            String.raw`们(?:的)?\s*(?:(?<![A-Za-z])(?:RA|TA|GA)(?![A-Za-z])\s*)?(?:工资|补助|stipend)${ZH_CLAUSE}{0,8}?${ZH_PAY_AMOUNT}`,
          ],
        ),
        String.raw`给我开(?:了|的)?(?:价)?${ZH_CLAUSE}{0,6}?(?:\d+(?:\.\d+)?\s*(?:[kKwW]|万)|\d{3,}\s*(?:刀|美元|美金|块|元)?\s*(?:一个月|每月|一年|每年|一小时))`,
        String.raw`${ZH_ALONE_BEFORE}(?:年薪|月薪|时薪|总包|年包|包裹|签字费|税前|税后|到手|薪资|工资|薪水|(?:RA|TA|GA|实习|博后|postdoc|博士生?)\s*(?:工资|补助|补贴|stipend|年薪|月薪|时薪))\s*(?:是|有|给了?|开了?|约|大概|大约|才|只有|不到|超过|接近)?\s*(?:每月|每个月|一个月|每年|一年)?\s*:?\s*${ZH_AMOUNT}(?:\s*[\d一二三四五六七八九])?(?:左右|以上|多)?${ZH_ALONE_AFTER}`,
        String.raw`${ZH_ALONE_BEFORE}(?:TC|base|stipend)\s+(?:每月|每个月|一个月|每年|一年)?\s*(?:[$¥]\s?\d{1,3}(?:,\d{3})+|[$¥]?\d+(?:\.\d+)?\s*(?:万|千|k|K|w|W|刀))${ZH_ALONE_AFTER}`,
        String.raw`${ZH_ALONE_BEFORE}(?:实习|博后)?(?:薪资|工资|薪水|待遇)\s*:`,
        String.raw`${ZH_ALONE_BEFORE}(?:期望|预期)(?:薪资|年薪|月薪|工资)`,
        String.raw`(?:${ZH_ALONE_BEFORE}(?:实习|全职|return)?\s*)offer\s*(?:给了|开了)\s*[\d一二两三四五六七八九十百千几]+`,
        String.raw`(?:${ZH_ALONE_BEFORE}(?:拿到了?|拿了|收到了?|接了)?\s*)\d+(?:\.\d+)?\s*(?:k|K|w|W|万)\s*(?:刀\s*)?的\s*offer`,
      ],
      'gm',
    ),
    accept: zhOwnStory,
  },
];

// ------------------------------------------------ job search

// Companies whose name after "interviews with/at" means a job interview, not a study.
const EMPLOYERS =
  'Google|Meta|Facebook|Microsoft|Amazon|Apple|Adobe|IBM|Intel|NVIDIA|Nvidia|Netflix|Uber|Airbnb|OpenAI|Anthropic|Salesforce|LinkedIn|Duolingo|Snap|ByteDance|TikTok|Tencent|Alibaba|Baidu|Huawei|Samsung|Oracle|Qualcomm|Bloomberg|Spotify|Pinterest|Coursera|Pearson|Stripe';
const ZH_EMPLOYERS = String.raw`谷歌|微软|字节|腾讯|阿里|百度|华为|亚马逊|苹果|美团|京东|网易|快手|小红书|拼多多`;
/**
 * Chinese narrative forms of a job search: with 我 in the clause (zhAfterI) or an elided subject at
 * the start of a clause (ZH_ELIDED_I). "很多同学拿到了 offer 以后" and "二面挂了的同学" are not.
 */
const ZH_JOB_NARRATIVE = [
  String.raw`投了\s*(?:[\d一二两三四五六七八九十百千几]+\s*(?:多|来)?\s*(?:份|个|家)\s*)?简历`,
  String.raw`(?:拿到了|(?<=(?:我|刚|已经|终于|最近|昨天|今天|上周|这周|前几天|今年|去年|也|又|才)\s{0,2})拿到|收到了?|拿了|接了|接受了|拒了|拒绝了|签了)\s*(?:${ZH_CLAUSE}{0,20}?(?:的|个)\s*)?(?:return\s+)?(?:[A-Za-z-]+\s+|(?:实习|全职|正式|口头|书面|教职|博后|暑期)\s*){0,2}offer(?!\s*的)`,
  String.raw`(?:在|正在|开始)?海投(?!论文|稿|期刊|会议|顶会)`,
  String.raw`(?:准备|打算|开始|在)?申(?:请)?(?:了)?\s*(?:教职|faculty)`,
  String.raw`手(?:上|里)(?:有|拿着|握着)?\s*(?:[\d一二两三四五六七八九十几]+\s*个|个)\s*offer`,
  String.raw`被\s*rescind`,
  String.raw`面了\s*(?:[\d一二两三四五六七八九十几]+\s*家|[A-Z][\w&.]*|${ZH_EMPLOYERS})`,
  String.raw`签了三方(?!\s*的)`,
  String.raw`投了${ZH_CLAUSE}{0,12}?(?:postdoc|博后|教职|岗位|职位|\bAP\b|\bTT\b|faculty|research scientist|工业界|学术界)`,
  String.raw`申(?:请)?了\s*[\d一二两三四五六七八九十百千几]+\s*(?:多)?\s*(?:个|所)\s*(?:学校的\s*)?(?:AP|TT|教职|faculty)`,
  String.raw`(?:申|投)(?:请)?(?:了)?${ZH_CLAUSE}{0,8}?\b(?:AP|TT)\b(?!\s*(?:课|考试|微积分|物理|化学|生物|成绩|统计|心理))`,
  String.raw`(?:去|到)\s*(?!Zoom|Teams|Skype|Webex|腾讯会议|Google Meet)[A-Z][\w&.]*(?:\s+[A-Z][\w&.]*){0,3}\s*(?:的\s*)?面试`,
  String.raw`面完\s*(?:[A-Z]|${ZH_EMPLOYERS})`,
  String.raw`求内推`,
  String.raw`(?:分享|发|写)(?:一下|一篇|一份)?\s*面经`,
  String.raw`[二三四]面(?:过了|挂了|通过)(?!\s*的)`,
  String.raw`(?:拿到|收到)(?:了)?\s*(?:[\d一二两三四五六七八九十几]+\s*(?:个|家|轮)|${ZH_CLAUSE}{0,12}?的)?\s*(?:on-?site|onsite|on-campus interview|campus interview|fly-?out|面试邀请|面试(?![官者题]))`,
  String.raw`被\s*(?:${EMPLOYERS}|${ZH_EMPLOYERS})\s*(?:拒|挂|刷)`,
  String.raw`(?<![向往朝])内推(?:进|到)了`,
  String.raw`(?:HR|hr)\s*面(?:过了|挂了|通过|完了?)`,
];
/** After an employer: a product or a group of people, so the interviews were a study. */
const EMPLOYER_STUDY_AFTER = String.raw`(?!\s+(?:(?-i:[A-Z][\w-]*)\s+){0,2}(?:users?|owners?|workers?|drivers?|employees|learners?|listeners?|viewers?|creators?|teachers?|students?|customers?|sellers?|hosts?|riders?|participants?|engineers?|designers?|researchers?|staff|managers?|developers?|subscribers?|members?|moderators?|contractors?|volunteers?)\b|\s+(?-i:Classroom|Docs|Drive|Meet|Scholar|Watch|Quest|Teams|Alexa|Mechanical|Maps|Glass|Home|Assistant|Translate|Forms|Sheets|Slides|Earth|Lens|Echo|Kindle|Pixel|Vision|HoloLens|Copilot|Office|Word|Excel|Gemini|Llama|Horizon|Workspace|Search|Music|Prime|Azure|Bing)\b)`;
/** After "I interviewed at/with/for": a study, a school or a tool, so a research interview. */
const RESEARCH_SITE = String.raw`(?:Study|Phase|Session|Wave|Round|Zoom|Teams|Skype|UF|Teachers?|Students?|Parents?|Participants?|Families|Residents)\b|(?:[A-Z][\w.'-]*\s+){1,4}(?:High|Middle|Elementary|Public|County|School|Schools|Library|Museum|Hospital|Center|Centre|Clinic|Park|District)\b`;
const JOB_QUAL = String.raw`(?:full[- ]time|part[- ]time|faculty|postdoc(?:toral)?|tenure[- ]track|TT|UX|summer|fall|spring|internship|job|academic|industry|research(?: scientist)?|remote|new|entry[- ]level|engineering|software|\d{4})`;
const JOB_NOUN = String.raw`(?:jobs?|roles?|positions?|internships?|postdocs?|opportunit(?:y|ies)|employment|offers?)`;
/** After a job noun: a research sense ("roles of AI", "opportunities for collaboration"). */
const NOT_JOB_AFTER = String.raw`(?!\s+(?:of|that|played|to|for\s+(?:collaborat|research|partner|AI|LLMs?|robots?|teachers?|students?)))`;
/** An offer to do something that is not a job ("an offer to give a keynote"). */
const NOT_JOB_OFFER = String.raw`(?!\s+(?:to\s+(?:participate|take part|help|join|give|speak|present|review|serve|visit|co-?author|talk|attend|host|teach|lead|chair|organi[sz]e)|of\s+(?:help|support|assistance))\b)`;

const JOB_SEARCH_RULES: TermRule[] = [
  {
    // One's own job search: "I'm on the market", "I'm on the 2026–27 job market", "I applied to 40
    // schools", "I accepted an offer", "Currently seeking full-time roles", "I'm job hunting",
    // "Open to work", "my job talk", "hiring committee", and CV fragments at the start of a line
    // ("Seeking: tenure-track faculty", "Accepted an offer at a tech company", "Interviewed at
    // Stripe", "Status: open to offers"). Not research ("phone interviews with parents",
    // "interviews with Google Classroom teachers", "I interviewed at Gainesville High School", "-
    // Interviewed at three elementary schools", "a phone interview with Teacher B"), not job
    // search as a topic ("We studied how job seekers use LLMs for job search", "mock job
    // interviews", "AI's effect on the job market"), not "seeking the positions of the hands", "I
    // applied to CHI", "I applied for the NSF Graduate Research Fellowship" or "I received an
    // offer to give a keynote".
    category: JOB_SEARCH,
    pattern: rx(
      [
        String.raw`\bmy\s+job[- ](?:search|hunt(?:ing)?|applications?|offers?|interviews?|talk)\b`,
        String.raw`\bmy\s+(?:[\w-]+\s+)?(?:job[- ]market paper|offer letter|faculty applications?|postdoc applications?)\b`,
        String.raw`${OWNER_POSSESSIVE}(?:job[- ]search|job (?:offers?|applications?|interviews?|talk)|offers?)\b`,
        String.raw`\bjob[- ](?:search|hunt)(?:ing)?\s+(?:update|status|journey|diary|log|season|recap)\b`,
        String.raw`\bjob[- ]market\s+(?:candidates?|papers?)\b`,
        String.raw`\b(?:I'm|I am|I'll be|I will be|I was|I'm going to be|I am going to be|I plan to be)\s+(?:\w+\s+)?on\s+the\s+(?:(?:\d{4}(?:[–-]\d{2,4})?|academic|faculty|industry|tenure-track|job)\s+){0,3}market\b`,
        String.raw`\bon the (?:\d{4}(?:[–-]\d{2,4})?\s+)?(?:academic|faculty|tenure-track) (?:job )?market\b`,
        String.raw`\bI(?:'ve|'d| have| had)?\s+(?:just\s+|also\s+|finally\s+)?(?:accepted|received|got|gotten|have|had|declined|turned down|negotiated|signed)\s+(?:an?\s+|the\s+|my\s+|two\s+|three\s+|multiple\s+|several\s+|\d+\s+)?(?:(?:job|faculty|tenure-track|TT|postdoc|industry|full-time|return|verbal|written|competing|final)\s+)?offers?\b${NOT_JOB_OFFER}`,
        String.raw`\b(?:verbal|tenure-track|faculty|postdoc)\s+(?:job\s+)?offers?\b`,
        String.raw`\bturned down (?:an?|the|their|two|\d+) (?:job )?offers?\b`,
        String.raw`\bI(?:'ve| have| had)?\s+(?:just\s+)?accepted\s+(?:an?|the)\s+(?:[\w-]+\s+){0,3}?(?:position|role|job|offer)\b(?!\s+(?:paper|statement))${NOT_JOB_OFFER}`,
        String.raw`\bI(?:'ve| have| had)?\s+(?:just\s+|also\s+|already\s+)?applied\s+(?:to|for|at)\s+(?!(?:an?\s+|the\s+)?(?:[\w-]+\s+){0,4}?(?:grants?|fellowships?|IRB|travel|funding|awards?|scholarships?|dataset|data|model|problem|method|approval|permission|conferences?|consortium|symposium|programs?|(?-i:School)|workshops?|GRFP)\b)(?!(?:the\s+)?(?-i:CHI|IDC|CSCW|UIST|NSF|NIH|IRB|ACM|IEEE|ICLS|AERA|CSCL|AIED|EDM|IUI|DIS|TEI|UF)\b)(?:\d+|several|many|dozens|(?:an?\s+)?(?:job|position|role|postdoc|internship|faculty)|(?:the\s+)?(?-i:[A-Z]))`,
        String.raw`\bI(?:'ve| have)?\s+(?:submitted|sent out|sent)\s+(?:\d+|\w+)\s+(?:job\s+|faculty\s+)?applications\b`,
        String.raw`(?:\bI(?:'m| am| was| will be|'ll be)\s+(?:currently\s+|actively\s+|now\s+|also\s+|still\s+)?|\bcurrently\s+|\bactively\s+)(?:looking for|seeking|searching for|applying (?:for|to))\s+(?:(?:a|an|my next|new|the)\s+)?(?:[\w-]+\s+){0,3}?${JOB_NOUN}\b${NOT_JOB_AFTER}`,
        String.raw`(?:\bI(?:'m| am)\s+(?:currently\s+|actively\s+)?|\bcurrently\s+|\bactively\s+)(?:exploring|considering|pursuing|targeting)\s+(?:(?:${JOB_QUAL})\s+){0,3}${JOB_NOUN}\b${NOT_JOB_AFTER}`,
        String.raw`\bI(?:'m| am| was|'ve been| have been)\s+(?:\w+\s+)?job[- ](?:hunting|searching|seeking)\b`,
        atLabel([
          String.raw`(?:looking for|seeking|searching for|applying (?:for|to))\s+(?:(?:a|an|new)\s+)?(?:${JOB_QUAL}\s+){1,3}${JOB_NOUN}\b`,
          String.raw`(?:seeking|looking for|objective)\s*${LABEL_COLON}\s*(?:(?:a|an)\s+)?(?:${JOB_QUAL}|tenure|research|UX|industry|faculty)\b`,
          String.raw`(?:accepted|received|signed|declined)\s+(?:an?|the|my)\s+(?:[\w-]+\s+){0,2}?(?:offer|role|job|position(?!\s+(?:paper|statement)))\b${NOT_JOB_OFFER}`,
          String.raw`open\s+to\s+(?:${JOB_QUAL}\s+){0,3}(?:roles?|positions?|jobs?|opportunities|offers|work\b)`,
          String.raw`(?:job\s+|career\s+)?status\s*[:：]\s*(?:open to|seeking|looking for|actively|on the (?:job )?market)\b`,
          String.raw`interviewed\s+(?:at|with|for)\b(?!\s+(?:\d+|two|three|four|five|six|several|local|many|teachers|parents|students|families)\b)(?!\s+${RESEARCH_SITE})`,
        ]),
        String.raw`\bI(?:'m| am)\s+(?:also\s+|currently\s+|always\s+)?open\s+to\s+(?:${JOB_QUAL}\s+){0,3}(?:roles?|positions?|jobs?|opportunities|offers)\b(?!\s+(?:for|to|in)\s+(?:collaborat|work with|partner|research))`,
        String.raw`#OpenToWork\b`,
        String.raw`\bmy\s+(?:job|final[- ]round|on-?site|on-?campus)\s+interviews?\b`,
        String.raw`\b(?:my|an?)\s+(?:on-?site|on-?campus|campus|phone|first[- ]round|second[- ]round|final[- ]round|faculty|job|zoom|virtual)\s+(?:interview|visit)s?\s+(?:at|with|for)\s+(?:the\s+)?(?!(?:Dr|Prof|Mr|Ms|Mrs)\.?\s)(?!(?-i:Teacher|Student|Participant|Parent|Principal|Child|Caregiver|Family|Families|P\d))(?-i:[A-Z])`,
        String.raw`\binterview(?:s|ed|ing)?\s+(?:with|at)\s+(?-i:${EMPLOYERS})\b${EMPLOYER_STUDY_AFTER}`,
        String.raw`\bI(?:'m| am|'ve been| have been)\s+(?:currently\s+|also\s+)?interviewing\s+(?:with|at)\s+(?:(?:two|three|four|five|several|a few|many|multiple|some|\d+)\s+)?(?:[\w-]+\s+){0,2}?(?:compan(?:y|ies)|firms?|startups?|labs?|universit(?:y|ies))\b(?!\s+(?:about|on|to understand|for (?:my|our|a|the) (?:study|project|research))\b)`,
        String.raw`(?:\bI(?:'m| am| will be|'ll be)\s+|${LABEL_START})(?:available|free)\s+for\s+(?:job\s+|on-?site\s+|phone\s+)?interviews\b(?=\s*(?:[.,;!]|$)|\s+(?:in|from|starting|after|until|through|on|this|next|during|(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)days?|weekdays|mornings|afternoons|evenings)\b)`,
        // Interviews and visits of one's own: "I have a campus visit next month", "a phone screen
        // with Example Labs", "an onsite interview with a big tech lab", "I've had two on-site
        // interviews", "waiting to hear back from three search committees". Not "a campus visit
        // from a fourth-grade class", "My phone screen with the tutor app is shown in Figure 2" or
        // "waiting to hear back from the IRB".
        String.raw`\bI(?:'ve| have| had)\s+(?:a|an|my|two|three|\d+)\s+(?:campus|on-?campus)\s+visits?\b(?!\s+(?:from|with|for)\b)`,
        String.raw`\bI(?:'ve| have)\s+had\s+(?:\w+\s+)?(?:on-?site|campus|final[- ]round|job)\s+interviews?\b`,
        String.raw`\b(?:my|an?)\s+(?:phone|recruiter|technical|HR)\s+screens?\s+(?:with|at|for)\s+(?-i:[A-Z])`,
        String.raw`\b(?:hear|heard|hearing)\s+back\s+from\s+(?:\w+\s+){0,2}?(?:search|hiring)\s+committees?\b`,
        String.raw`\b(?:an?|my)\s+(?:on-?site|final[- ]round|campus|job)\s+interviews?\s+(?:at|with)\s+(?:a|an)\s+(?:[\w-]+\s+){0,3}?(?:compan(?:y|ies)|startups?|firms?|labs?)\b`,
        String.raw`\b(?:an?|my|two|three|\d+)\s+(?:on-?sites?|fly-?outs?)\s+(?:at|with)\s+(?!the\b)(?-i:[A-Z])`,
        String.raw`\b(?:campus|faculty|academic|job)\s+fly-?outs?\b|\bI\s+had\s+(?:\w+\s+)?fly-?outs?\b`,
        String.raw`(?:\bI(?:'m| am)\s+(?:currently\s+|actively\s+)?|${LABEL_START}(?:currently|actively)\s+)interviewing\s+for\s+(?:[\w-]+\s+){0,3}(?:roles?|positions?|jobs?|internships?)\b`,
        String.raw`\bhiring committee\b|\bfaculty search committee\b`,
        String.raw`\bmy\s+(?:on-?site|fly-?out|campus visit)\s+(?:at|with)\b|(?<!\bwhat\s+an?\s)\bcampus\s+visits?\b(?=[^.\n]{0,60}\b(?:professor|faculty|tenure)\b)(?![^.\n]{0,60}\b(?:usually|typically|generally)\b)`,
        String.raw`\b(?:refer|recommend)\s+me\s+(?:for|to)\s+(?:the|a|an|your)\s+(?:[\w-]+\s+){0,3}(?:opening|role|position|job|req)\b`,
        String.raw`\b(?:my|gave\s+(?:a|my)|give\s+(?:a|my)|giving\s+(?:a|my)|prepar(?:e|ed|ing)\s+(?:a|my))\s+job\s+talk\b`,
      ],
      'gim',
    ),
  },
  {
    // Case-sensitive: "I interviewed at Google", not "we interviewed at three schools" or "I
    // interviewed at Gainesville High School / for Study 2 / with Zoom".
    category: JOB_SEARCH,
    pattern: new RegExp(
      String.raw`\bI(?:'ve| have| had)?\s+(?:also\s+|recently\s+|just\s+)?interview(?:ed|ing)\s+(?:with|at|for)\s+(?:the\s+|a\s+|an\s+)?(?!${RESEARCH_SITE})[A-Z]`,
      'g',
    ),
  },
  {
    // Chinese: job-search words after 我 in the same clause ("我正在找工作", "我在找教职"), narrative
    // forms that describe one's own search, with 我 in the clause or an elided subject ("我投了 50 份
    // 简历", "拿到了 offer", "我刚接了 UW 的 AP offer", "我在准备 job talk", "我被 Google 拒了"), and the
    // words standing alone as a title or tag ("求职", "秋招", "秋招总结"). Not the topic in general ("很多
    // 学生毕业后找工作很难", "春招和秋招的区别", "很多同学拿到了 offer 以后", "评论区好多求内推的", "二面挂了
    // 的同学", "我身边拿到 offer 的同学", "我们在教室三面墙上"), and not 要求职业, 找工作流, 查找工作表, 开春
    // 招生, 中秋招待, 学校招生, 最终面临, 充电面板, "去 Zoom 面试的时候", "我的论文被 CHI 拒了".
    category: JOB_SEARCH,
    pattern: rx(
      [
        zhAfterI(
          [
            String.raw`(?<![要追寻需请力])求职(?![业称场])`,
            String.raw`(?<!查)找工作(?![流室表簿台区坊量])`,
            String.raw`(?<!开)春招(?!生)`,
            String.raw`(?<!中)秋招(?!待)`,
            String.raw`投(?:了)?${ZH_CLAUSE}{0,8}?简历`,
            String.raw`找(?:\s*faculty)?\s*(?:教职(?![工员])|博后|博士后|postdoc|职位|实习)`,
            String.raw`申(?:请)?(?:了)?${ZH_CLAUSE}{0,8}?(?:教职(?![工员])|职位)`,
            String.raw`(?:on-?site|onsite)\s*面试`,
            String.raw`(?:准备|打算|想|要|考虑|在考虑)跳槽`,
            String.raw`(?:on-?site|onsite|fly-?out)(?!\s*(?:会议|workshop|工作坊|study|研究|实验|部署|测试|活动|参会|访谈|观察|教学))`,
            String.raw`(?:在|正在)?投${ZH_CLAUSE}{0,16}?(?:岗位|职位|教职|postdoc|博后|faculty)`,
            String.raw`(?:和|跟)\s*(?:HR|hr|公司|对方)\s*谈(?:薪|钱|package|offer)|谈薪`,
            String.raw`找到工作(?![流室表簿台区坊量])`,
            String.raw`campus visit`,
            String.raw`(?:上|在|进入)\s*(?:the\s+)?(?:job\s+)?market`,
            String.raw`offer`,
            String.raw`[二三]面(?![墙体环镜])`,
            String.raw`终面`,
            String.raw`(?<!充)电面(?!板)`,
            ...ZH_JOB_NARRATIVE,
            String.raw`(?:准备|做|讲|给|彩排|练)(?:完|了)?\s*job\s*talk`,
            String.raw`(?:面试(?:挂了|挂在|被拒|没过|通过了)|正在面试(?!官)|在面\s*(?:[A-Z]|${ZH_EMPLOYERS}))`,
            String.raw`(?:教职|faculty|postdoc|博后|求职)\s*申请`,
            String.raw`海投`,
            String.raw`(?:在|开始|正在|也在)看(?:${ZH_CLAUSE}{0,6}?的)?(?:工作|工业界|学术界|业界|教职|大厂)?(?:机会|岗位|职位|坑)(?!成本|公平|均等)`,
          ],
          [String.raw`的\s*job\s*talk`, String.raw`${ZH_GAP_CHAR}{0,28}?open\s+to\s+work`],
        ),
        String.raw`${ZH_ELIDED_I}(?:${ZH_JOB_NARRATIVE.join('|')})`,
        String.raw`offer\s*(?:被\s*)?(?:rescind|撤回|撤销)`,
        String.raw`(?:帮我内推|内推一下我)(?!${ZH_CLAUSE}{0,8}?(?:项目|仓库|star|文章|帖子))`,
        String.raw`(?:去|到)\s*[A-Z][\w&.]*(?:\s+[A-Z][\w&.]*){0,3}\s*(?:on-?site|onsite|fly-?out|campus visit)`,
        String.raw`${ZH_ALONE_BEFORE}(?:我的)?(?:求职|找工作|秋招|春招|校招|教职求职|找教职)(?:经验|经历|总结|复盘|日记|记录|心得|时间线)(?:分享)?(?:\s*\([^)\n]{1,6}\))?${ZH_ALONE_AFTER}`,
        String.raw`${ZH_ALONE_BEFORE}(?:求职|找工作|秋招|春招|校招|社招|投简历|找实习|电面|终面|HR\s*面|面试挂了|简历被(?:刷|挂)|教职面试|(?:今年|明年)?申教职|拿到(?:了)?\s*教职|拿到\s*${ZH_CLAUSE}{0,12}?(?:return\s+)?offer|准备跳槽)${ZH_ALONE_AFTER}`,
      ],
      'gm',
    ),
    accept: zhOwnStory,
  },
];

// ------------------------------------------------ location and availability

const AVAIL_WHEN = String.raw`(?:${MONTH_OR_SEASON}|\d{4}|graduation|my (?:defense|graduation|Ph\.?D\.?))`;
/**
 * After "stay in" or "jobs in": a field, not a place ("stay in HCI", "roles in Learning Sciences").
 * The words spell out both cases although the rules are case-insensitive: Node 24's optimized
 * regexp code sometimes missed "Computing" for "computing" here after tier-up.
 */
const NOT_A_FIELD = String.raw`(?!(?:HCI|CS|AI|ML|NLP|Academia|Learning|Computer|touch)\b)(?!(?:[\w-]+\s+){0,3}(?:[Rr]esearch|[Ss]ciences?|[Ee]ducation|[Ff]ield|[Aa]cademia|[Ii]ndustry|[Cc]omputing|[Dd]esign|[Ee]ngineering)\b)`;
/** After "live in": a tool one works in, not a place ("I live in Obsidian"). */
const NOT_A_TOOL = String.raw`(?!(?:Astro|Obsidian|Notion|Linux|Python|Figma|Jupyter|Zotero|VS|Emacs|Vim|Excel|React|Unity|Slack|Overleaf|LaTeX|Markdown|GitHub|Docker|Terminal)\b)`;
const NOT_RELOCATE_OBJECT = String.raw`(?!\s+(?:the|a|an|it|this|that|these|those|my|our|its|his|her|their)\b)`;
/** Tools and sites one moves a blog or a workflow to, not places ("我准备搬到 Linux 上用"). */
const ZH_NOT_PLACE = String.raw`(?!\s*(?:新的?|实验室|办公室|服务器|大楼|楼|线上|云|GitHub|GitLab|Gitee|Linux|Windows|Mac|macOS|Ubuntu|Obsidian|Notion|Astro|Hugo|Jekyll|Hexo|WordPress|Vercel|Netlify|Cloudflare|Docker|VS ?Code|Vim|Emacs|Zotero|Logseq|飞书|语雀|知乎|B站|公众号|小红书)|\s*[A-Za-z][\w .+-]*?\s*(?:上|里|平台))`;

const AVAILABILITY_RULES: TermRule[] = [
  {
    // When or where one can work: "I'm available from January 2027", "I can start in January",
    // "I can't relocate", "I need to stay in Florida", "two-body problem", CV labels ("Start date:
    // June 2027", "<li>Availability: Summer 2027", "Relocation: Yes", "Location preference: Bay
    // Area") and CV fragments at the start of a line ("Available immediately", "Available to start
    // May 2027", "Can start immediately", "Open to relocation", "Remote only"). Not "The robot is
    // able to move", "I would relocate the battery", "I'll be available after the talk", "Slides
    // (available from December 2026)", "Data availability:", "Study start date: March 2024", "I'll
    // start from my first teaching job", "I'm ready to start on the next chapter", "I plan to stay
    // in AI education research", "<h2>Moving to Astro</h2>" or "Available to start the demo, click
    // the button".
    category: AVAILABILITY,
    pattern: rx(
      [
        String.raw`\b(?:I am|I'm|I will be|I'll be|I'd be|I would be|I become|I'll become|I will become|am)\s+(?:\w+\s+)?available\s+(?:to (?:start|join|begin)\b|for (?:full[- ]time|part[- ]time|employment|hire|positions?|roles?|a (?:position|role|job))|(?:starting|from|beginning|as of|after)\s+(?:in |on )?${AVAIL_WHEN}|immediately|in ${AVAIL_WHEN}(?!\s+(?:\d{4}\s+)?(?:for|at|to)\s+(?!full|part|employ|positions?|roles?|work|hire)))`,
        String.raw`\bI(?:\s+(?:can|could|will|would|plan to|intend to|hope to|want to|am (?:able|willing|happy|open|ready) to|can(?:no|')t|can not|could(?:n't| not)|will not|won't|would(?:n't| not)|am (?:not |un)(?:able|willing) to)|'d|'ll|'m (?:not |un)?(?:able|willing|happy|open|ready) to)\s+relocate\b${NOT_RELOCATE_OBJECT}`,
        String.raw`\b(?:I am|I'm|I will be|I'll be|I'd be|I would be|I was)\s+(?:\w+\s+)?relocating\b${NOT_RELOCATE_OBJECT}`,
        atLabel([
          String.raw`relocating\s+to\s+(?-i:[A-Z])`,
          String.raw`moving\s+to\s+(?-i:[A-Z][a-z]+)(?:,\s*(?-i:[A-Z]{2})\b|\s+(?:in|this|next)\s+(?:${MONTH_OR_SEASON}|\d{4}|year\b|month\b))`,
          String.raw`(?:willing|open|happy|able|ready)\s+to\s+relocate\b`,
          String.raw`(?:available\s+to\s+(?:start|begin|join)|can\s+start|could\s+start)\s*[:：]?\s*(?:in\s+|on\s+|from\s+|as of\s+)?(?:${MONTH_OR_SEASON}|\d{4}|immediately|right away|ASAP)`,
          String.raw`available\s+for\s+(?:(?:${JOB_QUAL})\s+){0,2}(?:internships?|${JOB_NOUN})\b`,
          String.raw`open\s+to\s+remote(?:\s+(?:work|roles?|positions?|jobs?))?\b`,
          String.raw`remote[- ]only\b(?=\s*[,.;)]|\s*$)`,
          String.raw`(?:(?:job\s+|work\s+)?location\s+preferences?|preferred\s+(?:work\s+|job\s+)locations?|preferred\s+locations?(?=\s*[:：]\s*(?:remote|anywhere|open|flexible|(?-i:[A-Z])))|desired\s+locations?|geographic\s+preferences?)\s*[:：]`,
          String.raw`(?:relocation|willing to relocate)\s*(?:[:：]|[—–]\s)`,
          String.raw`(?:(?:expected|earliest|possible|preferred|desired)\s+start(?:\s+date)?|start\s+date)\s*(?:${LABEL_COLON}|[—–]\s)\s*(?:\|\s*)?(?:${MONTH_OR_SEASON}|\d|immediately|ASAP|negotiable|flexible)`,
          String.raw`(?:availability|available)\s*(?:${LABEL_COLON}|[—–]\s)\s*(?:\|\s*)?(?:available\s+)?(?:immediate(?:ly)?|now|from|starting|beginning|after|as of|${MONTH_OR_SEASON}|\d{4}|full[- ]time|part[- ]time)\b`,
          String.raw`status\s*[:：]\s*available\s+(?:immediately|now|from|starting|beginning|after|as of|in)\b`,
          String.raw`notice period\s*[:：]\s*\d`,
          String.raw`available\s+(?:immediately|(?:from|starting|beginning)(?:\s+in|\s+on)?\s+(?:${MONTH_OR_SEASON}|\d{4})|${MONTH_OR_SEASON}\s+\d{4}|for\s+(?:full[- ]time|part[- ]time|employment|hire|positions?|roles?|work)\b)`,
        ]),
        String.raw`\bopen to relocation\b`,
        String.raw`\bI(?:\s+(?:can|could|will|would|am able to|plan to)|'d be able to|'ll be able to|'ll|'d)\s+(?:\w+\s+)?start\s+(?:(?:in|on|from|by|after|as early as)\s+(?:${MONTH_OR_SEASON}|\d{4}|early|late|mid|my\s+(?:defense|graduation|Ph\.?D)|graduation|the defense)|immediately|right away|right after)`,
        String.raw`(?:\bI(?:'m| am)\s+|${LABEL_START})(?:free|ready)\s+to\s+start\s+(?:(?:in|on|from|after)\s+(?:${MONTH_OR_SEASON}|\d{4}|graduation|my\s+(?:defense|graduation))|immediately|right\s+(?:away|after))`,
        String.raw`\bI(?:'m| am| will be|'ll be)\s+(?:available\s+to\s+(?:start|begin|join)|can\s+start|could\s+start)\s*[:：]?\s*(?:in\s+|on\s+|from\s+|as of\s+)?(?:${MONTH_OR_SEASON}|\d{4}|immediately|right away|ASAP)`,
        String.raw`\bI(?:'m| am| will be|'ll be)\s+available\s+for\s+(?:(?:${JOB_QUAL})\s+){0,2}(?:internships?|${JOB_NOUN})\b`,
        String.raw`\bI(?:\s+(?:(?:need|have|want|prefer|plan|hope|would like|would prefer)\s+to|must|should|will)|'d (?:like|prefer) to|'ll)\s+(?:stay|remain|live|be based|be located)\s+(?:in|near|close to)\s+(?:the\s+)?${NOT_A_FIELD}(?-i:[A-Z])`,
        String.raw`\bI(?:'m| am)\s+(?:\w+\s+)?geographically\s+(?:flexible|constrained|limited|restricted|mobile)\b`,
        String.raw`\btwo[- ]body problem\b`,
        String.raw`\bI(?:'m| am| will be|'ll be)\s+(?:\w+\s+)?moving\s+to\s+(?!(?:Astro|Obsidian|Notion|Linux|Hugo|Jekyll|Rust|Python|Go|React|Vue|Svelte|Next|Vercel|Netlify|Cloudflare|GitHub|GitLab|Zotero|Logseq|Mastodon|Bluesky|Substack|Ghost|WordPress)\b)(?-i:[A-Z][a-z]+)(?:\s+(?-i:[A-Z][a-z]+))?\s+(?:in|this|next|after|by)\s+(?:${MONTH_OR_SEASON}|\d{4}|year\b|month\b|week\b)`,
        String.raw`\bI\s+can\s+only\s+work\s+(?:\d+\s+hours|remotely|part[- ]time)\b|\bI(?:'m| am| will be|'ll be)\s+out\s+of\s+the\s+country\b`,
        String.raw`\bI(?:'m| am)\s+(?:only\s+)?open\s+to\s+remote\b|\bI can only work remotely\b|\bremote[- ]only\s+(?:roles?|positions?|jobs?)\b`,
        // Where one will work or lives: "I'm only considering jobs on the East Coast", "He prefers
        // roles on the East Coast", "I'm staying in Florida after graduation", "I'm based in
        // Gainesville", "I live in Gainesville". Not "I prefer roles in Learning Sciences labs", "I'm
        // based in the ELX Lab", "I live in Python notebooks", "I live in Obsidian and Zotero".
        String.raw`\bI(?:'m|'d| am| can| will| would)?\s+(?:only\s+)?(?:considering|consider|looking at|look at|take|taking|accept|accepting|prefer|preferring|targeting)\s+(?:[\w-]+\s+){0,2}?(?:jobs?|roles?|positions?|offers?)\s+(?:on|in|near|around|within)\s+(?:the\s+)?${NOT_A_FIELD}(?-i:[A-Z])`,
        String.raw`\bI(?:'m| am)\s+(?:currently\s+|now\s+|still\s+)?(?:based|located|living|staying|back)\s+in\s+(?!the\b)${NOT_A_TOOL}${NOT_A_FIELD}(?!(?:[\w-]+\s+){0,3}(?:lab|Lab)\b)(?-i:[A-Z][a-z]+)`,
        String.raw`\bI\s+(?:currently\s+|now\s+|still\s+)?(?:live|reside)\s+(?:in|near)\s+(?!the\b)${NOT_A_TOOL}(?-i:[A-Z][a-z]+)`,
        String.raw`\bI(?:'d)?\s+(?:prefer|want|need|am looking for|'m looking for)\s+(?:a\s+)?(?:fully\s+)?(?:remote|hybrid|on-?site)(?:\s+or\s+(?:remote|hybrid|on-?site))?\s+(?:roles?|positions?|jobs?|work)\b`,
        String.raw`\bmy\s+(?:(?:earliest|expected|preferred|possible)\s+)?start date\b|\bmy notice period\b`,
        String.raw`${OWNER_POSSESSIVE}(?:availability|start date|relocation)\b`,
      ],
      'gim',
    ),
  },
  {
    // Chinese: start dates and staying put, after 我 in the same clause ("我明年秋天入职", "我不能离开
    // 美国", "我想留在美国工作", "我毕业后准备回国", "我会搬到西雅图", "我只考虑远程"), "随时可以入职", and
    // labels ("入职时间：2027年1月", "期望工作城市：西雅图"). Not "入职时间：一般在七月", "新员工入职培训",
    // "数据不能离开美国", "我会搬到新的实验室", "我准备搬到 Linux 上用", "我带的学生明年入职字节", "我想
    // 留在学术界", "我打算回国看看", "我暂时不能回答这个问题", "我只考虑远程参会", "地点：线上 Zoom".
    category: AVAILABILITY,
    pattern: rx(
      [
        zhAfterI(
          [
            String.raw`(?:明年|今年|下个月|下半年|年初|年底|毕业后?|[\d一二两三四五六七八九十]{1,3}\s*月|20\d{2}\s*年)${ZH_SELF_GAP(8)}(?:(?:可以|就|会|将|要|能)?\s*(?:入职|到岗|开始工作|上岗|上班|开始全职|onboard)|就?可以工作)`,
            String.raw`(?:不能|无法|没法|不可以|暂时不能|不想|暂时不想|不考虑|不打算)(?:离开|出)(?:美国|佛州|佛罗里达|境|国)`,
            String.raw`(?:不能|无法|没法|不可以|不敢)(?:回国|回美国|回中国|入境)`,
            String.raw`(?:愿意|可以|能|打算|准备|会|要|计划|决定|想|下个月|明年|今年|年底|毕业后?)(?:(?!把|将)${ZH_CLAUSE}){0,6}?(?:搬到|搬去)${ZH_NOT_PLACE}`,
            String.raw`(?:去|到)${ZH_CLAUSE}{0,12}?(?:当|做|任)\s*(?:\bAP\b|助理教授|博后|postdoc|faculty)(?!\s*的)`,
            String.raw`(?:需要|希望|想|得|要|必须|只能|打算|准备|会)(?:继续)?(?:留在|待在|呆在)\s*(?:美国|国内|中国|北美|佛州|佛罗里达|东海岸|西海岸|湾区|盖村|盖恩斯维尔|[A-Z][a-z]+|[一-龥]{1,4}(?:州|市|城|村|岛))`,
            String.raw`(?:只能|只考虑|只看|只投|只找|只接受)${ZH_CLAUSE}{0,10}?(?:附近|周边|本地|的(?:工作|职位|岗位)|远程(?!参会|会议|开会|答辩|上课|教学))`,
            String.raw`(?:准备|打算|决定|计划|会|要|想|倾向于|不考虑|不打算)${ZH_CLAUSE}{0,4}?回国(?!看看|过年|探亲|玩|旅游|开会|参加|参会|讲座|做报告)`,
            String.raw`(?:能|可以)?\s*(?:入职|到岗|onboard|上班)\s*的?(?:最早)?(?:时间|日期)`,
            String.raw`(?:20\d{2}\s*年|明年|今年)${ZH_CLAUSE}{0,6}?(?:之后|以后)(?:都)?(?:有空|有时间)`,
            String.raw`(?:明年|今年|下学期|20\d{2}\s*年)${ZH_CLAUSE}{0,8}?(?:去|在|到)${ZH_CLAUSE}{0,12}?(?:当|做|任)\s*(?:\bAP\b|助理教授|教授|博后|postdoc|faculty)`,
            String.raw`在(?:国内|美国|家)远程(?:办公|工作)`,
          ],
          [
            String.raw`(?:已经)?入职了`,
            String.raw`得待在(?:美国|佛州|佛罗里达|国内|盖恩斯维尔|Gainesville)`,
            String.raw`的?\s*notice\s*period`,
          ],
        ),
        String.raw`${ZH_ALONE_BEFORE}(?:最早)?(?:可)?(?:入职|到岗|上岗)(?:时间|日期)\s*:\s*(?:20\d{2}|\d{1,2}\s*月|明年|今年|随时|立即|马上|下个?月|年初|年底|毕业)`,
        String.raw`(?:随时|立即|马上)(?:可以|能)?(?:入职|到岗|上岗)`,
        String.raw`(?:(?<![\d一二两三四五六七八九十])[\d一二两三四五六七八九十]{1,3}\s*月|明年|今年)${ZH_CLAUSE}{0,4}?(?:可以|就可以|能)\s*(?:入职|到岗|开始工作|上岗|上班|开始全职|全职(?=\s*(?:了|工作|上班|入职|$|[,。!?;\n]))|onboard)`,
        String.raw`回不去(?:美国|国内|中国)`,
        String.raw`(?:才能|才可以)离开(?:美国|佛州|佛罗里达)`,
        String.raw`(?:接受|可以|不能|没法|无法|愿意|不愿意|不接受)\s*(?:relocate|remote)\b(?!\s*(?:这个|那个|文件|the|it|this))`,
        String.raw`${ZH_ALONE_BEFORE}(?:期望|意向)(?:工作)?(?:地点|城市)\s*:`,
        String.raw`${ZH_ALONE_BEFORE}工作(?:地点|城市)\s*:\s*(?:只|仅|限|希望|期望|倾向|优先)`,
      ],
      'gm',
    ),
    accept: zhOwnClause,
  },
];

// ------------------------------------------------ participant data

/** An opening quote, also escaped inside a JSON string (\"…). */
const QUOTE_OPEN = String.raw`\\?["“‘'«「『]`;
const QUOTE_CLOSE = String.raw`["”’'»」』]`;
const SAID = String.raw`(?:said|says|noted|explained|described|recalled|reported|shared|mentioned|stated|told\s+(?:us|me|him|her|them)|commented|added|wrote|remarked|put it|emphasi[sz]ed|admitted|complained)`;
const PAST_SAID = String.raw`(?:said|noted|explained|described|recalled|shared|admitted|complained|remarked|commented|told\s+(?:us|me|him|her)|put it)`;
const ZH_SAID = String.raw`(?:说|提到|表示|告诉我|回忆|解释|写道|的原话是)`;
const ZH_SAID_MORE = String.raw`(?:说|提到|表示|告诉我们?|回忆|解释|写道|原话(?:是)?|讲|强调|吐槽|抱怨|感叹|补充)`;
/**
 * A participant label "P7", not a figure or part label ("图 P2", "Phase P1"), an object key, or a
 * part of a video series ("B站这个合集很好：P1：“环境配置…”").
 */
const P_LABEL = String.raw`(?<!["']\s?,\s?|\{\s?)(?<!(?:图|视频|第|集|Figure|Fig\.|Part|Phase|Step|Table)\s?)(?<!(?:合集|分P|B站|b站|视频|课程|系列|播放列表)[^\n]{0,30})\bP\d{1,3}\b`;
const SPEAKER = String.raw`(?:[Pp]articipant|Teacher|Student|Parent|Child|Learner|Caregiver|Interviewee|Respondent)`;
const ZH_SPEAKER = String.raw`(?:老师|教师|学生|家长|妈妈|爸爸|校长|孩子|受访者|参与者|被试|访谈对象)`;

const PARTICIPANT_RULES: TermRule[] = [
  {
    // Quotations attributed to a participant: 'P7: "…"', 'P7 said, "…"', '"…" (P7)', 'P7 (F, 34):
    // "…"', 'P4 (F, 41) said, "…"', '"…" — P21', 'Participant 7: "…"', 'One participant told us,
    // "…"', '"…," said one student', 'P3 说：“…”', 'P3 跟我说："…"', '受访者P7说‘…’', '老师 T5：“…”',
    // 'P2：我当时完全不知道该怎么办。'; demographics of a labeled participant ('P9 (F, 27) dropped
    // out', 'P8, a 41-year-old nurse'); and participant IDs ("Participant ID: A12", "participant_id:
    // P017", "被试编号 023"). A bare 'P1：“入门”' with a short label is a video part, not a quotation.
    // Not "Participant ID was replaced with a random code", "P1 (Figure 3) shows the setup", "P1 到
    // P35 都完成了任务", "受访者普遍说", '"Hello," said the robot', 'One student wrote "Hello, World"',
    // "P5：「用 LoRA 微调你自己的模型」这一集讲得最清楚" or "比如学生 A 说：“我不会。”".
    category: PARTICIPANTS,
    proseOnly: true,
    pattern: rx(
      [
        String.raw`["”'»」]\s*\(\s*P\d{1,3}\b`,
        String.raw`\[P\d{1,3}\]\s*[:：]?\s*${QUOTE_OPEN}`,
        String.raw`${P_LABEL}\s*\([^)\n]{1,30}\)\s*(?:,?\s*(?:${SAID}(?:\s+that)?|(?:跟我|对我)?${ZH_SAID_MORE}(?:道|说)?))?\s*[:：—–,]?\s*${QUOTE_OPEN}`,
        String.raw`${P_LABEL}\s*(?:${SAID}(?:\s+that)?\s*[,:]?|\s*${ZH_SAID}\s*,?\s*:?)\s*${QUOTE_OPEN}`,
        String.raw`${P_LABEL}\s*[:：—–]\s*${QUOTE_OPEN}(?![^"”’'»」』\n]{1,60}${QUOTE_CLOSE}\s*(?:这一?集|这集|这一?P|这个视频|讲得))[^"”’'»」』\n]{5,}`,
        String.raw`${P_LABEL}\s*[:：]\s*I\b`,
        String.raw`${P_LABEL}\s*[:：]\s*我${ZH_CLAUSE}{4,}[。!?]`,
        String.raw`${P_LABEL}${ZH_CLAUSE}{0,12}?${ZH_SAID_MORE}(?:道|说)?\s*[,:]?\s*${QUOTE_OPEN}`,
        String.raw`\b(?:${SPEAKER}|Reviewer)[\s_-]+[A-Z]?\d{1,3}\s*(?:\([^)\n]{1,30}\)\s*)?,?\s*(?:${SAID}(?:\s+that)?\s*[,:]?|[:：])\s*${QUOTE_OPEN}`,
        String.raw`\b(?:Participant|Interviewee|Respondent)\s+\d{1,3}\s*[:：]`,
        String.raw`\b[Pp]articipant(?:[\s_-]?(?:ID|Id|id)|\s?#)\s*["']?\s*[:#=]?\s*["']?[A-Z]{0,3}-?\d+\b`,
        String.raw`${QUOTE_CLOSE}\s*[—–-]{1,2}\s*(?:${ZH_SPEAKER}\s*)?(?:P\d{1,3}\b|${SPEAKER}\s+[A-Z]?\d{1,3}\b)`,
        // A role with a code ("One teacher (T3) said, …"), a code before the quote ("Quote (P12,
        // interview 2): …"), "a quote from a participant: …", "One of my participants wrote: …".
        // Not "The tutor (T1) said, …", "Quote (Figure 4): …", "One of my favorite books said, …".
        String.raw`\b(?:participant|teacher|student|parent|child|learner|caregiver|interviewee|respondent|reviewer|mother|father|educator|principal)s?\b[^"\n()]{0,30}?\(\s*[A-Z]{1,2}-?\d{1,3}\s*\)\s*,?\s*(?:${SAID})(?:\s+that)?\s*[,:]?\s*${QUOTE_OPEN}`,
        String.raw`\(\s*P\d{1,3}\b[^)\n]{0,30}\)\s*[:：—–]\s*${QUOTE_OPEN}`,
        String.raw`\b(?:quote|quotation|excerpt)\s+from\s+(?:a|one|another|the|my|our)\s+(?:participant|teacher|student|parent|child|interviewee|respondent|reviewer)s?\b[^"\n]{0,20}?[:：,]?\s*${QUOTE_OPEN}`,
        String.raw`\b(?:[Oo]ne|[Aa]nother|[Ss]ome|[Tt]wo|[Ss]everal)\s+of\s+(?:my|our|his|the)\s+(?:participants|teachers|students|parents|children|kids|learners|interviewees|respondents|reviewers)(?:\s+(?:I|we|he)\s+(?:interviewed|worked with|observed|taught))?\s+(?:${PAST_SAID}|wrote)(?:\s+(?:me|him|us))?(?:\s+that)?\s*[,:]?\s*${QUOTE_OPEN}[^"”’\n]{12,}`,
        String.raw`\b(?:[Oo]ne|[Aa]nother|[Tt]he\s+(?:same|first|second|third|last|other))\s+(?:(?:\d{1,2}-year-old|young|older|novice|veteran|middle[- ]school|high[- ]school|elementary)\s+)?(?:participant|teacher|student|parent|child|learner|interviewee|respondent|caregiver|educator|mother|father)\s+(?:${PAST_SAID})(?:\s+that)?\s*[,:]?\s*${QUOTE_OPEN}[^"”’\n]{12,}`,
        String.raw`"[^"\n]{10,}"\s*,?\s*(?:${PAST_SAID})\s+(?:one|another|a|the\s+same)\s+(?:participant|teacher|student|parent|child|learner|interviewee|respondent)\b`,
        String.raw`${QUOTE_CLOSE}\s*,?\s*(?:${SAID})\s+(?:participant\s+)?P\d{1,3}\b`,
        String.raw`(?:${P_LABEL}|\b(?:[Pp]articipant|Teacher|Student|Parent|Child|Learner)\s+[A-Z]?\d{1,3})\s*\((?=[^)\n]*(?:\b(?:F|M|female|male|woman|man|girl|boy|nonbinary|non-binary|mother|father)\b|\bage[sd]?\s*\d|\b\d{1,2}\s*(?:y\.?o\.?|years?(?:\s+old)?)\b|,\s*\d{2}\s*[,)]))[^)\n]{1,60}\)`,
        String.raw`(?:${P_LABEL}|\b(?:[Pp]articipant|Teacher|Student|Parent|Child|Learner)\s+[A-Z]?\d{1,3})\s*,\s*an?\s+\d{1,2}-year-old\b`,
        String.raw`\|\s*P\d{1,3}\s*\|(?:[^|\n]*\|){0,4}\s*${QUOTE_OPEN}[^"”\n]{10,}`,
        String.raw`(?:受访者|参与者|被试|访谈对象)\s*[A-Z]?\d{0,3}\s*(?:\([^)\n]{1,24}\))?\s*(?:跟我|对我)?(?:说|提到|表示|告诉我|回忆|解释|写道|吐槽|抱怨|强调)(?:道)?\s*[,:]?\s*${QUOTE_OPEN}`,
        String.raw`(?:被试|参与者|受访者)(?:编号|ID|号)\s*:?\s*[A-Z]?\d{1,4}(?!\s*(?:到|至|-|~))`,
        String.raw`(?:参与者|被试|受访者)\s*#\s*\d+(?!\s*(?:到|至|-|~)\s*#?\d)`,
        String.raw`${ZH_SPEAKER}\s*\(?\s*(?:第\s*)?[A-Z]{0,2}\d{1,3}\s*\)?\s*号?${ZH_CLAUSE}{0,8}?${ZH_SAID_MORE}(?:道|说)?\s*[,:]?\s*${QUOTE_OPEN}`,
        String.raw`${ZH_SPEAKER}\s*[A-Z]{0,2}\d{1,3}\s*号?\s*[:：]\s*${QUOTE_OPEN}`,
        String.raw`(?:受访者|参与者|被试|访谈对象)\s*[A-Z]\s*[:：]\s*${QUOTE_OPEN}`,
        String.raw`\b[TSMF]\d{1,3}\s*(?:老师|同学|家长|妈妈|爸爸)${ZH_CLAUSE}{0,6}?(?:说|提到|表示|告诉我们?|回忆|写道)(?:道)?\s*[,:]?\s*${QUOTE_OPEN}`,
        String.raw`\(\s*[A-Z]{1,2}\d{1,3}\s*\)\s*(?:跟我|对我)?(?:说|提到|表示|告诉我们?|回忆|写道)(?:道)?\s*[,:]?\s*${QUOTE_OPEN}`,
        String.raw`(?:访谈|采访|焦点小组|座谈会?|问卷|开放题)(?:中|里|时|的时候|最后|过?的)\s*,?\s*${ZH_CLAUSE}{0,6}?(?<![跟对和给向])(?:家长|老师|学生|孩子|妈妈|爸爸|校长|受访者|参与者|一位|有位|有个)${ZH_CLAUSE}{0,8}?(?:说|提到|表示|告诉我们?|回忆|写道|原话是)(?:道|得${ZH_CLAUSE}{0,6})?\s*[,:]?\s*${QUOTE_OPEN}`,
        String.raw`(?:家长|老师|学生|孩子|妈妈|爸爸|校长)${ZH_CLAUSE}{0,4}?(?:在)?(?:访谈|采访|焦点小组|座谈会?|问卷|开放题|工作坊)(?:中|里|时|的时候|最后)${ZH_CLAUSE}{0,6}?(?:说|提到|表示|告诉我们?|回忆|写道|原话是)(?:道)?\s*[,:]?\s*${QUOTE_OPEN}`,
        String.raw`(?:有个|有位|一个|一位)${ZH_SPEAKER}${ZH_CLAUSE}{0,6}?原话是?\s*[,:]?\s*${QUOTE_OPEN}`,
        String.raw`(?:受访(?:的|者)|参与(?:研究|实验|项目|访谈)?的)(?:(?!普遍|都|大多|大部分|多数|很多|不少|们|一致)${ZH_CLAUSE}){0,8}?(?:说|提到|表示|告诉我们?|回忆|写道|原话是)(?:道)?\s*[,:]?\s*${QUOTE_OPEN}`,
      ],
      'g',
    ),
  },
];

// ------------------------------------------------ citation counts

const COUNT_LEAD_OUT = String.raw`(?<![\d,.])(?<!\b(?:up to|at most|max(?:imum)?|top|first|last|the|produced|generated|checked|verified|returned|lists?|includes?|contains?|added|removed|of)\s)`;
/** After 我 before a citation count: not someone else's paper ("我查了下这篇的引用量"). */
const ZH_CITE_GAP = (n: number) =>
  String.raw`(?:(?!查|搜|翻|看|别人|他|她|们|参考文献|文中|reference|学生|同学|(?<!我的?)这篇|该论文)${ZH_GAP_CHAR}){0,${n}}?`;
const CITATION_RULES: TermRule[] = [
  {
    // Exact citation counts and indices: "cited by 120", "has received 45 citations", "cited 87
    // times", "Citation count: 87", "| Citations | 412 |", "h-index: 4", "my h-index", "我的论文被引用了
    // 52 次", "我的引用刚过 100", "我一作的论文目前有 40 多个引用", "h指数 4". Not "up to 3 citations",
    // "312 citations the model produced", "Citations: 1 to 3 links", "cited by 2 participants",
    // "h-index 这个指标有很多问题", general talk ("这篇论文被引用10万多次", "Hinton 的 h 指数是 150",
    // "这篇论文在 Google Scholar 上的引用超过 10 万次"), "我引用 3 篇文献", and not "h-index" inside an
    // identifier.
    category: CITATIONS,
    pattern: rx(
      [
        zhAfterI(
          [
            String.raw`(?:被引|引用量|引用数|引用次数|总引用|citations?|引用\s*(?=\d+\s*(?:次|多|个(?!文献)|$|[,。!?;\n])))${ZH_CLAUSE}{0,8}?(?:\d|[一二两三四五六七八九十百千]+\s*(?:次|个|多))`,
            String.raw`(?:引用(?:量|数|次数)?|citations?|被引)\s*(?:刚|才|只有|已经|终于|也)?\s*(?:过|破|超过|涨到|到了|达到|突破|过了)\s*(?:了\s*)?(?:\d|[一二两三四五六七八九十百千]+|三位数|四位数)`,
            String.raw`(?:引用(?:量|数|次数)?|citations?|被引)${ZH_CLAUSE}{0,8}?(?:到了|涨到|达到)\s*\d`,
            String.raw`(?:有|收到了?|拿到了?|攒了|涨到|积累了|才|只有|就)\s*(?:\d+|[一二两三四五六七八九十百千]+)\s*\+?\s*(?:多|余)?\s*(?:个|次)\s*(?:引用|citations?|被引)`,
            String.raw`\b(?:h|i10)\s*-?\s*指数\s*(?:是|为|有|:)?\s*\d`,
          ],
          [],
          ZH_CITE_GAP(16),
        ),
        String.raw`\bcited by\s*[:：]?\s*(?:over\s+|more than\s+|nearly\s+|about\s+|~)?\d[\d,]*(?![\d,]*\s+(?:participants?|reviewers?|students?|teachers?|people|respondents?|users?|experts?|interviewees?))`,
        String.raw`\bcited\s+(?:over\s+|more than\s+|nearly\s+|about\s+|~)?\d[\d,]*\+?\s+times\b`,
        String.raw`(?<![{,"'\w])\bcitations?(?:\s+count)?\s*${LABEL_COLON}\s*\d(?!\d*\s*(?:to|-|–)\s*\d|\d*\s+(?:per|links?|pages?)\b)`,
        String.raw`\btotal\s+citations\s*[:：]?\s*\d`,
        String.raw`\b(?:total\s+)?citations\s*(?:\|\s*|<\/t[dh]>\s*<t[dh][^>]*>\s*|[—–-]\s*)\d[\d,]*(?![\d,]*\s*(?:to|-|–)\s*\d|[\d,]*\s+(?:per|links?|pages?)\b)`,
        // "my h-index", not a pointer to Scholar ("My h-index is not listed here; see Google
        // Scholar", "This site does not list his h-index").
        String.raw`(?<!\b(?:not|never|doesn't|does\s+not|don't|do\s+not)\s+(?:list|show|include|give|publish|display)\s+)(?:\bmy\s+|我的\s*|${OWNER_POSSESSIVE})h[- ]?index\b(?![^.;\n]{0,60}\b(?:not|never|isn't|aren't)\s+(?:shown|listed|on|here|included|given|public)\b)(?![^.;\n]{0,60}\b(?:on|see|at|in)\s+(?:his\s+|my\s+)?Google Scholar\b)`,
        String.raw`(?<![#$\w.=-])h[- ]?index\b(?![-\w])\s*(?:[:：=|]|of|is|was|是|为|才|只有|有|就)?\s*\d`,
        String.raw`\bi10[- ]index\b`,
        String.raw`${COUNT_LEAD_OUT}\b(?:\d{1,3}(?:,\d{3})+|\d{2,})\+?\s+citations\b(?!\s+(?:the|were|are|was|generated|produced|per|across|in (?:the|each|all|our)|from the model))`,
        String.raw`(?:${ZH_ALONE_BEFORE})\b(?:h|i10)\s*-?\s*指数\s*(?:是|为|有|:)?\s*\d`,
        String.raw`(?<!(?:这篇|那篇|该论文|》)${ZH_CLAUSE}{0,12})(?:谷歌学术|Google\s*Scholar|Scholar)(?:(?!这篇|那篇|该论文|《)${ZH_CLAUSE}){0,10}?(?:引用|citations?)${ZH_CLAUSE}{0,6}?\d`,
        String.raw`(?<!(?:这篇|那篇|该论文|》)${ZH_CLAUSE}{0,12})(?:谷歌学术|Google\s*Scholar|Scholar)(?:(?!这篇|那篇|该论文|《)${ZH_CLAUSE}){0,10}?\d+\s*(?:多|余)?\s*(?:次|个)?\s*(?:引用|citations?)`,
        String.raw`${ZH_ALONE_BEFORE}(?:被引(?:用)?次数|总被引|引用次数|总引用)\s*:?\s*\d`,
        // Counts standing as their own clause: "被引 120 次", "引用数终于破百了", "读博五年攒了 400 个引用".
        // Not "被引 3 万次的经典论文", "这篇论文积累了 3000 个引用", "读博五年攒了 400 本书".
        String.raw`${ZH_ALONE_BEFORE}被引\s*\d+\s*次?${ZH_ALONE_AFTER}`,
        String.raw`${ZH_ALONE_BEFORE}(?:引用|被引|citations?)(?:数|量|次数)?\s*(?:终于|刚|已经|也)?\s*(?:破|过|超过|突破)(?:了)?\s*(?:\d|百|千|[一二两三四五六七八九十]+)`,
        String.raw`${ZH_ALONE_BEFORE}(?:(?!这篇|那篇|该论文|论文|文章|》)${ZH_CLAUSE}){0,8}?(?:攒了|积累了|收获了)\s*\d+\s*(?:多|余)?\s*(?:个|次)\s*(?:引用|citations?)`,
      ],
      'gim',
    ),
    accept: zhOwnClause,
  },
];

/**
 * Words that signal a facts.md §15 category, plus retired framing: phrases facts.md §5.1 retired,
 * kept here as a guard although facts.md no longer lists all of them.
 */
export const SECTION_15_TERMS: readonly TermRule[] = [
  ...GRADE_RULES,
  ...IMMIGRATION_RULES,
  ...HEALTH_RULES,
  ...COMPENSATION_RULES,
  ...JOB_SEARCH_RULES,
  ...AVAILABILITY_RULES,
  ...PARTICIPANT_RULES,
  ...CITATION_RULES,
  {
    category: 'retired framing',
    pattern: /\bdecision matrix\b|\b18% name-only\b|\bself-report missed 38%/gi,
  },
];

/**
 * Stricter family rule for fetched YouTube titles only (D54): any mention of a child, partner
 * or relative keeps a title off the site. Far too broad for page text or repository names
 * ("baby thermometer", "urban digital twins"). Chinese 一家/老大/家庭 count only as family
 * ("一家人", "老大第一天上学", "家庭日常"), not "一家AI教育初创公司", "老大难问题" or "家庭作业".
 */
const TITLE_FAMILY_NOUNS = `${KID_NOUNS}|family|in-laws|little ones?|partner|boys?|girls?|preschoolers?|eldest|youngest|oldest|siblings?|sisters?|brothers?|grand(?:ma|pa|mother|father|parents?|kids?|children)|nephews?|nieces?|little (?:guy|girl|boy|man|lady)`;
const TITLE_FAMILY = new RegExp(
  String.raw`\b(?:my|our|his|her|their)\s+(?:\w+\s+)?(?:${TITLE_FAMILY_NOUNS})\b|\b(?:sons?|daughters?|toddlers?|newborns?|infants?|twins|wife|husband|kids?|kiddos?|bab(?:y|ies)|child|children|preschoolers?|firstborn|grand(?:ma|pa|mother|father|parents?)|mom|mommy|mum|dad|daddy|famil(?:y|ies)|kindergarten|daycare|preschool|(?:big|little) (?:sister|brother))\b|\b\d+[\s-]?(?:yo|y\/o|yrs?|years?|mos?|months?)(?:[- ]olds?)?\b|\bage[sd]?\s*\d{1,2}\b|\blittle ones?\b|儿子|女儿|宝宝|宝贝|孩子|小孩|小朋友|儿童|亲子|老婆|老公|太太|媳妇|闺女|娃|老大(?!难)|老二|大宝|二宝|小宝|奶爸|宝妈|育儿|爸爸|妈妈|老爸|老妈|姐姐|弟弟|哥哥|妹妹|我家|我们家|全家|一家(?:人|子|三口|四口|五口|老小)|家庭(?!作业)`,
  'i',
);

export function findSection15Terms(input: string, options: { code?: boolean } = {}): Finding[] {
  const text = normalizeForScan(input);
  const view = ownerView(text);
  return collect(
    text,
    SECTION_15_TERMS.filter((rule) => !(options.code && rule.proseOnly)),
    view,
  );
}

/**
 * Family wording (D96, Jimmy, Dec 3, 2026): family content may reach the site when he sends it,
 * so these findings are warnings to review, not errors. They mark where a page speaks of his
 * family, so that nothing about it goes up without someone seeing it.
 */
export function findFamilyMentions(input: string, options: { code?: boolean } = {}): Finding[] {
  const text = normalizeForScan(input);
  return collect(
    text,
    FAMILY_RULES.filter((rule) => !(options.code && rule.proseOnly)),
    ownerView(text),
  );
}

/**
 * True when text passes every rule the build-output scan applies. Fetched repository names and
 * descriptions use this, so they can never fail a deploy.
 */
export function isPublishableText(text: string): boolean {
  return (
    findSection15Terms(text).length === 0 &&
    findPhones(text).length === 0 &&
    findEmails(text).length === 0 &&
    findAddresses(text).length === 0
  );
}

/** For fetched YouTube titles (D54): the page-text rules plus the strict family rule. */
export function isPublishableVideoTitle(text: string): boolean {
  // D96 left D54 as it was: family wording keeps a fetched title off the card.
  return (
    isPublishableText(text) &&
    findFamilyMentions(text).length === 0 &&
    !TITLE_FAMILY.test(normalizeForScan(text))
  );
}

// ---------------------------------------------------------------- image metadata

export interface ImageMetadataReport {
  hasExif: boolean;
  hasXmp: boolean;
  hasIptc: boolean;
  /** Any EXIF, XMP, IPTC, or a raw metadata profile stored in a PNG text chunk. */
  hasMetadata: boolean;
  hasLocation: boolean;
  details: string[];
}

/** Find the GPS IFD pointer (tag 0x8825) in a raw EXIF block as returned by sharp. */
export function exifHasGps(exif: Uint8Array): boolean {
  const bytes = Buffer.from(exif);
  let offset = bytes.indexOf('Exif\0\0', 0, 'latin1');
  offset = offset === -1 ? 0 : offset + 6;
  if (bytes.length < offset + 8) return false;
  const order = bytes.toString('latin1', offset, offset + 2);
  const little = order === 'II';
  if (!little && order !== 'MM') return false;
  const u16 = (at: number) => (little ? bytes.readUInt16LE(at) : bytes.readUInt16BE(at));
  const u32 = (at: number) => (little ? bytes.readUInt32LE(at) : bytes.readUInt32BE(at));
  const ifd0 = offset + u32(offset + 4);
  if (bytes.length < ifd0 + 2) return false;
  const count = u16(ifd0);
  for (let i = 0; i < count; i++) {
    const entry = ifd0 + 2 + i * 12;
    if (bytes.length < entry + 12) return false;
    if (u16(entry) === 0x8825) {
      const gpsIfd = offset + u32(entry + 8);
      // A GPS IFD with at least one entry carries location data.
      return bytes.length >= gpsIfd + 2 && u16(gpsIfd) > 0;
    }
  }
  return false;
}

/** IPTC location datasets: 2:90 city, 2:92 sublocation, 2:95 province/state, 2:101 country. */
export function iptcHasLocation(iptc: Uint8Array): boolean {
  for (let i = 0; i + 2 < iptc.length; i++) {
    if (iptc[i] === 0x1c && iptc[i + 1] === 0x02 && [90, 92, 95, 100, 101].includes(iptc[i + 2]!)) {
      return true;
    }
  }
  return false;
}

export function xmpHasLocation(xmp: Uint8Array): boolean {
  return /GPS(?:Latitude|Longitude|Altitude)|photoshop:City|Iptc4xmpCore:Location/i.test(
    Buffer.from(xmp).toString('utf8'),
  );
}

export function describeImageMetadata(meta: {
  exif?: Uint8Array;
  xmp?: Uint8Array;
  iptc?: Uint8Array;
  comments?: Array<{ keyword: string; text: string }>;
}): ImageMetadataReport {
  // ImageMagick and others store EXIF/XMP/IPTC in PNG text chunks ("Raw profile type exif").
  const rawProfiles = (meta.comments ?? []).filter((c) =>
    /raw profile type (?:exif|xmp|iptc|app1|8bim)|^XML:com\.adobe\.xmp$/i.test(c.keyword),
  );
  const report: ImageMetadataReport = {
    hasExif: Boolean(meta.exif?.length),
    hasXmp: Boolean(meta.xmp?.length),
    hasIptc: Boolean(meta.iptc?.length),
    hasMetadata: false,
    hasLocation: false,
    details: [],
  };
  if (report.hasExif) report.details.push('EXIF');
  if (report.hasXmp) report.details.push('XMP');
  if (report.hasIptc) report.details.push('IPTC');
  if (rawProfiles.length) report.details.push('raw metadata profile in a PNG text chunk');
  report.hasMetadata = report.details.length > 0;
  const location: string[] = [];
  if (meta.exif?.length && exifHasGps(meta.exif)) location.push('EXIF GPS');
  if (meta.xmp?.length && xmpHasLocation(meta.xmp)) location.push('XMP location');
  if (meta.iptc?.length && iptcHasLocation(meta.iptc)) location.push('IPTC location');
  report.hasLocation = location.length > 0;
  if (report.hasLocation) report.details.unshift(...location);
  return report;
}

/**
 * Blank out license and attribution comments in JS/CSS so a library author's address in a
 * bundled or vendored header isn't reported: block comments that are legal comments or mention
 * a copyright, author or license, and // lines that do. Lengths and line breaks are kept, so
 * positions stay right.
 */
export function stripLicenseComments(code: string): string {
  const blank = (comment: string) => comment.replace(/[^\n]/g, ' ');
  return code
    .replace(/\/\*[\s\S]*?\*\//g, (comment) =>
      /^\/\*!|@license|@preserve|@author|copyright|licen[cs]e/i.test(comment)
        ? blank(comment)
        : comment,
    )
    .replace(/^[ \t]*\/\/.*(?:copyright|@author|licen[cs]e).*$/gim, blank);
}

/** Line number (1-based) of a character index. */
export function lineOf(text: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i++) if (text.charCodeAt(i) === 10) line++;
  return line;
}

/** Show enough of a match to find it without repeating the whole value in public CI logs. */
export function mask(match: string): string {
  const flat = match.replace(/\s+/g, ' ').trim();
  return flat.length <= 6 ? flat : `${flat.slice(0, 4)}…${flat.slice(-2)}`;
}
