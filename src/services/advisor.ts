import type { Supervisor } from '../data/models'

/**
 * Mock of the AI Project Advisor (proposal slide "AI Project Advisor").
 *
 *  - Supervisor & TA matching: compares what the student wrote + their registered interests
 *    with each Doctor's / TA's research interests and expertise, and recommends the best fit
 *    among those who still have a free slot.
 *  - Project idea suggestions: proposes ideas for the topic the student mentions.
 *
 * The real version will call the NLP service; the response shape stays the same.
 */

export interface IdeaSuggestion { title: string; tags: string[]; difficulty: 'Beginner' | 'Intermediate' | 'Advanced' }

export interface AdvisorReply {
  content: string
  ideaCards?: IdeaSuggestion[]
  supervisorCards?: Supervisor[]
}

export const ADVISOR_PROMPTS = [
  'Suggest graduation project ideas in AI',
  'Which doctors work on computer vision?',
  'Find TAs available for web projects',
  'Who can supervise a healthcare AI project?',
]

const IDEA_BANK: { topics: string[]; ideas: IdeaSuggestion[] }[] = [
  {
    topics: ['ai', 'artificial', 'machine', 'learning', 'deep', 'ml'],
    ideas: [
      { title: 'AI Study Planner that adapts to exam results', tags: ['Machine Learning', 'EdTech', 'Web'], difficulty: 'Intermediate' },
      { title: 'Arabic Lecture Summarizer', tags: ['NLP', 'Transformers', 'Python'], difficulty: 'Advanced' },
      { title: 'Smart Lab-Equipment Booking with Demand Forecasting', tags: ['Forecasting', 'Web', 'Dashboard'], difficulty: 'Intermediate' },
    ],
  },
  {
    topics: ['vision', 'image', 'camera', 'health', 'healthcare', 'medical'],
    ideas: [
      { title: 'Chest X-ray Disease Detection', tags: ['Computer Vision', 'Deep Learning', 'Healthcare'], difficulty: 'Advanced' },
      { title: 'Diabetic Retinopathy Screening App', tags: ['CNN', 'Mobile', 'Healthcare'], difficulty: 'Advanced' },
      { title: 'Posture Coach for Students Using a Webcam', tags: ['Pose Estimation', 'Web', 'Health'], difficulty: 'Intermediate' },
    ],
  },
  {
    topics: ['web', 'frontend', 'backend', 'website', 'react', 'node'],
    ideas: [
      { title: 'Real-Time Collaborative Code Editor', tags: ['WebSockets', 'React', 'Node.js'], difficulty: 'Advanced' },
      { title: 'Faculty Research Portal with Semantic Search', tags: ['Full-Stack', 'Search', 'REST API'], difficulty: 'Intermediate' },
      { title: 'Student Housing Marketplace', tags: ['React', 'Express', 'MongoDB'], difficulty: 'Intermediate' },
    ],
  },
  {
    topics: ['security', 'cybersecurity', 'network', 'networks'],
    ideas: [
      { title: 'Network Intrusion Detection System', tags: ['ML', 'Networking', 'Python'], difficulty: 'Advanced' },
      { title: 'Phishing Email Detector', tags: ['NLP', 'Security', 'Classification'], difficulty: 'Intermediate' },
      { title: 'Secure e-Voting for Student Unions', tags: ['Cryptography', 'Security', 'Web'], difficulty: 'Advanced' },
    ],
  },
  {
    topics: ['mobile', 'android', 'ios', 'flutter', 'app'],
    ideas: [
      { title: 'Campus Navigation with Indoor Maps', tags: ['Mobile', 'Maps', 'Flutter'], difficulty: 'Intermediate' },
      { title: 'Offline-First Field Survey App', tags: ['Mobile', 'Sync', 'Data'], difficulty: 'Intermediate' },
    ],
  },
]

const tokens = (text: string) =>
  text.toLowerCase().replace(/[^a-z0-9\s/]/g, ' ').split(/[\s/]+/).filter(w => w.length > 1)

/** Rank supervisors by overlap between the student's words/interests and the supervisor's research areas. */
export function matchSupervisors(supervisors: Supervisor[], query: string, interests: string[], type?: 'doctor' | 'ta'): Supervisor[] {
  const wanted = new Set([...tokens(query), ...interests.flatMap(tokens)])
  return supervisors
    .filter(s => (!type || s.type === type) && s.available)
    .map(s => {
      const areas = [...s.interests, ...(s.expertise ?? []), s.department]
      const score = areas.reduce((sum, area) => sum + tokens(area).filter(w => wanted.has(w)).length, 0)
      return { s, score }
    })
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(x => x.s)
}

export function getAdvisorReply(input: string, supervisors: Supervisor[], interests: string[]): AdvisorReply {
  const words = new Set(tokens(input))
  const asksTa = words.has('ta') || words.has('tas') || /teaching assistant/i.test(input)
  const asksSupervisor = asksTa || /\b(doctor|doctors|dr|professor|supervis\w*|who can)\b/i.test(input)

  if (asksSupervisor) {
    const type = asksTa && !/\b(doctor|professor)\b/i.test(input) ? 'ta' : /\b(doctor|doctors|professor)\b/i.test(input) ? 'doctor' : undefined
    const matches = matchSupervisors(supervisors, input, interests, type)
    if (matches.length === 0) {
      return { content: 'I could not find an available supervisor for that area. Try different keywords, or browse the Supervisors page.' }
    }
    const who = type === 'ta' ? 'Teaching Assistants' : type === 'doctor' ? 'Doctors' : 'supervisors'
    return {
      content: `Best ${who} for this, based on their research interests and your profile (only those with a free slot):`,
      supervisorCards: matches,
    }
  }

  const bank = IDEA_BANK.find(b => b.topics.some(t => words.has(t)))
    ?? IDEA_BANK.find(b => b.topics.some(t => interests.some(i => tokens(i).includes(t))))
  if (bank) {
    return {
      content: 'Here are graduation project ideas in that area. Submit one on the Project Idea page — it is checked against previous projects first.',
      ideaCards: bank.ideas,
    }
  }

  return {
    content: 'I can match you with a Doctor or TA, or suggest project ideas. Try:\n• Suggest project ideas in computer vision\n• Which doctors work on NLP?\n• Find TAs available for web projects',
  }
}
