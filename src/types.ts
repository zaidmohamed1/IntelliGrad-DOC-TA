export type Role = 'doctor' | 'ta' | 'student'

export type Screen =
  | 'signin'
  | 'forgot-email'
  | 'forgot-code'
  | 'reset-password'
  | 'role-selection'
  | 'register-basic'
  | 'register-academic'
  | 'register-interests'
  | 'register-review'
  | 'success'

export interface AppFormData {
  role: Role | null
  fullName: string
  email: string
  password: string
  confirmPassword: string
  profilePhotoUrl: string | null
  department: string
  academicPosition: string
  graduationYear: string
  taPosition: string
  studentId: string
  projectRole: '' | 'leader' | 'member'
  interests: string[]
  skills: string[]
  /** Student registration only: the profile was created; the flow stops on the Review page. */
  registrationComplete?: boolean
}

export const DEPARTMENTS = [
  'Computer Science',
  'Information Systems',
  'Information Technology',
  'Artificial Intelligence',
  'Software Engineering',
  'Other',
]

export const DOCTOR_POSITIONS = [
  'Professor',
  'Associate Professor',
  'Assistant Professor',
  'Lecturer',
  'Senior Lecturer',
  'Research Fellow',
]

export const TA_POSITIONS = [
  'Teaching Assistant',
  'Senior Teaching Assistant',
  'Research Assistant',
  'Lab Instructor',
]

export const DOCTOR_INTERESTS = [
  'Artificial Intelligence',
  'Machine Learning',
  'Deep Learning',
  'Data Science',
  'Computer Vision',
  'Natural Language Processing',
  'Cybersecurity',
  'Software Engineering',
  'Web Development',
  'Mobile Development',
  'Databases',
  'Computer Networks',
  'Cloud Computing',
  'IoT',
  'Computer Graphics',
  'Human-Computer Interaction',
  'Other',
]

export const TA_INTERESTS = [
  'Artificial Intelligence',
  'Machine Learning',
  'Data Science',
  'Software Engineering',
  'Web Development',
  'Mobile Development',
  'Cybersecurity',
  'Databases',
  'Computer Networks',
  'Cloud Computing',
  'Algorithms & Data Structures',
  'Operating Systems',
  'Computer Architecture',
  'Other',
]

export const STUDENT_INTERESTS = [
  'Artificial Intelligence',
  'Machine Learning',
  'Data Science',
  'Cybersecurity',
  'Web Development',
  'Mobile Development',
  'Software Engineering',
  'Game Development',
  'Computer Networks',
  'Cloud Computing',
  'IoT',
  'Computer Vision',
  'NLP',
  'Databases',
  'UI/UX',
  'Algorithms',
  'Other',
]

export const ROLE_LABELS: Record<Role, string> = {
  doctor: 'Doctor / Professor',
  ta: 'Teaching Assistant',
  student: 'Student',
}

export const STEPS = [
  { key: 'register-basic', label: 'Basic Info', short: 'Basic' },
  { key: 'register-academic', label: 'Academic Info', short: 'Academic' },
  { key: 'register-interests', label: 'Interests', short: 'Interests' },
  { key: 'register-review', label: 'Review', short: 'Review' },
] as const

export type StepKey = typeof STEPS[number]['key']
