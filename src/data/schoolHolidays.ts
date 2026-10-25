/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SchoolEvent, DayOfWeek } from '../types';

export type SchoolHolidayZone = 'A' | 'B' | 'C' | 'Corse';

export interface OfficialHoliday {
  id: string;
  name: string;
  startDate: string; // YYYY-MM-DD (premier jour effectif de vacances)
  endDate: string;   // YYYY-MM-DD (dernier jour avant reprise des cours)
  zones: SchoolHolidayZone[];
  schoolYear: string; // e.g. "2026-2027" | "2025-2026"
  description: string;
  iconName?: 'sun' | 'snowflake' | 'flower' | 'leaves' | 'sparkles' | 'palmtree';
}

/**
 * Académies par zone scolaire française
 */
export const ACADEMY_ZONES: Record<string, SchoolHolidayZone> = {
  // Zone A
  besancon: 'A',
  bordeaux: 'A',
  clermont: 'A',
  'clermont-ferrand': 'A',
  dijon: 'A',
  grenoble: 'A',
  limoges: 'A',
  lyon: 'A',
  poitiers: 'A',

  // Zone B
  aix: 'B',
  'aix-marseille': 'B',
  amiens: 'B',
  lille: 'B',
  nancy: 'B',
  'nancy-metz': 'B',
  nantes: 'B',
  nice: 'B',
  normandie: 'B',
  caen: 'B',
  rouen: 'B',
  orleans: 'B',
  'orleans-tours': 'B',
  reims: 'B',
  rennes: 'B',
  strasbourg: 'B',

  // Zone C
  creteil: 'C',
  montpellier: 'C',
  paris: 'C',
  toulouse: 'C',
  versailles: 'C',

  // Corse
  corse: 'Corse',
  ajaccio: 'Corse',
  bastia: 'Corse',
};

/**
 * Trouve la zone officielle (A, B, C ou Corse) à partir de l'identifiant ou du nom de l'académie
 */
export function getZoneForAcademy(academyIdOrName?: string | null): SchoolHolidayZone {
  if (!academyIdOrName) return 'A'; // Par défaut Zone A (Lyon)
  const norm = academyIdOrName.toLowerCase().trim();
  for (const [key, zone] of Object.entries(ACADEMY_ZONES)) {
    if (norm.includes(key)) {
      return zone;
    }
  }
  return 'A';
}

/**
 * Calendrier officiel de l'Éducation Nationale pour les années scolaires 2025-2026 et 2026-2027
 * Source : Ministère de l'Éducation Nationale et de la Jeunesse
 */
export const OFFICIAL_SCHOOL_HOLIDAYS: OfficialHoliday[] = [
  // --- ANNÉE SCOLAIRE 2026-2027 ---
  {
    id: 'hol_2026_toussaint',
    name: 'Vacances de la Toussaint',
    startDate: '2026-10-17',
    endDate: '2026-11-01',
    zones: ['A', 'B', 'C', 'Corse'],
    schoolYear: '2026-2027',
    description: 'Vacances d’automne communes à toutes les zones (reprise le lundi 2 novembre 2026).',
    iconName: 'leaves',
  },
  {
    id: 'hol_2026_noel',
    name: 'Vacances de Noël',
    startDate: '2026-12-19',
    endDate: '2027-01-03',
    zones: ['A', 'B', 'C', 'Corse'],
    schoolYear: '2026-2027',
    description: 'Fêtes de fin d’année communes à toutes les zones (reprise le lundi 4 janvier 2027).',
    iconName: 'snowflake',
  },
  // Hiver 2027
  {
    id: 'hol_2027_hiver_a',
    name: 'Vacances d’Hiver (Février) - Zone A',
    startDate: '2027-02-06',
    endDate: '2027-02-21',
    zones: ['A'],
    schoolYear: '2026-2027',
    description: 'Zone A : Lyon, Bordeaux, Clermont-Ferrand, Dijon, Grenoble, Limoges, Poitiers, Besançon.',
    iconName: 'snowflake',
  },
  {
    id: 'hol_2027_hiver_b',
    name: 'Vacances d’Hiver (Février) - Zone B',
    startDate: '2027-02-13',
    endDate: '2027-02-28',
    zones: ['B'],
    schoolYear: '2026-2027',
    description: 'Zone B : Aix-Marseille, Lille, Nantes, Rennes, Nice, Strasbourg, Nancy-Metz, Normandie, Reims, Orléans-Tours.',
    iconName: 'snowflake',
  },
  {
    id: 'hol_2027_hiver_c',
    name: 'Vacances d’Hiver (Février) - Zone C',
    startDate: '2027-02-20',
    endDate: '2027-03-07',
    zones: ['C'],
    schoolYear: '2026-2027',
    description: 'Zone C : Paris, Créteil, Versailles, Montpellier, Toulouse.',
    iconName: 'snowflake',
  },
  {
    id: 'hol_2027_hiver_corse',
    name: 'Vacances d’Hiver (Février) - Corse',
    startDate: '2027-02-13',
    endDate: '2027-02-28',
    zones: ['Corse'],
    schoolYear: '2026-2027',
    description: 'Académie de Corse.',
    iconName: 'snowflake',
  },
  // Printemps 2027
  {
    id: 'hol_2027_printemps_a',
    name: 'Vacances de Printemps (Pâques) - Zone A',
    startDate: '2027-04-10',
    endDate: '2027-04-25',
    zones: ['A'],
    schoolYear: '2026-2027',
    description: 'Zone A : Lyon, Bordeaux, Clermont-Ferrand, Dijon, Grenoble, Limoges, Poitiers, Besançon.',
    iconName: 'flower',
  },
  {
    id: 'hol_2027_printemps_b',
    name: 'Vacances de Printemps (Pâques) - Zone B',
    startDate: '2027-04-17',
    endDate: '2027-05-02',
    zones: ['B'],
    schoolYear: '2026-2027',
    description: 'Zone B : Aix-Marseille, Lille, Nantes, Rennes, Nice, Strasbourg, Nancy-Metz, Normandie, Reims, Orléans-Tours.',
    iconName: 'flower',
  },
  {
    id: 'hol_2027_printemps_c',
    name: 'Vacances de Printemps (Pâques) - Zone C',
    startDate: '2027-04-24',
    endDate: '2027-05-09',
    zones: ['C'],
    schoolYear: '2026-2027',
    description: 'Zone C : Paris, Créteil, Versailles, Montpellier, Toulouse.',
    iconName: 'flower',
  },
  {
    id: 'hol_2027_printemps_corse',
    name: 'Vacances de Printemps (Pâques) - Corse',
    startDate: '2027-04-17',
    endDate: '2027-05-02',
    zones: ['Corse'],
    schoolYear: '2026-2027',
    description: 'Académie de Corse.',
    iconName: 'flower',
  },
  // Pont de l'Ascension 2027
  {
    id: 'hol_2027_ascension',
    name: 'Pont de l’Ascension',
    startDate: '2027-05-06',
    endDate: '2027-05-09',
    zones: ['A', 'B', 'C', 'Corse'],
    schoolYear: '2026-2027',
    description: 'Vendredi 7 mai 2027 banalisé, reprise des cours le lundi 10 mai 2027.',
    iconName: 'sparkles',
  },
  // Été 2027
  {
    id: 'hol_2027_ete',
    name: 'Vacances d’Été (Grandes Vacances)',
    startDate: '2027-07-03',
    endDate: '2027-08-31',
    zones: ['A', 'B', 'C', 'Corse'],
    schoolYear: '2026-2027',
    description: 'Fin de l’année scolaire et vacances estivales.',
    iconName: 'palmtree',
  },

  // --- ANNÉE SCOLAIRE 2025-2026 ---
  {
    id: 'hol_2025_toussaint',
    name: 'Vacances de la Toussaint',
    startDate: '2025-10-18',
    endDate: '2025-11-02',
    zones: ['A', 'B', 'C', 'Corse'],
    schoolYear: '2025-2026',
    description: 'Vacances d’automne communes à toutes les zones (reprise le lundi 3 novembre 2025).',
    iconName: 'leaves',
  },
  {
    id: 'hol_2025_noel',
    name: 'Vacances de Noël',
    startDate: '2025-12-20',
    endDate: '2026-01-04',
    zones: ['A', 'B', 'C', 'Corse'],
    schoolYear: '2025-2026',
    description: 'Fêtes de fin d’année communes à toutes les zones (reprise le lundi 5 janvier 2026).',
    iconName: 'snowflake',
  },
  {
    id: 'hol_2026_hiver_a',
    name: 'Vacances d’Hiver (Février) - Zone A',
    startDate: '2026-02-07',
    endDate: '2026-02-22',
    zones: ['A'],
    schoolYear: '2025-2026',
    description: 'Zone A : Lyon, Bordeaux, Clermont-Ferrand, Dijon, Grenoble, Limoges, Poitiers, Besançon.',
    iconName: 'snowflake',
  },
  {
    id: 'hol_2026_hiver_b',
    name: 'Vacances d’Hiver (Février) - Zone B',
    startDate: '2026-02-14',
    endDate: '2026-03-01',
    zones: ['B'],
    schoolYear: '2025-2026',
    description: 'Zone B : Aix-Marseille, Lille, Nantes, Rennes, Nice, Strasbourg, Nancy-Metz, Normandie, Reims, Orléans-Tours.',
    iconName: 'snowflake',
  },
  {
    id: 'hol_2026_hiver_c',
    name: 'Vacances d’Hiver (Février) - Zone C',
    startDate: '2026-02-21',
    endDate: '2026-03-08',
    zones: ['C'],
    schoolYear: '2025-2026',
    description: 'Zone C : Paris, Créteil, Versailles, Montpellier, Toulouse.',
    iconName: 'snowflake',
  },
  {
    id: 'hol_2026_printemps_a',
    name: 'Vacances de Printemps (Pâques) - Zone A',
    startDate: '2026-04-04',
    endDate: '2026-04-19',
    zones: ['A'],
    schoolYear: '2025-2026',
    description: 'Zone A : Lyon, Bordeaux, Clermont-Ferrand, Dijon, Grenoble, Limoges, Poitiers, Besançon.',
    iconName: 'flower',
  },
  {
    id: 'hol_2026_printemps_b',
    name: 'Vacances de Printemps (Pâques) - Zone B',
    startDate: '2026-04-11',
    endDate: '2026-04-26',
    zones: ['B'],
    schoolYear: '2025-2026',
    description: 'Zone B : Aix-Marseille, Lille, Nantes, Rennes, Nice, Strasbourg, Nancy-Metz, Normandie, Reims, Orléans-Tours.',
    iconName: 'flower',
  },
  {
    id: 'hol_2026_printemps_c',
    name: 'Vacances de Printemps (Pâques) - Zone C',
    startDate: '2026-04-18',
    endDate: '2026-05-03',
    zones: ['C'],
    schoolYear: '2025-2026',
    description: 'Zone C : Paris, Créteil, Versailles, Montpellier, Toulouse.',
    iconName: 'flower',
  },
  {
    id: 'hol_2026_ascension',
    name: 'Pont de l’Ascension',
    startDate: '2026-05-14',
    endDate: '2026-05-17',
    zones: ['A', 'B', 'C', 'Corse'],
    schoolYear: '2025-2026',
    description: 'Vendredi 15 mai 2026 banalisé, reprise des cours le lundi 18 mai 2026.',
    iconName: 'sparkles',
  },
  {
    id: 'hol_2026_ete',
    name: 'Vacances d’Été (Grandes Vacances)',
    startDate: '2026-07-04',
    endDate: '2026-08-31',
    zones: ['A', 'B', 'C', 'Corse'],
    schoolYear: '2025-2026',
    description: 'Fin de l’année scolaire et vacances estivales.',
    iconName: 'palmtree',
  },
];

/**
 * Récupère les vacances officielles filtrées par zone et éventuellement par année scolaire
 */
export function getOfficialHolidaysForZone(
  zone: SchoolHolidayZone,
  schoolYear: string = '2026-2027'
): OfficialHoliday[] {
  return OFFICIAL_SCHOOL_HOLIDAYS.filter(
    (h) => h.schoolYear === schoolYear && (h.zones.includes(zone) || h.zones.includes('A'))
  ).sort((a, b) => a.startDate.localeCompare(b.startDate));
}

/**
 * Convertit une liste de vacances officielles en objets SchoolEvent prêts à être sauvegardés dans Firestore
 */
export function convertOfficialHolidaysToSchoolEvents(
  holidays: OfficialHoliday[],
  establishmentId: string = 'all'
): SchoolEvent[] {
  const now = new Date().toISOString();
  return holidays.map((h) => ({
    id: `event_vacances_${h.id}_${establishmentId}`,
    title: h.name,
    eventType: 'vacances' as any,
    establishmentId,
    startDate: h.startDate,
    endDate: h.endDate,
    period: 'all_day',
    startTime: '08:00',
    endTime: '18:00',
    targetClassLevels: [],
    description: `${h.description} • Calendrier officiel de l'Éducation Nationale.`,
    active: true,
    createdAt: now,
    updatedAt: now,
  }));
}

/**
 * Vérifie si une date donnée (YYYY-MM-DD) se situe dans une période de vacances scolaires
 */
export function checkIsDateInHolidays(
  dateStr: string,
  events: SchoolEvent[] = []
): { isInHolidays: boolean; holiday: SchoolEvent | null; label: string } {
  if (!dateStr || !events || events.length === 0) {
    return { isInHolidays: false, holiday: null, label: '' };
  }

  const holidayEvent = events.find((evt) => {
    if (!evt.active) return false;
    // Vérifie le type 'vacances' ou le titre contenant 'vacances'
    const isHolidayType = evt.eventType === 'vacances' || evt.title.toLowerCase().includes('vacances');
    if (!isHolidayType) return false;
    return dateStr >= evt.startDate && dateStr <= evt.endDate;
  });

  if (holidayEvent) {
    return {
      isInHolidays: true,
      holiday: holidayEvent,
      label: holidayEvent.title,
    };
  }

  return { isInHolidays: false, holiday: null, label: '' };
}

export interface HolidayStatusResult {
  holiday: SchoolEvent | null;
  status: 'ongoing' | 'upcoming' | 'none';
  daysDifference: number;
  rentreeDateStr: string;
  rentreeDayOfWeek: DayOfWeek;
  rentreeFormattedDate: string;
  daysUntilRentree: number;
}

/**
 * Calcule la date exacte de reprise des cours (premier jour ouvré après la fin des vacances)
 */
export function computeRentreeDetails(endDateStr: string, referenceDateStr: string): {
  rentreeDateStr: string;
  rentreeDayOfWeek: DayOfWeek;
  rentreeFormattedDate: string;
  daysUntilRentree: number;
} {
  const parts = endDateStr.split('-').map(Number);
  const year = parts[0] || 2026;
  const month = parts[1] || 11;
  const day = parts[2] || 1;
  const end = new Date(year, month - 1, day);
  const rentreeDate = new Date(end);
  rentreeDate.setDate(rentreeDate.getDate() + 1);

  // Si samedi -> décaler à lundi (+2)
  if (rentreeDate.getDay() === 6) {
    rentreeDate.setDate(rentreeDate.getDate() + 2);
  } else if (rentreeDate.getDay() === 0) { // Si dimanche -> décaler à lundi (+1)
    rentreeDate.setDate(rentreeDate.getDate() + 1);
  }

  const y = rentreeDate.getFullYear();
  const m = String(rentreeDate.getMonth() + 1).padStart(2, '0');
  const d = String(rentreeDate.getDate()).padStart(2, '0');
  const rentreeDateStr = `${y}-${m}-${d}`;

  const daysMap: Record<number, DayOfWeek> = {
    1: 'lundi',
    2: 'mardi',
    3: 'mercredi',
    4: 'jeudi',
    5: 'vendredi',
    6: 'samedi',
    0: 'lundi',
  };
  const rentreeDayOfWeek: DayOfWeek = daysMap[rentreeDate.getDay()] || 'lundi';

  const formatter = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const formatted = formatter.format(rentreeDate);
  const rentreeFormattedDate = formatted.charAt(0).toUpperCase() + formatted.slice(1);

  const refParts = referenceDateStr.split('-').map(Number);
  const refY = refParts[0] || 2026;
  const refM = refParts[1] || 10;
  const refD = refParts[2] || 21;
  const ref = new Date(refY, refM - 1, refD);
  const daysUntilRentree = Math.max(1, Math.ceil((rentreeDate.getTime() - ref.getTime()) / (1000 * 60 * 60 * 24)));

  return {
    rentreeDateStr,
    rentreeDayOfWeek,
    rentreeFormattedDate,
    daysUntilRentree,
  };
}

/**
 * Retourne les prochaines vacances scolaires à venir ou en cours par rapport à une date de référence,
 * en combinant les événements personnalisés et le calendrier officiel national (ex: Vacances de la Toussaint).
 */
export function getUpcomingHoliday(
  events: SchoolEvent[] = [],
  referenceDateStr: string = new Date().toISOString().split('T')[0]
): HolidayStatusResult {
  // Fusionne les événements personnalisés avec les vacances officielles nationales
  const officialEvents = convertOfficialHolidaysToSchoolEvents(OFFICIAL_SCHOOL_HOLIDAYS, 'all');

  const allHolidayEvents: SchoolEvent[] = [
    ...events.filter(
      (e) => e.active && (e.eventType === 'vacances' || e.title.toLowerCase().includes('vacances'))
    ),
  ];

  // Si l'événement officiel n'est pas déjà dans events, on l'ajoute
  officialEvents.forEach((off) => {
    const exists = allHolidayEvents.some(
      (h) => h.startDate === off.startDate && h.endDate === off.endDate
    );
    if (!exists) {
      allHolidayEvents.push(off);
    }
  });

  if (allHolidayEvents.length === 0) {
    return {
      holiday: null,
      status: 'none',
      daysDifference: 0,
      rentreeDateStr: '',
      rentreeDayOfWeek: 'lundi',
      rentreeFormattedDate: '',
      daysUntilRentree: 0,
    };
  }

  // 1. En cours actuellement ?
  const ongoing = allHolidayEvents.find(
    (e) => referenceDateStr >= e.startDate && referenceDateStr <= e.endDate
  );
  if (ongoing) {
    const end = new Date(ongoing.endDate);
    const ref = new Date(referenceDateStr);
    const daysLeft = Math.max(0, Math.ceil((end.getTime() - ref.getTime()) / (1000 * 60 * 60 * 24)));
    const rentree = computeRentreeDetails(ongoing.endDate, referenceDateStr);

    return {
      holiday: ongoing,
      status: 'ongoing',
      daysDifference: daysLeft,
      ...rentree,
    };
  }

  // 2. Prochaines vacances ?
  const future = allHolidayEvents
    .filter((e) => e.startDate > referenceDateStr)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));

  if (future.length > 0) {
    const next = future[0];
    const start = new Date(next.startDate);
    const ref = new Date(referenceDateStr);
    const daysUntil = Math.max(1, Math.ceil((start.getTime() - ref.getTime()) / (1000 * 60 * 60 * 24)));
    const rentree = computeRentreeDetails(next.endDate, referenceDateStr);

    return {
      holiday: next,
      status: 'upcoming',
      daysDifference: daysUntil,
      ...rentree,
    };
  }

  return {
    holiday: null,
    status: 'none',
    daysDifference: 0,
    rentreeDateStr: '',
    rentreeDayOfWeek: 'lundi',
    rentreeFormattedDate: '',
    daysUntilRentree: 0,
  };
}
