/**
 * Demo data for the mock backend (academic year 2026/2027).
 *
 * Everything here is loaded once into the central store (src/store) and changes from there.
 * The names and ids are consistent: the same team, supervisor or student is the same record
 * on every page and for every role.
 *
 * Teams and where they are in the lifecycle:
 *   SmartGrad AI   active       Doctor d1 + TA t1   (the team a student can join: IG-2026-7821)
 *   MedVision      active       Doctor d1 + TA t5
 *   ArabicNLP Hub  active       Doctor d5 + TA t1
 *   VisionEdu      supervision  idea validated, waiting for d1 and t1
 *   DataBridge     supervision  idea validated, waiting for d1
 *
 * Signing in as a Doctor plays Dr. Ahmed Hassan (d1); as a TA, Eng. Sara Khalid (t1).
 */
import type {
  JoinRequest, Meeting, Message, Notification, ProjectIdea, Student, Supervisor,
  SupervisorRequest, Task, Team, ChannelId, AIValidationResult,
} from './models'

export const DEMO_DOCTOR_ID = 'd1'
export const DEMO_TA_ID = 't1'
export const JOINABLE_TEAM_ID = 'IG-2026-7821'

// ─────────────────────────────────────────
// Supervisors
// ─────────────────────────────────────────

/** `externalTeams` = teams they supervise outside this demo (counts toward the max of 3). */
export const SEED_SUPERVISORS: (Supervisor & { externalTeams: number })[] = [
  {
    id: 'd1', name: 'Dr. Ahmed Hassan', type: 'doctor', department: 'Artificial Intelligence', position: 'Associate Professor',
    interests: ['Machine Learning', 'Deep Learning', 'Computer Vision', 'NLP'],
    expertise: ['Neural Networks', 'Transfer Learning', 'Object Detection', 'Medical Imaging', 'Recommendation Systems'],
    bio: 'Over 15 years of experience in AI and machine learning research. Supervised 40+ graduation projects with a focus on applied AI systems.',
    email: 'a.hassan@fci.edu', officeHours: 'Sun & Tue 11:00 AM – 1:00 PM',
    projectsActive: 0, projectsMax: 3, available: true, externalTeams: 0,
    supervisedProjects: [{ name: 'MedVision Lite', year: '2025–2026' }, { name: 'ArabicNLP Chatbot', year: '2024–2025' }],
  },
  {
    id: 't1', name: 'Eng. Sara Khalid', type: 'ta', department: 'Artificial Intelligence', position: 'Teaching Assistant',
    interests: ['Web Development', 'Machine Learning', 'Databases', 'Cloud Computing'],
    expertise: ['React', 'Node.js', 'MongoDB', 'Docker', 'REST APIs'],
    bio: 'Teaching Assistant specialising in web technologies and AI applications. 3 years of experience assisting graduation projects.',
    email: 's.khalid@fci.edu', officeHours: 'Mon & Wed 2:00 PM – 4:00 PM',
    projectsActive: 0, projectsMax: 3, available: true, externalTeams: 0,
    supervisedProjects: [{ name: 'E-Learning Adaptive Platform', year: '2025–2026' }],
  },
  {
    id: 'd2', name: 'Dr. Mona Samir', type: 'doctor', department: 'Computer Science', position: 'Professor',
    interests: ['Cybersecurity', 'Computer Networks', 'Cloud Computing', 'IoT'],
    bio: 'Leading researcher in cybersecurity with 20+ publications in top-tier conferences and journals.',
    projectsActive: 0, projectsMax: 3, available: true, externalTeams: 2,
  },
  {
    id: 'd3', name: 'Dr. Khaled Nasser', type: 'doctor', department: 'Software Engineering', position: 'Assistant Professor',
    interests: ['Software Engineering', 'Web Development', 'Agile', 'DevOps'],
    bio: 'Specialises in software architecture and modern web technologies. Previously worked at large tech companies.',
    projectsActive: 0, projectsMax: 3, available: true, externalTeams: 3,
  },
  {
    id: 'd4', name: 'Dr. Rania Farouk', type: 'doctor', department: 'Information Systems', position: 'Associate Professor',
    interests: ['Data Science', 'Business Intelligence', 'Databases', 'Big Data'],
    bio: 'Expert in data analytics and business intelligence systems with industry consulting experience.',
    projectsActive: 0, projectsMax: 3, available: true, externalTeams: 1,
  },
  {
    id: 'd5', name: 'Dr. Omar Farouk', type: 'doctor', department: 'Computer Science', position: 'Professor',
    interests: ['Natural Language Processing', 'Machine Learning', 'Information Retrieval'],
    bio: 'Works on Arabic NLP and information retrieval. Runs the faculty language-technology lab.',
    projectsActive: 0, projectsMax: 3, available: true, externalTeams: 1,
  },
  {
    id: 't2', name: 'Eng. Mohamed Ali', type: 'ta', department: 'Computer Science', position: 'Senior Teaching Assistant',
    interests: ['Algorithms', 'Data Structures', 'Competitive Programming', 'Backend'],
    bio: 'Passionate about algorithms. ICPC finalist. 3 years mentoring students in backend development.',
    projectsActive: 0, projectsMax: 3, available: true, externalTeams: 1,
  },
  {
    id: 't3', name: 'Eng. Fatima Zahra', type: 'ta', department: 'Information Systems', position: 'Teaching Assistant',
    interests: ['Databases', 'Business Intelligence', 'Data Science', 'SQL'],
    bio: 'Specialises in database design and business intelligence. Currently pursuing a Master’s in Data Engineering.',
    projectsActive: 0, projectsMax: 3, available: true, externalTeams: 2,
  },
  {
    id: 't4', name: 'Eng. Bassem Wael', type: 'ta', department: 'Software Engineering', position: 'Research Assistant',
    interests: ['Mobile Development', 'React Native', 'Flutter', 'UI/UX'],
    bio: 'Mobile development specialist with published apps on both iOS and Android stores.',
    projectsActive: 0, projectsMax: 3, available: true, externalTeams: 2,
  },
  {
    id: 't5', name: 'Eng. Karim Adel', type: 'ta', department: 'Artificial Intelligence', position: 'Teaching Assistant',
    interests: ['Computer Vision', 'Deep Learning', 'Medical Imaging'],
    bio: 'Computer-vision TA. Helps teams with dataset preparation and model evaluation.',
    projectsActive: 0, projectsMax: 3, available: true, externalTeams: 1,
  },
]

// ─────────────────────────────────────────
// Students
// ─────────────────────────────────────────

const s = (id: string, name: string, section: Student['section'], projectRole: string, online: boolean, studentId: string, extra: Partial<Student> = {}): Student => ({
  id, name, section, projectRole, online, studentId,
  avatar: name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase(),
  email: `${name.split(' ')[0].toLowerCase()}.${studentId.slice(-3)}@student.fci.edu`,
  year: '4th Year',
  ...extra,
})

export const SEED_STUDENTS: Student[] = [
  // SmartGrad AI
  s('sg1', 'Youssef Mahmoud', 'uiux', 'UI/UX Designer', true, '2300042', { skills: ['Figma', 'Tailwind CSS', 'React', 'User Research'], bio: 'UI/UX designer and team leader of SmartGrad AI.' }),
  s('sg2', 'Nour El-Din', 'frontend', 'Frontend Developer', true, '2300078', { skills: ['React', 'TypeScript', 'Next.js'], bio: 'Frontend developer focused on fast, accessible web apps.' }),
  s('sg3', 'Sara Adel', 'frontend', 'Frontend Developer', false, '2300093', { skills: ['React', 'Redux Toolkit', 'Jest'], bio: 'Frontend engineer who enjoys testing and integration.' }),
  s('sg4', 'Omar Hassan', 'backend', 'Backend Developer', true, '2300115', { skills: ['Node.js', 'Express', 'MongoDB', 'JWT'], bio: 'Builds the core API and authentication.' }),
  s('sg5', 'Layla Ibrahim', 'backend', 'Backend Developer', false, '2300132', { year: '3rd Year', skills: ['MongoDB', 'Schema Design', 'Python'], bio: 'Responsible for the database schema.' }),
  s('sg6', 'Kareem Sayed', 'ai', 'AI / ML Engineer', true, '2300156', { skills: ['Python', 'TensorFlow', 'NLP'], bio: 'Builds the supervisor-matching model.' }),
  s('sg7', 'Hana Mostafa', 'ai', 'AI / ML Engineer', false, '2300177', { year: '3rd Year', skills: ['Python', 'NLP', 'Data Analysis'], bio: 'Works on the duplicate-idea detector.' }),
  // MedVision
  s('mv1', 'Ali Mostafa', 'uiux', 'UI/UX Designer', false, '2300201'),
  s('mv2', 'Fatma Hassan', 'ai', 'AI / ML Engineer', true, '2300202'),
  s('mv3', 'Khaled Omar', 'ai', 'AI / ML Engineer', true, '2300203'),
  s('mv4', 'Rania Nour', 'backend', 'Backend Developer', false, '2300204'),
  s('mv5', 'Tarek Salim', 'backend', 'Backend Developer', false, '2300205'),
  // ArabicNLP Hub
  s('an1', 'Dina Farouk', 'frontend', 'Frontend Developer', true, '2300301'),
  s('an2', 'Mona Adel', 'ai', 'AI / ML Engineer', true, '2300302'),
  s('an3', 'Bassem Nabil', 'backend', 'Backend Developer', false, '2300303'),
  s('an4', 'Heba Samy', 'uiux', 'UI/UX Designer', true, '2300304'),
  // VisionEdu
  s('ve1', 'Youssef Khaled', 'uiux', 'UI/UX Designer', true, '2300401'),
  s('ve2', 'Mariam Tamer', 'frontend', 'Frontend Developer', false, '2300402'),
  s('ve3', 'Hazem Fathy', 'backend', 'Backend Developer', true, '2300403'),
  s('ve4', 'Salma Reda', 'ai', 'AI / ML Engineer', false, '2300404'),
  s('ve5', 'Amr Gamal', 'ai', 'AI / ML Engineer', false, '2300405'),
  // DataBridge
  s('db1', 'Nour Hesham', 'frontend', 'Frontend Developer', true, '2300501'),
  s('db2', 'Mostafa Adly', 'frontend', 'Frontend Developer', false, '2300502'),
  s('db3', 'Yara Sherif', 'backend', 'Backend Developer', true, '2300503'),
  s('db4', 'Omar Wagdy', 'backend', 'Backend Developer', false, '2300504'),
  // Students who will ask to join a team the signed-in student creates
  s('rq1', 'Ahmed Tarek', 'uiux', 'UI/UX Designer', true, '2300611', { department: 'Artificial Intelligence' }),
  s('rq2', 'Dina Samir', 'frontend', 'Frontend Developer', true, '2300615', { department: 'Computer Science' }),
]

// ─────────────────────────────────────────
// Teams
// ─────────────────────────────────────────

export const SEED_TEAMS: Team[] = [
  {
    id: JOINABLE_TEAM_ID, name: 'SmartGrad AI', department: 'Artificial Intelligence', projectType: 'ai',
    description: 'An AI-powered graduation project assistant that matches students with suitable supervisors and suggests project ideas based on their interests.',
    roles: ['UI/UX Designer', 'Frontend Developer', 'Backend Developer', 'AI / ML Engineer'],
    leaderId: 'sg1', memberIds: ['sg1', 'sg2', 'sg3', 'sg4', 'sg5', 'sg6', 'sg7'],
    doctorId: 'd1', taId: 't1', createdAt: '2026-10-04',
    recentActivity: 'Kareem updated the matching model — 78% accuracy on the test set',
  },
  {
    id: 'IG-2026-5543', name: 'MedVision', department: 'Artificial Intelligence', projectType: 'ai',
    description: 'AI radiology assistant that flags anomalies in chest X-rays using deep learning.',
    roles: ['UI/UX Designer', 'Backend Developer', 'AI / ML Engineer'],
    leaderId: 'mv1', memberIds: ['mv1', 'mv2', 'mv3', 'mv4', 'mv5'],
    doctorId: 'd1', taId: 't5', createdAt: '2026-10-08',
    recentActivity: 'Fatma submitted the preprocessing pipeline for review',
  },
  {
    id: 'IG-2026-9914', name: 'ArabicNLP Hub', department: 'Computer Science', projectType: 'web',
    description: 'A web platform for Arabic NLP tools: sentiment analysis, named-entity recognition and translation APIs.',
    roles: ['UI/UX Designer', 'Frontend Developer', 'Backend Developer', 'AI / ML Engineer'],
    leaderId: 'an1', memberIds: ['an1', 'an2', 'an3', 'an4'],
    doctorId: 'd5', taId: 't1', createdAt: '2026-10-02',
    recentActivity: 'Mona pushed the NLP pipeline — ready for integration testing',
  },
  {
    id: 'IG-2026-9901', name: 'VisionEdu', department: 'Artificial Intelligence', projectType: 'ai',
    description: 'An e-learning platform that adapts video content and quizzes to each student’s pace.',
    roles: ['UI/UX Designer', 'Frontend Developer', 'Backend Developer', 'AI / ML Engineer'],
    leaderId: 've1', memberIds: ['ve1', 've2', 've3', 've4', 've5'], createdAt: '2026-11-02',
  },
  {
    id: 'IG-2026-9902', name: 'DataBridge', department: 'Information Systems', projectType: 'web',
    description: 'A dashboard that turns academic performance data into insights for faculty.',
    roles: ['Frontend Developer', 'Backend Developer'],
    leaderId: 'db1', memberIds: ['db1', 'db2', 'db3', 'db4'], createdAt: '2026-11-05',
  },
]

// ─────────────────────────────────────────
// Project ideas
// ─────────────────────────────────────────

function passed(score: number, analyzedAt: string, summary: string): AIValidationResult {
  return {
    status: 'validated', overallScore: score, summary,
    strengths: ['No close match found in the archive of previous projects', 'Problem and solution are clearly connected'],
    concerns: [], suggestions: ['Define an MVP scope for the first milestone'],
    criteria: [
      { name: 'Originality (vs. prior projects)', score: score + 4 > 100 ? 100 : score + 4, comment: 'No previous project covers the same problem.' },
      { name: 'Problem Clarity', score, comment: 'Problem is specific and measurable.' },
      { name: 'Scope Definition', score: score - 6, comment: 'Scope fits a graduation-project timeline.' },
    ],
    similarProjects: [], analyzedAt,
  }
}

const idea = (teamId: string, title: string, status: ProjectIdea['status'], result: AIValidationResult, extra: Partial<ProjectIdea> = {}): ProjectIdea => ({
  teamId, title, status,
  description: SEED_TEAMS.find(t => t.id === teamId)!.description,
  problemStatement: 'Students and supervisors manage this today with scattered tools and no shared view.',
  proposedSolution: 'A focused system that automates the core workflow and gives everyone one place to track it.',
  technologies: [], department: SEED_TEAMS.find(t => t.id === teamId)!.department,
  sections: ['uiux', 'frontend', 'backend', 'ai'],
  createdAt: result.analyzedAt, updatedAt: result.analyzedAt,
  submissions: [{ id: `sub-${teamId}`, submittedAt: result.analyzedAt, status: result.status, result }],
  currentResult: result,
  ...extra,
})

export const SEED_IDEAS: Record<string, ProjectIdea> = {
  [JOINABLE_TEAM_ID]: idea(JOINABLE_TEAM_ID, 'SmartGrad AI — Supervisor & Idea Matching', 'approved', passed(87, '2026-10-12T10:00:00', 'Clear scope and a real faculty need.')),
  'IG-2026-5543': idea('IG-2026-5543', 'MedVision — Chest X-ray Anomaly Detection', 'approved', passed(78, '2026-10-15T12:00:00', 'Strong medical focus; dataset plan needs care.'), { sections: ['uiux', 'backend', 'ai'] }),
  'IG-2026-9914': idea('IG-2026-9914', 'ArabicNLP Hub — Arabic Language Tools', 'approved', passed(91, '2026-10-09T09:30:00', 'Well defined and clearly different from earlier chatbot projects.')),
  'IG-2026-9901': idea('IG-2026-9901', 'Adaptive Video Learning Platform', 'validated', passed(84, '2026-11-09T14:00:00', 'Original idea with a clear learner-centred problem.')),
  'IG-2026-9902': idea('IG-2026-9902', 'Real-Time Academic Analytics Dashboard', 'validated', passed(80, '2026-11-07T11:20:00', 'Useful for faculty; keep the data sources small at first.'), { sections: ['frontend', 'backend'] }),
}

// ─────────────────────────────────────────
// Supervision requests
// ─────────────────────────────────────────

export const SEED_SUPERVISOR_REQUESTS: SupervisorRequest[] = [
  { id: 'req-ve-d1', teamId: 'IG-2026-9901', supervisorId: 'd1', requestDate: '2026-11-10', status: 'pending' },
  { id: 'req-ve-t1', teamId: 'IG-2026-9901', supervisorId: 't1', requestDate: '2026-11-10', status: 'pending' },
  { id: 'req-db-d1', teamId: 'IG-2026-9902', supervisorId: 'd1', requestDate: '2026-11-08', status: 'pending' },
]

// ─────────────────────────────────────────
// Join requests (for teams the signed-in student leads — filled in by the simulator)
// ─────────────────────────────────────────

export const SEED_JOIN_REQUESTS: JoinRequest[] = []

// ─────────────────────────────────────────
// Tasks (assigned by the Doctor / TA, per the proposal)
// ─────────────────────────────────────────

type TaskSeed = [id: string, teamId: string, title: string, assigneeId: string, deadline: string, status: Task['status'], priority: Task['priority'], by: 'd' | 't', description?: string]

const supName = (id?: string) => SEED_SUPERVISORS.find(s => s.id === id)?.name ?? ''

const DOCTOR_OF: Record<string, string> = {
  [JOINABLE_TEAM_ID]: supName('d1'),
  'IG-2026-5543': supName('d1'),
  'IG-2026-9914': supName('d5'),
}
const TA_OF: Record<string, string> = {
  [JOINABLE_TEAM_ID]: supName('t1'),
  'IG-2026-5543': supName('t5'),
  'IG-2026-9914': supName('t1'),
}

const TASK_ROWS: TaskSeed[] = [
  ['tk1', JOINABLE_TEAM_ID, 'Design system components', 'sg1', '2026-11-12', 'completed', 'high', 't', 'Create the base UI component library: buttons, cards, inputs and modals.'],
  ['tk2', JOINABLE_TEAM_ID, 'Set up the React project structure', 'sg2', '2026-11-10', 'completed', 'high', 't', 'Initialise the project and agree on the folder structure.'],
  ['tk3', JOINABLE_TEAM_ID, 'JWT authentication API', 'sg4', '2026-12-04', 'inprogress', 'high', 't', 'Login, logout and profile endpoints with refresh tokens.'],
  ['tk4', JOINABLE_TEAM_ID, 'Supervisor-matching model', 'sg6', '2026-12-10', 'inprogress', 'high', 'd', 'Compare student interests with supervisor research interests and rank the best fit.'],
  ['tk5', JOINABLE_TEAM_ID, 'Student dashboard UI', 'sg2', '2026-12-06', 'todo', 'medium', 't', 'Dashboard with team overview, tasks, meetings and activity.'],
  ['tk6', JOINABLE_TEAM_ID, 'Database schema & migrations', 'sg5', '2026-11-24', 'inprogress', 'medium', 't', 'Design the MongoDB collections and seed test data.'],
  ['tk7', JOINABLE_TEAM_ID, 'User research & wireframes', 'sg7', '2026-12-12', 'todo', 'low', 't', 'Interview 5+ students and sketch the workspace flow.'],
  ['tk8', JOINABLE_TEAM_ID, 'Duplicate-idea detector', 'sg7', '2026-12-15', 'todo', 'medium', 'd', 'NLP similarity check between a new idea and the archive of prior projects.'],
  ['tk9', JOINABLE_TEAM_ID, 'REST API documentation', 'sg3', '2026-11-26', 'submitted', 'low', 't', 'Document every endpoint with request/response examples.'],
  ['mt1', 'IG-2026-5543', 'Dataset collection & labelling', 'mv2', '2026-11-08', 'completed', 'high', 'd'],
  ['mt2', 'IG-2026-5543', 'CNN model architecture', 'mv3', '2026-11-14', 'completed', 'high', 'd'],
  ['mt3', 'IG-2026-5543', 'Preprocessing pipeline', 'mv2', '2026-11-27', 'submitted', 'high', 't'],
  ['mt4', 'IG-2026-5543', 'REST API for model inference', 'mv4', '2026-12-05', 'inprogress', 'medium', 't'],
  ['mt5', 'IG-2026-5543', 'Dashboard UI wireframes', 'mv1', '2026-12-08', 'todo', 'medium', 't'],
  ['at1', 'IG-2026-9914', 'Arabic tokenizer integration', 'an2', '2026-10-25', 'completed', 'high', 'd'],
  ['at2', 'IG-2026-9914', 'Sentiment analysis API', 'an2', '2026-11-02', 'completed', 'high', 'd'],
  ['at3', 'IG-2026-9914', 'Platform UI components', 'an1', '2026-11-05', 'completed', 'medium', 't'],
  ['at4', 'IG-2026-9914', 'API documentation', 'an3', '2026-11-15', 'completed', 'medium', 't'],
  ['at5', 'IG-2026-9914', 'Final NLP pipeline & deployment', 'an2', '2026-12-03', 'inprogress', 'high', 'd'],
]

export const SEED_TASKS: Task[] = TASK_ROWS.map(([id, teamId, title, assigneeId, deadline, status, priority, by, description]) => ({
  id, teamId, title, assigneeId, deadline, status, priority,
  assigneeName: SEED_STUDENTS.find(x => x.id === assigneeId)!.name,
  section: SEED_STUDENTS.find(x => x.id === assigneeId)!.section,
  description: description ?? '',
  createdAt: '2026-11-01',
  createdBy: by === 'd' ? DOCTOR_OF[teamId] : TA_OF[teamId],
  createdByRole: by === 'd' ? 'Doctor' : 'Teaching Assistant',
  ...(status === 'submitted' || status === 'completed'
    ? { submission: { fileName: `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`, fileSize: '1.1 MB', uploadedAt: deadline } }
    : {}),
}))

// ─────────────────────────────────────────
// Meetings
// ─────────────────────────────────────────

const att = (attended: string[], absent: string[]): Meeting['attendance'] => ({
  ...Object.fromEntries(attended.map(id => [id, 'attended' as const])),
  ...Object.fromEntries(absent.map(id => [id, 'absent' as const])),
})

export const SEED_MEETINGS: Meeting[] = [
  { id: 'm1', teamId: JOINABLE_TEAM_ID, title: 'Weekly Progress Review', date: '2026-12-03', time: '2:00 PM', duration: '1 hour', createdBy: supName('d1'), createdByRole: 'Doctor', link: 'https://meet.google.com/abc-def-ghi', status: 'upcoming', description: 'Review sprint progress and blockers with the whole team.' },
  { id: 'm2', teamId: JOINABLE_TEAM_ID, title: 'Frontend–Backend API Sync', date: '2026-12-01', time: '3:00 PM', duration: '45 min', createdBy: 'Youssef Mahmoud', createdByRole: 'Team Leader', link: 'https://meet.google.com/xyz-123-456', status: 'upcoming', description: 'Agree on the API contracts for the dashboard.' },
  { id: 'm3', teamId: JOINABLE_TEAM_ID, title: 'Sprint Planning — Week 8', date: '2026-11-23', time: '10:00 AM', duration: '2 hours', createdBy: 'Youssef Mahmoud', createdByRole: 'Team Leader', link: 'https://meet.google.com/pqr-789-012', status: 'completed', description: 'Plan the next two weeks.', attendance: att(['sg1', 'sg2', 'sg3', 'sg4', 'sg5', 'sg6'], ['sg7']) },
  { id: 'm4', teamId: JOINABLE_TEAM_ID, title: 'TA Review Session', date: '2026-12-05', time: '11:00 AM', duration: '1 hour', createdBy: supName('t1'), createdByRole: 'Teaching Assistant', link: 'https://meet.google.com/stu-345-678', status: 'pending', description: 'Technical review of the backend and AI modules.' },
  { id: 'm5', teamId: 'IG-2026-5543', title: 'Model Evaluation Review', date: '2026-12-02', time: '11:00 AM', duration: '1 hour', createdBy: supName('t5'), createdByRole: 'Teaching Assistant', link: 'https://meet.google.com/med-111-222', status: 'upcoming' },
  { id: 'm6', teamId: 'IG-2026-9914', title: 'Demo Rehearsal', date: '2026-12-07', time: '1:00 PM', duration: '45 min', createdBy: supName('d5'), createdByRole: 'Doctor', link: 'https://meet.google.com/nlp-333-444', status: 'upcoming' },
  // Past meetings with attendance (only the team's students are recorded).
  { id: 'm7', teamId: JOINABLE_TEAM_ID, title: 'Technical Check-in', date: '2026-11-26', time: '1:00 PM', duration: '45 min', createdBy: supName('t1'), createdByRole: 'Teaching Assistant', link: 'https://meet.google.com/tch-901-234', status: 'completed', description: 'Walk through the backend and AI integration.', attendance: att(['sg1', 'sg2', 'sg4', 'sg6', 'sg7'], ['sg3', 'sg5']) },
  { id: 'm8', teamId: JOINABLE_TEAM_ID, title: 'Progress Review', date: '2026-11-30', time: '2:00 PM', duration: '1 hour', createdBy: supName('d1'), createdByRole: 'Doctor', link: 'https://meet.google.com/abc-def-ghi', status: 'completed', description: 'Review sprint progress and blockers with the whole team.', attendance: att(['sg1', 'sg2', 'sg4', 'sg5', 'sg6'], ['sg3', 'sg7']) },
  { id: 'm9', teamId: 'IG-2026-5543', title: 'Dataset Review', date: '2026-11-20', time: '11:00 AM', duration: '1 hour', createdBy: supName('t5'), createdByRole: 'Teaching Assistant', link: 'https://meet.google.com/med-111-222', status: 'completed', attendance: att(['mv1', 'mv2', 'mv3', 'mv4'], ['mv5']) },
  { id: 'm10', teamId: 'IG-2026-5543', title: 'Progress Review', date: '2026-11-27', time: '12:00 PM', duration: '1 hour', createdBy: supName('d1'), createdByRole: 'Doctor', link: 'https://meet.google.com/med-111-222', status: 'completed', attendance: att(['mv1', 'mv2', 'mv5'], ['mv3', 'mv4']) },
  { id: 'm11', teamId: 'IG-2026-9914', title: 'Sprint Planning', date: '2026-11-18', time: '10:00 AM', duration: '1 hour', createdBy: supName('d5'), createdByRole: 'Doctor', link: 'https://meet.google.com/nlp-333-444', status: 'completed', attendance: att(['an1', 'an2', 'an3', 'an4'], []) },
  { id: 'm12', teamId: 'IG-2026-9914', title: 'Technical Check-in', date: '2026-11-25', time: '1:00 PM', duration: '45 min', createdBy: supName('t1'), createdByRole: 'Teaching Assistant', link: 'https://meet.google.com/nlp-333-444', status: 'completed', attendance: att(['an1', 'an2', 'an3'], ['an4']) },
]

// ─────────────────────────────────────────
// Team channels
// ─────────────────────────────────────────

const msg = (id: string, senderId: string, content: string, timestamp: string, date: string, attachments?: Message['attachments']): Message => {
  const sender = SEED_STUDENTS.find(x => x.id === senderId)
  return { id, senderId, senderName: sender?.name ?? 'Unknown', avatar: sender?.avatar ?? '?', content, timestamp, date, attachments }
}

export const SEED_CHANNELS: Record<string, Partial<Record<ChannelId, Message[]>>> = {
  [JOINABLE_TEAM_ID]: {
    general: [
      msg('g1', 'sg1', 'Hey team! I uploaded the new design mockups. Let me know what you think 🎨', '10:32 AM', '2026-11-27'),
      msg('g2', 'sg4', 'Auth endpoints are ready — Sara, you can start the integration.', '10:45 AM', '2026-11-27'),
      msg('g3', 'sg3', 'Started integrating auth. Found one CORS issue, already fixed.', '11:02 AM', '2026-11-27', [{ name: 'auth-integration-notes.md', size: '2.3 KB', type: 'doc' }]),
      msg('g4', 'sg6', 'The matching model is at 78% accuracy on the test set 📈', '11:30 AM', '2026-11-28'),
      msg('g5', 'sg1', 'Dr. Ahmed scheduled the progress review for Thursday 2 PM. Please be there 🙏', '2:00 PM', '2026-11-28'),
    ],
    uiux: [
      msg('u1', 'sg1', 'Figma file updated with the new component variants.', '9:15 AM', '2026-11-27', [{ name: 'IG-Design-System-v3.fig', size: '8.2 MB', type: 'figma' }]),
      msg('u2', 'sg7', 'Love the new cards. The modal close button feels small on mobile.', '9:45 AM', '2026-11-27'),
    ],
    frontend: [
      msg('f1', 'sg2', 'Routing is done with lazy-loaded pages. Bundle went down 18%.', '8:00 AM', '2026-11-27'),
      msg('f2', 'sg3', 'Should we move global state to Redux Toolkit as in the proposal?', '11:00 AM', '2026-11-28'),
    ],
    backend: [
      msg('b1', 'sg4', 'API docs are live at /api/docs.', '11:00 AM', '2026-11-27'),
      msg('b2', 'sg5', 'MongoDB collections seeded with test data ✅', '11:45 AM', '2026-11-27'),
    ],
    ai: [
      msg('a1', 'sg6', 'Switching to a hybrid matching approach — content-based + feedback.', '10:00 AM', '2026-11-27'),
      msg('a2', 'sg7', 'Duplicate detector uses sentence embeddings against the project archive.', '11:00 AM', '2026-11-28'),
    ],
  },
  'IG-2026-5543': {
    general: [msg('mg1', 'mv2', 'Preprocessing pipeline submitted for review.', '9:10 AM', '2026-11-27')],
  },
  'IG-2026-9914': {
    general: [msg('ag1', 'an2', 'NLP pipeline is ready for integration testing.', '10:05 AM', '2026-11-27')],
  },
}

// ─────────────────────────────────────────
// Notifications (what each role sees on first sign-in)
// ─────────────────────────────────────────

export const SEED_NOTIFICATIONS: Notification[] = [
  { id: 'ns1', audience: 'student', type: 'project', title: 'Welcome to IntelliGrad', body: 'Start by creating a team or joining one with its Team ID.', createdAt: '2026-11-28T08:00:00', read: false },
  { id: 'nd1', audience: 'doctor', type: 'supervisor', title: 'New supervision request', body: 'VisionEdu asked you to supervise “Adaptive Video Learning Platform”.', createdAt: '2026-11-10T09:00:00', read: false },
  { id: 'nd2', audience: 'doctor', type: 'supervisor', title: 'New supervision request', body: 'DataBridge asked you to supervise “Real-Time Academic Analytics Dashboard”.', createdAt: '2026-11-08T12:00:00', read: false },
  { id: 'nd3', audience: 'doctor', type: 'task', title: 'Work submitted for review', body: 'Fatma Hassan (MedVision) submitted “Preprocessing pipeline”.', createdAt: '2026-11-27T09:10:00', read: false },
  { id: 'nt1', audience: 'ta', type: 'supervisor', title: 'New supervision request', body: 'VisionEdu asked you to be their Teaching Assistant.', createdAt: '2026-11-10T09:00:00', read: false },
  { id: 'nt2', audience: 'ta', type: 'task', title: 'Work submitted for review', body: 'Sara Adel (SmartGrad AI) submitted “REST API documentation”.', createdAt: '2026-11-26T16:00:00', read: false },
]
