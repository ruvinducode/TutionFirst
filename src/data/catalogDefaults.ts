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

export function getMaterialTypeIcon(type: string): string {
  switch (type) {
    case 'Video Lesson':
      return 'bi-play-btn-fill';
    case 'Tute':
      return 'bi-file-earmark-richtext';
    case 'Past Paper':
      return 'bi-journal-check';
    case 'Marking Scheme':
      return 'bi-check2-square';
    case 'Short Note':
      return 'bi-sticky';
    case 'Assignment':
      return 'bi-clipboard2-check';
    default:
      return 'bi-file-earmark-text';
  }
}

export function extractYouTubeEmbedUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    let videoId: string | null = null;
    if (host === 'youtu.be') {
      videoId = parsed.pathname.slice(1).split('/')[0] || null;
    } else if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname === '/watch') {
        videoId = parsed.searchParams.get('v');
      } else if (parsed.pathname.startsWith('/embed/')) {
        videoId = parsed.pathname.split('/embed/')[1]?.split('/')[0] || null;
      } else if (parsed.pathname.startsWith('/shorts/')) {
        videoId = parsed.pathname.split('/shorts/')[1]?.split('/')[0] || null;
      }
    }
    if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
      return `https://www.youtube.com/embed/${videoId}`;
    }
    return null;
  } catch {
    return null;
  }
}

export function downloadTuteAsFile(material: {
  title: string;
  courseCode: string;
  subject: string;
  unitTopic: string;
  gradeLevel: string;
  teacherName: string;
  description: string;
  tuteContent: string;
  fileName: string;
}): void {
  const safeBase =
    (material.fileName || `${material.courseCode}_${material.title}`)
      .replace(/[^a-zA-Z0-9._\-]+/g, '_')
      .slice(0, 80) || 'TutionFirst_Tute';
  const finalName = safeBase.endsWith('.txt') ? safeBase : `${safeBase}.txt`;

  const body = [
    '====================================================================',
    'TUTIONFIRST SRI LANKA — OFFICIAL G.C.E. A/L & O/L STUDY MATERIAL',
    '====================================================================',
    `Title       : ${material.title}`,
    `Subject     : ${material.subject} (${material.courseCode})`,
    `Level       : ${material.gradeLevel}`,
    `Unit / Topic: ${material.unitTopic}`,
    `Teacher     : ${material.teacherName}`,
    '--------------------------------------------------------------------',
    '',
    'OVERVIEW:',
    material.description,
    '',
    '--------------------------------------------------------------------',
    'STUDY NOTES & PRACTICE EXERCISES:',
    '--------------------------------------------------------------------',
    material.tuteContent || 'Refer to the attached resource link for complete PDF diagrams and worksheets.',
    '',
    '====================================================================',
    'Published via TutionFirst Sri Lanka Teacher Dashboard',
  ].join('\n');

  const blob = new Blob([body], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = finalName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function getUpcomingDateIso(daysAhead: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const DEFAULT_ONLINE_CLASSES: {
  id: string;
  courseId: string;
  courseCode: string;
  subject: Course['subject'];
  title: string;
  teacherUid: string;
  teacherName: string;
  platform: 'Zoom' | 'Microsoft Teams';
  meetingUrl: string;
  meetingId: string;
  passcode: string;
  sessionDate: string;
  startTime: string;
  sessionType: 'Theory Class' | 'Revision' | 'Paper Discussion' | 'Q&A Clinic';
  description: string;
  visibility: 'public' | 'students';
  status: 'scheduled' | 'live' | 'completed' | 'cancelled';
}[] = [
  {
    id: 'cls_zoom_cmt_integration',
    courseId: 'cmt_2026',
    courseCode: 'CMT-2026',
    subject: 'Combined Maths',
    title: 'Pure Maths: Integration by Parts & Past Paper Essay Clinic',
    teacherUid: 'sample_teacher',
    teacherName: 'Mr. Aravinda Perera',
    platform: 'Zoom',
    meetingUrl: 'https://zoom.us/j/84291045512',
    meetingId: '842 9104 5512',
    passcode: 'TF2026CM',
    sessionDate: getUpcomingDateIso(1),
    startTime: '06:30 PM – 08:30 PM SLST',
    sessionType: 'Paper Discussion',
    description:
      'Step-by-step discussion of 2019–2024 G.C.E. A/L Combined Maths Pure Paper Part B Integration questions with full marking scheme breakdowns.',
    visibility: 'public',
    status: 'scheduled',
  },
  {
    id: 'cls_teams_phy_mechanics',
    courseId: 'phy_2026',
    courseCode: 'PHY-2026',
    subject: 'Physics',
    title: 'A/L Physics: Rotational Motion & Rotational Energy MCQ Speed Drill',
    teacherUid: 'sample_teacher',
    teacherName: 'Mr. Kasun Wijesinghe',
    platform: 'Microsoft Teams',
    meetingUrl: 'https://teams.microsoft.com/l/meetup-join/tutionfirst-phy-2026',
    meetingId: 'TF-PHY-2026',
    passcode: 'PHY882',
    sessionDate: getUpcomingDateIso(2),
    startTime: '07:00 PM – 09:00 PM SLST',
    sessionType: 'Revision',
    description:
      'Live Microsoft Teams interactive whiteboard class covering torque, moment of inertia, and 25 timed A/L Physics MCQ tricks.',
    visibility: 'public',
    status: 'scheduled',
  },
  {
    id: 'cls_zoom_chm_organic',
    courseId: 'chm_2026',
    courseCode: 'CHM-2026',
    subject: 'Chemistry',
    title: 'A/L Chemistry: Organic Conversion Roadmaps (Aldehydes & Amines)',
    teacherUid: 'sample_teacher',
    teacherName: 'Ms. Kavitha Ramanathan',
    platform: 'Zoom',
    meetingUrl: 'https://zoom.us/j/91532074811',
    meetingId: '915 3207 4811',
    passcode: 'CHEM26',
    sessionDate: getUpcomingDateIso(3),
    startTime: '05:30 PM – 07:30 PM SLST',
    sessionType: 'Theory Class',
    description:
      'Complete multi-step organic synthesis chains aligned with the NIE syllabus, plus live Q&A on structured essay marking criteria.',
    visibility: 'public',
    status: 'scheduled',
  },
  {
    id: 'cls_teams_olm_geometry',
    courseId: 'olm_2026',
    courseCode: 'OLM-2026',
    subject: 'O/L Mathematics',
    title: 'G.C.E. O/L Mathematics: Circle Theorems & Geometry Rider Workshop',
    teacherUid: 'sample_teacher',
    teacherName: 'Mr. Thisara Gunasekara',
    platform: 'Microsoft Teams',
    meetingUrl: 'https://teams.microsoft.com/l/meetup-join/tutionfirst-olm-2026',
    meetingId: 'TF-OLM-11',
    passcode: 'OLM9A',
    sessionDate: getUpcomingDateIso(4),
    startTime: '04:30 PM – 06:15 PM SLST',
    sessionType: 'Q&A Clinic',
    description:
      'Guided Grade 10 & 11 O/L revision tackling cyclic quadrilaterals, tangent-chord theorems, and full-mark geometric proofs.',
    visibility: 'public',
    status: 'scheduled',
  },
];

export const DEFAULT_STUDY_MATERIALS: {
  id: string;
  courseId: string;
  courseCode: string;
  subject: Course['subject'];
  title: string;
  materialType: 'Tute' | 'Video Lesson' | 'Past Paper' | 'Marking Scheme' | 'Short Note' | 'Assignment';
  unitTopic: string;
  gradeLevel: string;
  teacherUid: string;
  teacherName: string;
  description: string;
  resourceUrl: string;
  tuteContent: string;
  fileName: string;
  durationOrPages: string;
  visibility: 'public' | 'students';
}[] = [
  {
    id: 'mat_tute_cmt_unit4',
    courseId: 'cmt_2026',
    courseCode: 'CMT-2026',
    subject: 'Combined Maths',
    title: 'Unit 04 Tute: Relative Velocity & Projectile Motion Mastery Pack',
    materialType: 'Tute',
    unitTopic: 'Applied Maths · Kinematics & Projectiles',
    gradeLevel: 'G.C.E. A/L (Grade 12–13)',
    teacherUid: 'sample_teacher',
    teacherName: 'Mr. Aravinda Perera',
    description:
      'Complete NIE-aligned theory tute with vector triangle diagrams, velocity-time graph shortcuts, and 20 graded G.C.E. A/L past paper exercises.',
    resourceUrl: '',
    tuteContent:
      'KEY CONCEPTS — RELATIVE VELOCITY & PROJECTILES\n\n1. Relative Velocity Vector Equation:\n   V(A,B) = V(A,E) - V(B,E)\n   Always draw a labelled north-east vector triangle and apply Sine/Cosine rules before resolving components.\n\n2. Projectile Motion (Launch speed u, angle alpha):\n   - Horizontal component: u_x = u cos(alpha) (constant)\n   - Vertical component: u_y = u sin(alpha) - g t\n   - Time of flight: T = (2 u sin alpha) / g\n   - Maximum height: H = (u^2 sin^2 alpha) / (2g)\n   - Horizontal range: R = (u^2 sin 2alpha) / g\n\n3. Practice Questions (2020–2024 Exam Standard):\n   Q1. A ship P sails due North at 12 km/h while ship Q sails N 30° E at 20 km/h. Find the velocity of Q relative to P and the shortest distance if Q is initially 5 km due West of P.\n   Q2. A particle is projected from point O on level ground with speed 28 m/s to clear a vertical wall 10 m high at a horizontal distance of 32 m. Determine the two possible angles of projection.',
    fileName: 'CMT2026_Unit04_Projectiles_Tute.txt',
    durationOrPages: '16 pages',
    visibility: 'public',
  },
  {
    id: 'mat_video_phy_fields',
    courseId: 'phy_2026',
    courseCode: 'PHY-2026',
    subject: 'Physics',
    title: 'Video Lesson: Electrostatic Fields, Gauss Law & Capacitor Networks',
    materialType: 'Video Lesson',
    unitTopic: 'Unit 06 · Electric Fields',
    gradeLevel: 'G.C.E. A/L (Grade 12–13)',
    teacherUid: 'sample_teacher',
    teacherName: 'Mr. Kasun Wijesinghe',
    description:
      'Full recorded seminar lesson explaining Coulomb force vectors, equipotential surfaces, and fast capacitor network reduction for A/L Physics Paper I & II.',
    resourceUrl: 'https://www.youtube.com/watch?v=x1-SibwIPM4',
    tuteContent:
      'VIDEO LESSON TIMESTAMPS & FORMULA SHEET:\n- 00:00 Coulomb Law & Permittivity of Free Space\n- 14:20 Electric Field Intensity vs Electric Potential Graphs\n- 28:40 Gauss Law for Spherical Shells\n- 39:15 Series & Parallel Capacitor Energy Redistribution\n\nKey Formulas:\nE = F / q = (1 / 4pi epsilon_0) * (Q / r^2)\nV = (1 / 4pi epsilon_0) * (Q / r)\nC = Q / V = epsilon_0 A / d\nStored Energy U = 1/2 C V^2',
    fileName: 'PHY2026_Electric_Fields_Notes.txt',
    durationOrPages: '52 min',
    visibility: 'public',
  },
  {
    id: 'mat_tute_chm_organic',
    courseId: 'chm_2026',
    courseCode: 'CHM-2026',
    subject: 'Chemistry',
    title: 'Organic Chemistry Master Conversion Chart & Reagent Short Note',
    materialType: 'Short Note',
    unitTopic: 'Units 07–10 · Organic Conversions',
    gradeLevel: 'G.C.E. A/L (Grade 12–13)',
    teacherUid: 'sample_teacher',
    teacherName: 'Ms. Kavitha Ramanathan',
    description:
      'High-yield summary of every G.C.E. A/L Chemistry reagent, catalyst, temperature condition, and distinguishing laboratory test for alcohols, carbonyls, and amines.',
    resourceUrl: '',
    tuteContent:
      'ESSENTIAL A/L ORGANIC CHEMISTRY REAGENTS:\n\n1. Alkene -> Alcohol:\n   - Conc. H2SO4 followed by H2O / warm (Markovnikov addition)\n   - Dil. H2SO4 / HgSO4 (for alkynes -> carbonyls)\n\n2. Primary Alcohol -> Aldehyde:\n   - PCC in CH2Cl2 (stops strictly at aldehyde; prevents over-oxidation)\n\n3. Primary Alcohol -> Carboxylic Acid:\n   - Acidified K2Cr2O7 (H+ / heat) or Acidified KMnO4 (H+ / heat)\n\n4. Distinguishing Tests:\n   - Tollens Reagent [Ag(NH3)2]+: Silver mirror with Aldehydes (negative with Ketones)\n   - 2,4-DNP (Brady Reagent): Yellow/Orange precipitate with both Aldehydes & Ketones\n   - Lucas Reagent (Anhydrous ZnCl2 / Conc. HCl): Immediate turbidity with 3° alcohols, 5 min with 2°, no room-temp reaction with 1°.',
    fileName: 'CHM2026_Organic_Conversion_ShortNote.txt',
    durationOrPages: '8 pages',
    visibility: 'public',
  },
  {
    id: 'mat_video_ict_python',
    courseId: 'ict_2026',
    courseCode: 'ICT-2026',
    subject: 'ICT',
    title: 'Video Lesson: Python File Handling, Loops & SQL Queries for A/L ICT',
    materialType: 'Video Lesson',
    unitTopic: 'Unit 09 · Programming & Databases',
    gradeLevel: 'G.C.E. A/L (Grade 12–13)',
    teacherUid: 'sample_teacher',
    teacherName: 'Mr. Nuwan Bandara',
    description:
      'Hands-on walkthrough of past paper Python coding questions, tracing flowcharts, and writing normalized SQL SELECT/JOIN queries.',
    resourceUrl: 'https://www.youtube.com/watch?v=kqtD5dpn9C8',
    tuteContent:
      'A/L ICT PYTHON & SQL EXAM CHECKLIST:\n1. Always close file handles or use `with open("marks.txt", "r") as f:`.\n2. Remember Python indexing starts at 0 and slicing `s[1:4]` excludes index 4.\n3. SQL Exam Queries: SELECT, WHERE, GROUP BY, HAVING, ORDER BY, INNER JOIN.\n4. Normal Forms: 1NF (atomic values), 2NF (no partial dependency), 3NF (no transitive dependency).',
    fileName: 'ICT2026_Python_SQL_Summary.txt',
    durationOrPages: '44 min',
    visibility: 'public',
  },
  {
    id: 'mat_paper_olm_2025',
    courseId: 'olm_2026',
    courseCode: 'OLM-2026',
    subject: 'O/L Mathematics',
    title: 'G.C.E. O/L Mathematics Model Paper 03 & Official Marking Scheme',
    materialType: 'Past Paper',
    unitTopic: 'Full Syllabus · Paper I & II',
    gradeLevel: 'G.C.E. O/L (Grade 10–11)',
    teacherUid: 'sample_teacher',
    teacherName: 'Mr. Thisara Gunasekara',
    description:
      'Timed 2-hour O/L Mathematics model paper covering Percentages, Logarithms, Quadratic Equations, Probability, Trigonometry, and Circle Geometry with full step marks.',
    resourceUrl: '',
    tuteContent:
      'G.C.E. O/L MATHEMATICS — MODEL PAPER 03 (PART B HIGHLIGHTS)\nTime Allowed: 2 Hours | Total Marks: 100\n\nQuestion 1 (Percentages & Compound Interest):\nA trader borrows Rs. 150,000 at 12% annual compound interest for 2 years. Calculate the total interest payable at the end of the 2nd year.\n[Marking Scheme: Year 1 interest = Rs. 18,000 (2 marks); Year 2 principal = Rs. 168,000 (1 mark); Year 2 interest = Rs. 20,160 (2 marks); Total interest = Rs. 38,160 (2 marks)]\n\nQuestion 2 (Quadratic Graphs & Turning Point):\nSketch y = x^2 - 4x - 5 for -2 <= x <= 6. State the coordinates of the minimum turning point and roots where y = 0.\n[Marking Scheme: Axis of symmetry x = 2; Minimum point (2, -9); Roots x = -1 and x = 5]',
    fileName: 'OLM2026_ModelPaper03_MarkingScheme.txt',
    durationOrPages: '12 pages',
    visibility: 'public',
  },
  {
    id: 'mat_tute_bio_genetics',
    courseId: 'bio_2026',
    courseCode: 'BIO-2026',
    subject: 'Biology',
    title: 'A/L Biology Unit 07 Tute: Molecular Biology & Recombinant DNA',
    materialType: 'Tute',
    unitTopic: 'Unit 07 · Molecular Biology',
    gradeLevel: 'G.C.E. A/L (Grade 12–13)',
    teacherUid: 'sample_teacher',
    teacherName: 'Ms. Dilini Senanayake',
    description:
      'NIE Resource Book line-by-line tute on DNA replication enzymes, transcription, translation, PCR cycles, and essay-point keywords.',
    resourceUrl: '',
    tuteContent:
      'G.C.E. A/L BIOLOGY — MOLECULAR BIOLOGY ESSAY KEYWORDS (NIE RESOURCE BOOK)\n\n1. DNA Replication Enzymes:\n   - Helicase: Unwinds DNA double helix by breaking hydrogen bonds.\n   - Topoisomerase: Relieves supercoiling strain ahead of the replication fork.\n   - Primase: Synthesizes short RNA primer.\n   - DNA Polymerase III: Adds deoxyribonucleotides in 5\' -> 3\' direction.\n   - DNA Ligase: Joins Okazaki fragments on the lagging strand via phosphodiester bonds.\n\n2. Polymerase Chain Reaction (PCR) Steps:\n   - Denaturation (~94–95 °C)\n   - Annealing (~50–65 °C, primers bind)\n   - Extension (~72 °C, Taq DNA polymerase synthesizes new strands)',
    fileName: 'BIO2026_Unit07_Molecular_Biology_Tute.txt',
    durationOrPages: '14 pages',
    visibility: 'public',
  },
];
