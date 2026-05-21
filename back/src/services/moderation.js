const riskyPatterns = [
  { label: 'telefono', pattern: /(\+?\d[\d\s.-]{7,}\d)/i, action: 'review', target: 'raw' },
  { label: 'email', pattern: /[^\s@]+@[^\s@]+\.[^\s@]+/i, action: 'review', target: 'raw' },
  { label: 'enlace externo', pattern: /https?:\/\/|www\./i, action: 'review', target: 'raw' },
  {
    label: 'amenaza',
    pattern: /\b(te voy a matar|voy a matarte|matarte|amenaza|te voy a pegar|voy a pegarte)\b/i,
    action: 'block',
  },
  {
    label: 'insulto grave',
    pattern: /\b(hijo de puta|gilipollas|subnormal|maricon|retrasado|mongolico)\b/i,
    action: 'block',
  },
  {
    label: 'taco',
    pattern: /\b(mierda|joder|hostia|puta|puto|cabron|cabrona|cojones)\b/i,
    action: 'review',
  },
  { label: 'taco', pattern: /\bco\u00f1o\b/i, action: 'review', target: 'raw' },
  { label: 'insulto', pattern: /\b(idiota|imbecil|tonto|estafa)\b/i, action: 'review' },
]

function normalizeText(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[0@4]/g, 'a')
    .replace(/[1!]/g, 'i')
    .replace(/3/g, 'e')
    .replace(/[$5]/g, 's')
    .replace(/7/g, 't')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function ruleMatches(rule, rawText, normalizedText) {
  const value = rule.target === 'raw' ? rawText : normalizedText
  return rule.pattern.test(value)
}

function heuristicModeration(text) {
  const normalized = normalizeText(text)
  const reasons = riskyPatterns
    .filter((rule) => ruleMatches(rule, text, normalized))
    .map((rule) => rule.label)

  const uniqueReasons = [...new Set(reasons)]
  const hasBlock = riskyPatterns.some(
    (rule) => rule.action === 'block' && ruleMatches(rule, text, normalized),
  )
  const hasReview = riskyPatterns.some(
    (rule) => rule.action === 'review' && ruleMatches(rule, text, normalized),
  )
  const shouting = text.length > 24 && text === text.toUpperCase()

  if (hasBlock) {
    return {
      status: 'blocked',
      provider: 'rules',
      score: 0.95,
      reasons: uniqueReasons,
    }
  }

  if (hasReview || shouting) {
    return {
      status: 'review',
      provider: 'rules',
      score: shouting ? 0.66 : 0.55,
      reasons: shouting ? [...uniqueReasons, 'mayusculas'] : uniqueReasons,
    }
  }

  return {
    status: 'approved',
    provider: 'rules',
    score: 0.05,
    reasons: [],
  }
}

async function aiModeration(text) {
  if (process.env.AI_MODERATION_ENABLED !== 'true' || !process.env.OPENAI_API_KEY) {
    return null
  }

  const response = await fetch('https://api.openai.com/v1/moderations', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODERATION_MODEL || 'omni-moderation-latest',
      input: text,
    }),
  })

  if (!response.ok) {
    throw new Error(`AI moderation failed with ${response.status}`)
  }

  const body = await response.json()
  const result = body.results?.[0]

  if (!result?.flagged) {
    return {
      status: 'approved',
      provider: 'openai',
      score: 0.05,
      reasons: [],
    }
  }

  const categories = Object.entries(result.categories || {})
    .filter(([, flagged]) => flagged)
    .map(([name]) => name)

  return {
    status: 'review',
    provider: 'openai',
    score: 0.82,
    reasons: categories,
  }
}

async function moderateMessage(text) {
  const trimmed = String(text || '').trim()

  if (trimmed.length < 2) {
    return {
      status: 'blocked',
      provider: 'rules',
      score: 0.9,
      reasons: ['mensaje demasiado corto'],
    }
  }

  if (trimmed.length > 420) {
    return {
      status: 'review',
      provider: 'rules',
      score: 0.7,
      reasons: ['mensaje largo'],
    }
  }

  const heuristic = heuristicModeration(trimmed)

  if (heuristic.status === 'blocked') {
    return heuristic
  }

  try {
    const ai = await aiModeration(trimmed)
    if (ai?.status && ai.status !== 'approved') {
      return ai
    }
  } catch (error) {
    return {
      ...heuristic,
      provider: `${heuristic.provider}+ai-error`,
      reasons: [...heuristic.reasons, 'ia no disponible'],
    }
  }

  return heuristic
}

module.exports = { moderateMessage }
