import subjects from './subjects.json';

/*
 * JAMB/UTME course to subject combinations. English is compulsory for every
 * course, so it is not listed here: each course needs exactly 3 more subjects.
 *   fixed = subjects the course always requires
 *   picks = choices the student makes ("choose `count` of `from`")
 * Subjects already fixed or chosen elsewhere are removed from the options.
 */
export interface SubjectPick {
  count: number;
  from: string[];
}

export interface Course {
  name: string;
  category: string;
  fixed: string[];
  picks: SubjectPick[];
}

const B = 'Biology';
const C = 'Chemistry';
const P = 'Physics';
const M = 'Mathematics';
const AG = 'Agricultural Science';
const EC = 'Economics';
const GE = 'Geography';
const GV = 'Government';
const HI = 'History';
const CM = 'Commerce';
const AC = 'Accounting';
const LIT = 'Literature in English';
const CRS = 'Christian Religious Studies';
const IRS = 'Islamic Religious Studies';
const FR = 'French';
const ART = 'Art';

const SCIENCE = subjects.pools.SCIENCE;
const ARTS_SOCIAL = subjects.pools.ARTS_SOCIAL;

const pick = (count: number, from: string[]): SubjectPick => ({ count, from });
const course = (
  category: string,
  name: string,
  fixed: string[],
  ...picks: SubjectPick[]
): Course => ({ name, category, fixed, picks });

const MED = 'Medicine & Health Sciences';
const SCI = 'Pure & Applied Sciences';
const ENG = 'Engineering & Technology';
const ENV = 'Environmental & Built Environment';
const MGT = 'Management & Social Sciences';
const LAW = 'Law, Arts & Humanities';
const AGR = 'Agriculture & Environmental Sciences';

export const COURSE_CATEGORIES = [MED, SCI, ENG, ENV, MGT, LAW, AGR];

export const COURSES: Course[] = [
  // Medicine & Health Sciences
  course(MED, 'Medicine and Surgery', [B, C, P]),
  course(MED, 'Nursing Science', [B, C, P]),
  course(MED, 'Pharmacy', [B, C, P]),
  course(MED, 'Medical Laboratory Science', [B, C, P]),
  course(MED, 'Dentistry', [B, C, P]),
  course(MED, 'Veterinary Medicine', [B, C, P]),
  course(MED, 'Physiotherapy', [B, C, P]),
  course(MED, 'Radiography', [B, C, P]),
  course(MED, 'Anatomy', [B, C], pick(1, [P, M])),
  course(MED, 'Physiology', [B, C, P]),
  course(MED, 'Public Health', [B, C], pick(1, SCIENCE)),
  course(MED, 'Nutrition and Dietetics', [B, C], pick(1, [P, M])),

  // Pure & Applied Sciences
  course(SCI, 'Computer Science', [M, P], pick(1, [B, C, AG, EC, GE])),
  course(SCI, 'Biochemistry', [B, C, P]),
  course(SCI, 'Microbiology', [B, C, P]),
  course(SCI, 'Biotechnology', [B, C, P]),
  course(SCI, 'Industrial Chemistry', [C, P, M]),
  course(SCI, 'Chemistry', [C], pick(2, [P, B, M])),
  course(SCI, 'Physics', [P, M], pick(1, [C, B])),
  course(SCI, 'Mathematics', [M], pick(2, [P, C, EC, B])),
  course(SCI, 'Statistics', [M], pick(2, [P, C, EC])),
  course(SCI, 'Geology', [C, P], pick(1, [B, GE])),
  course(SCI, 'Botany', [B, C], pick(1, SCIENCE)),
  course(SCI, 'Zoology', [B], pick(2, [C, P, M])),

  // Engineering & Technology
  course(ENG, 'Civil Engineering', [M, P, C]),
  course(ENG, 'Mechanical Engineering', [M, P, C]),
  course(ENG, 'Electrical/Electronics Engineering', [M, P, C]),
  course(ENG, 'Chemical Engineering', [M, P, C]),
  course(ENG, 'Petroleum Engineering', [M, P, C]),
  course(ENG, 'Agricultural Engineering', [M, P], pick(1, [C, B])),
  course(ENG, 'Computer Engineering', [M, P, C]),
  course(ENG, 'Mechatronics Engineering', [M, P, C]),
  course(ENG, 'Marine Engineering', [M, P, C]),
  course(ENG, 'Aerospace/Aeronautical Engineering', [M, P, C]),

  // Environmental & Built Environment
  course(ENV, 'Architecture', [M, P], pick(1, [C, GE, ART, B, EC])),
  course(ENV, 'Estate Management', [M], pick(2, [EC, C, P, B, GE])),
  course(ENV, 'Quantity Surveying', [M, P], pick(1, [C, EC, GE, B])),
  course(ENV, 'Surveying and Geoinformatics', [M, P], pick(1, [C, GE, B, EC])),
  course(ENV, 'Urban and Regional Planning', [M, GE], pick(1, [EC, P, C])),

  // Management & Social Sciences
  course(MGT, 'Accounting', [M, EC], pick(1, [GV, CM, GE])),
  course(MGT, 'Business Administration', [M, EC], pick(1, [GV, CM, AC, GE])),
  course(MGT, 'Economics', [M, EC], pick(1, [GV, HI, GE, LIT, CRS, IRS])),
  course(MGT, 'Banking and Finance', [M, EC], pick(1, [GV, CM])),
  course(MGT, 'Marketing', [M, EC], pick(1, [GV, CM])),
  course(MGT, 'Public Administration', [EC], pick(1, [GV, HI]), pick(1, ARTS_SOCIAL)),
  course(MGT, 'Political Science', [], pick(1, [GV, HI]), pick(2, [EC, GE, LIT])),
  course(MGT, 'Sociology', [EC], pick(1, [GV, HI]), pick(1, ARTS_SOCIAL)),
  course(MGT, 'Psychology', [B], pick(1, [GV, HI]), pick(1, ARTS_SOCIAL)),
  course(MGT, 'Mass Communication', [LIT], pick(2, [EC, GV, HI])),

  // Law, Arts & Humanities
  course(LAW, 'Law', [LIT], pick(2, [EC, GV, HI])),
  course(LAW, 'English and Literary Studies', [LIT], pick(2, ARTS_SOCIAL)),
  course(
    LAW,
    'History and International Studies',
    [],
    pick(1, [HI, GV]),
    pick(1, [LIT, EC, CRS, IRS]),
    pick(1, ARTS_SOCIAL)
  ),
  course(LAW, 'Linguistics', [], pick(3, ARTS_SOCIAL)),
  course(LAW, 'French', [FR], pick(2, ARTS_SOCIAL)),
  course(LAW, 'Philosophy', [], pick(3, ARTS_SOCIAL)),
  course(LAW, 'Theatre Arts', [LIT], pick(2, ARTS_SOCIAL)),
  course(LAW, 'Christian Religious Studies', [CRS], pick(2, ARTS_SOCIAL)),
  course(LAW, 'Islamic Studies', [IRS], pick(2, ARTS_SOCIAL)),

  // Agriculture & Environmental Sciences
  course(AGR, 'Agriculture (B.Agric)', [C], pick(1, [B, AG]), pick(1, [P, M])),
  course(AGR, 'Agricultural Economics', [C], pick(1, [B, AG]), pick(1, [M, P])),
  course(AGR, 'Fisheries and Aquaculture', [C], pick(1, [B, AG]), pick(1, SCIENCE)),
  course(AGR, 'Forestry and Wildlife Management', [C], pick(1, [B, AG]), pick(1, [P, M])),
  course(AGR, 'Food Science and Technology', [C, AG], pick(1, [M, P])),
];

export const COMPULSORY_SUBJECT = 'English';

/** Options still open for one pick group, given everything chosen so far. */
export function optionsFor(
  course: Course,
  groupIndex: number,
  selections: string[][]
): string[] {
  const taken = new Set<string>(course.fixed);
  selections.forEach((chosen, i) => {
    if (i !== groupIndex) chosen.forEach((s) => taken.add(s));
  });
  return course.picks[groupIndex].from.filter((s) => !taken.has(s));
}

export function combinationSize(course: Course) {
  return course.fixed.length + course.picks.reduce((n, p) => n + p.count, 0);
}
