export type EstablishmentType =
  | 'ecole_maternelle'
  | 'ecole_elementaire'
  | 'college'
  | 'lycee'
  | 'lycee_pro'
  | 'cite_scolaire'
  | 'autre';

export interface EstablishmentDaySchedule {
  isOpen: boolean;
  startTime: string; // e.g. "08:30"
  endTime: string;   // e.g. "16:30"
  lunchStart?: string;
  lunchEnd?: string;
}

export interface Establishment {
  id: string;
  name: string;
  type: EstablishmentType;
  address?: string;
  city?: string;
  postalCode?: string;
  phone?: string;
  email?: string;
  directorName?: string;
  pialName?: string;
  // Horaires de l'établissement (cours et présence AESH)
  openingTime?: string; // Heure d'ouverture des cours (ex: "08:30")
  closingTime?: string; // Heure de fin des cours (ex: "16:30")
  wednesdayIsOpen?: boolean; // L'établissement a-t-il des cours le mercredi matin ?
  wednesdayClosingTime?: string; // Heure de fin le mercredi (ex: "12:00" ou "12:30")
  daySchedules?: Partial<Record<DayOfWeek, EstablishmentDaySchedule>>;
  createdAt?: string;
  updatedAt?: string;
}

export type AeshStatus = 'actif' | 'conge' | 'formation' | 'inactif';

export interface Aesh {
  id: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  contractHours: number; // e.g. 24 or 30 hours per week
  status: AeshStatus;
  establishmentIds: string[];
  pialName?: string;
  academyId?: string;
  color?: string; // Hex color for calendar display
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Student {
  id: string;
  firstName: string;
  lastName: string;
  birthDate?: string;
  classLevel: string; // e.g. "6ème B", "CM1", "Seconde 3"
  establishmentId: string;
  assignedAeshId?: string; // Designated/Principal AESH
  mdphHours: number; // Number of hours notified by MDPH
  specialNeeds?: string; // e.g. "Trouble du spectre autistique", "Dyslexie sévère"
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Teacher {
  id: string;
  firstName: string;
  lastName: string;
  subject?: string; // e.g. "Mathématiques", "Français", "Histoire-Géo"
  establishmentId: string;
  email?: string;
  phone?: string;
  classes?: string[]; // Classes enseignées (ex: ["6ème A", "3ème B"])
  active?: boolean;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type DayOfWeek = 'lundi' | 'mardi' | 'mercredi' | 'jeudi' | 'vendredi' | 'samedi';
export type WeekPeriodicity = 'Toutes' | 'Q1' | 'Q2';

export interface Assignment {
  id: string;
  studentId: string;
  aeshId: string;
  establishmentId: string;
  teacherId?: string;
  dayOfWeek: DayOfWeek;
  weekType?: WeekPeriodicity; // 'Toutes' (1h coef), 'Q1' (quinzaine 1, 0.5h coef), 'Q2' (quinzaine 2, 0.5h coef)
  startTime: string; // "HH:mm" e.g. "08:30"
  endTime: string;   // "HH:mm" e.g. "10:30"
  room?: string;
  subject?: string;
  notes?: string;
  active: boolean;
  color?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type PersonType = 'aesh' | 'student' | 'teacher';
export type AbsenceStatus = 'declaree' | 'justifiee' | 'remplacee' | 'rabattue' | 'reaffectee';

export interface AbsenceReallocation {
  assignmentId: string;
  instanceKey?: string;
  dateStr?: string;
  formattedDate?: string;
  aeshId: string;
  aeshName: string;
  originalStudentId?: string;
  originalStudentName?: string;
  targetStudentId: string;
  targetStudentName: string;
  targetClass?: string;
  targetRoom?: string;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  subject?: string;
  notes?: string;
}

export interface Absence {
  id: string;
  personType: PersonType;
  personId: string;
  personName: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  reason: string;
  status: AbsenceStatus;
  replacementAeshId?: string;
  reallocations?: AbsenceReallocation[];
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type EventPeriod = 'all_day' | 'morning' | 'afternoon' | 'custom_hours';
export type SchoolEventType = 'brevet_blanc' | 'dnb' | 'bac' | 'pedagogique' | 'conseil' | 'vacances' | 'autre';

export interface SchoolEvent {
  id: string;
  title: string; // Ex: "Brevet blanc", "DNB", "Journée pédagogique"
  eventType: SchoolEventType;
  establishmentId: string; // ID d'un établissement ou 'all' pour tous les établissements
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  period: EventPeriod; // 'all_day', 'morning', 'afternoon', 'custom_hours'
  startTime?: string; // HH:mm (ex: "08:00")
  endTime?: string;   // HH:mm (ex: "17:00")
  targetClassLevels?: string[]; // Ex: ["3ème", "3ème A"] ou vide pour tout l'établissement
  description?: string;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type ActiveTab = 
  | 'dashboard'
  | 'schedule'
  | 'establishments'
  | 'aesh'
  | 'students'
  | 'teachers'
  | 'assignments'
  | 'absences'
  | 'events';

export interface ScheduleConflict {
  assignmentId1: string;
  assignmentId2: string;
  aeshId: string;
  aeshName: string;
  dayOfWeek: DayOfWeek;
  timeSlot: string;
  reason: string;
}
