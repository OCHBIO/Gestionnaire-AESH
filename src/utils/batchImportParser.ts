import * as XLSX from 'xlsx';
import { GoogleGenAI } from '@google/genai';
import {
  Student,
  Teacher,
  Aesh,
  Assignment,
  Establishment,
  DayOfWeek,
  WeekPeriodicity,
} from '../types';
import { calculateSlotHours } from './hoursCalculator';

export interface ImportedClassCourse {
  classLevel: string;
  establishmentName?: string;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  subject: string;
  teacherName?: string;
  room?: string;
  accompaniedStudentName?: string;
  assignedAeshName?: string;
  weekType?: WeekPeriodicity;
  notes?: string;
}

export interface GeneratedAeshSlot {
  tempId: string;
  classLevel: string;
  subject: string;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  durationHours: number;
  room?: string;
  teacherId?: string;
  teacherName?: string;
  studentId: string;
  studentName: string;
  studentClass: string;
  studentMdphHours: number;
  establishmentId: string;
  establishmentName: string;
  aeshId: string;
  aeshName: string;
  aeshContractHours: number;
  aeshTotalPlannedHours: number;
  weekType: WeekPeriodicity;
  notes?: string;
  selected: boolean;
  status: 'ok' | 'no_aesh' | 'quota_warning';
  warningMessage?: string;
}

export interface GenerationSummary {
  proposedSlots: GeneratedAeshSlot[];
  unmatchedCourses: ImportedClassCourse[];
  classesCount: number;
  coursesCount: number;
  matchedStudentsCount: number;
  assignedAeshCount: number;
  totalGeneratedHours: number;
}

// Days helper
export const DAYS_NORMALIZATION: Record<string, DayOfWeek> = {
  lun: 'lundi',
  lundi: 'lundi',
  mon: 'lundi',
  monday: 'lundi',
  mar: 'mardi',
  mardi: 'mardi',
  tue: 'mardi',
  tuesday: 'mardi',
  mer: 'mercredi',
  mercredi: 'mercredi',
  wed: 'mercredi',
  wednesday: 'mercredi',
  jeu: 'jeudi',
  jeudi: 'jeudi',
  thu: 'jeudi',
  thursday: 'jeudi',
  ven: 'vendredi',
  vendredi: 'vendredi',
  fri: 'vendredi',
  friday: 'vendredi',
  sam: 'samedi',
  samedi: 'samedi',
  sat: 'samedi',
  saturday: 'samedi',
};

export function normalizeDay(val: any): DayOfWeek {
  if (!val) return 'lundi';
  const str = String(val).toLowerCase().trim();
  for (const [key, day] of Object.entries(DAYS_NORMALIZATION)) {
    if (str.startsWith(key) || str.includes(key)) {
      return day;
    }
  }
  return 'lundi';
}

export function normalizeTime(val: any): string {
  if (!val) return '08:30';
  const str = String(val).toLowerCase().trim().replace('h', ':');
  const match = str.match(/(\d{1,2})[:.]?(\d{2})?/);
  if (!match) return '08:30';
  const h = match[1].padStart(2, '0');
  const m = match[2] ? match[2].padStart(2, '0') : '00';
  return `${h}:${m}`;
}

export function normalizeText(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Parses any Excel file (.xlsx, .xls) or CSV via SheetJS
 */
export async function parseExcelOrCsv(file: File): Promise<any[][]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' }) as any[][];
  return rows.filter((r) => r.some((cell) => cell !== undefined && String(cell).trim() !== ''));
}

/**
 * Extracts class schedule rows from tabular Excel/CSV data
 */
export function extractClassSchedulesFromRows(rows: any[][]): ImportedClassCourse[] {
  if (rows.length < 2) return [];

  // Look for header row
  let headerIndex = -1;
  for (let i = 0; i < Math.min(rows.length, 6); i++) {
    const rowStr = rows[i].map((c) => String(c).toLowerCase()).join(' ');
    if (
      (rowStr.includes('class') || rowStr.includes('niveau')) &&
      (rowStr.includes('jour') || rowStr.includes('heure') || rowStr.includes('matier') || rowStr.includes('cours'))
    ) {
      headerIndex = i;
      break;
    }
  }

  // Fallback: row 0 is header
  if (headerIndex === -1) headerIndex = 0;

  const headers = rows[headerIndex].map((c) => normalizeText(String(c)));
  const findCol = (keywords: string[]) => {
    return headers.findIndex((h) => keywords.some((k) => h.includes(k)));
  };

  const colClass = findCol(['classe', 'niveau', 'division']);
  const colEst = findCol(['etablissement', 'ecole', 'college', 'lycee', 'structure']);
  const colDay = findCol(['jour', 'date']);
  const colStart = findCol(['debut', 'start', 'heure debut', 'horaire']);
  const colEnd = findCol(['fin', 'end', 'heure fin']);
  const colSubject = findCol(['matiere', 'discipline', 'cours', 'enseignement', 'activite']);
  const colTeacher = findCol(['prof', 'enseignant', 'intervenant']);
  const colRoom = findCol(['salle']);
  const colStudent = findCol(['eleve', 'besoin', 'accompagne']);
  const colAesh = findCol(['aesh', 'avs', 'accompagnant']);
  const colWeek = findCol(['semaine', 'periodicite', 'quinzaine']);
  const colNotes = findCol(['remarque', 'note', 'observation']);

  const courses: ImportedClassCourse[] = [];

  for (let i = headerIndex + 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r || r.length === 0) continue;

    const classLevel = colClass >= 0 ? String(r[colClass] || '').trim() : '';
    if (!classLevel) continue;

    let startTime = '08:30';
    let endTime = '10:30';

    if (colStart >= 0) {
      const rawStart = String(r[colStart] || '');
      // Check if start col contains "08:30 - 10:30" range
      if (rawStart.includes('-') || rawStart.includes('à')) {
        const parts = rawStart.split(/[-à]/);
        startTime = normalizeTime(parts[0]);
        endTime = normalizeTime(parts[1] || '10:30');
      } else {
        startTime = normalizeTime(rawStart);
        if (colEnd >= 0 && r[colEnd]) {
          endTime = normalizeTime(r[colEnd]);
        } else {
          // Default 1 hour later
          const [h, m] = startTime.split(':').map(Number);
          endTime = `${String(Math.min(20, h + 1)).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
        }
      }
    }

    const dayOfWeek = colDay >= 0 ? normalizeDay(r[colDay]) : 'lundi';
    const subject = colSubject >= 0 && r[colSubject] ? String(r[colSubject]).trim() : 'Enseignement général';
    const teacherName = colTeacher >= 0 && r[colTeacher] ? String(r[colTeacher]).trim() : '';
    const room = colRoom >= 0 && r[colRoom] ? String(r[colRoom]).trim() : '';
    const establishmentName = colEst >= 0 && r[colEst] ? String(r[colEst]).trim() : '';
    const accompaniedStudentName = colStudent >= 0 && r[colStudent] ? String(r[colStudent]).trim() : '';
    const assignedAeshName = colAesh >= 0 && r[colAesh] ? String(r[colAesh]).trim() : '';
    const rawWeek = colWeek >= 0 && r[colWeek] ? String(r[colWeek]).trim().toUpperCase() : 'Toutes';
    const weekType: WeekPeriodicity = rawWeek.includes('A') || rawWeek.includes('Q1') ? 'Q1' : rawWeek.includes('B') || rawWeek.includes('Q2') ? 'Q2' : 'Toutes';
    const notes = colNotes >= 0 && r[colNotes] ? String(r[colNotes]).trim() : '';

    courses.push({
      classLevel,
      establishmentName,
      dayOfWeek,
      startTime,
      endTime,
      subject,
      teacherName,
      room,
      accompaniedStudentName,
      assignedAeshName,
      weekType,
      notes,
    });
  }

  return courses;
}

/**
 * Extracts Students list from Excel/CSV data
 */
export function extractStudentsFromRows(rows: any[][], defaultEstablishmentId: string = ''): Partial<Student>[] {
  if (rows.length < 2) return [];

  let headerIndex = -1;
  for (let i = 0; i < Math.min(rows.length, 6); i++) {
    const rowStr = rows[i].map((c) => String(c).toLowerCase()).join(' ');
    if (rowStr.includes('nom') || rowStr.includes('prenom') || rowStr.includes('eleve')) {
      headerIndex = i;
      break;
    }
  }
  if (headerIndex === -1) headerIndex = 0;

  const headers = rows[headerIndex].map((c) => normalizeText(String(c)));
  const findCol = (keywords: string[]) => headers.findIndex((h) => keywords.some((k) => h.includes(k)));

  const colLast = findCol(['nom', 'famille']);
  const colFirst = findCol(['prenom']);
  const colClass = findCol(['classe', 'niveau', 'division']);
  const colEst = findCol(['etablissement', 'ecole', 'college', 'lycee']);
  const colMdph = findCol(['mdph', 'notification', 'heures', 'quota', 'besoin h']);
  const colNeeds = findCol(['besoin', 'trouble', 'difficult', 'handicap', 'pathologie']);
  const colBirth = findCol(['naissance', 'date']);

  const list: Partial<Student>[] = [];

  for (let i = headerIndex + 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r || r.length === 0) continue;

    let lastName = colLast >= 0 ? String(r[colLast] || '').trim() : '';
    let firstName = colFirst >= 0 ? String(r[colFirst] || '').trim() : '';

    // If only one name column exists, split it
    if (lastName && !firstName && lastName.includes(' ')) {
      const parts = lastName.split(' ');
      lastName = parts[0];
      firstName = parts.slice(1).join(' ');
    }

    if (!lastName && !firstName) continue;

    const classLevel = colClass >= 0 ? String(r[colClass] || '').trim() : 'Non précisé';
    const rawMdph = colMdph >= 0 ? Number(String(r[colMdph]).replace(/[^\d.]/g, '')) : 12;
    const mdphHours = isNaN(rawMdph) || rawMdph <= 0 ? 12 : rawMdph;
    const specialNeeds = colNeeds >= 0 ? String(r[colNeeds] || '').trim() : '';
    const birthDate = colBirth >= 0 ? String(r[colBirth] || '').trim() : '';
    const establishmentId = defaultEstablishmentId;

    list.push({
      lastName: lastName.toUpperCase(),
      firstName: firstName || 'Élève',
      classLevel: classLevel || 'Non précisé',
      mdphHours,
      specialNeeds,
      birthDate,
      establishmentId,
      active: true,
    });
  }

  return list;
}

/**
 * Extracts Teachers list from Excel/CSV data
 */
export function extractTeachersFromRows(rows: any[][], defaultEstablishmentId: string = ''): Partial<Teacher>[] {
  if (rows.length < 2) return [];

  let headerIndex = -1;
  for (let i = 0; i < Math.min(rows.length, 6); i++) {
    const rowStr = rows[i].map((c) => String(c).toLowerCase()).join(' ');
    if (rowStr.includes('prof') || rowStr.includes('nom') || rowStr.includes('matiere')) {
      headerIndex = i;
      break;
    }
  }
  if (headerIndex === -1) headerIndex = 0;

  const headers = rows[headerIndex].map((c) => normalizeText(String(c)));
  const findCol = (keywords: string[]) => headers.findIndex((h) => keywords.some((k) => h.includes(k)));

  const colLast = findCol(['nom', 'famille', 'prof']);
  const colFirst = findCol(['prenom']);
  const colSubject = findCol(['matiere', 'discipline', 'enseignement']);
  const colEmail = findCol(['email', 'mel', 'courriel', 'academique']);
  const colPhone = findCol(['telephone', 'tel', 'mobile', 'portable']);
  const colClasses = findCol(['classe', 'division', 'niveau']);

  const list: Partial<Teacher>[] = [];

  for (let i = headerIndex + 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r || r.length === 0) continue;

    let lastName = colLast >= 0 ? String(r[colLast] || '').trim() : '';
    let firstName = colFirst >= 0 ? String(r[colFirst] || '').trim() : '';

    if (lastName && !firstName && lastName.includes(' ')) {
      const parts = lastName.split(' ');
      lastName = parts[0];
      firstName = parts.slice(1).join(' ');
    }

    if (!lastName && !firstName) continue;

    const subject = colSubject >= 0 && r[colSubject] ? String(r[colSubject]).trim() : 'Enseignement général';
    const email = colEmail >= 0 && r[colEmail] ? String(r[colEmail]).trim() : '';
    const phone = colPhone >= 0 && r[colPhone] ? String(r[colPhone]).trim() : '';
    const rawClasses = colClasses >= 0 && r[colClasses] ? String(r[colClasses]).split(/[,;]/).map((c) => c.trim()).filter(Boolean) : [];

    list.push({
      lastName: lastName.toUpperCase(),
      firstName: firstName || 'Professeur',
      subject,
      email,
      phone,
      classes: rawClasses,
      establishmentId: defaultEstablishmentId,
      active: true,
    });
  }

  return list;
}

/**
 * Extracts AESH list from Excel/CSV data
 */
export function extractAeshFromRows(rows: any[][]): Partial<Aesh>[] {
  if (rows.length < 2) return [];

  let headerIndex = -1;
  for (let i = 0; i < Math.min(rows.length, 6); i++) {
    const rowStr = rows[i].map((c) => String(c).toLowerCase()).join(' ');
    if (rowStr.includes('aesh') || rowStr.includes('nom') || rowStr.includes('contrat')) {
      headerIndex = i;
      break;
    }
  }
  if (headerIndex === -1) headerIndex = 0;

  const headers = rows[headerIndex].map((c) => normalizeText(String(c)));
  const findCol = (keywords: string[]) => headers.findIndex((h) => keywords.some((k) => h.includes(k)));

  const colLast = findCol(['nom', 'famille', 'aesh']);
  const colFirst = findCol(['prenom']);
  const colHours = findCol(['contrat', 'heures', 'quotite']);
  const colEmail = findCol(['email', 'mel', 'courriel']);
  const colPhone = findCol(['telephone', 'tel', 'mobile']);
  const colStatus = findCol(['statut', 'etat']);

  const list: Partial<Aesh>[] = [];

  for (let i = headerIndex + 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r || r.length === 0) continue;

    let lastName = colLast >= 0 ? String(r[colLast] || '').trim() : '';
    let firstName = colFirst >= 0 ? String(r[colFirst] || '').trim() : '';

    if (lastName && !firstName && lastName.includes(' ')) {
      const parts = lastName.split(' ');
      lastName = parts[0];
      firstName = parts.slice(1).join(' ');
    }

    if (!lastName && !firstName) continue;

    const rawHours = colHours >= 0 ? Number(String(r[colHours]).replace(/[^\d.]/g, '')) : 24;
    const contractHours = isNaN(rawHours) || rawHours <= 0 ? 24 : rawHours;
    const email = colEmail >= 0 && r[colEmail] ? String(r[colEmail]).trim() : '';
    const phone = colPhone >= 0 && r[colPhone] ? String(r[colPhone]).trim() : '';
    const status = colStatus >= 0 && r[colStatus] ? (String(r[colStatus]).toLowerCase().includes('conge') ? 'conge' : 'actif') : 'actif';

    list.push({
      lastName: lastName.toUpperCase(),
      firstName: firstName || 'AESH',
      contractHours,
      email,
      phone,
      status: status as any,
      establishmentIds: [],
    });
  }

  return list;
}

import * as pdfjsLib from 'pdfjs-dist';

// Configure PDF.js worker
if (typeof window !== 'undefined' && pdfjsLib && pdfjsLib.GlobalWorkerOptions) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
}

/**
 * Extracts raw text from a PDF file using pdfjs-dist with latin1 stream fallback
 */
export async function extractTextFromPdf(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  try {
    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(arrayBuffer),
      useSystemFonts: true,
    });
    const pdf = await loadingTask.promise;
    let text = '';
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const pageText = content.items
        .map((item: any) => ('str' in item ? item.str : ''))
        .join(' ');
      text += `\n[Page ${i}]\n` + pageText;
    }
    if (text.trim().length > 10) {
      return text;
    }
  } catch (err) {
    console.warn('pdfjs extraction warning, trying raw stream decoder:', err);
  }

  // Fallback: extract ASCII/latin strings
  const decoder = new TextDecoder('latin1');
  const raw = decoder.decode(arrayBuffer);
  const matches = raw.match(/\(([^()]+)\)\s*Tj/g) || [];
  if (matches.length > 0) {
    return matches.map((m) => m.replace(/^[(]/, '').replace(/[)]\s*Tj$/, '')).join(' ');
  }
  return '';
}

/**
 * Parses raw text extracted from PDF into class schedule courses
 */
export function parseClassSchedulesFromText(text: string): ImportedClassCourse[] {
  const courses: ImportedClassCourse[] = [];
  const lines = text.split(/\r?\n|\s{3,}/).map((l) => l.trim()).filter(Boolean);

  let currentClass = '6ème A';
  let currentDay: DayOfWeek = 'lundi';

  const classPattern = /\b(6[eè]me\s*[A-Z]?|5[eè]me\s*[A-Z]?|4[eè]me\s*[A-Z]?|3[eè]me\s*[A-Z]?|CM[12]|CE[12]|CP|2nde\s*\d*|1[eè]re\s*\d*|Terminale\s*\d*|[6543][A-Z])\b/i;
  const timePattern = /(\d{1,2})[h:](\d{2})?\s*[-–àa]\s*(\d{1,2})[h:](\d{2})?/i;

  for (const line of lines) {
    // Detect class header
    const classMatch = line.match(classPattern);
    if (classMatch) {
      currentClass = classMatch[0].toUpperCase();
    }

    // Detect day
    const dayMatch = normalizeDay(line);
    const hasDayWord = Object.keys(DAYS_NORMALIZATION).some((k) => line.toLowerCase().includes(k));
    if (hasDayWord) {
      currentDay = dayMatch;
    }

    // Detect time slot
    const timeMatch = line.match(timePattern);
    if (timeMatch) {
      const startH = timeMatch[1].padStart(2, '0');
      const startM = timeMatch[2] ? timeMatch[2].padStart(2, '0') : '00';
      const endH = timeMatch[3].padStart(2, '0');
      const endM = timeMatch[4] ? timeMatch[4].padStart(2, '0') : '00';

      // Detect subject
      let subject = 'Enseignement général';
      const subLower = line.toLowerCase();
      if (subLower.includes('math')) subject = 'Mathématiques';
      else if (subLower.includes('fran')) subject = 'Français';
      else if (subLower.includes('hist') || subLower.includes('géo')) subject = 'Histoire-Géographie';
      else if (subLower.includes('svt') || subLower.includes('bio')) subject = 'SVT';
      else if (subLower.includes('phys') || subLower.includes('chim')) subject = 'Physique-Chimie';
      else if (subLower.includes('angl')) subject = 'Anglais';
      else if (subLower.includes('esp')) subject = 'Espagnol';
      else if (subLower.includes('eps') || subLower.includes('sport')) subject = 'EPS';
      else if (subLower.includes('art')) subject = 'Arts Plastiques';
      else if (subLower.includes('mus')) subject = 'Éducation Musicale';
      else if (subLower.includes('tech')) subject = 'Technologie';

      // Detect room
      const roomMatch = line.match(/salle\s*([A-Za-z0-9_-]+)|s\.?\s*([0-9]{2,3})/i);
      const room = roomMatch ? (roomMatch[1] || roomMatch[2] || '') : '';

      courses.push({
        classLevel: currentClass,
        dayOfWeek: currentDay,
        startTime: `${startH}:${startM}`,
        endTime: `${endH}:${endM}`,
        subject,
        room,
        weekType: 'Toutes',
      });
    }
  }

  return courses;
}

/**
 * Parses raw text extracted from PDF into students
 */
export function parseStudentsFromText(text: string, defaultEstablishmentId: string): Partial<Student>[] {
  const students: Partial<Student>[] = [];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 2);

  const mdphPattern = /(\d{1,2})\s*h(?:eures?)?/i;
  const classPattern = /\b(6[eè]me\s*[A-Z]?|5[eè]me\s*[A-Z]?|4[eè]me\s*[A-Z]?|3[eè]me\s*[A-Z]?|CM[12]|CE[12]|CP|2nde|1[eè]re|Terminale)\b/i;

  for (const line of lines) {
    if (line.toLowerCase().includes('titre') || line.toLowerCase().includes('page')) continue;
    const parts = line.split(/[,\t;|]+/).map((p) => p.trim()).filter(Boolean);
    if (parts.length < 2) continue;

    let lastName = parts[0];
    let firstName = parts[1];
    let classLevel = '6ème A';
    let mdphHours = 12;

    const classMatch = line.match(classPattern);
    if (classMatch) classLevel = classMatch[0].toUpperCase();

    const mdphMatch = line.match(mdphPattern);
    if (mdphMatch) mdphHours = Number(mdphMatch[1]) || 12;

    // Detect troubles / special needs
    let specialNeeds = '';
    const low = line.toLowerCase();
    if (low.includes('tsa') || low.includes('autis')) specialNeeds += 'TSA ';
    if (low.includes('tdah')) specialNeeds += 'TDAH ';
    if (low.includes('dys')) specialNeeds += 'Troubles Dys ';
    if (low.includes('moteur') || low.includes('fauteuil')) specialNeeds += 'Handicap moteur ';

    if (lastName && firstName && lastName.length < 30 && firstName.length < 30) {
      students.push({
        lastName: lastName.toUpperCase(),
        firstName,
        classLevel,
        mdphHours,
        specialNeeds: specialNeeds.trim() || 'Accompagnement individualisé',
        establishmentId: defaultEstablishmentId,
        active: true,
      });
    }
  }

  return students;
}

/**
 * Intelligent AI extraction using Gemini 2.5 Flash for unstructured PDF files,
 * with fallback to client-side text parsing if API key is not present.
 */
export async function extractWithGeminiAI(
  file: File,
  extractionType: 'classes_schedule' | 'students' | 'teachers' | 'aesh'
): Promise<any[]> {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();

  // If Gemini API key is available, run multimodal inference
  if (apiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const arrayBuffer = await file.arrayBuffer();
      const base64Data = btoa(
        new Uint8Array(arrayBuffer).reduce((data, byte) => data + String.fromCharCode(byte), '')
      );

      let prompt = '';
      if (extractionType === 'classes_schedule') {
        prompt = `Tu es un expert en analyse d'emplois du temps scolaires français (Pronote, UnDeuxTemps, EDT, ONDE, SIECLE, etc.).
Analyse ce document (PDF ou image d'emplois du temps de classes) et extrait CHAQUE créneau de cours répertorié pour chaque classe.

Retourne UNIQUEMENT un tableau JSON valide d'objets avec les champs suivants :
- "classLevel": nom de la classe (ex: "6ème A", "3ème B", "CM2", "Seconde 1")
- "dayOfWeek": l'un de "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"
- "startTime": format "HH:MM" (ex: "08:30", "14:00")
- "endTime": format "HH:MM" (ex: "10:30", "16:00")
- "subject": matière du cours (ex: "Mathématiques", "Français", "Histoire-Géographie", "SVT")
- "teacherName": nom de l'enseignant si mentionné (ex: "M. Martin", "Mme Dupont") ou ""
- "room": salle de cours si mentionnée (ex: "S.104", "Labo SVT") ou ""
- "accompaniedStudentName": nom de l'élève nécessitant une AESH si présent sur le document ou ""
- "assignedAeshName": nom de l'AESH si mentionné ou ""
- "establishmentName": nom de l'établissement si présent ou ""
- "notes": remarques éventuelles

Exemple de retour :
[
  {
    "classLevel": "6ème A",
    "dayOfWeek": "lundi",
    "startTime": "08:30",
    "endTime": "10:30",
    "subject": "Français",
    "teacherName": "Mme Dupont",
    "room": "S.102"
  }
]
Ne mets AUCUN texte autour, seulement le JSON brut.`;
      } else if (extractionType === 'students') {
        prompt = `Extrait la liste des élèves à partir de ce document administratif scolaire.
Retourne UNIQUEMENT un tableau JSON d'objets avec :
- "lastName": Nom de famille en majuscules
- "firstName": Prénom
- "classLevel": Classe (ex: "6ème B", "CM1")
- "mdphHours": Heures notifiées MDPH sous forme de nombre (défaut 12 si non précisé)
- "specialNeeds": Besoins particuliers ou troubles (ex: "TSA", "Dyslexie", "TDAH", "Accompagnement motricité")
- "birthDate": Date de naissance si présente (ex: "14/05/2013")
- "establishmentName": Nom de l'établissement scolaire
Ne mets AUCUN texte autour, seulement le JSON brut.`;
      } else if (extractionType === 'teachers') {
        prompt = `Extrait la liste des professeurs à partir de ce document.
Retourne UNIQUEMENT un tableau JSON d'objets avec :
- "lastName": Nom en majuscules
- "firstName": Prénom
- "subject": Matière enseignée (ex: "Mathématiques", "Histoire-Géo")
- "email": Adresse email académique
- "phone": Numéro de téléphone
- "classes": Tableau de chaînes avec les classes prises en charge (ex: ["6ème A", "5ème B"])
- "establishmentName": Nom de l'établissement
Ne mets AUCUN texte autour, seulement le JSON brut.`;
      } else {
        prompt = `Extrait la liste des accompagnants AESH à partir de ce document.
Retourne UNIQUEMENT un tableau JSON d'objets avec :
- "lastName": Nom de famille
- "firstName": Prénom
- "contractHours": Heures de contrat hebdo (nombre, ex: 24, 30, 20)
- "email": Email
- "phone": Téléphone
- "status": "actif"
Ne mets AUCUN texte autour, seulement le JSON brut.`;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [
          {
            role: 'user',
            parts: [
              {
                inlineData: {
                  data: base64Data,
                  mimeType: file.type || 'application/pdf',
                },
              },
              {
                text: prompt,
              },
            ],
          },
        ],
      });

      const rawText = response.text || '';
      const cleaned = rawText
        .replace(/```json/gi, '')
        .replace(/```/g, '')
        .trim();

      const parsed = JSON.parse(cleaned);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    } catch (aiErr) {
      console.warn('Gemini inference error, falling back to local PDF text parsing:', aiErr);
    }
  }

  // Fallback: extract text directly from PDF and parse rule-based
  const extractedText = await extractTextFromPdf(file);
  if (!extractedText || extractedText.trim().length === 0) {
    throw new Error(
      "Impossible d'extraire le texte de ce fichier PDF. Vérifiez qu'il contient du texte lisible ou utilisez le modèle Excel (.xlsx / .xls)."
    );
  }

  if (extractionType === 'classes_schedule') {
    const courses = parseClassSchedulesFromText(extractedText);
    if (courses.length > 0) return courses;
  } else if (extractionType === 'students') {
    const students = parseStudentsFromText(extractedText, '');
    if (students.length > 0) return students;
  }

  throw new Error(
    "Aucune donnée correspondante n'a pu être extraite automatiquement de ce PDF. Nous vous recommandons de renseigner les informations dans notre modèle Excel (.xlsx) téléchargeable ci-dessous."
  );
}


/**
 * Intelligent AESH Schedule Generator :
 * Uses class schedules to generate matching weekly AESH assignments for students in those classes.
 */
export function generateAeshSchedulesFromClasses(
  courses: ImportedClassCourse[],
  students: Student[],
  aeshList: Aesh[],
  establishments: Establishment[],
  teachers: Teacher[],
  existingAssignments: Assignment[] = []
): GenerationSummary {
  const proposedSlots: GeneratedAeshSlot[] = [];
  const unmatchedCourses: ImportedClassCourse[] = [];

  // Track planned hours per AESH to avoid quota violations
  const aeshPlannedHours: Record<string, number> = {};
  aeshList.forEach((a) => {
    // Current assignments
    const currentHours = existingAssignments
      .filter((asg) => asg.aeshId === a.id && asg.active)
      .reduce((sum, asg) => sum + calculateSlotHours(asg), 0);
    aeshPlannedHours[a.id] = currentHours;
  });

  // Track student planned hours to avoid exceeding MDPH notification
  const studentPlannedHours: Record<string, number> = {};
  students.forEach((s) => {
    const currentHours = existingAssignments
      .filter((asg) => asg.studentId === s.id && asg.active)
      .reduce((sum, asg) => sum + calculateSlotHours(asg), 0);
    studentPlannedHours[s.id] = currentHours;
  });

  const classesFound = new Set<string>();
  const studentsMatched = new Set<string>();
  const aeshMobilized = new Set<string>();

  courses.forEach((course, idx) => {
    classesFound.add(course.classLevel);

    // 1. Find which student(s) in our database belong to this class
    const matchingStudents = students.filter((s) => {
      if (!s.active) return false;
      const classMatches =
        normalizeText(s.classLevel) === normalizeText(course.classLevel) ||
        normalizeText(s.classLevel).includes(normalizeText(course.classLevel)) ||
        normalizeText(course.classLevel).includes(normalizeText(s.classLevel));

      if (!classMatches) return false;

      // If course has explicit student name, match that directly
      if (course.accompaniedStudentName) {
        const cStuNorm = normalizeText(course.accompaniedStudentName);
        const sFull = normalizeText(`${s.firstName} ${s.lastName}`);
        const sRev = normalizeText(`${s.lastName} ${s.firstName}`);
        return sFull.includes(cStuNorm) || sRev.includes(cStuNorm);
      }

      return true;
    });

    if (matchingStudents.length === 0) {
      unmatchedCourses.push(course);
      return;
    }

    // Process each student in that class who still needs AESH hours
    matchingStudents.forEach((student) => {
      const studentCurrentHours = studentPlannedHours[student.id] || 0;
      const slotDuration = calculateSlotHours(course.startTime, course.endTime, course.weekType || 'Toutes');

      // Check if student already has full MDPH quota
      const exceedsMdph = studentCurrentHours + slotDuration > student.mdphHours + 0.5;

      // 2. Determine Establishment
      let est = establishments.find((e) => e.id === student.establishmentId);
      if (!est && course.establishmentName) {
        const estNorm = normalizeText(course.establishmentName);
        est = establishments.find((e) => normalizeText(e.name).includes(estNorm));
      }
      if (!est) {
        est = establishments[0];
      }

      // 3. Match Teacher
      let matchedTeacher = teachers.find((t) => {
        if (!course.teacherName) return false;
        const tNorm = normalizeText(course.teacherName);
        const tFull = normalizeText(`${t.firstName} ${t.lastName}`);
        const tRev = normalizeText(`${t.lastName} ${t.firstName}`);
        return tFull.includes(tNorm) || tRev.includes(tNorm);
      });

      // 4. Select the best AESH
      // Priority A: explicitly named AESH on the course
      let selectedAesh: Aesh | undefined;
      if (course.assignedAeshName) {
        const aNorm = normalizeText(course.assignedAeshName);
        selectedAesh = aeshList.find((a) => {
          const aFull = normalizeText(`${a.firstName} ${a.lastName}`);
          const aRev = normalizeText(`${a.lastName} ${a.firstName}`);
          return aFull.includes(aNorm) || aRev.includes(aNorm);
        });
      }

      // Priority B: Student's assigned primary AESH
      if (!selectedAesh && student.assignedAeshId) {
        selectedAesh = aeshList.find((a) => a.id === student.assignedAeshId && a.status === 'actif');
      }

      // Priority C: Available active AESH in same establishment with remaining capacity
      if (!selectedAesh) {
        const candidates = aeshList
          .filter((a) => a.status === 'actif')
          .filter((a) => (est ? a.establishmentIds.includes(est.id) : true))
          .sort((a, b) => {
            const remA = a.contractHours - (aeshPlannedHours[a.id] || 0);
            const remB = b.contractHours - (aeshPlannedHours[b.id] || 0);
            return remB - remA; // Highest remaining capacity first
          });

        selectedAesh = candidates[0];
      }

      // Fallback: any active AESH
      if (!selectedAesh) {
        selectedAesh = aeshList.find((a) => a.status === 'actif') || aeshList[0];
      }

      const aeshId = selectedAesh?.id || '';
      const aeshName = selectedAesh ? `${selectedAesh.firstName} ${selectedAesh.lastName}` : 'AESH à pourvoir';
      const contractHours = selectedAesh?.contractHours || 24;
      const currentAeshHours = aeshId ? aeshPlannedHours[aeshId] || 0 : 0;
      const newAeshTotal = currentAeshHours + slotDuration;

      let status: 'ok' | 'no_aesh' | 'quota_warning' = 'ok';
      let warningMessage: string | undefined;

      if (!aeshId) {
        status = 'no_aesh';
        warningMessage = 'Aucun AESH disponible sur cet établissement.';
      } else if (newAeshTotal > contractHours) {
        status = 'quota_warning';
        warningMessage = `Dépassement de contrat : ${newAeshTotal.toFixed(1)}h prévues pour ${contractHours}h sous contrat (+${(newAeshTotal - contractHours).toFixed(1)}h).`;
      } else if (exceedsMdph) {
        status = 'quota_warning';
        warningMessage = `Quota MDPH élève dépassé : ${studentCurrentHours.toFixed(1)}h déjà planifiées (Notification : ${student.mdphHours}h).`;
      }

      // Update trackers
      if (aeshId) {
        aeshPlannedHours[aeshId] = newAeshTotal;
        aeshMobilized.add(aeshId);
      }
      studentPlannedHours[student.id] = studentCurrentHours + slotDuration;
      studentsMatched.add(student.id);

      proposedSlots.push({
        tempId: `gen_${Date.now()}_${idx}_${student.id}`,
        classLevel: course.classLevel,
        subject: course.subject || 'Cours',
        dayOfWeek: course.dayOfWeek,
        startTime: course.startTime,
        endTime: course.endTime,
        durationHours: slotDuration,
        room: course.room || '',
        teacherId: matchedTeacher?.id,
        teacherName: matchedTeacher ? `${matchedTeacher.firstName} ${matchedTeacher.lastName}` : course.teacherName || '',
        studentId: student.id,
        studentName: `${student.firstName} ${student.lastName}`,
        studentClass: student.classLevel,
        studentMdphHours: student.mdphHours,
        establishmentId: est?.id || '',
        establishmentName: est?.name || course.establishmentName || 'Établissement',
        aeshId,
        aeshName,
        aeshContractHours: contractHours,
        aeshTotalPlannedHours: newAeshTotal,
        weekType: course.weekType || 'Toutes',
        notes: course.notes || `Généré automatiquement depuis l'emploi du temps classe ${course.classLevel}`,
        selected: status !== 'no_aesh',
        status,
        warningMessage,
      });
    });
  });

  const totalGeneratedHours = proposedSlots
    .filter((s) => s.selected)
    .reduce((sum, s) => sum + s.durationHours, 0);

  return {
    proposedSlots,
    unmatchedCourses,
    classesCount: classesFound.size,
    coursesCount: courses.length,
    matchedStudentsCount: studentsMatched.size,
    assignedAeshCount: aeshMobilized.size,
    totalGeneratedHours: Math.round(totalGeneratedHours * 10) / 10,
  };
}
