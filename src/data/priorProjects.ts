import type { PriorProject } from './models'

/**
 * Archive of graduation projects from previous cohorts.
 * The AI idea validation compares every new idea against this list
 * (the proposal: "Submitted ideas are checked against prior projects; duplicates are auto-rejected").
 */
export const PRIOR_PROJECTS: PriorProject[] = [
  { title: 'Smart Attendance System Using Face Recognition', year: '2025–2026', description: 'Automatic student attendance in lecture halls using face recognition from classroom cameras.' },
  { title: 'University Chatbot for Student Services', year: '2025–2026', description: 'An Arabic and English chatbot that answers student questions about registration, schedules and faculty services.' },
  { title: 'Online Exam Proctoring with Computer Vision', year: '2024–2025', description: 'Detects cheating during online exams using webcam video, eye tracking and computer vision.' },
  { title: 'Skin Lesion Classification App', year: '2024–2025', description: 'Mobile application that classifies skin lesions from photos using deep learning to support early diagnosis.' },
  { title: 'Graduation Project Management Portal', year: '2023–2024', description: 'A web portal where students submit graduation project ideas, form teams and track tasks with supervisors.' },
  { title: 'Smart Parking Using IoT Sensors', year: '2023–2024', description: 'IoT sensors detect free parking spots on campus and show them in a mobile application.' },
  { title: 'Medical Report Summarization', year: '2024–2025', description: 'NLP model that summarizes long medical reports into short structured summaries for doctors.' },
  { title: 'E-Learning Adaptive Quiz Platform', year: '2023–2024', description: 'Online quizzes that adapt question difficulty to each student’s performance.' },
  { title: 'Fake News Detection for Arabic Social Media', year: '2024–2025', description: 'Classifies Arabic social media posts as real or fake news using NLP and machine learning.' },
  { title: 'Library Book Recommendation System', year: '2022–2023', description: 'Recommends library books to students based on their borrowing history and course enrolments.' },
]
