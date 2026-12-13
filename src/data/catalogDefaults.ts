import type { Announcement, Course, CourseImageKey, CourseSubject } from '../types/institute';

export function formatLkr(amount: number): string {
  return `Rs. ${Number(amount || 0).toLocaleString('en-LK')}`;
}

export const IMAGE_ASSETS: Record<CourseImageKey, { src: string; alt: string }> = {
  campus: {
    src: '/src/assets/images/hero_tutionfirst_campus_1797081755515.jpg',
    alt: 'TutionFirst Sri Lanka lecture hall with students studying at modern desks',
  },
  mathematics: {
    src: '/src/assets/images/course_mathematics_1797081754936.jpg',
    alt: 'Combined Mathematics notebook with geometric diagrams and past paper formulas',
  },
  physics: {
    src: '/src/assets/images/course_physics_lab_1797081757932.jpg',
    alt: 'Optical glass prism casting a light spectrum beside a brass vernier caliper',
  },
  chemistry: {
    src: '/src/assets/images/course_chemistry_1797081755731.jpg',
    alt: 'Titration burette and laboratory glassware for G.C.E. A/L Chemistry practicals',
  },
  computer_science: {
    src: '/src/assets/images/course_computer_science_1797081756279.jpg',
    alt: 'Study desk with ICT logic gates, Python algorithms, and flowchart diagrams',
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
    id: 'cmt_2026',
    code: 'CMT-2026',
    title: 'G.C.E. A/L Combined Mathematics (Theory & Paper Class)',
    subject: 'Combined Maths',
    gradeLevel: 'G.C.E. A/L (Grade 12–13)',
    mode: 'Hybrid',
    instructorName: 'Mr. Aravinda Perera',
    schedule: 'Tue & Thu · 15:30–18:00',
    monthlyFee: 4000,
    seatsTotal: 40,
    seatsEnrolled: 32,
    summary:
      'Complete Pure & Applied Mathematics coverage aligned with the NIE syllabus, weekly timed paper classes, and 20-year Dept. of Examinations past paper discussions.',
    imageKey: 'mathematics',
    isActive: true,
  },
  {
    id: 'phy_2026',
    code: 'PHY-2026',
    title: 'G.C.E. A/L Physics (Theory, Practicals & MCQ Clinic)',
    subject: 'Physics',
    gradeLevel: 'G.C.E. A/L (Grade 12–13)',
    mode: 'Hybrid',
    instructorName: 'Mr. Kasun Wijesinghe',
    schedule: 'Mon & Wed · 15:30–18:00',
    monthlyFee: 4000,
    seatsTotal: 40,
    seatsEnrolled: 34,
    summary:
      'In-depth Mechanics, Oscillations, Fields, and Electronics paired with hands-on practical apparatus demonstrations and high-speed MCQ training.',
    imageKey: 'physics',
    isActive: true,
  },
  {
    id: 'chm_2026',
    code: 'CHM-2026',
    title: 'G.C.E. A/L Chemistry (General, Organic & Physical)',
    subject: 'Chemistry',
    gradeLevel: 'G.C.E. A/L (Grade 12–13)',
    mode: 'In-Person',
    instructorName: 'Ms. Kavitha Ramanathan',
    schedule: 'Wed & Fri · 15:30–18:00',
    monthlyFee: 4000,
    seatsTotal: 36,
    seatsEnrolled: 29,
    summary:
      'Structured mastery of Organic conversions, Equilibrium, Industrial Chemistry, volumetric titrations, and marking-scheme-based essay drills.',
    imageKey: 'chemistry',
    isActive: true,
  },
  {
    id: 'bio_2026',
    code: 'BIO-2026',
    title: 'G.C.E. A/L Biology (NIE Resource Book & Essay Class)',
    subject: 'Biology',
    gradeLevel: 'G.C.E. A/L (Grade 12–13)',
    mode: 'Hybrid',
    instructorName: 'Ms. Dilini Senanayake',
    schedule: 'Tue & Sat · 14:30–17:00',
    monthlyFee: 3800,
    seatsTotal: 38,
    seatsEnrolled: 31,
    summary:
      'Line-by-line NIE Resource Book analysis, Botany, Human Physiology, Molecular Biology, and point-by-point structured essay marking sessions.',
    imageKey: 'campus',
    isActive: true,
  },
  {
    id: 'ict_2026',
    code: 'ICT-2026',
    title: 'G.C.E. A/L ICT (Python, SQL, Logic Gates & Networking)',
    subject: 'ICT',
    gradeLevel: 'G.C.E. A/L (Grade 12–13)',
    mode: 'Live Online',
    instructorName: 'Mr. Nuwan Bandara',
    schedule: 'Sat & Sun · 08:30–11:00',
    monthlyFee: 3500,
    seatsTotal: 45,
    seatsEnrolled: 36,
    summary:
      'Practical Python programming, ER diagrams & SQL normalization, IP subnetting, Boolean algebra, and weekly online paper classes.',
    imageKey: 'computer_science',
    isActive: true,
  },
  {
    id: 'acc_2026',
    code: 'ACC-2026',
    title: 'G.C.E. A/L Accounting & Financial Statements',
    subject: 'Accounting',
    gradeLevel: 'G.C.E. A/L Commerce',
    mode: 'Hybrid',
    instructorName: 'Mr. Chamara Jayasinghe',
    schedule: 'Thu & Sat · 16:00–18:30',
    monthlyFee: 3500,
    seatsTotal: 40,
    seatsEnrolled: 28,
    summary:
      'SLFRS financial statements, Partnership & Company accounts, Costing, and timed exam-style accounting ledgers for top Z-score results.',
    imageKey: 'mathematics',
    isActive: true,
  },
  {
    id: 'olm_2026',
    code: 'OLM-2026',
    title: 'G.C.E. O/L Mathematics (Grade 10 & 11 Theory + Papers)',
    subject: 'O/L Mathematics',
    gradeLevel: 'G.C.E. O/L (Grade 10–11)',
    mode: 'Hybrid',
    instructorName: 'Mr. Thisara Gunasekara',
    schedule: 'Sat · 13:30–16:00',
    monthlyFee: 2800,
    seatsTotal: 40,
    seatsEnrolled: 33,
    summary:
      'Step-by-step mastery of Geometry theorems, Algebra, Trigonometry, Statistics, and Part I & II past papers targeting an A pass at G.C.E. O/L.',
    imageKey: 'mathematics',
    isActive: true,
  },
  {
    id: 'ols_2026',
    code: 'OLS-2026',
    title: 'G.C.E. O/L Science (Physics, Chemistry & Biology)',
    subject: 'O/L Science',
    gradeLevel: 'G.C.E. O/L (Grade 10–11)',
    mode: 'Hybrid',
    instructorName: 'Ms. Tharushi Wickramasinghe',
    schedule: 'Sun · 09:00–11:30',
    monthlyFee: 2800,
    seatsTotal: 40,
    seatsEnrolled: 30,
    summary:
      'Complete Grade 10 & 11 National Science syllabus with visual practical demonstrations, short-note packs, and provincial term-test paper drills.',
    imageKey: 'chemistry',
    isActive: true,
  },
  {
    id: 'ole_2026',
    code: 'OLE-2026',
    title: 'G.C.E. O/L English Language & Grammar Paper Class',
    subject: 'O/L English',
    gradeLevel: 'G.C.E. O/L (Grade 10–11)',
    mode: 'Live Online',
    instructorName: 'Ms. Sashini Fernando',
    schedule: 'Sun · 14:00–16:00',
    monthlyFee: 2500,
    seatsTotal: 35,
    seatsEnrolled: 24,
    summary:
      'Focused O/L English Paper I & II training covering grammar transformations, notice/letter writing, comprehension, and high-scoring essays.',
    imageKey: 'campus',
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
  'Combined Maths': {
    weeklyHours: '5.0 hrs/week (Theory + Paper Class)',
    roomOrHall: 'Main Hall A-1 (Nugegoda) & Zoom Live',
    assessmentSplit: '50% Pure Maths Papers · 50% Applied Maths Papers',
    modules: [
      'Unit 1: Calculus, Limits, Integration & Differential Equations',
      'Unit 2: Vectors, Coplanar Forces, Relative Velocity & Projectiles',
      'Unit 3: Matrices, Complex Numbers, Permutations & Probability',
      'Unit 4: 2010–2025 G.C.E. A/L Past Paper Timed Drills',
    ],
    studyMaterials: [
      'TutionFirst Pure & Applied Formula Tute Pack (PDF)',
      '15-Year Dept. of Examinations Past Paper Solutions',
      'Weekly Timed Paper Class Marking Schemes',
    ],
  },
  Physics: {
    weeklyHours: '5.0 hrs/week (Theory + Practical Demo)',
    roomOrHall: 'Physics Hall B-2 & Practical Studio',
    assessmentSplit: '50% MCQ Speed Drills · 50% Structured & Essay Papers',
    modules: [
      'Unit 1: Measurement, Mechanics, Circular Motion & Rotational Dynamics',
      'Unit 2: Oscillations, Waves, Geometrical Optics & Thermal Physics',
      'Unit 3: Gravitational, Electrostatic & Magnetic Fields + Current Electricity',
      'Unit 4: Electronics, Matter & Radiation + Practical Viva Prep',
    ],
    studyMaterials: [
      'A/L Physics Practical Apparatus & Error Graph Booklet',
      '2,500+ Classified MCQ Question Bank with Shortcuts',
      'Weekly Structured Essay Answer Scripts',
    ],
  },
  Chemistry: {
    weeklyHours: '5.0 hrs/week (Theory + Conversion Drills)',
    roomOrHall: 'Chemistry Hall C-1 (Nugegoda Campus)',
    assessmentSplit: '40% MCQ · 35% Structured Papers · 25% Essay Questions',
    modules: [
      'Unit 1: Atomic Structure, Bonding, Calculations & Energetics',
      'Unit 2: s, p, d Block Inorganic Chemistry & Qualitative Analysis',
      'Unit 3: Organic Chemistry Mechanisms & Multi-Step Conversions',
      'Unit 4: Chemical Equilibrium, Electrochemistry & Industrial Chemistry',
    ],
    studyMaterials: [
      'A/L Organic Chemistry Conversion Map & Flash Tutes',
      'Inorganic Colour & Precipitate Quick-Revision Chart',
      'Past Paper Marking Scheme Answer Guide (2011–2025)',
    ],
  },
  Biology: {
    weeklyHours: '5.0 hrs/week (NIE Resource Book + Essays)',
    roomOrHall: 'Bio Hall B-3 & Zoom Live Stream',
    assessmentSplit: '40% MCQ · 30% Structured · 30% Full Essay Papers',
    modules: [
      'Unit 1: Chemical & Cellular Basis of Life + Evolution & Diversity',
      'Unit 2: Plant Form, Function & Human Anatomy and Physiology',
      'Unit 3: Molecular Biology, Recombinant DNA & Microbiology',
      'Unit 4: Environmental Biology & NIE Resource Book Essay Drills',
    ],
    studyMaterials: [
      'Annotated NIE Biology Resource Book Key-Point Tutes',
      'High-Yield Labelled Diagram Revision Pack',
      'Model Essay Marking Scheme Compendium',
    ],
  },
  ICT: {
    weeklyHours: '4.5 hrs/week (Live Practical + Paper Class)',
    roomOrHall: 'Live Online Zoom Studio & Computer Lab D-1',
    assessmentSplit: '50% MCQ & Logic · 50% Structured Python, SQL & Networking',
    modules: [
      'Unit 1: Number Systems, Logic Gates, Karnaugh Maps & Operating Systems',
      'Unit 2: Networking, IPv4 Subnetting & Web Development (HTML/PHP)',
      'Unit 3: Relational Database Design, ER Diagrams & SQL Queries',
      'Unit 4: Python Programming, Flowcharts & A/L Past Paper Coding',
    ],
    studyMaterials: [
      'A/L ICT Python & SQL Practical Code Workbook',
      'IP Subnetting & K-Map Step-by-Step Guide',
      'Full Past Paper Discussion Recording Archive',
    ],
  },
  Accounting: {
    weeklyHours: '4.5 hrs/week (Theory + Ledger Paper Class)',
    roomOrHall: 'Commerce Hall A-3 & Live Zoom',
    assessmentSplit: '40% MCQ · 60% Structured Financial Statements & Costing',
    modules: [
      'Unit 1: Accounting Concepts, Prime Entry Books & Control Accounts',
      'Unit 2: SLFRS Financial Statements of Limited Companies & Ratios',
      'Unit 3: Partnership Revaluation, Admission & Retirement Accounts',
      'Unit 4: Management Accounting, Costing & Investment Appraisal',
    ],
    studyMaterials: [
      'SLFRS Financial Statement Format & Adjustment Tute',
      'Classified 10-Year A/L Accounting Past Papers',
      'Weekly Speed Ledger Practice Sheets',
    ],
  },
  Economics: {
    weeklyHours: '4.0 hrs/week (Theory + Data Response)',
    roomOrHall: 'Commerce Hall A-2 & Live Online',
    assessmentSplit: '50% MCQ · 50% Structured & Analytical Essays',
    modules: [
      'Unit 1: Demand, Supply, Elasticity & Consumer/Producer Surplus',
      'Unit 2: Production Costs, Market Structures & Government Intervention',
      'Unit 3: National Income Accounting, Money, Banking & Inflation',
      'Unit 4: International Trade, Balance of Payments & Sri Lankan Economy',
    ],
    studyMaterials: [
      'A/L Economics Diagram & Calculation Tute Pack',
      'Central Bank of Sri Lanka Annual Data Summary Sheet',
      'Model Essay & Past Paper Marking Guide',
    ],
  },
  'O/L Mathematics': {
    weeklyHours: '2.5 hrs/week + Monthly Term Mock Test',
    roomOrHall: 'O/L Wing Hall 01 & Zoom Live',
    assessmentSplit: '50% Paper I (Short Questions) · 50% Paper II (Structured)',
    modules: [
      'Unit 1: Percentages, Interest, Logarithms & Algebraic Fractions',
      'Unit 2: Circle & Triangle Geometry Theorems + Constructions',
      'Unit 3: Trigonometry, Graphs of Functions & Simultaneous Equations',
      'Unit 4: Statistics, Probability & 10-Year G.C.E. O/L Past Papers',
    ],
    studyMaterials: [
      'O/L Geometry Riders & Theorem Proof Booklet',
      'Western & Southern Province Term Test Paper Pack',
      'Part I 25-Question Speed Practice Workbook',
    ],
  },
  'O/L Science': {
    weeklyHours: '2.5 hrs/week + Practical Video Demos',
    roomOrHall: 'O/L Wing Hall 02 & Zoom Live',
    assessmentSplit: '40% Paper I (40 MCQs) · 60% Paper II (Structured & Essay)',
    modules: [
      'Unit 1: Grade 10 & 11 Biology — Cells, Genetics & Human Systems',
      'Unit 2: Grade 10 & 11 Chemistry — Bonding, Moles, Acids & Hydrocarbons',
      'Unit 3: Grade 10 & 11 Physics — Motion, Waves, Electricity & Electronics',
      'Unit 4: Provincial Papers & G.C.E. O/L Past Paper Marking Discussions',
    ],
    studyMaterials: [
      'O/L Science Short-Note Colour Summary Book (Gr. 10 & 11)',
      'Chemical Equations & Physics Formula Flash Sheet',
      '10-Year G.C.E. O/L Past Paper Answer Booklet',
    ],
  },
  'O/L English': {
    weeklyHours: '2.0 hrs/week + Weekly Essay Feedback',
    roomOrHall: 'Live Online Zoom Classroom',
    assessmentSplit: '50% Paper I (Tests 1–8) · 50% Paper II (Tests 9–16)',
    modules: [
      'Unit 1: Tenses, Active/Passive Voice, Reported Speech & Prepositions',
      'Unit 2: Bar Charts, Pie Charts, Notices, Notes & Formal Letters',
      'Unit 3: Reading Comprehension, Cloze Passages & Vocabulary Drills',
      'Unit 4: High-Scoring O/L Essays, Speeches & Past Paper Reviews',
    ],
    studyMaterials: [
      'O/L English Paper I & II Format Templates Pack',
      'Grammar Transformation Drill Workbook',
      '30 Model G.C.E. O/L Essays & Formal Letters',
    ],
  },
};

export const SUBJECT_ICON_MAP: Record<CourseSubject, string> = {
  'Combined Maths': 'bi-calculator',
  Physics: 'bi-compass',
  Chemistry: 'bi-moisture',
  Biology: 'bi-flower1',
  ICT: 'bi-cpu',
  Accounting: 'bi-journal-check',
  Economics: 'bi-graph-up-arrow',
  'O/L Mathematics': 'bi-pentagon-half',
  'O/L Science': 'bi-eyedropper',
  'O/L English': 'bi-translate',
};

export function getSubjectIcon(subject: string): string {
  if (subject in SUBJECT_ICON_MAP) {
    return SUBJECT_ICON_MAP[subject as CourseSubject];
  }
  if (subject === 'Mathematics') return 'bi-calculator';
  if (subject === 'Computer Science') return 'bi-cpu';
  return 'bi-book';
}

export function getSubjectSyllabus(subject: string): SyllabusDetail {
  if (subject in SUBJECT_SYLLABUS_MAP) {
    return SUBJECT_SYLLABUS_MAP[subject as CourseSubject];
  }
  if (subject === 'Mathematics') return SUBJECT_SYLLABUS_MAP['Combined Maths'];
  if (subject === 'Computer Science') return SUBJECT_SYLLABUS_MAP['ICT'];
  return SUBJECT_SYLLABUS_MAP['Combined Maths'];
}

export const WEEKLY_TIMETABLE_SLOTS = [
  {
    day: 'Monday',
    short: 'Mon',
    sessions: [
      {
        time: '15:30 – 18:00',
        code: 'PHY-2026',
        title: 'G.C.E. A/L Physics — Theory & Mechanics',
        instructor: 'Mr. Kasun Wijesinghe',
        location: 'Physics Hall B-2 & Zoom Live',
        subject: 'Physics' as CourseSubject,
      },
      {
        time: '18:15 – 19:30',
        code: 'CMT-PAPER',
        title: 'A/L Combined Maths — Past Paper Clinic',
        instructor: 'Mr. Aravinda Perera',
        location: 'Main Hall A-1 (Hybrid)',
        subject: 'Combined Maths' as CourseSubject,
      },
    ],
  },
  {
    day: 'Tuesday',
    short: 'Tue',
    sessions: [
      {
        time: '14:30 – 17:00',
        code: 'BIO-2026',
        title: 'G.C.E. A/L Biology — NIE Resource Book',
        instructor: 'Ms. Dilini Senanayake',
        location: 'Bio Hall B-3 (Hybrid)',
        subject: 'Biology' as CourseSubject,
      },
      {
        time: '15:30 – 18:00',
        code: 'CMT-2026',
        title: 'G.C.E. A/L Combined Mathematics — Pure Maths',
        instructor: 'Mr. Aravinda Perera',
        location: 'Main Hall A-1 (Hybrid)',
        subject: 'Combined Maths' as CourseSubject,
      },
    ],
  },
  {
    day: 'Wednesday',
    short: 'Wed',
    sessions: [
      {
        time: '15:30 – 18:00',
        code: 'CHM-2026',
        title: 'G.C.E. A/L Chemistry — Organic & General',
        instructor: 'Ms. Kavitha Ramanathan',
        location: 'Chemistry Hall C-1 (In-Person)',
        subject: 'Chemistry' as CourseSubject,
      },
      {
        time: '15:30 – 18:00',
        code: 'PHY-2026',
        title: 'G.C.E. A/L Physics — Practicals & MCQ Clinic',
        instructor: 'Mr. Kasun Wijesinghe',
        location: 'Physics Hall B-2 (Hybrid)',
        subject: 'Physics' as CourseSubject,
      },
    ],
  },
  {
    day: 'Thursday',
    short: 'Thu',
    sessions: [
      {
        time: '15:30 – 18:00',
        code: 'CMT-2026',
        title: 'G.C.E. A/L Combined Mathematics — Applied Maths',
        instructor: 'Mr. Aravinda Perera',
        location: 'Main Hall A-1 (Hybrid)',
        subject: 'Combined Maths' as CourseSubject,
      },
      {
        time: '16:00 – 18:30',
        code: 'ACC-2026',
        title: 'G.C.E. A/L Accounting — Financial Statements',
        instructor: 'Mr. Chamara Jayasinghe',
        location: 'Commerce Hall A-3 (Hybrid)',
        subject: 'Accounting' as CourseSubject,
      },
    ],
  },
  {
    day: 'Friday',
    short: 'Fri',
    sessions: [
      {
        time: '15:30 – 18:00',
        code: 'CHM-2026',
        title: 'G.C.E. A/L Chemistry — Physical & Paper Class',
        instructor: 'Ms. Kavitha Ramanathan',
        location: 'Chemistry Hall C-1 (In-Person)',
        subject: 'Chemistry' as CourseSubject,
      },
    ],
  },
  {
    day: 'Saturday',
    short: 'Sat',
    sessions: [
      {
        time: '08:30 – 11:00',
        code: 'ICT-2026',
        title: 'G.C.E. A/L ICT — Python, SQL & Networking',
        instructor: 'Mr. Nuwan Bandara',
        location: 'Live Online Zoom Studio',
        subject: 'ICT' as CourseSubject,
      },
      {
        time: '13:30 – 16:00',
        code: 'OLM-2026',
        title: 'G.C.E. O/L Mathematics — Grade 10 & 11',
        instructor: 'Mr. Thisara Gunasekara',
        location: 'O/L Wing Hall 01 (Hybrid)',
        subject: 'O/L Mathematics' as CourseSubject,
      },
      {
        time: '14:30 – 17:00',
        code: 'BIO-2026',
        title: 'G.C.E. A/L Biology — Structured & Essay Class',
        instructor: 'Ms. Dilini Senanayake',
        location: 'Bio Hall B-3 (Hybrid)',
        subject: 'Biology' as CourseSubject,
      },
    ],
  },
  {
    day: 'Sunday',
    short: 'Sun',
    sessions: [
      {
        time: '09:00 – 11:30',
        code: 'OLS-2026',
        title: 'G.C.E. O/L Science — Grade 10 & 11',
        instructor: 'Ms. Tharushi Wickramasinghe',
        location: 'O/L Wing Hall 02 (Hybrid)',
        subject: 'O/L Science' as CourseSubject,
      },
      {
        time: '14:00 – 16:00',
        code: 'OLE-2026',
        title: 'G.C.E. O/L English Language & Essay Class',
        instructor: 'Ms. Sashini Fernando',
        location: 'Live Online Zoom Classroom',
        subject: 'O/L English' as CourseSubject,
      },
    ],
  },
];

export const SUBJECT_OUTCOMES_DATA = [
  { subject: 'Combined Maths', distinctionRate: 94, cohortSize: 380, topBoard: 'G.C.E. A/L Local Syllabus' },
  { subject: 'Physics', distinctionRate: 92, cohortSize: 340, topBoard: 'G.C.E. A/L Local Syllabus' },
  { subject: 'Chemistry', distinctionRate: 91, cohortSize: 310, topBoard: 'G.C.E. A/L Local Syllabus' },
  { subject: 'Biology', distinctionRate: 93, cohortSize: 290, topBoard: 'G.C.E. A/L Bio Science' },
  { subject: 'ICT', distinctionRate: 96, cohortSize: 245, topBoard: 'G.C.E. A/L & O/L ICT' },
  { subject: 'O/L Mathematics', distinctionRate: 97, cohortSize: 420, topBoard: 'G.C.E. O/L (A Passes)' },
  { subject: 'O/L Science', distinctionRate: 95, cohortSize: 390, topBoard: 'G.C.E. O/L (A Passes)' },
];

export const CAMPUS_HIGHLIGHTS = [
  {
    icon: 'bi-building-check',
    title: 'Air-Conditioned Hall & Group Classes',
    detail: 'Focused 35–40 seat A/L and O/L classrooms in Nugegoda with crystal-clear audio, dual screens, and printed monthly tute packs.',
  },
  {
    icon: 'bi-eyedropper',
    title: 'A/L Practical & Paper Class Hall',
    detail: 'Supervised timed MCQ & Essay paper sessions marked strictly to Dept. of Examinations marking schemes, plus Physics & Chemistry demos.',
  },
  {
    icon: 'bi-broadcast',
    title: 'Islandwide Live Zoom & Recordings',
    detail: 'Students across Colombo, Kandy, Galle, Gampaha, and Jaffna join live HD classes with replay access and PDF tutes inside the Student Portal.',
  },
  {
    icon: 'bi-shield-check',
    title: 'Online Class Fees & Attendance Log',
    detail: 'Pay monthly class fees online via Card, Bank Transfer, or Wallet with instant digital receipts and daily attendance tracking for parents.',
  },
];

export const DEFAULT_ANNOUNCEMENTS: Omit<Announcement, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'ann_al_revision_2026',
    title: '2026 G.C.E. A/L Full-Syllabus Paper Class & Revision Schedule',
    category: 'Exam Schedule',
    body: 'Weekly timed Paper Classes for Combined Maths, Physics, Chemistry, Biology, ICT, and Accounting begin next Monday. Marked scripts and Island Rank estimates will be uploaded to the Student Portal.',
    audience: 'all',
    publishedBy: 'TutionFirst Academic Office',
  },
  {
    id: 'ann_ol_seminar_2026',
    title: 'G.C.E. O/L Grade 11 Past Paper Seminar & Online Fee Window',
    category: 'Fee Notice',
    body: 'Monthly class fees for O/L Mathematics, Science, and English can now be paid directly through the Student Portal. Students settling before the 10th receive instant digital class cards and printed tutes.',
    audience: 'all',
    publishedBy: 'TutionFirst Class Office',
  },
];

export const FACULTY_PROFILES = [
  {
    name: 'Mr. Aravinda Perera',
    department: 'A/L Combined Maths',
    icon: 'bi-calculator',
    credentials: 'B.Sc. (Hons) Mathematics, University of Colombo · 14 years teaching G.C.E. A/L Combined Maths (Sinhala & English Medium)',
    officeHours: 'Tue & Thu · 14:45–15:25 · Main Hall A-1',
    metric: '120+ Engineering Faculty selections in 2025',
  },
  {
    name: 'Mr. Kasun Wijesinghe',
    department: 'A/L Physics',
    icon: 'bi-compass',
    credentials: 'B.Sc. (Eng.) Hons, University of Moratuwa · A/L Physics Theory, Practicals & MCQ Speed Trainer',
    officeHours: 'Mon & Wed · 14:45–15:25 · Physics Hall B-2',
    metric: '92% A & B pass rate across Colombo cohorts',
  },
  {
    name: 'Ms. Kavitha Ramanathan',
    department: 'A/L Chemistry',
    icon: 'bi-moisture',
    credentials: 'B.Sc. (Hons) Chemistry, University of Peradeniya · Organic Conversions & Structured Paper Specialist',
    officeHours: 'Wed & Fri · 14:45–15:25 · Chemistry Hall C-1',
    metric: 'Top Colombo & Gampaha District ranks',
  },
  {
    name: 'Ms. Dilini Senanayake',
    department: 'A/L Biology',
    icon: 'bi-flower1',
    credentials: 'B.Sc. Biological Sciences, University of Sri Jayewardenepura · NIE Resource Book & Essay Marking Coach',
    officeHours: 'Tue & Sat · 13:45–14:25 · Bio Hall B-3',
    metric: '85+ Medical Faculty selections in 2025',
  },
  {
    name: 'Mr. Nuwan Bandara',
    department: 'A/L & O/L ICT',
    icon: 'bi-cpu',
    credentials: 'B.Sc. (Hons) Information Technology, University of Moratuwa · Python, SQL & Networking Lecturer',
    officeHours: 'Sat · 11:15–12:00 · Zoom Q&A Room',
    metric: '96% A & B pass rate in A/L ICT',
  },
  {
    name: 'Mr. Thisara Gunasekara',
    department: 'G.C.E. O/L Mathematics',
    icon: 'bi-pentagon-half',
    credentials: 'B.Sc. Physical Science, University of Kelaniya · 11 years coaching Grade 10 & 11 O/L Maths classes',
    officeHours: 'Sat · 16:00–16:45 · O/L Wing Hall 01',
    metric: '97% A passes at G.C.E. O/L Maths',
  },
];

export const STUDENT_TESTIMONIALS = [
  {
    quote:
      'Before joining TutionFirst, I struggled with Applied Maths and timed Physics MCQs. Weekly paper classes and Mr. Aravinda Perera’s step-by-step past paper discussions helped me achieve 3 As and Colombo District Rank 14.',
    name: 'Nethmi Jayawardena',
    role: 'G.C.E. A/L Physical Science Stream (3 As · Z-Score 2.38)',
    outcome: 'Selected to Faculty of Engineering, University of Moratuwa',
  },
  {
    quote:
      'Joining the Grade 11 O/L Mathematics and Science group classes made geometry riders and chemistry equations so clear. My parents also loved tracking my daily attendance and paying class fees online through the Student Portal.',
    name: 'Kavindu Rathnayake',
    role: 'G.C.E. O/L Student (9 As Distinction)',
    outcome: 'Achieved 9 As at G.C.E. O/L Examination (Colombo)',
  },
];
