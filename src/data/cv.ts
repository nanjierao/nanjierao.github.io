// CV and teaching facts, transcribed from content/facts.md (section noted on each block).
// Lines facts.md marks VERIFY are left out until Jimmy confirms them.
import { MENTORING_REVIEWING } from './experiments.ts';

export interface EducationItem {
  degree: string;
  school: string;
  when: string;
  details?: string[];
}

/** facts.md §4. */
export const EDUCATION: EducationItem[] = [
  {
    degree: 'Ph.D., Human-Centered Computing',
    school: 'University of Florida',
    when: 'Aug 2018 – Dec 2026',
    details: [
      'Dissertation: Toward Scalable Interest-Based Learning: Comparing Data Sources for AI-Based Automated Identification of Students’ Personal Interests.',
      'Committee: Sharon Lynn Chu (chair), Juan E. Gilbert, Lisa Anthony, Pavlo Antonenko.',
    ],
  },
  {
    degree: 'Doctoral coursework, Electrical Engineering',
    school: 'Texas A&M University',
    when: 'Jan 2017 – May 2018',
  },
  {
    degree: 'Doctoral coursework, Electrical Engineering',
    school: 'University of Houston',
    when: 'Aug 2016 – Dec 2016',
  },
  {
    // facts.md §4 (Jimmy, Dec 18, 2026; D118): "B.Eng.", as his December 2026 resumes write it.
    // The Summa Cum Laude line still waits on VERIFY.
    degree: 'B.Eng., Optical and Electrical Information Engineering',
    school: 'Huazhong University of Science and Technology (HUST), China',
    when: 'Sep 2012 – Jun 2016',
    details: [
      'Outstanding Thesis Award (top 1% of undergraduates): Humanoid Robot Behavior Imitation System.',
    ],
  },
];

/**
 * Selected builds (Jimmy, Dec 18, 2026; D118): the four 2026 builds a recruiter should see on /cv
 * alone, newest first, each in facts.md §5.3 and §7's words, with its page.
 */
export const SELECTED_BUILDS: ReadonlyArray<{
  title: string;
  href: string;
  when: string;
  text: string;
}> = [
  {
    title: 'Self-healing local AI video pipeline',
    href: '/builds/local-ai-video-pipeline/',
    when: 'Dec 2026',
    text: 'A whiteboard-video pipeline that runs fully offline on a 16 GB Apple Silicon iMac (Metal MPS). Faster-Whisper forced alignment checks a zero-shot clone of my voice: 26 of 26 zero-diff transcripts.',
  },
  {
    title: 'LociVision',
    href: '/builds/locivision/',
    when: '2026',
    text: 'A home memory for where things are, with a public demo on a Cloudflare Worker and an enterprise backend on Amazon Bedrock (public repository). 1,177 automated tests across the app and its Worker.',
  },
  {
    title: 'Feng Shui × HCI: Spatial Reading',
    href: '/builds/fengshui-hci/',
    when: '2026',
    text: 'Claude reads a room photo against a knowledge base built once with BM25 and reciprocal rank fusion; a local MCP server (FastMCP) checks its quotations.',
  },
  {
    title: 'CS-UDT flood digital twin',
    href: '/builds/cs-udt/',
    when: '2026',
    text: 'A crowd-sourced urban digital twin for Jacksonville that confirms an event only when a sensor, a resident and a social post line up in the same map cell. Best Paper Mention, DTRUE 2026.',
  },
  {
    // D120 (Jimmy, Dec 20, 2026; facts.md §7 "Which baseline?").
    title: 'Which baseline? A Florida FAST reading audit',
    href: '/builds/which-baseline/',
    when: 'Dec 2026',
    text: 'A reproducible audit of public FLDOE reading aggregates: grade 4 fell five points or rose one, depending on the 2023 baseline. Python and SQLite, hash-checked inputs, open source (MIT).',
  },
];

/** facts.md §2: the conferred degree (Jimmy, Dec 15, 2026). */
export const STATUS = {
  /** The role line of the home page's intro strip and /cv: the degree itself. */
  role: 'Ph.D., Human-Centered Computing, University of Florida, December 2026',
  /** facts.md §2 (Jimmy, Dec 17, 2026; D117; data science since Dec 18, D118): his roles. */
  openTo: 'Open to research, applied science, data science, and AI engineering roles',
  /** facts.md §2 and §15 (D117): Jimmy's own line, word for word, and no more. */
  workAuthorization: 'U.S. work authorized · No visa sponsorship required · Open to relocation',
  department:
    'Department of Computer & Information Science & Engineering, Herbert Wertheim College of Engineering',
  lab: 'Embodied Learning & Experience (ELX) Lab, advised by Dr. Sharon Lynn Chu',
  labShort: 'ELX Lab',
  advisor: 'Dr. Sharon Lynn Chu',
  labUrl: 'https://elxlab.cise.ufl.edu/',
  advisorUrl: 'https://www.cise.ufl.edu/~slchu/',
  /** /cv's line under the lab: the defense and the commencement, as facts.md §2 dates them. */
  defense: 'Dissertation defended October 2026; commencement December 11, 2026.',
} as const;

/** One row of the Teaching page's table: a course Jimmy assisted in, in one term. */
export interface TeachingRow {
  /** "Fall 2026", "Summer 2025", "Spring 2023". */
  term: string;
  /** The course number, e.g. "COP 3530". */
  code: string;
  /** The course's name as Jimmy wrote it. */
  title: string;
  /** Left out where Jimmy left the cell blank. */
  instructor?: string;
  notes: string;
}

/**
 * facts.md §8 (Jimmy, Nov 29, 2026; D88): the role line, the summary, the courses newest first
 * and the line below them. The Teaching page shows them all; the CV shows the role line and
 * the courses with their terms. No line here uses an em dash (D88).
 */
export const TEACHING_ASSISTANT = {
  role: 'Teaching Assistant',
  where: 'CISE, University of Florida',
  when: 'Fall 2021 to Fall 2026',
  /** Tested against the rows: 8 distinct courses, 11 distinct terms. */
  summary: 'Eight courses over eleven semesters.',
  rows: [
    {
      term: 'Fall 2026',
      code: 'COP 3530',
      title: 'Data Structures and Algorithms',
      notes: 'Led weekly discussion sections',
    },
    {
      term: 'Fall 2026',
      code: 'CIS 4360',
      title: 'Computer and Info Security',
      instructor: 'Dr. Resch',
      notes: 'Sole TA from Sept; graded in-person section',
    },
    {
      term: 'Summer 2026',
      code: 'CIS 4362',
      title: 'Intro to Cryptology',
      instructor: 'Dr. Resch',
      notes: 'Co-TA, in-person and online sections',
    },
    {
      term: 'Spring 2026',
      code: 'CIS 4360',
      title: 'Computer and Info Security',
      instructor: 'Dr. Rampazzi',
      notes: 'Graded quizzes and midterm, designed partial credit, wrote the midterm review',
    },
    {
      term: 'Fall 2025',
      code: 'CIS 4930',
      title: 'Enterprise Software Engineering',
      instructor: 'Simonne',
      notes: '20 hrs/week',
    },
    {
      term: 'Summer 2025',
      code: 'CIS 4362',
      title: 'Intro to Cryptology',
      instructor: 'Dr. Resch',
      notes: '20 hrs/week',
    },
    {
      term: 'Spring 2025',
      code: 'CAP 5771',
      title: 'Intro to Data Science (graduate)',
      instructor: 'Dr. Grant',
      notes: '20 hrs/week',
    },
    {
      term: 'Spring 2024',
      code: 'CIS 4930',
      title: 'Enterprise Software Engineering',
      instructor: 'Wright',
      notes: '20 hrs/week',
    },
    {
      term: 'Fall 2023',
      code: 'CGS 3065',
      title: 'Legal and Social Issues',
      instructor: 'Dr. McNealy',
      notes: 'Graded pitches and discussion posts',
    },
    {
      term: 'Spring 2023',
      code: 'CAP 4770',
      title: 'Intro to Data Science',
      instructor: 'Dr. Jiang',
      notes: '10 hrs/week',
    },
    {
      term: 'Spring 2023',
      code: 'CIS 4930',
      title: 'Enterprise Software Engineering',
      notes: '10 hrs/week',
    },
    {
      term: 'Fall 2022',
      code: 'CGS 3065',
      title: 'Legal and Social Issues',
      notes: 'Online course; graded discussion posts',
    },
    {
      term: 'Fall 2021',
      code: 'CGS 3065',
      title: 'Legal and Social Issues',
      instructor: 'Dr. McNealy',
      notes: '10 hrs/week',
    },
    {
      term: 'Fall 2021',
      code: 'CIS 4930',
      title: 'Intro to Machine Learning',
      instructor: 'Dr. Rangarajan',
      notes: '10 hrs/week',
    },
  ] satisfies TeachingRow[],
  /** The line below the table. */
  across: 'Across these courses: grading, office hours, discussion sections, exam review.',
};

/**
 * The courses of TEACHING_ASSISTANT, each once (a course is its number and name: CIS 4930 is
 * two courses), in the order they first appear, newest first, with their terms newest first.
 * The CV lists them this way.
 */
export function teachingCourses(
  rows: readonly TeachingRow[] = TEACHING_ASSISTANT.rows,
): Array<{ code: string; title: string; terms: string[] }> {
  const courses = new Map<string, { code: string; title: string; terms: string[] }>();
  for (const row of rows) {
    const key = `${row.code} ${row.title}`;
    const course = courses.get(key) ?? { code: row.code, title: row.title, terms: [] };
    if (!course.terms.includes(row.term)) course.terms.push(row.term);
    courses.set(key, course);
  }
  return [...courses.values()];
}

/**
 * facts.md §9: the Mentoring section of the Teaching page, in Jimmy's words of Nov 29, 2026
 * (D88). /about, /research/experiments/ and the CV keep MENTORING_REVIEWING and MENTORING.
 */
export const TEACHING_MENTORING: string[] = [
  'Mentor undergraduate, master’s and PhD students on research projects, from study design to analysis.',
  'Spring 2022: graduate mentor, UF CURE undergraduate research course (EGN 4912, “Understanding Learning on the Web”).',
];

/** facts.md §8: teaching before UF. */
export const EARLIER_TEACHING: string[] = [
  'English teacher (part-time) in an after-school program during my undergraduate studies: a class of six elementary-school students for a year and a half.',
  'Tutor in English, mathematics, and science for elementary, middle, and high school students (2012–2016).',
];

/** facts.md §8. */
export const TEACHING_INTERESTS: string[] = [
  'Programming and data structures',
  'HCI and human-centered design',
  'Research methods',
  'Prototyping and physical computing (Arduino, 3D printing, Fusion 360)',
  'AI literacy and checking what AI tools assert',
];

/** facts.md §9. The mentoring and reviewing lines are Jimmy's (Nov 25, 2026), the same on
 *  /about and /research/experiments/. */
export const MENTORING: string[] = [
  ...MENTORING_REVIEWING,
  'ELX Lab: onboarded and mentored graduate and undergraduate research assistants in qualitative coding, inter-rater reliability, mixed-methods design, and documentation.',
  'Founder and team lead, Galaxy Studio (HUST, 2012–2016), a student hardware/software studio: 8 national and 21 university-level awards; PI on a national-grant undergraduate project.',
];

/** facts.md §10. */
export const HONORS: string[] = [
  'Best Paper Mention, Digital Twins for Resilient Urban Environments (DTRUE) 2026, Nov 20, 2026: “A Design Framework for Gamified, LLM-Assisted Crowd-Sourced Urban Digital Twins”, with Jatin Verma and Ava Prator',
  'CISE Gartner Group Graduate Fellowship, four times (2021–2024)',
  'Best Short Paper nomination, 21st IEEE International Conference on Advanced Learning Technologies (ICALT 2021): “Enhancing the Visual Efficiency for Communicating Students’ Personal Relevant Information”, with Sharon Lynn Chu',
  'Semifinalist, ANA Avatar XPRIZE (2021)',
  'Outstanding Thesis Award (top 1%), HUST, 2016',
];

/** facts.md §12 (SAS is deliberately not listed). */
export const SKILLS: Array<{ area: string; items: string }> = [
  {
    area: 'XR, sensing, teleoperation',
    items:
      'Unity 3D (C#) with external tracking input via a Python bridge; AR smart-glasses apps (Vuzix Blade, Android); YOLO; IMUs (micro:bit, Aimxy); Leap Motion; Kinect; motion-capture teleoperation (NVIDIA Jetson); Tobii Pro Glasses 3; WebGazer.js',
  },
  {
    area: 'AI/ML',
    items:
      'PyTorch, TensorFlow, scikit-learn, OpenCV; LLM pipelines (OpenAI, Claude, Gemini) with structured outputs, retrieval, tool use; sentence-transformer embeddings; grounding audits',
  },
  {
    area: 'Data and study design',
    items:
      'Python (pandas, statsmodels), R, SQL; multilevel models, ANCOVA, paired t-tests with Wilcoxon signed-rank checks, mixed and repeated-measures MANOVA, bootstrap, Holm and Benjamini–Hochberg (FDR) control; inter-rater reliability; MAXQDA, Taguette; Qualtrics, MTurk; IRB protocols',
  },
  {
    area: 'Software and hardware',
    items:
      'TypeScript/JavaScript (React), Node.js, Flask, Java/Android, C/C++, C#; Docker Compose, Git; microcontrollers (TI, micro:bit, Jetson), PCB CAD, FPGA, soldering, 3D printing',
  },
  // The 2026 builds' stack, as facts.md §7 records it (Jimmy, Dec 18, 2026; D118).
  {
    area: 'Applied AI systems',
    items:
      'Amazon Bedrock (Converse API, toolConfig, Bedrock Guardrails, CloudWatch); Model Context Protocol (FastMCP); BM25 + reciprocal rank fusion retrieval; Qdrant vector search; Faster-Whisper forced alignment on Apple Silicon (Metal MPS)',
  },
  {
    area: 'Web, cloud and testing',
    items:
      'FastAPI; Pyodide; Cloudflare Workers (Workers KV); Astro; GitHub Actions CI; pytest, Vitest, Playwright + axe-core',
  },
];

export interface TimelineItem {
  label: string;
  /** "YYYY" or "YYYY-MM". */
  start: string;
  /** Same format, or "present" (the build date); leave out for a single point in time. */
  end?: string;
  /** The dates as text, as facts.md gives them. */
  when: string;
}

/** The CV timeline (facts.md §4, §7–§10). Dates only as precise as facts.md. */
export const TIMELINE: Array<{ group: string; items: TimelineItem[] }> = [
  {
    group: 'Education',
    items: [
      { label: 'B.Eng., HUST', start: '2012-09', end: '2016-06', when: '2012–2016' },
      {
        label: 'Electrical engineering coursework, University of Houston',
        start: '2016-08',
        end: '2016-12',
        when: '2016',
      },
      {
        label: 'Electrical engineering coursework, Texas A&M',
        start: '2017-01',
        end: '2018-05',
        when: '2017–2018',
      },
      {
        label: 'Ph.D., Human-Centered Computing, UF',
        start: '2018-08',
        end: '2026-12',
        when: '2018–2026',
      },
    ],
  },
  {
    group: 'Teaching',
    items: [
      {
        label: 'Tutor: English, mathematics, science',
        start: '2012',
        end: '2016',
        when: '2012–2016',
      },
      {
        // facts.md §8: Fall 2021 to Fall 2026, drawn by year (facts.md gives no months).
        label: 'Teaching assistant, UF CISE',
        start: '2021',
        end: '2026',
        when: '2021–2026',
      },
    ],
  },
  {
    group: 'Building and leading',
    items: [
      {
        label: 'Founder and team lead, Galaxy Studio',
        start: '2012',
        end: '2016',
        when: '2012–2016',
      },
      { label: 'ANA Avatar XPRIZE semifinalist', start: '2021-09', when: '2021' },
      { label: 'Internship, The Teaching Lab', start: '2022', when: '2022' },
    ],
  },
  {
    group: 'Honors',
    items: [
      { label: 'Outstanding Thesis Award (top 1%), HUST', start: '2016', when: '2016' },
      { label: 'Best Short Paper nomination, IEEE ICALT', start: '2021', when: '2021' },
      { label: 'Best Paper Mention, DTRUE', start: '2026', when: 'Nov 20, 2026' },
      {
        label: 'CISE Gartner Group Graduate Fellowship, four times',
        start: '2021',
        end: '2024',
        when: '2021–2024',
      },
    ],
  },
];
