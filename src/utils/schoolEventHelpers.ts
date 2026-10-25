import { SchoolEvent, DayOfWeek } from '../types';

export interface EventImpactResult {
  isCancelled: boolean;
  event: SchoolEvent | null;
  badgeLabel: string;
  reason: string;
}

/**
 * Returns human-readable label for the event banalisée period
 */
export function getEventPeriodLabel(event: SchoolEvent): string {
  if (event.eventType === 'vacances') {
    return 'Vacances scolaires';
  }
  switch (event.period) {
    case 'all_day':
      return 'Journée banalisée';
    case 'morning':
      return `Matinée banalisée (${event.startTime || '08:00'} - ${event.endTime || '12:30'})`;
    case 'afternoon':
      return `Après-midi banalisée (${event.startTime || '13:30'} - ${event.endTime || '17:30'})`;
    case 'custom_hours':
      return `Banalisé (${event.startTime || '08:00'} - ${event.endTime || '17:00'})`;
    default:
      return 'Événement banalisé';
  }
}

/**
 * Checks if a specific assignment or slot on a given date is impacted by an institutional event
 * (e.g. Brevet blanc, DNB, Bac, Journée pédagogique) where classes are cancelled.
 */
export function isSlotImpactedBySchoolEvent(
  slotStartTime: string,
  slotEndTime: string,
  dateStr: string, // 'YYYY-MM-DD'
  establishmentId: string,
  classLevel?: string, // e.g. "3ème A", "CM2", etc.
  events: SchoolEvent[] = []
): EventImpactResult {
  if (!events || events.length === 0 || !dateStr) {
    return { isCancelled: false, event: null, badgeLabel: '', reason: '' };
  }

  const matchingEvent = events.find((evt) => {
    if (!evt.active) return false;

    // 1. Date range match
    if (dateStr < evt.startDate || dateStr > evt.endDate) {
      return false;
    }

    // 2. Establishment match (all or specific establishment)
    if (evt.establishmentId !== 'all' && evt.establishmentId !== establishmentId) {
      return false;
    }

    // 3. Class level filter (if event specifies target classes like "3ème" for DNB/Brevet)
    if (evt.targetClassLevels && evt.targetClassLevels.length > 0 && classLevel) {
      const normalizedClass = classLevel.trim().toLowerCase();
      const isTargeted = evt.targetClassLevels.some((tgt) => {
        const normTgt = tgt.trim().toLowerCase();
        return normalizedClass.includes(normTgt) || normTgt.includes(normalizedClass);
      });
      if (!isTargeted) {
        return false;
      }
    }

    // 4. Time period overlap check
    if (evt.period === 'all_day') {
      return true;
    }

    const eventStart =
      evt.startTime || (evt.period === 'morning' ? '08:00' : '13:00');
    const eventEnd =
      evt.endTime || (evt.period === 'morning' ? '12:30' : '18:00');

    // Overlap condition: slotStart < eventEnd && slotEnd > eventStart
    return slotStartTime < eventEnd && slotEndTime > eventStart;
  });

  if (!matchingEvent) {
    return { isCancelled: false, event: null, badgeLabel: '', reason: '' };
  }

  const periodLabel = getEventPeriodLabel(matchingEvent);
  const isVacances = matchingEvent.eventType === 'vacances';

  return {
    isCancelled: true,
    event: matchingEvent,
    badgeLabel: isVacances
      ? `VACANCES • ${matchingEvent.title}`
      : `COURS ANNULÉS • ${matchingEvent.title}`,
    reason: isVacances
      ? `${matchingEvent.title} — Période de vacances scolaires, cours et accompagnements suspendus`
      : `${matchingEvent.title} (${periodLabel}) — Cours annulés sur tout ou partie de l'établissement`,
  };
}

/**
 * Returns all active school events affecting a specific date and establishment
 */
export function getEventsForDay(
  dateStr: string,
  establishmentId?: string,
  events: SchoolEvent[] = []
): SchoolEvent[] {
  if (!events || events.length === 0 || !dateStr) return [];

  return events.filter((evt) => {
    if (!evt.active) return false;
    if (dateStr < evt.startDate || dateStr > evt.endDate) return false;
    if (establishmentId && establishmentId !== 'all') {
      if (evt.establishmentId !== 'all' && evt.establishmentId !== establishmentId) {
        return false;
      }
    }
    return true;
  });
}
