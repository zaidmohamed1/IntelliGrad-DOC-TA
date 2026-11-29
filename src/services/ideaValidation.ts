import type { AIValidationResult, PriorProject, ProjectIdea, SimilarProject } from '../data/models'
import { PRIOR_PROJECTS } from '../data/priorProjects'

/**
 * Mock of the AI idea-validation service.
 *
 * The real engine (proposal: "NLP models for duplicate detection") will compare sentence
 * embeddings. Until the backend exists this uses word overlap, which is enough to show the
 * three outcomes in the UI:
 *
 *   similarity ≥ 0.45  → rejected        (duplicate of a prior project — auto-rejected)
 *   similarity ≥ 0.25  → needs_revision  (too close to a prior project, or fields too short)
 *   otherwise          → validated       (passes; the team can now request supervisors)
 */

const DUPLICATE_THRESHOLD = 0.45
const SIMILAR_THRESHOLD = 0.25

const STOP_WORDS = new Set(
  'a an the and or of for to in on with using use by from that this is are be as at it its into our their we you your system app application platform based students student project projects'.split(' '),
)

function words(text: string): Set<string> {
  return new Set(
    text.toLowerCase().replace(/[^a-z0-9؀-ۿ\s]/g, ' ').split(/\s+/)
      .map(w => w.replace(/(ing|ed|es|s)$/, ''))
      .filter(w => w.length > 2 && !STOP_WORDS.has(w)),
  )
}

function similarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0
  let shared = 0
  for (const w of a) if (b.has(w)) shared++
  // Overlap relative to the smaller text, so a short prior description can still match.
  return shared / Math.min(a.size, b.size)
}

export function findSimilarProjects(idea: Pick<ProjectIdea, 'title' | 'description' | 'problemStatement' | 'proposedSolution'>, archive: PriorProject[] = PRIOR_PROJECTS): SimilarProject[] {
  const ideaWords = words(`${idea.title} ${idea.description} ${idea.problemStatement} ${idea.proposedSolution}`)
  return archive
    .map(p => ({ title: p.title, year: p.year, similarity: Math.round(similarity(ideaWords, words(`${p.title} ${p.description}`)) * 100) / 100 }))
    .filter(p => p.similarity > 0.1)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 3)
}

export function validateIdea(idea: ProjectIdea): AIValidationResult {
  const similar = findSimilarProjects(idea)
  const top = similar[0]?.similarity ?? 0
  const originality = Math.round((1 - top) * 100)

  // ── Clarity: score based on actual word count of each field (not just short/not-short) ──
  const fieldWordCounts = [idea.description, idea.problemStatement, idea.proposedSolution].map(
    t => t.trim().split(/\s+/).filter(w => w.length > 0).length,
  )
  const totalWords = fieldWordCounts.reduce((a, b) => a + b, 0)
  const tooShort = fieldWordCounts.filter(c => c < 8)
  // Scale clarity from 35 (very short) up to 98 (detailed) based on total word count
  const clarity = Math.max(35, Math.min(98, Math.round(35 + (totalWords / 60) * 63)))

  // ── Scope: based on sections + technologies chosen ──
  const techBonus = Math.min(10, (idea.technologies?.length ?? 0) * 3)
  const scope = idea.sections.length === 0 ? 40 : Math.min(98, 60 + idea.sections.length * 8 + techBonus)

  const criteria = [
    { name: 'Originality (vs. prior projects)', score: originality, comment: top > SIMILAR_THRESHOLD ? `Close to “${similar[0].title}” (${similar[0].year}).` : 'No previous project covers the same problem.' },
    { name: 'Problem Clarity', score: clarity, comment: tooShort.length ? 'Some fields are too short to judge — add more detail.' : 'Problem and solution are described clearly.' },
    { name: 'Scope Definition', score: scope, comment: idea.sections.length ? `Work is split across ${idea.sections.length} section(s).` : 'Select the sections the project needs.' },
  ]
  const overallScore = Math.round(criteria.reduce((sum, c) => sum + c.score, 0) / criteria.length)
  const analyzedAt = new Date().toISOString()

  if (top >= DUPLICATE_THRESHOLD) {
    return {
      status: 'rejected', overallScore: Math.min(overallScore, 40), criteria, similarProjects: similar, analyzedAt,
      summary: `This idea duplicates a previous graduation project: “${similar[0].title}” (${similar[0].year}). Duplicate ideas are rejected automatically.`,
      strengths: ['The topic is within the department scope'],
      concerns: [`${Math.round(top * 100)}% overlap with “${similar[0].title}”`],
      suggestions: ['Choose a different problem, or a clearly new angle on this one', 'Ask the AI Advisor for idea suggestions in your area'],
    }
  }

  if (top >= SIMILAR_THRESHOLD || overallScore < 80) {
    return {
      status: 'needs_revision', overallScore, criteria, similarProjects: similar, analyzedAt,
      summary: top >= SIMILAR_THRESHOLD
        ? `The idea is close to “${similar[0].title}” (${similar[0].year}). Explain what is new before it can go to a supervisor.`
        : 'The idea is original, but some fields need more detail before it can go to a supervisor.',
      strengths: top < SIMILAR_THRESHOLD ? ['No close match in the archive of prior projects'] : ['Relevant, real-world topic'],
      concerns: [
        ...(top >= SIMILAR_THRESHOLD ? [`${Math.round(top * 100)}% overlap with a previous project`] : []),
        ...(tooShort.length ? ['Description, problem statement or proposed solution is too short'] : []),
        ...(clarity < 80 ? ['Add more detail to improve your score'] : []),
      ],
      suggestions: ['Describe what makes your solution different', 'Write at least 2–3 sentences for each field'],
    }
  }

  return {
    status: 'validated', overallScore, criteria, similarProjects: similar, analyzedAt,
    summary: 'No duplicate found among previous projects. Your idea passed the AI check — request a Doctor and a TA to supervise it.',
    strengths: ['Original compared with the project archive', 'Problem and solution are clearly connected'],
    concerns: [],
    suggestions: ['Define an MVP scope for the first milestone', 'Add measurable success criteria'],
  }
}
