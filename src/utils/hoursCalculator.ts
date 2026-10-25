import { Assignment, WeekPeriodicity } from '../types';

/**
 * Calcule la durée effective hebdomadaire d'un créneau d'accompagnement (en heures).
 * Règle de calcul :
 * - Semaine "Toutes" (toutes les semaines) : coefficient 1.0 (ex: créneau de 2h = 2h hebdo)
 * - Semaine "Q1" (quinzaine 1 / semaine A) : coefficient 0.5 (ex: créneau de 2h = 1h hebdo moyenne)
 * - Semaine "Q2" (quinzaine 2 / semaine B) : coefficient 0.5 (ex: créneau de 2h = 1h hebdo moyenne)
 */
export function calculateSlotHours(
  target: Pick<Assignment, 'startTime' | 'endTime' | 'weekType'> | string,
  endTime?: string,
  weekType?: WeekPeriodicity
): number {
  let start = '';
  let end = '';
  let wt: WeekPeriodicity = 'Toutes';

  if (typeof target === 'string') {
    start = target;
    end = endTime || '';
    wt = weekType || 'Toutes';
  } else if (target) {
    start = target.startTime || '';
    end = target.endTime || '';
    wt = target.weekType || 'Toutes';
  }

  if (!start || !end) return 0;
  const [startH, startM] = start.split(':').map(Number);
  const [endH, endM] = end.split(':').map(Number);
  const baseDuration = (endH + (endM || 0) / 60) - (startH + (startM || 0) / 60);
  if (baseDuration <= 0) return 0;

  if (wt === 'Q1' || wt === 'Q2') {
    return baseDuration * 0.5;
  }
  return baseDuration;
}

/**
 * Calcule le cumul d'heures d'une liste d'affectations
 */
export function calculateTotalHours(assignments: Assignment[]): number {
  return assignments.reduce((acc, curr) => acc + calculateSlotHours(curr), 0);
}

/**
 * Formatage lisible des heures (ex: 12h ou 12.5h)
 */
export function formatHours(hours: number): string {
  const rounded = Math.round(hours * 10) / 10;
  return `${rounded}h`;
}
