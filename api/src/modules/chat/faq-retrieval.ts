import { FAQ_ENTRIES, type FaqEntry } from "./faq.ts"

/**
 * Lightweight keyword retrieval for the curated FAQ list.
 *
 * A full embedding index is unnecessary for a handful of hand-written entries,
 * so this scores an entry by how many of its curated keywords appear in the
 * message and uses overlap with the canonical question only to rank ties.
 * It is deliberately deterministic: the same message always retrieves the same
 * entries, which makes the assistant's grounding easy to test and reason about.
 */
export interface FaqMatch {
  faq: FaqEntry
  score: number
}

const MAX_MATCHES = 3

const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "but",
  "by",
  "can",
  "could",
  "did",
  "do",
  "does",
  "for",
  "from",
  "get",
  "got",
  "had",
  "has",
  "have",
  "how",
  "i",
  "if",
  "in",
  "is",
  "it",
  "its",
  "me",
  "my",
  "of",
  "on",
  "or",
  "our",
  "please",
  "so",
  "that",
  "the",
  "their",
  "them",
  "then",
  "there",
  "these",
  "they",
  "this",
  "to",
  "was",
  "we",
  "were",
  "what",
  "when",
  "where",
  "which",
  "who",
  "why",
  "will",
  "with",
  "would",
  "you",
  "your",
])

/** Domain words that appear in almost every question, so they are useless for ranking. */
const GENERIC_WORDS = new Set([
  "app",
  "book",
  "booking",
  "bookings",
  "express",
  "journey",
  "rail",
  "railexpress",
  "railway",
  "system",
  "ticket",
  "tickets",
  "train",
  "trains",
  "trip",
])

interface CompiledFaq {
  faq: FaqEntry
  keywords: ReadonlyArray<{ pattern: RegExp; weight: number }>
  questionTokens: ReadonlySet<string>
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

/** Lowercase, strip punctuation, and collapse whitespace, keeping Unicode letters. */
export function normalizeChatText(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
}

/**
 * A keyword matches when it starts a word in the message, so `cancel` also
 * covers `cancelled`/`cancellation` without a stemmer. Multi-word keywords
 * score higher because they are more specific.
 */
function compileKeyword(keyword: string): CompiledFaq["keywords"][number] | null {
  const words = normalizeChatText(keyword).split(" ").filter(Boolean)
  if (words.length === 0) {
    return null
  }

  return {
    pattern: new RegExp(`(?:^|\\s)${words.map(escapeRegExp).join("\\s+")}`, "u"),
    weight: words.length > 1 ? 3 : 2,
  }
}

function contentTokens(text: string): string[] {
  return normalizeChatText(text)
    .split(" ")
    .filter(
      (token) =>
        token.length >= 3 &&
        !STOP_WORDS.has(token) &&
        !GENERIC_WORDS.has(token)
    )
}

const COMPILED_FAQS: readonly CompiledFaq[] = FAQ_ENTRIES.map((faq) => ({
  faq,
  keywords: faq.keywords
    .map(compileKeyword)
    .filter((keyword): keyword is NonNullable<typeof keyword> => keyword !== null),
  questionTokens: new Set(contentTokens(faq.question)),
}))

/**
 * Returns the FAQ entries most likely to answer `message`, best match first.
 * An entry must contain at least one curated keyword; question-word overlap
 * alone never surfaces an entry.
 */
export function findRelevantFaqs(message: string, limit = MAX_MATCHES): FaqMatch[] {
  const normalized = normalizeChatText(message)
  if (!normalized) {
    return []
  }

  const messageTokens = new Set(contentTokens(normalized))
  const matches: FaqMatch[] = []

  for (const compiled of COMPILED_FAQS) {
    let score = 0
    let keywordHits = 0

    for (const { pattern, weight } of compiled.keywords) {
      if (pattern.test(normalized)) {
        score += weight
        keywordHits += 1
      }
    }

    if (keywordHits === 0) {
      continue
    }

    for (const token of compiled.questionTokens) {
      if (messageTokens.has(token)) {
        score += 1
      }
    }

    matches.push({ faq: compiled.faq, score })
  }

  return matches
    .sort((a, b) => b.score - a.score || a.faq.id.localeCompare(b.faq.id))
    .slice(0, limit)
}
