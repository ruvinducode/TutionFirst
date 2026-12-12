import type { Announcement, Course, CourseImageKey, CourseSubject } from '../types/institute';

export const IMAGE_ASSETS: Record<CourseImageKey, { src: string; alt: string }> = {
  campus: {
    src: '/src/assets/images/hero_tutionfirst_campus_1797081755515.jpg',
    alt: 'TutionFirst seminar hall with students studying at oak tables near a sunlit glass courtyard',
  },
  mathematics: {
    src: '/src/assets/images/course_mathematics_1797081754936.jpg',
    alt: 'Open advanced mathematics notebook with geometric constructions and brass compass',
  },
  physics: {
    src: '/src/assets/images/course_physics_lab_1797081757932.jpg',
    alt: 'Optical glass prism casting a light spectrum beside a brass vernier caliper',
  },
  chemistry: {
    src: '/src/assets/images/course_chemistry_1797081755731.jpg',
    alt: 'Borosilicate titration burette and cobalt solution flask on a limestone laboratory counter',
  },
  computer_science: {
    src: '/src/assets/images/course_computer_science_1797081756279.jpg',
    alt: 'Modern study desk with algorithmic graph diagrams and structured flowchart notes',
  },
};

export interface SeedCourseInput {
  id: string;
  code: string;
  title: string;
  subject: Course['subject'];
  gradeLevel: string;
  mode: Course['mode'];
  instructorName: string;
  schedule: string;
  monthlyFee: number;
  seatsTotal: number;
  seatsEnrolled: number;
  summary: string;
  imageKey: CourseImageKey;
  isActive: boolean;
}

export const DEFAULT_CATALOG_COURSES: SeedCourseInput[] = [
  {
    id: 'mth_1201',
    code: 'MTH-1201',
    title: 'Further Calculus & Linear Algebra',
    subject: 'Mathematics',
    gradeLevel: 'Grade 11–12 / A-Level',
    mode: 'Hybrid',
    instructorName: 'Dr. Aravinda Perera',
    schedule: 'Tue & Thu · 16:30–18:30',
    monthlyFee: 145,
    seatsTotal: 28,
    seatsEnrolled: 22,
    summary:
      'Rigorous problem-solving cohort covering differential equations, vectors, matrices, and timed past-paper mock drills.',
    imageKey: 'mathematics',
    isActive: true,
  },
  {
    id: 'phy_1204',
    code: 'PHY-1204',
    title: 'Classical Mechanics & Optics Studio',
    subject: 'Physics',
    gradeLevel: 'Grade 11–12 / A-Level',
    mode: 'In-Person',
    instructorName: 'Prof. Hannah Lindholm',
    schedule: 'Mon & Wed · 17:00–19:00',
    monthlyFee: 160,
    seatsTotal: 24,
    seatsEnrolled: 19,
    summary:
      'Hands-on experimental workshops paired with analytical derivations for rotational dynamics, wave interference, and fields.',
    imageKey: 'physics',
    isActive: true,
  },
  {
    id: 'chm_1102',
    code: 'CHM-1102',
    title: 'Organic Synthesis & Quantitative Analysis',
    subject: 'Chemistry',
    gradeLevel: 'Grade 11–12 / IB HL',
    mode: 'In-Person',
    instructorName: 'Dr. Kavitha Ramanathan',
    schedule: 'Wed & Fri · 16:00–18:00',
    monthlyFee: 155,
    seatsTotal: 22,
    seatsEnrolled: 17,
    summary:
      'Structured mastery of reaction mechanisms, stoichiometry, volumetric titrations, and spectroscopy exam rubrics.',
    imageKey: 'chemistry',
    isActive: true,
  },
  {
    id: 'csc_1008',
    code: 'CSC-1008',
    title: 'Algorithms, Data Structures & Python',
    subject: 'Computer Science',
    gradeLevel: 'Grade 10–12 / AP CS',
    mode: 'Live Online',
    instructorName: 'Eng. Daniel Okafor',
    schedule: 'Sat & Sun · 10:00–12:00',
    monthlyFee: 135,
    seatsTotal: 30,
    seatsEnrolled: 24,
    summary:
      'Graph traversal, dynamic programming, relational database modeling, and code review clinics for competitive exams.',
    imageKey: 'computer_science',
    isActive: true,
  },
  {
    id: 'bio_1105',
    code: 'BIO-1105',
    title: 'Cellular Physiology & Genetics Seminar',
    subject: 'Biology',
    gradeLevel: 'Grade 11–12 / Pre-Med',
    mode: 'Hybrid',
    instructorName: 'Dr. Miriam Al-Mansoor',
    schedule: 'Tue & Sat · 14:00–16:00',
    monthlyFee: 140,
    seatsTotal: 26,
    seatsEnrolled: 18,
    summary:
      'Focused preparation in molecular genetics, metabolic pathways, and structured essay argumentation for medical tracks.',
    imageKey: 'campus',
    isActive: true,
  },
  {
    id: 'eco_1003',
    code: 'ECO-1003',
    title: 'Microeconomics & Econometric Reasoning',
    subject: 'Economics',
    gradeLevel: 'Grade 11–12 / A-Level',
    mode: 'Live Online',
    instructorName: 'Claire Henderson, MSc',
    schedule: 'Thu & Sat · 18:30–20:00',
    monthlyFee: 120,
    seatsTotal: 32,
    seatsEnrolled: 21,
    summary:
      'Market equilibrium modeling, fiscal policy case studies, and quantitative data-response writing for top exam bands.',
    imageKey: 'mathematics',
    isActive: true,
  },
];

export interface SyllabusDetail {
  weeklyHours: string;
  roomOrHall: string;
  assessmentSplit: string;
  modules: string[];
  studyMaterials: string[];
}

export const SUBJECT_SYLLABUS_MAP: Record<CourseSubject, SyllabusDetail> = {
  Mathematics: {
    weeklyHours: '4.0 hrs/week + 1 hr problem clinic',
    roomOrHall: 'Hall A-204 & Live Stream Studio',
    assessmentSplit: '60% Timed Mock Papers · 40% Weekly Problem Sets',
    modules: [
      'Module 1: Multivariable Differentiation & Series Convergence',
      'Module 2: Differential Equations & Mathematical Modeling',
      'Module 3: Eigenvalues, Vector Spaces & Transformations',
      'Module 4: Examiner Marking Schemes & Past Paper Drills',
    ],
    studyMaterials: [
      'TutionFirst Formula & Proof Compendium (PDF)',
      'Annotated 10-Year Past Paper Question Bank',
      'Weekly Diagnostic Solution Walkthroughs',
    ],
  },
  Physics: {
    weeklyHours: '4.0 hrs/week + 1.5 hr bench lab',
    roomOrHall: 'Optics & Mechanics Studio B-102',
    assessmentSplit: '50% Theory Papers · 30% Practical Lab · 20% Quizzes',
    modules: [
      'Module 1: Rotational Kinematics, Torque & Angular Momentum',
      'Module 2: Harmonic Oscillations, Diffraction & Interferometry',
      'Module 3: Gravitational, Electric & Magnetic Field Analysis',
      'Module 4: Error Propagation & Practical Apparatus Exam Prep',
    ],
    studyMaterials: [
      'Experimental Uncertainty & Graph Plotting Guide',
      'Structured Derivation Workbook (Vol. I & II)',
      'Timed Multiple-Choice Speed Drills',
    ],
  },
  Chemistry: {
    weeklyHours: '4.0 hrs/week + 1.5 hr wet lab',
    roomOrHall: 'Quantitative Chemistry Lab C-108',
    assessmentSplit: '55% Structured Papers · 25% Titration Practicals · 20% Synthesis',
    modules: [
      'Module 1: Reaction Kinetics, Equilibria & Acid-Base Titrations',
      'Module 2: Organic Reaction Pathways & Stereochemistry',
      'Module 3: IR, Mass & NMR Spectroscopy Interpretation',
      'Module 4: Energetics, Electrochemistry & Full Mock Exams',
    ],
    studyMaterials: [
      'Organic Synthesis Pathway Wall Chart & Flashcards',
      'Volumetric Analysis Lab Protocol Manual',
      'Spectroscopy Problem Packet with Mark Schemes',
    ],
  },
  'Computer Science': {
    weeklyHours: '4.0 hrs/week + live code review',
    roomOrHall: 'Live Online Studio & Lab D-301',
    assessmentSplit: '50% Algorithmic Theory · 50% Timed Coding Assessments',
    modules: [
      'Module 1: Complexity Analysis, Recursion & Sorting Patterns',
      'Module 2: Trees, Graphs, Shortest Paths & Dynamic Programming',
      'Module 3: Relational Normalization, SQL & System Architecture',
      'Module 4: Timed Pseudocode & Python Exam Simulations',
    ],
    studyMaterials: [
      'Python Data Structures & Complexity Reference Sheet',
      '45 Curated Exam-Style Coding Challenges',
      'Database Normalization & Trace Table Workbook',
    ],
  },
  Biology: {
    weeklyHours: '4.0 hrs/week + microscopy seminar',
    roomOrHall: 'Life Sciences Seminar Hall B-205',
    assessmentSplit: '65% Structured & Essay Papers · 35% Data Analysis',
    modules: [
      'Module 1: Cellular Ultrastructure, Membranes & Transport',
      'Module 2: Enzyme Kinetics, Cellular Respiration & Photosynthesis',
      'Module 3: Molecular Genetics, Transcription & Gene Regulation',
      'Module 4: Synoptic Essay Clinics & Experimental Data Interpretation',
    ],
    studyMaterials: [
      'High-Resolution Cellular Diagram & Labeling Atlas',
      'Mark-Scheme Keyword Bank for Long-Response Essays',
      'Genetics Pedigree & Chi-Square Practice Workbook',
    ],
  },
  Economics: {
    weeklyHours: '3.0 hrs/week + essay review clinic',
    roomOrHall: 'Live Online Seminar Room E-02',
    assessmentSplit: '50% Data Response · 50% Evaluative Essays',
    modules: [
      'Module 1: Price Mechanism, Elasticity & Market Failures',
      'Module 2: Market Structures, Game Theory & Labor Markets',
      'Module 3: Macroeconomic Policy, Inflation & Trade Balances',
      'Module 4: High-Band Evaluation Frameworks & Data Essays',
    ],
    studyMaterials: [
      'Precision Diagramming Handbook (Micro & Macro)',
      '2025–26 Global Policy Case Study Dossier',
      '25-Mark Essay Rubric & Annotated Model Scripts',
    ],
  },
};

export const SUBJECT_ICON_MAP: Record<CourseSubject, string> = {
  Mathematics: 'bi-calculator',
  Physics: 'bi-compass',
  Chemistry: 'bi-moisture',
  'Computer Science': 'bi-cpu',
  Biology: 'bi-flower1',
  Economics: 'bi-graph-up-arrow',
};

export const WEEKLY_TIMETABLE_SLOTS = [
  {
    day: 'Monday',
    short: 'Mon',
    sessions: [
      {
        time: '17:00 – 19:00',
        code: 'PHY-1204',
        title: 'Classical Mechanics & Optics Studio',
        instructor: 'Prof. Hannah Lindholm',
        location: 'Studio Lab B-102 (In-Person)',
        subject: 'Physics' as CourseSubject,
      },
      {
        time: '19:15 – 20:15',
        code: 'MTH-CLINIC',
        title: 'Drop-In Calculus Problem Clinic',
        instructor: 'Dr. Aravinda Perera',
        location: 'Hall A-204 & Hybrid Stream',
        subject: 'Mathematics' as CourseSubject,
      },
    ],
  },
  {
    day: 'Tuesday',
    short: 'Tue',
    sessions: [
      {
        time: '14:00 – 16:00',
        code: 'BIO-1105',
        title: 'Cellular Physiology & Genetics Seminar',
        instructor: 'Dr. Miriam Al-Mansoor',
        location: 'Seminar Hall B-205 (Hybrid)',
        subject: 'Biology' as CourseSubject,
      },
      {
        time: '16:30 – 18:30',
        code: 'MTH-1201',
        title: 'Further Calculus & Linear Algebra',
        instructor: 'Dr. Aravinda Perera',
        location: 'Hall A-204 (Hybrid)',
        subject: 'Mathematics' as CourseSubject,
      },
    ],
  },
  {
    day: 'Wednesday',
    short: 'Wed',
    sessions: [
      {
        time: '16:00 – 18:00',
        code: 'CHM-1102',
        title: 'Organic Synthesis & Quantitative Analysis',
        instructor: 'Dr. Kavitha Ramanathan',
        location: 'Chemistry Lab C-108 (In-Person)',
        subject: 'Chemistry' as CourseSubject,
      },
      {
        time: '17:00 – 19:00',
        code: 'PHY-1204',
        title: 'Classical Mechanics & Optics Studio',
        instructor: 'Prof. Hannah Lindholm',
        location: 'Studio Lab B-102 (In-Person)',
        subject: 'Physics' as CourseSubject,
      },
    ],
  },
  {
    day: 'Thursday',
    short: 'Thu',
    sessions: [
      {
        time: '16:30 – 18:30',
        code: 'MTH-1201',
        title: 'Further Calculus & Linear Algebra',
        instructor: 'Dr. Aravinda Perera',
        location: 'Hall A-204 (Hybrid)',
        subject: 'Mathematics' as CourseSubject,
      },
      {
        time: '18:30 – 20:00',
        code: 'ECO-1003',
        title: 'Microeconomics & Econometric Reasoning',
        instructor: 'Claire Henderson, MSc',
        location: 'Online Seminar Room E-02',
        subject: 'Economics' as CourseSubject,
      },
    ],
  },
  {
    day: 'Friday',
    short: 'Fri',
    sessions: [
      {
        time: '16:00 – 18:00',
        code: 'CHM-1102',
        title: 'Organic Synthesis & Quantitative Analysis',
        instructor: 'Dr. Kavitha Ramanathan',
        location: 'Chemistry Lab C-108 (In-Person)',
        subject: 'Chemistry' as CourseSubject,
      },
      {
        time: '18:15 – 19:30',
        code: 'EXAM-MOCK',
        title: 'Timed Past-Paper Proctored Practice',
        instructor: 'Academic Registrar Team',
        location: 'Main Exam Hall A-101',
        subject: 'Mathematics' as CourseSubject,
      },
    ],
  },
  {
    day: 'Saturday',
    short: 'Sat',
    sessions: [
      {
        time: '10:00 – 12:00',
        code: 'CSC-1008',
        title: 'Algorithms, Data Structures & Python',
        instructor: 'Eng. Daniel Okafor',
        location: 'Live Online Coding Studio',
        subject: 'Computer Science' as CourseSubject,
      },
      {
        time: '14:00 – 16:00',
        code: 'BIO-1105',
        title: 'Cellular Physiology & Genetics Seminar',
        instructor: 'Dr. Miriam Al-Mansoor',
        location: 'Seminar Hall B-205 (Hybrid)',
        subject: 'Biology' as CourseSubject,
      },
      {
        time: '18:30 – 20:00',
        code: 'ECO-1003',
        title: 'Microeconomics & Econometric Reasoning',
        instructor: 'Claire Henderson, MSc',
        location: 'Online Seminar Room E-02',
        subject: 'Economics' as CourseSubject,
      },
    ],
  },
  {
    day: 'Sunday',
    short: 'Sun',
    sessions: [
      {
        time: '10:00 – 12:00',
        code: 'CSC-1008',
        title: 'Algorithms, Data Structures & Python',
        instructor: 'Eng. Daniel Okafor',
        location: 'Live Online Coding Studio',
        subject: 'Computer Science' as CourseSubject,
      },
    ],
  },
];

export const SUBJECT_OUTCOMES_DATA = [
  { subject: 'Mathematics', distinctionRate: 95, cohortSize: 380, topBoard: 'Cambridge A-Level / IB HL' },
  { subject: 'Physics', distinctionRate: 93, cohortSize: 290, topBoard: 'Cambridge A-Level' },
  { subject: 'Chemistry', distinctionRate: 91, cohortSize: 265, topBoard: 'IB Higher Level / A-Level' },
  { subject: 'Computer Science', distinctionRate: 97, cohortSize: 240, topBoard: 'AP CS A / A-Level' },
  { subject: 'Biology', distinctionRate: 92, cohortSize: 185, topBoard: 'Pre-Med / A-Level' },
  { subject: 'Economics', distinctionRate: 94, cohortSize: 120, topBoard: 'A-Level Economics' },
];

export const CAMPUS_HIGHLIGHTS = [
  {
    icon: 'bi-building-check',
    title: 'Small-Cohort Seminar Halls',
    detail: 'Acoustically treated 24-seat glass classrooms with dual projection boards and ergonomic study desks.',
  },
  {
    icon: 'bi-eyedropper',
    title: 'Dedicated Wet & Optics Labs',
    detail: 'Full titration benches, optical benches, oscilloscopes, and supervised practical examination stations.',
  },
  {
    icon: 'bi-broadcast',
    title: 'Hybrid Broadcast Recording',
    detail: 'Every hybrid lecture is streamed in HD with synchronized digital whiteboard exports inside the Student Portal.',
  },
  {
    icon: 'bi-shield-check',
    title: 'Digital Bursar & Receipts',
    detail: 'Transparent monthly tuition billing with card, bank transfer, or wallet settlement and instant printable receipts.',
  },
];

export const DEFAULT_ANNOUNCEMENTS: Omit<Announcement, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'ann_term1_mock',
    title: 'Winter Term Mock Examination Timetable Released',
    category: 'Exam Schedule',
    body: 'Full-syllabus proctored mock examinations for Mathematics, Physics, Chemistry, and Computer Science run January 14–22, 2027. Seating rosters are posted inside the Student Portal.',
    audience: 'all',
    publishedBy: 'Academic Registrar',
  },
  {
    id: 'ann_fee_portal',
    title: 'Online Monthly Fee Payment Window Open for Term 1',
    category: 'Fee Notice',
    body: 'Enrolled students can settle monthly tuition invoices directly inside the Student Portal with instant downloadable digital receipts. Early settlement closes on the 10th of each month.',
    audience: 'all',
    publishedBy: 'Bursar Office',
  },
];

export const FACULTY_PROFILES = [
  {
    name: 'Dr. Aravinda Perera',
    department: 'Mathematics',
    icon: 'bi-calculator',
    credentials: 'PhD Applied Mathematics · 14 years teaching A-Level & Olympiad cohorts',
    officeHours: 'Tue & Thu · 15:30–16:20 · Room A-204',
    metric: '95% A/A* pass rate in 2025–26',
  },
  {
    name: 'Prof. Hannah Lindholm',
    department: 'Physics',
    icon: 'bi-compass',
    credentials: 'MPhil Experimental Physics · Former National Curriculum Examiner',
    officeHours: 'Mon & Wed · 16:00–16:50 · Lab B-102',
    metric: '420+ students placed in STEM degrees',
  },
  {
    name: 'Dr. Kavitha Ramanathan',
    department: 'Chemistry',
    icon: 'bi-moisture',
    credentials: 'PhD Organic Chemistry · Lab Assessment Coordinator',
    officeHours: 'Wed & Fri · 15:00–15:50 · Lab C-108',
    metric: '91% distinction rate on practical papers',
  },
  {
    name: 'Eng. Daniel Okafor',
    department: 'Computer Science',
    icon: 'bi-cpu',
    credentials: 'MEng Software Systems · Lead Algorithms Instructor',
    officeHours: 'Sat · 12:15–13:15 · Online Clinic',
    metric: '97% distinction rate across AP & A-Level CS',
  },
];

export const STUDENT_TESTIMONIALS = [
  {
    quote:
      'Before joining TutionFirst, I struggled with integration techniques and timed paper pacing. Weekly clinic sheets and Dr. Perera’s structured marking feedback moved my mock scores from 64% to 92% in two terms.',
    name: 'Nethmi Jayawardena',
    role: 'A-Level Mathematics & Physics Alumna',
    outcome: 'Admitted to Imperial College London, Mechanical Engineering (2026)',
  },
  {
    quote:
      'Having my class timetable, attendance record, and online fee receipts in one student portal saved my parents hours every month. The small-group Chemistry lab tutorials made titration calculations second nature.',
    name: 'Rohan Deshmukh',
    role: 'IB Higher Level Chemistry & Biology Student',
    outcome: 'Achieved 43/45 IB Diploma score (2026)',
  },
];
