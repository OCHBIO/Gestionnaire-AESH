import { Establishment, EstablishmentType, DayOfWeek } from '../types';

export interface EstablishmentHoursInfo {
  isOpen: boolean;
  openingTime: string;
  closingTime: string;
  label: string;
  isWednesday: boolean;
}

export const DEFAULT_ESTABLISHMENT_HOURS: Record<
  EstablishmentType,
  {
    openingTime: string;
    closingTime: string;
    wednesdayIsOpen: boolean;
    wednesdayClosingTime: string;
  }
> = {
  ecole_maternelle: {
    openingTime: '08:30',
    closingTime: '16:30',
    wednesdayIsOpen: false,
    wednesdayClosingTime: '11:30',
  },
  ecole_elementaire: {
    openingTime: '08:30',
    closingTime: '16:30',
    wednesdayIsOpen: false,
    wednesdayClosingTime: '11:30',
  },
  college: {
    openingTime: '08:00',
    closingTime: '17:00',
    wednesdayIsOpen: true,
    wednesdayClosingTime: '12:30',
  },
  lycee: {
    openingTime: '08:00',
    closingTime: '18:00',
    wednesdayIsOpen: true,
    wednesdayClosingTime: '13:00',
  },
  lycee_pro: {
    openingTime: '08:00',
    closingTime: '17:30',
    wednesdayIsOpen: true,
    wednesdayClosingTime: '12:30',
  },
  cite_scolaire: {
    openingTime: '08:00',
    closingTime: '18:00',
    wednesdayIsOpen: true,
    wednesdayClosingTime: '13:00',
  },
  autre: {
    openingTime: '08:30',
    closingTime: '16:30',
    wednesdayIsOpen: true,
    wednesdayClosingTime: '12:00',
  },
};

/**
 * Calcule les horaires d'ouverture et de fermeture effectifs d'un établissement pour un jour donné.
 */
export function getEstablishmentDayHours(
  establishment?: Establishment | null,
  dayOfWeek?: DayOfWeek | string
): EstablishmentHoursInfo {
  if (!establishment) {
    return {
      isOpen: true,
      openingTime: '08:00',
      closingTime: '17:30',
      label: '08h00 - 17h30',
      isWednesday: dayOfWeek === 'mercredi',
    };
  }

  // Vérification si un planning spécifique jour par jour existe
  const dayKey = dayOfWeek as DayOfWeek;
  if (dayKey && establishment.daySchedules && establishment.daySchedules[dayKey]) {
    const ds = establishment.daySchedules[dayKey]!;
    return {
      isOpen: ds.isOpen,
      openingTime: ds.startTime || '08:30',
      closingTime: ds.endTime || '16:30',
      label: ds.isOpen ? `${ds.startTime} - ${ds.endTime}` : 'Fermé',
      isWednesday: dayOfWeek === 'mercredi',
    };
  }

  const def =
    establishment.type && DEFAULT_ESTABLISHMENT_HOURS[establishment.type]
      ? DEFAULT_ESTABLISHMENT_HOURS[establishment.type]
      : DEFAULT_ESTABLISHMENT_HOURS.autre;

  const openingTime = establishment.openingTime || def.openingTime;
  let closingTime = establishment.closingTime || def.closingTime;
  let isOpen = true;

  if (dayOfWeek === 'mercredi') {
    isOpen = establishment.wednesdayIsOpen !== undefined ? establishment.wednesdayIsOpen : def.wednesdayIsOpen;
    if (isOpen) {
      closingTime = establishment.wednesdayClosingTime || def.wednesdayClosingTime;
    }
  } else if (dayOfWeek === 'samedi' || dayOfWeek === 'dimanche') {
    isOpen = false;
  }

  return {
    isOpen,
    openingTime,
    closingTime,
    label: isOpen ? `${openingTime} - ${closingTime}` : 'Fermé ce jour',
    isWednesday: dayOfWeek === 'mercredi',
  };
}

/**
 * Vérifie si un créneau horaire se situe strictement à l'intérieur des horaires de cours de l'établissement.
 * Si les cours se terminent à 16h30, un créneau au-delà de 16h30 est invalide.
 */
export function isSlotWithinEstablishmentHours(
  startTime: string,
  endTime: string,
  establishment?: Establishment | null,
  dayOfWeek?: DayOfWeek | string
): {
  isValid: boolean;
  reason?: 'day_closed' | 'before_opening' | 'after_closing';
  message?: string;
  openingTime: string;
  closingTime: string;
} {
  const dayHours = getEstablishmentDayHours(establishment, dayOfWeek);

  if (!dayHours.isOpen) {
    return {
      isValid: false,
      reason: 'day_closed',
      message: `L'établissement ${establishment ? `(${establishment.name})` : ''} est fermé le ${dayOfWeek || 'ce jour'}. Aucun cours n'y est dispensé.`,
      openingTime: dayHours.openingTime,
      closingTime: dayHours.closingTime,
    };
  }

  if (startTime < dayHours.openingTime) {
    return {
      isValid: false,
      reason: 'before_opening',
      message: `Les cours ne commencent qu'à ${dayHours.openingTime} dans cet établissement (${establishment?.name || 'Établissement'}).`,
      openingTime: dayHours.openingTime,
      closingTime: dayHours.closingTime,
    };
  }

  if (startTime >= dayHours.closingTime) {
    return {
      isValid: false,
      reason: 'after_closing',
      message: `Les cours se terminent à ${dayHours.closingTime} dans cet établissement (${establishment?.name || 'Établissement'}). Une AESH ne peut pas débuter un créneau ni être déclarée libre à partir de ${dayHours.closingTime}.`,
      openingTime: dayHours.openingTime,
      closingTime: dayHours.closingTime,
    };
  }

  if (endTime > dayHours.closingTime) {
    return {
      isValid: false,
      reason: 'after_closing',
      message: `Les cours se terminent à ${dayHours.closingTime} dans cet établissement (${establishment?.name || 'Établissement'}). Une AESH ne peut pas être programmée ni être déclarée libre après ${dayHours.closingTime}.`,
      openingTime: dayHours.openingTime,
      closingTime: dayHours.closingTime,
    };
  }

  return {
    isValid: true,
    openingTime: dayHours.openingTime,
    closingTime: dayHours.closingTime,
  };
}

/**
 * Indique si une heure donnée (ex: "16:30" ou "17:00") est supérieure ou égale à l'heure de fermeture des cours.
 * Permet de bloquer l'affichage "AESH Libre" ou la création de créneaux hors horaires scolaires.
 */
export function isTimePastEstablishmentClosing(
  timeStr: string,
  establishment?: Establishment | null,
  dayOfWeek?: DayOfWeek | string
): boolean {
  const hours = getEstablishmentDayHours(establishment, dayOfWeek);
  if (!hours.isOpen) return true;
  return timeStr >= hours.closingTime;
}

export interface DayScheduleSummary {
  day: DayOfWeek;
  label: string;
  short: string;
  isOpen: boolean;
  openingTime: string;
  closingTime: string;
  text: string;
}

const ORDERED_DAYS: { day: DayOfWeek; label: string; short: string }[] = [
  { day: 'lundi', label: 'Lundi', short: 'Lun' },
  { day: 'mardi', label: 'Mardi', short: 'Mar' },
  { day: 'mercredi', label: 'Mercredi', short: 'Mer' },
  { day: 'jeudi', label: 'Jeudi', short: 'Jeu' },
  { day: 'vendredi', label: 'Vendredi', short: 'Ven' },
  { day: 'samedi', label: 'Samedi', short: 'Sam' },
];

/**
 * Retourne le récapitulatif jour par jour des horaires d'ouverture des cours pour un établissement.
 */
export function getEstablishmentWeeklySummary(
  establishment?: Establishment | null
): DayScheduleSummary[] {
  return ORDERED_DAYS.map((d) => {
    const hours = getEstablishmentDayHours(establishment, d.day);
    return {
      day: d.day,
      label: d.label,
      short: d.short,
      isOpen: hours.isOpen,
      openingTime: hours.openingTime,
      closingTime: hours.closingTime,
      text: hours.isOpen ? `${hours.openingTime} - ${hours.closingTime}` : 'Fermé',
    };
  });
}

