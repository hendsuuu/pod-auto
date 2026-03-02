import { ProductType } from "@prisma/client";

// ─── Trademark Filter ─────────────────────────────────
const TRADEMARK_BLOCKLIST = [
  "nike",
  "adidas",
  "disney",
  "marvel",
  "nfl",
  "nba",
  "mlb",
  "nhl",
  "coca-cola",
  "pepsi",
  "starbucks",
  "mcdonald",
  "gucci",
  "prada",
  "supreme",
  "louis vuitton",
  "chanel",
  "pokemon",
  "nintendo",
  "xbox",
  "playstation",
  "apple",
  "google",
  "microsoft",
  "amazon",
  "ferrari",
  "lamborghini",
  "porsche",
  "bmw",
  "mercedes",
  "harry potter",
  "star wars",
  "lord of the rings",
  "game of thrones",
];

export function filterTrademarks(text: string): boolean {
  const lower = text.toLowerCase();
  return !TRADEMARK_BLOCKLIST.some((tm) => lower.includes(tm));
}

export interface ConceptGeneration {
  quotes: string[];
  visualPrompts: string[];
  seoKeywords: string[];
}

// ─── Template-based Quote Engine ──────────────────────
// When the reference image IS the design, quotes are optional overlays.
// When text-based, these templates generate usable POD quotes.

const MOOD_TEMPLATES: Record<string, string[]> = {
  bold: [
    "BE {keyword} OR BE NOTHING",
    "{keyword} VIBES ONLY",
    "100% {keyword}",
    "BORN TO {keyword}",
    "EAT SLEEP {keyword} REPEAT",
    "{keyword} MODE ACTIVATED",
    "POWERED BY {keyword}",
    "LIVING THAT {keyword} LIFE",
    "FUELED BY {keyword}",
    "ALL DAY EVERY DAY {keyword}",
    "{keyword} IS MY SUPERPOWER",
    "DO IT WITH {keyword}",
    "LEVEL UP YOUR {keyword}",
    "STAY {keyword}",
    "{keyword} NEVER STOPS",
  ],
  funny: [
    "I'D RATHER BE {keyword}ING",
    "MY THERAPIST SAYS {keyword}",
    "SORRY I CAN'T, I HAVE {keyword}",
    "CERTIFIED {keyword} EXPERT",
    "PROFESSIONAL {keyword} ENTHUSIAST",
    "WARNING: MAY TALK ABOUT {keyword}",
    "MY BLOOD TYPE IS {keyword}",
    "{keyword} IS CHEAPER THAN THERAPY",
    "I RUN ON {keyword} AND SARCASM",
    "NOT TODAY, I HAVE {keyword}",
    "I PAUSED MY {keyword} TO BE HERE",
    "WILL TRADE HUSBAND FOR {keyword}",
    "IN MY {keyword} ERA",
    "JUST ONE MORE {keyword}...",
    "NO TALKIE BEFORE {keyword}",
  ],
  sarcastic: [
    "OH GREAT, MORE {keyword}",
    "{keyword}: BECAUSE ADULTING IS HARD",
    "I SURVIVED ANOTHER DAY WITHOUT {keyword}... JUST KIDDING",
    "FLUENT IN {keyword} AND SARCASM",
    "MY PATIENCE IS LIKE MY {keyword}: LIMITED",
    "CALL ME WHEN THERE'S {keyword}",
    "PLOT TWIST: IT WAS {keyword}",
    "ZERO STARS, WOULD NOT {keyword} AGAIN",
    "DID SOMEONE SAY {keyword}?",
    "BRB, CHOOSING {keyword} OVER PEOPLE",
  ],
  inspirational: [
    "DREAM BIG, {keyword} BIGGER",
    "THE FUTURE BELONGS TO {keyword}",
    "CHASE YOUR {keyword}",
    "EVERY DAY IS A {keyword} DAY",
    "BELIEVE IN YOUR {keyword}",
    "RISE AND {keyword}",
    "CREATE YOUR OWN {keyword}",
    "MAKE TODAY A {keyword} DAY",
    "{keyword} CHANGES EVERYTHING",
    "NEVER STOP {keyword}ING",
    "YOUR {keyword} MATTERS",
    "CHOOSE {keyword} CHOOSE HAPPINESS",
    "THE BEST IS YET TO {keyword}",
    "KEEP GOING, KEEP {keyword}ING",
    "START WITH {keyword}",
  ],
  motivational: [
    "GRIND UNTIL YOUR {keyword} BECOMES REALITY",
    "HUSTLE FOR THE {keyword}",
    "NO EXCUSES, JUST {keyword}",
    "WAKE UP. {keyword}. REPEAT.",
    "OUTWORK EVERYONE WITH {keyword}",
    "DISCIPLINE IS {keyword}",
    "MAKE {keyword} HAPPEN",
    "WINNERS DO {keyword}",
    "FOCUS ON YOUR {keyword}",
    "THE GRIND INCLUDES {keyword}",
  ],
  cute: [
    "{keyword} IS MY LOVE LANGUAGE",
    "BUT FIRST, {keyword}",
    "HAPPY LITTLE {keyword}",
    "YOU HAD ME AT {keyword}",
    "LOVE, LAUGH, {keyword}",
    "LIFE IS BETTER WITH {keyword}",
    "OBSESSED WITH {keyword}",
    "ALL YOU NEED IS {keyword}",
    "MY HAPPY PLACE IS {keyword}",
    "TOO BUSY {keyword}ING",
  ],
  retro: [
    "CLASSIC {keyword} SINCE DAY ONE",
    "VINTAGE {keyword} VIBES",
    "OLD SCHOOL {keyword}",
    "KEEP IT {keyword}, KEEP IT REAL",
    "{keyword} NEVER GOES OUT OF STYLE",
    "THROWBACK {keyword}",
    "ORIGINAL {keyword} SINCE '99",
    "RETRO {keyword} CLUB",
  ],
};

/**
 * Pick a random item from an array
 */
function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Shuffle array (Fisher-Yates)
 */
function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Fill a template with keyword variations
 */
function fillTemplate(template: string, keywords: string[]): string {
  const keyword = pick(keywords).toUpperCase();
  return template.replace(/\{keyword\}/g, keyword);
}

/**
 * Generate concept variations from a style kit.
 * Uses template-based generation with keyword substitution.
 * The reference image is used as the main design graphic.
 */
export async function generateConcepts(
  styleKitKeywords: string[],
  mood: string,
  style: string,
  count: number = 40,
): Promise<ConceptGeneration> {
  const keywords =
    styleKitKeywords.length > 0
      ? styleKitKeywords
      : ["AWESOME", "COOL", "GREAT"];

  const moodLower = mood.toLowerCase();

  // Collect templates from matching mood + general pool
  const moodTemplates = MOOD_TEMPLATES[moodLower] || [];
  const generalPool = [
    ...MOOD_TEMPLATES.bold,
    ...MOOD_TEMPLATES.funny,
    ...MOOD_TEMPLATES.inspirational,
  ];
  const allTemplates = [...moodTemplates, ...generalPool];

  // Generate unique quotes
  const quotes: string[] = [];
  const usedQuotes = new Set<string>();
  const shuffled = shuffle(allTemplates);

  for (let i = 0; i < shuffled.length && quotes.length < count; i++) {
    const q = fillTemplate(shuffled[i], keywords);
    if (!usedQuotes.has(q)) {
      usedQuotes.add(q);
      quotes.push(q);
    }
  }

  // If we need more, cycle with different keywords
  if (quotes.length < count) {
    for (const template of shuffle(allTemplates)) {
      for (const kw of keywords) {
        const q = template.replace(/\{keyword\}/g, kw.toUpperCase());
        if (!usedQuotes.has(q) && quotes.length < count) {
          usedQuotes.add(q);
          quotes.push(q);
        }
      }
    }
  }

  // Generate visual prompts
  const visualPrompts: string[] = [];
  const visualStyles = [
    `${style} typography design`,
    `${style} illustration with bold text`,
    `minimalist ${style} graphic`,
    `${mood} ${style} poster design`,
    `${style} vintage hand-lettering`,
    `retro ${style} badge design`,
    `${style} street art inspired`,
    `clean ${style} typography`,
    `${mood} watercolor with text overlay`,
    `geometric ${style} pattern`,
  ];
  for (let i = 0; i < Math.min(Math.ceil(count / 3), 30); i++) {
    const prompt = `${visualStyles[i % visualStyles.length]}, featuring ${keywords.slice(0, 3).join(", ")}, variation ${i + 1}`;
    visualPrompts.push(prompt);
  }

  // Generate SEO keywords
  const seoKeywords: string[] = [
    ...keywords,
    `${mood} ${style}`,
    `${mood} shirt`,
    `${style} tee`,
    "graphic tee",
    "funny shirt",
    "gift idea",
    "trendy design",
    "print on demand",
    `${keywords[0]?.toLowerCase() || "cool"} gift`,
    `${mood} quote`,
    `${style} design`,
    "unisex shirt",
    "sarcastic tee",
    "birthday gift",
  ];

  // Filter out trademarked terms
  const safeQuotes = quotes.filter(filterTrademarks);
  const safePrompts = visualPrompts.filter(filterTrademarks);
  const safeKeywords = seoKeywords.filter(filterTrademarks);

  return {
    quotes: safeQuotes,
    visualPrompts: safePrompts,
    seoKeywords: safeKeywords,
  };
}
