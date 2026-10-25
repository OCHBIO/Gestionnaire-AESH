import React, { useState, useMemo, useEffect } from 'react';
import {
  Calendar as CalendarIcon,
  Filter,
  Plus,
  Search,
  Building2,
  Users2,
  GraduationCap,
  AlertTriangle,
  Clock,
  Printer,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Check,
  X,
  Edit2,
  Trash2,
  Table as TableIcon,
  LayoutGrid,
  FileText,
  Eye,
  CheckSquare,
  Square,
  Download,
  ExternalLink,
  Share2,
  Copy,
  UserCheck,
  Sparkles,
  Shuffle,
  ArrowRight,
  Bell,
  AlertCircle,
  ShieldAlert,
  FileSpreadsheet,
  Upload,
} from 'lucide-react';
import { ImportType } from './BatchImportModal';
import {
  Establishment,
  Aesh,
  Student,
  Teacher,
  Assignment,
  Absence,
  AbsenceReallocation,
  DayOfWeek,
  ScheduleConflict,
  WeekPeriodicity,
  SchoolEvent,
} from '../types';
import { calculateSlotHours, calculateTotalHours } from '../utils/hoursCalculator';
import { UserSessionProfile } from '../data/academies';
import { getEstablishmentDayHours, isSlotWithinEstablishmentHours, isTimePastEstablishmentClosing } from '../utils/establishmentHours';
import { isSlotImpactedBySchoolEvent, getEventsForDay, getEventPeriodLabel } from '../utils/schoolEventHelpers';
import {
  downloadAllClassesScheduleExcel,
  openAllClassesSchedulePDF,
  downloadClassScheduleTemplate,
  downloadNewStudentsTemplate,
  downloadNewTeachersTemplate,
} from '../utils/exportHelpers';

export interface SubjectTheme {
  primary: string;    // Accent principal / barre de gauche
  bg: string;         // Fond pastel de la carte
  border: string;     // Couleur de bordure
  text: string;       // Couleur du texte de la matière
  badgeBg: string;    // Fond du badge
  badgeText: string;  // Texte du badge
}

// Palette dynamique et harmonieuse pour toute matière personnalisée
const DYNAMIC_PALETTES: SubjectTheme[] = [
  { primary: '#0284c7', bg: '#f0f9ff', border: '#bae6fd', text: '#0369a1', badgeBg: '#e0f2fe', badgeText: '#0c4a6e' },
  { primary: '#7c3aed', bg: '#f5f3ff', border: '#ddd6fe', text: '#5b21b6', badgeBg: '#ede9fe', badgeText: '#4c1d95' },
  { primary: '#059669', bg: '#ecfdf5', border: '#a7f3d0', text: '#065f46', badgeBg: '#d1fae5', badgeText: '#064e3b' },
  { primary: '#d97706', bg: '#fffbeb', border: '#fde68a', text: '#92400e', badgeBg: '#fef3c7', badgeText: '#78350f' },
  { primary: '#db2777', bg: '#fdf2f8', border: '#fbcfe8', text: '#be185d', badgeBg: '#fce7f3', badgeText: '#831843' },
  { primary: '#2563eb', bg: '#eff6ff', border: '#bfdbfe', text: '#1e40af', badgeBg: '#dbeafe', badgeText: '#1e3a8a' },
  { primary: '#0d9488', bg: '#f0fdfa', border: '#99f6e4', text: '#0f766e', badgeBg: '#ccfbf1', badgeText: '#115e59' },
  { primary: '#ea580c', bg: '#fff7ed', border: '#fed7aa', text: '#c2410c', badgeBg: '#ffedd5', badgeText: '#7c2d12' },
  { primary: '#e11d48', bg: '#fff1f2', border: '#fecdd3', text: '#be123c', badgeBg: '#ffe4e6', badgeText: '#9f1239' },
  { primary: '#4f46e5', bg: '#eef2ff', border: '#c7d2fe', text: '#3730a3', badgeBg: '#e0e7ff', badgeText: '#312e81' },
];

/**
 * Couleurs distinctes de card par cours ou matière
 */
export const getSubjectTheme = (subjectName?: string): SubjectTheme => {
  if (!subjectName || !subjectName.trim()) {
    return {
      primary: '#64748b',
      bg: '#f8fafc',
      border: '#cbd5e1',
      text: '#334155',
      badgeBg: '#f1f5f9',
      badgeText: '#475569',
    };
  }

  const s = subjectName.trim().toLowerCase();

  // Mathématiques / Algèbre / Géométrie
  if (s.includes('math') || s.includes('algèbr') || s.includes('géomét')) {
    return {
      primary: '#2563eb', // Bleu roi
      bg: '#eff6ff',
      border: '#93c5fd',
      text: '#1e40af',
      badgeBg: '#dbeafe',
      badgeText: '#1e3a8a',
    };
  }

  // Français / Lettres / Littérature / Lecture / Orthographe
  if (s.includes('franç') || s.includes('franc') || s.includes('lettre') || s.includes('littérat') || s.includes('lectur')) {
    return {
      primary: '#7c3aed', // Violet profond
      bg: '#f5f3ff',
      border: '#c4b5fd',
      text: '#5b21b6',
      badgeBg: '#ede9fe',
      badgeText: '#4c1d95',
    };
  }

  // Histoire / Géographie / EMC / Sciences humaines
  if (s.includes('hist') || s.includes('géo') || s.includes('geo') || s.includes('emc')) {
    return {
      primary: '#d97706', // Ambre chaud
      bg: '#fffbeb',
      border: '#fcd34d',
      text: '#92400e',
      badgeBg: '#fef3c7',
      badgeText: '#78350f',
    };
  }

  // Langues vivantes (Anglais, Espagnol, Allemand, Italien, LV1, LV2)
  if (s.includes('angl') || s.includes('espag') || s.includes('allem') || s.includes('ital') || s.includes('lv')) {
    return {
      primary: '#0d9488', // Sarcelle / Teal
      bg: '#f0fdfa',
      border: '#99f6e4',
      text: '#0f766e',
      badgeBg: '#ccfbf1',
      badgeText: '#115e59',
    };
  }

  // SVT / Sciences / Biologie / Géologie
  if (s.includes('svt') || s.includes('scien') || s.includes('bio')) {
    return {
      primary: '#059669', // Vert émeraude
      bg: '#ecfdf5',
      border: '#a7f3d0',
      text: '#065f46',
      badgeBg: '#d1fae5',
      badgeText: '#064e3b',
    };
  }

  // Physique / Chimie
  if (s.includes('phys') || s.includes('chim')) {
    return {
      primary: '#e11d48', // Rose / Carmin
      bg: '#fff1f2',
      border: '#fda4af',
      text: '#be123c',
      badgeBg: '#ffe4e6',
      badgeText: '#9f1239',
    };
  }

  // Arts plastiques / Musique / Dessin / Chant
  if (s.includes('art') || s.includes('musiq') || s.includes('dessin') || s.includes('chant')) {
    return {
      primary: '#db2777', // Rose fuchsia
      bg: '#fdf2f8',
      border: '#f9a8d4',
      text: '#be185d',
      badgeBg: '#fce7f3',
      badgeText: '#831843',
    };
  }

  // EPS / Sport / Gymnastique / Natation
  if (s.includes('eps') || s.includes('sport') || s.includes('gym') || s.includes('natat')) {
    return {
      primary: '#ea580c', // Orange vif
      bg: '#fff7ed',
      border: '#fed7aa',
      text: '#c2410c',
      badgeBg: '#ffedd5',
      badgeText: '#7c2d12',
    };
  }

  // Technologie / Informatique / Numérique / NSI
  if (s.includes('tech') || s.includes('info') || s.includes('numér') || s.includes('nsi')) {
    return {
      primary: '#0284c7', // Bleu ciel
      bg: '#f0f9ff',
      border: '#bae6fd',
      text: '#0369a1',
      badgeBg: '#e0f2fe',
      badgeText: '#0c4a6e',
    };
  }

  // Philosophie / SES / Économie
  if (s.includes('philo') || s.includes('ses') || s.includes('écon') || s.includes('econ')) {
    return {
      primary: '#ca8a04', // Doré / Ocre
      bg: '#fefce8',
      border: '#fde047',
      text: '#854d0e',
      badgeBg: '#fef9c3',
      badgeText: '#713f12',
    };
  }

  // Latin / Grec / Langues anciennes
  if (s.includes('latin') || s.includes('grec')) {
    return {
      primary: '#4f46e5', // Indigo
      bg: '#eef2ff',
      border: '#c7d2fe',
      text: '#3730a3',
      badgeBg: '#e0e7ff',
      badgeText: '#312e81',
    };
  }

  // Soutien / Accompagnement / Permanence / ULIS / Devoirs
  if (s.includes('soutien') || s.includes('devoir') || s.includes('perm') || s.includes('ulis') || s.includes('aide')) {
    return {
      primary: '#475569', // Ardoise
      bg: '#f8fafc',
      border: '#cbd5e1',
      text: '#334155',
      badgeBg: '#f1f5f9',
      badgeText: '#1e293b',
    };
  }

  // Générateur déterministe par hachage pour toute autre matière
  let hash = 0;
  for (let i = 0; i < s.length; i++) {
    hash = (hash << 5) - hash + s.charCodeAt(i);
    hash |= 0;
  }
  const paletteIndex = Math.abs(hash) % DYNAMIC_PALETTES.length;
  return DYNAMIC_PALETTES[paletteIndex];
};

/**
 * Formatage demandé : Nom et Initiale du prénom (ex: MARTIN P.)
 */
export const formatTeacherName = (teacher?: Teacher): string => {
  if (!teacher) return '';
  const initial = teacher.firstName && teacher.firstName.trim().length > 0 
    ? `${teacher.firstName.trim().charAt(0).toUpperCase()}.` 
    : '';
  const lastName = (teacher.lastName || '').trim().toUpperCase();
  if (!lastName && !initial) return '';
  if (!initial) return lastName;
  return `${lastName} ${initial}`;
};

interface WeeklyScheduleProps {
  establishments: Establishment[];
  aeshList: Aesh[];
  students: Student[];
  teachers: Teacher[];
  assignments: Assignment[];
  absences?: Absence[];
  events?: SchoolEvent[];
  userSession?: UserSessionProfile | null;
  onAddAssignment: (assignment: Partial<Assignment>) => void;
  onEditAssignment: (assignment: Assignment) => void;
  onDeleteAssignment: (id: string) => void;
  searchQuery: string;
  onNavigateToAbsences?: () => void;
  onNavigateToEvents?: () => void;
  onOpenBatchImport?: (type?: ImportType) => void;
}

const DAYS: { id: DayOfWeek; label: string; short: string }[] = [
  { id: 'lundi', label: 'Lundi', short: 'Lun' },
  { id: 'mardi', label: 'Mardi', short: 'Mar' },
  { id: 'mercredi', label: 'Mercredi', short: 'Mer' },
  { id: 'jeudi', label: 'Jeudi', short: 'Jeu' },
  { id: 'vendredi', label: 'Vendredi', short: 'Ven' },
  { id: 'samedi', label: 'Samedi', short: 'Sam' },
];

const TIME_SLOTS = [
  '08:00',
  '09:00',
  '10:00',
  '11:00',
  '12:00',
  '13:00',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
];

export const WeeklySchedule: React.FC<WeeklyScheduleProps> = ({
  establishments,
  aeshList,
  students,
  teachers,
  assignments,
  absences = [],
  events = [],
  userSession,
  onAddAssignment,
  onEditAssignment,
  onDeleteAssignment,
  searchQuery,
  onNavigateToAbsences,
  onNavigateToEvents,
  onOpenBatchImport,
}) => {
  const [selectedEstablishment, setSelectedEstablishment] = useState<string>('all');
  const [selectedAesh, setSelectedAesh] = useState<string>(() => {
    try {
      const p = new URLSearchParams(window.location.search);
      const urlAesh = p.get('aesh');
      if (urlAesh) return urlAesh;
    } catch {}
    return 'all';
  });
  const [selectedStudent, setSelectedStudent] = useState<string>('all');
  const [selectedDay, setSelectedDay] = useState<DayOfWeek | 'all'>('all');
  const [selectedWeekType, setSelectedWeekType] = useState<string>('all');
  const [selectedSlotForDetail, setSelectedSlotForDetail] = useState<Assignment | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [slotFormData, setSlotFormData] = useState<Partial<Assignment>>({});
  const [slotFormError, setSlotFormError] = useState<string | null>(null);

  // Dynamic hours and validity validation for assignment form modal
  const modalEst = establishments.find((e) => e.id === slotFormData.establishmentId);
  const modalDay = (slotFormData.dayOfWeek as DayOfWeek) || 'lundi';
  const modalEstHours = getEstablishmentDayHours(modalEst, modalDay);
  const modalSlotCheck = isSlotWithinEstablishmentHours(
    slotFormData.startTime || '08:30',
    slotFormData.endTime || '10:30',
    modalEst,
    modalDay
  );

  // Date and Week calculation helpers for absence matching on schedules
  const getMondayDate = (d: Date): Date => {
    const date = new Date(d);
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1);
    date.setDate(diff);
    date.setHours(0, 0, 0, 0);
    return date;
  };

  const formatDateYMD = (d: Date): string => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  // Find all weeks with absences recorded in the database
  const weeksWithAbsences = useMemo(() => {
    if (!absences || absences.length === 0) return [];
    const map = new Map<string, number>();
    absences.forEach((abs) => {
      if (abs.startDate) {
        const [y, m, d] = abs.startDate.split('-').map(Number);
        if (y && m && d) {
          const mon = formatDateYMD(getMondayDate(new Date(y, m - 1, d)));
          map.set(mon, (map.get(mon) || 0) + 1);
        }
      }
    });
    return Array.from(map.entries())
      .map(([mondayStr, count]) => ({ mondayStr, count }))
      .sort((a, b) => b.mondayStr.localeCompare(a.mondayStr));
  }, [absences]);

  // Selected week (Monday YYYY-MM-DD)
  const [selectedMondayStr, setSelectedMondayStr] = useState<string>(() => {
    return formatDateYMD(getMondayDate(new Date()));
  });

  const [showAbsencesOnSchedule, setShowAbsencesOnSchedule] = useState<boolean>(true);
  const [absenceFilterType, setAbsenceFilterType] = useState<'all' | 'aesh' | 'teacher' | 'student'>('all');

  // Navigate weeks
  const handlePrevWeek = () => {
    const [y, m, d] = selectedMondayStr.split('-').map(Number);
    const curr = new Date(y, m - 1, d);
    curr.setDate(curr.getDate() - 7);
    setSelectedMondayStr(formatDateYMD(curr));
  };

  const handleNextWeek = () => {
    const [y, m, d] = selectedMondayStr.split('-').map(Number);
    const curr = new Date(y, m - 1, d);
    curr.setDate(curr.getDate() + 7);
    setSelectedMondayStr(formatDateYMD(curr));
  };

  const handleTodayWeek = () => {
    setSelectedMondayStr(formatDateYMD(getMondayDate(new Date())));
  };

  // Exact dates for each day of the selected week
  const weekDayDates = useMemo(() => {
    const [y, m, d] = selectedMondayStr.split('-').map(Number);
    const monday = new Date(y, m - 1, d);
    const map: Record<DayOfWeek, { dateStr: string; formatted: string }> = {
      lundi: {
        dateStr: formatDateYMD(monday),
        formatted: monday.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }),
      },
      mardi: {
        dateStr: formatDateYMD(new Date(monday.getTime() + 1 * 86400000)),
        formatted: new Date(monday.getTime() + 1 * 86400000).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }),
      },
      mercredi: {
        dateStr: formatDateYMD(new Date(monday.getTime() + 2 * 86400000)),
        formatted: new Date(monday.getTime() + 2 * 86400000).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }),
      },
      jeudi: {
        dateStr: formatDateYMD(new Date(monday.getTime() + 3 * 86400000)),
        formatted: new Date(monday.getTime() + 3 * 86400000).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }),
      },
      vendredi: {
        dateStr: formatDateYMD(new Date(monday.getTime() + 4 * 86400000)),
        formatted: new Date(monday.getTime() + 4 * 86400000).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }),
      },
      samedi: {
        dateStr: formatDateYMD(new Date(monday.getTime() + 5 * 86400000)),
        formatted: new Date(monday.getTime() + 5 * 86400000).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }),
      },
    };
    return map;
  }, [selectedMondayStr]);

  const weekTitle = useMemo(() => {
    const [y, m, d] = selectedMondayStr.split('-').map(Number);
    const mon = new Date(y, m - 1, d);
    const fri = new Date(mon.getTime() + 4 * 86400000);
    const monStr = mon.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
    const friStr = fri.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
    return `Semaine du ${monStr} au ${friStr}`;
  }, [selectedMondayStr]);

  // Check if an assignment slot has an active absence on the corresponding date
  const getSlotAbsenceInfo = (asg: Assignment) => {
    if (!showAbsencesOnSchedule || !absences || absences.length === 0) {
      return null;
    }
    const dayInfo = weekDayDates[asg.dayOfWeek];
    if (!dayInfo) return null;
    const dateStr = dayInfo.dateStr;

    // 1. Is AESH absent?
    const aesh = aeshList.find((a) => a.id === asg.aeshId);
    const aeshAbs = absences.find(
      (a) =>
        a.personType === 'aesh' &&
        a.personId === asg.aeshId &&
        a.startDate <= dateStr &&
        a.endDate >= dateStr
    );
    const aeshReplacement = aeshAbs?.replacementAeshId
      ? aeshList.find((ae) => ae.id === aeshAbs.replacementAeshId)
      : null;

    // 2. Is Teacher absent?
    const teacher = teachers.find((t) => t.id === asg.teacherId);
    const teacherAbs = absences.find(
      (a) =>
        a.personType === 'teacher' &&
        ((asg.teacherId && a.personId === asg.teacherId) ||
          (teacher &&
            a.personName.trim().toLowerCase() === `${teacher.firstName} ${teacher.lastName}`.trim().toLowerCase()) ||
          (!asg.teacherId &&
            asg.subject &&
            teachers.some(
              (tea) =>
                tea.id === a.personId &&
                tea.establishmentId === asg.establishmentId &&
                tea.subject?.toLowerCase() === asg.subject?.toLowerCase()
            ))) &&
        a.startDate <= dateStr &&
        a.endDate >= dateStr
    );
    const teacherRealloc = teacherAbs?.reallocations?.find(
      (r) =>
        r.assignmentId === asg.id &&
        (r.dateStr === dateStr || r.instanceKey === `${dateStr}_${asg.id}`)
    );

    // 3. Is Student absent?
    const student = students.find((s) => s.id === asg.studentId);
    const studentAbs = absences.find(
      (a) =>
        a.personType === 'student' &&
        (a.personId === asg.studentId ||
          (student &&
            a.personName.trim().toLowerCase() === `${student.firstName} ${student.lastName}`.trim().toLowerCase())) &&
        a.startDate <= dateStr &&
        a.endDate >= dateStr
    );
    const studentRealloc = studentAbs?.reallocations?.find(
      (r) =>
        r.assignmentId === asg.id &&
        (r.dateStr === dateStr || r.instanceKey === `${dateStr}_${asg.id}`)
    );

    const hasAnyAbsence = !!(aeshAbs || teacherAbs || studentAbs);
    if (!hasAnyAbsence) return null;

    // Filter by selected absence type
    if (absenceFilterType === 'aesh' && !aeshAbs) return null;
    if (absenceFilterType === 'teacher' && !teacherAbs) return null;
    if (absenceFilterType === 'student' && !studentAbs) return null;

    return {
      dateStr,
      formattedDate: dayInfo.formatted,
      aesh,
      aeshAbs,
      aeshReplacement,
      teacher,
      teacherAbs,
      teacherRealloc,
      student,
      studentAbs,
      studentRealloc,
    };
  };

  // Check if an assignment slot is impacted by an active school event (Brevet blanc, DNB, etc.) with "Cours annulés"
  const getSlotEventInfo = (asg: Assignment | null | undefined) => {
    if (!asg || !events || events.length === 0) return null;
    const dayInfo = weekDayDates[asg.dayOfWeek];
    if (!dayInfo) return null;
    const student = students.find((s) => s.id === asg.studentId);

    const impact = isSlotImpactedBySchoolEvent(
      asg.startTime,
      asg.endTime,
      dayInfo.dateStr,
      asg.establishmentId,
      student?.classLevel,
      events
    );

    if (!impact.isCancelled || !impact.event) return null;
    return {
      dateStr: dayInfo.dateStr,
      formattedDate: dayInfo.formatted,
      event: impact.event,
      badgeLabel: impact.badgeLabel,
      reason: impact.reason,
    };
  };

  const getDayEventsList = (dayId: DayOfWeek) => {
    if (!events || events.length === 0) return [];
    const dayInfo = weekDayDates[dayId];
    if (!dayInfo) return [];
    return getEventsForDay(dayInfo.dateStr, selectedEstablishment, events);
  };

  // Check if any day of the selected week falls during school holidays
  const weekHolidayInfo = useMemo(() => {
    if (!events || events.length === 0) return null;
    const days: DayOfWeek[] = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi'];
    for (const d of days) {
      const dInfo = weekDayDates[d];
      if (dInfo) {
        const holiday = events.find((evt) => {
          if (!evt.active) return false;
          const isHoliday = evt.eventType === 'vacances' || evt.title.toLowerCase().includes('vacances');
          if (!isHoliday) return false;
          if (
            selectedEstablishment !== 'all' &&
            evt.establishmentId !== 'all' &&
            evt.establishmentId !== selectedEstablishment
          ) {
            return false;
          }
          return dInfo.dateStr >= evt.startDate && dInfo.dateStr <= evt.endDate;
        });
        if (holiday) {
          return {
            holiday,
            title: holiday.title,
            startDate: holiday.startDate,
            endDate: holiday.endDate,
          };
        }
      }
    }
    return null;
  }, [events, weekDayDates, selectedEstablishment]);

  // Detect connected AESH for role-based permissions
  const connectedAesh = useMemo(() => {
    if (userSession?.role !== 'aesh') return null;
    return (
      aeshList.find(
        (a) =>
          a.id === userSession?.aeshId ||
          a.email?.toLowerCase() === userSession?.email?.toLowerCase() ||
          `${a.firstName} ${a.lastName}`.toLowerCase() === (userSession?.name || '').toLowerCase()
      ) || null
    );
  }, [userSession, aeshList]);

  // When an AESH logs in, default view directly to their personal schedule
  useEffect(() => {
    if (userSession?.role === 'aesh' && connectedAesh) {
      setSelectedAesh(connectedAesh.id);
    }
  }, [connectedAesh?.id, userSession?.role]);

  // Role check: AESH can ONLY edit their own slots, others are view-only
  const canEditSlot = (slot?: Assignment | null): boolean => {
    if (!slot) return false;
    if (userSession?.role !== 'aesh') return true;
    if (!connectedAesh) return false;
    return slot.aeshId === connectedAesh.id;
  };

  // Screen view mode, printable table and share modal options
  const [screenViewMode, setScreenViewMode] = useState<'grid' | 'table'>('grid');
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isClassesExportModalOpen, setIsClassesExportModalOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [printFormat, setPrintFormat] = useState<'grid' | 'list' | 'both'>('grid');
  const [includeSignatures, setIncludeSignatures] = useState(true);

  // List of unique classes present in students
  const uniqueClassNames = useMemo(() => {
    const set = new Set<string>();
    students.forEach((s) => {
      if (s.classLevel && s.classLevel.trim()) set.add(s.classLevel.trim());
    });
    return Array.from(set).sort();
  }, [students]);

  const getPublicShareUrl = () => {
    const base = typeof window !== 'undefined' ? window.location.origin : '';
    if (selectedAesh && selectedAesh !== 'all') {
      return `${base}?tab=schedule&aesh=${selectedAesh}`;
    }
    return `${base}?tab=schedule`;
  };

  const handleCopyShareLink = () => {
    const url = getPublicShareUrl();
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleOpenEditSlot = (asg: Assignment) => {
    if (!canEditSlot(asg)) return;
    setSelectedSlotForDetail(null);
    setSlotFormError(null);
    setSlotFormData({
      ...asg,
      weekType: asg.weekType || 'Toutes',
    });
    setIsEditModalOpen(true);
  };

  const handleOpenNewSlot = (prefill?: Partial<Assignment>) => {
    const defaultAeshId =
      userSession?.role === 'aesh' && connectedAesh
        ? connectedAesh.id
        : selectedAesh !== 'all'
        ? selectedAesh
        : aeshList[0]?.id || '';

    setSlotFormError(null);
    setSlotFormData({
      studentId: students[0]?.id || '',
      aeshId: defaultAeshId,
      establishmentId: selectedEstablishment !== 'all' ? selectedEstablishment : (establishments[0]?.id || ''),
      teacherId: teachers[0]?.id || '',
      dayOfWeek: selectedDay !== 'all' ? selectedDay : 'lundi',
      weekType: 'Toutes',
      startTime: '08:30',
      endTime: '10:30',
      room: '',
      subject: '',
      notes: '',
      active: true,
      ...prefill,
    });
    setIsEditModalOpen(true);
  };

  const handleSlotFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!slotFormData.studentId || !slotFormData.aeshId || !slotFormData.establishmentId) return;

    // Validation stricte des horaires de l'établissement
    const est = establishments.find((e) => e.id === slotFormData.establishmentId);
    const day = (slotFormData.dayOfWeek as DayOfWeek) || 'lundi';
    const start = slotFormData.startTime || '08:30';
    const end = slotFormData.endTime || '10:30';
    const check = isSlotWithinEstablishmentHours(start, end, est, day);
    if (!check.isValid) {
      setSlotFormError(check.message || "Créneau hors des horaires de cours de l'établissement");
      return;
    }
    setSlotFormError(null);

    if (slotFormData.id) {
      onEditAssignment({
        id: slotFormData.id,
        studentId: slotFormData.studentId,
        aeshId: slotFormData.aeshId,
        establishmentId: slotFormData.establishmentId,
        teacherId: slotFormData.teacherId || '',
        dayOfWeek: day,
        weekType: (slotFormData.weekType as WeekPeriodicity) || 'Toutes',
        startTime: start,
        endTime: end,
        room: slotFormData.room || '',
        subject: slotFormData.subject || '',
        notes: slotFormData.notes || '',
        active: slotFormData.active ?? true,
      });
    } else {
      onAddAssignment({
        studentId: slotFormData.studentId,
        aeshId: slotFormData.aeshId,
        establishmentId: slotFormData.establishmentId,
        teacherId: slotFormData.teacherId || '',
        dayOfWeek: day,
        weekType: (slotFormData.weekType as WeekPeriodicity) || 'Toutes',
        startTime: start,
        endTime: end,
        room: slotFormData.room || '',
        subject: slotFormData.subject || '',
        notes: slotFormData.notes || '',
        active: true,
      });
    }

    setIsEditModalOpen(false);
  };

  // Time conversion helper (e.g. "08:30" => 8.5)
  const parseTime = (timeStr: string) => {
    if (!timeStr) return 0;
    const [h, m] = timeStr.split(':').map(Number);
    return (h || 0) + (m || 0) / 60;
  };

  // Detect conflicts: AESH assigned to 2 different students/schools at overlapping times on same day
  const conflicts = useMemo(() => {
    const list: ScheduleConflict[] = [];
    const activeAssignments = assignments.filter((a) => a.active);

    for (let i = 0; i < activeAssignments.length; i++) {
      for (let j = i + 1; j < activeAssignments.length; j++) {
        const a1 = activeAssignments[i];
        const a2 = activeAssignments[j];

        // Same AESH on same day
        if (a1.aeshId === a2.aeshId && a1.dayOfWeek === a2.dayOfWeek) {
          // If one is Q1 and the other is Q2, they alternate weeks, so no conflict!
          const type1 = a1.weekType || 'Toutes';
          const type2 = a2.weekType || 'Toutes';
          if ((type1 === 'Q1' && type2 === 'Q2') || (type1 === 'Q2' && type2 === 'Q1')) {
            continue;
          }

          const start1 = parseTime(a1.startTime);
          const end1 = parseTime(a1.endTime);
          const start2 = parseTime(a2.startTime);
          const end2 = parseTime(a2.endTime);

          // Overlap check
          if (Math.max(start1, start2) < Math.min(end1, end2)) {
            const aesh = aeshList.find((a) => a.id === a1.aeshId);
            list.push({
              assignmentId1: a1.id,
              assignmentId2: a2.id,
              aeshId: a1.aeshId,
              aeshName: aesh ? `${aesh.firstName} ${aesh.lastName}` : 'AESH',
              dayOfWeek: a1.dayOfWeek,
              timeSlot: `${a1.startTime}-${a1.endTime} / ${a2.startTime}-${a2.endTime}`,
              reason: `Chevauchement d'horaires sur ${a1.dayOfWeek}`,
            });
          }
        }
      }
    }
    return list;
  }, [assignments, aeshList]);

  // Filtered assignments
  const filteredAssignments = useMemo(() => {
    return assignments.filter((asg) => {
      if (selectedEstablishment !== 'all' && asg.establishmentId !== selectedEstablishment) return false;
      if (selectedAesh !== 'all' && asg.aeshId !== selectedAesh) return false;
      if (selectedStudent !== 'all' && asg.studentId !== selectedStudent) return false;
      if (selectedDay !== 'all' && asg.dayOfWeek !== selectedDay) return false;
      if (selectedWeekType !== 'all') {
        const wt = asg.weekType || 'Toutes';
        if (selectedWeekType === 'Q1' && wt !== 'Q1' && wt !== 'Toutes') return false;
        if (selectedWeekType === 'Q2' && wt !== 'Q2' && wt !== 'Toutes') return false;
        if (selectedWeekType === 'Toutes_only' && wt !== 'Toutes') return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const aesh = aeshList.find((a) => a.id === asg.aeshId);
        const stu = students.find((s) => s.id === asg.studentId);
        const est = establishments.find((e) => e.id === asg.establishmentId);
        const matchSubject = asg.subject?.toLowerCase().includes(q);
        const matchRoom = asg.room?.toLowerCase().includes(q);
        const matchAesh = aesh && `${aesh.firstName} ${aesh.lastName}`.toLowerCase().includes(q);
        const matchStudent = stu && `${stu.firstName} ${stu.lastName}`.toLowerCase().includes(q);
        const matchEst = est && est.name.toLowerCase().includes(q);

        if (!matchSubject && !matchRoom && !matchAesh && !matchStudent && !matchEst) {
          return false;
        }
      }

      return true;
    });
  }, [assignments, selectedEstablishment, selectedAesh, selectedStudent, selectedDay, selectedWeekType, searchQuery, aeshList, students, establishments]);

  // Compute effective hours for selected AESH or total filtered
  const totalEffectiveHours = useMemo(() => {
    return calculateTotalHours(filteredAssignments);
  }, [filteredAssignments]);

  // Generate standalone, 100% styled HTML document for paper/PDF printing (Landscape & 1 page fit)
  const generatePrintableHTML = () => {
    const printableEl = document.getElementById('printable-schedule-area');
    const content = printableEl ? printableEl.innerHTML : '';
    return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <title>Planning AESH - Impression Officielle A4 Paysage (1 page)</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    @page { 
      size: A4 landscape; 
      margin: 4mm 5mm; 
    }
    * { 
      -webkit-print-color-adjust: exact !important; 
      print-color-adjust: exact !important; 
      box-sizing: border-box;
    }
    html, body { 
      font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; 
      background: white !important; 
      color: #0f172a !important; 
      margin: 0; 
      padding: 8px; 
    }
    table { 
      width: 100% !important; 
      border-collapse: collapse !important; 
    }
    th, td { 
      border: 1px solid #475569 !important; 
      vertical-align: top !important;
    }
    @media print { 
      .no-print { display: none !important; } 
      html, body { 
        width: 100% !important; 
        height: auto !important; 
        margin: 0 !important; 
        padding: 0 !important; 
        overflow: visible !important; 
      }
      #printable-schedule-content {
        zoom: 0.83; /* Calibration optimale pour garantir la tenue sur une seule page A4 Paysage sans aucune troncature */
        width: 100% !important;
        page-break-inside: auto;
      }
      .print-break-inside-avoid {
        page-break-inside: avoid !important;
        break-inside: avoid !important;
      }
    }
  </style>
</head>
<body>
  <div class="no-print" style="margin-bottom: 12px; padding: 10px 16px; background: #ecfdf5; border: 1px solid #6ee7b7; border-radius: 12px; display: flex; align-items: center; justify-content: space-between; box-shadow: 0 2px 4px rgba(0,0,0,0.06);">
    <div>
      <strong style="color: #065f46; font-size: 13px; display: block;">Fiche d'impression AESH officielle — Format A4 Paysage (1 seule page)</strong>
      <div style="font-size: 11px; color: #047857;">Format A4 Paysage configuré par défaut • Conçu pour tenir exactement sur 1 page.</div>
    </div>
    <div style="display: flex; gap: 8px;">
      <button onclick="window.print()" style="background: #047857; color: white; border: none; padding: 8px 16px; border-radius: 8px; font-weight: bold; font-size: 12px; cursor: pointer; display: flex; align-items: center; gap: 6px;">
        🖨️ Lancer l'impression / PDF (1 page)
      </button>
      <button onclick="window.close()" style="background: #e2e8f0; color: #334155; border: none; padding: 8px 12px; border-radius: 8px; font-weight: 600; font-size: 12px; cursor: pointer;">
        Fermer
      </button>
    </div>
  </div>
  <div id="printable-schedule-content">
    ${content}
  </div>
</body>
</html>`;
  };

  // Standalone HTML print sheet download (100% resilient to iframe sandbox)
  const handleExportPrintableHTML = () => {
    const htmlContent = generatePrintableHTML();
    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `planning_aesh_${new Date().toISOString().slice(0, 10)}.html`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 2500);
  };

  // Open clean printable document in new tab (best cross-browser fallback)
  const handleOpenPrintTab = () => {
    const htmlContent = generatePrintableHTML();
    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const win = window.open(url, '_blank');
    if (win) {
      win.focus();
    } else {
      handleExportPrintableHTML();
    }
  };

  // Print schedule safely (isolated iframe print without parent styles interference)
  const handlePrint = () => {
    try {
      const htmlContent = generatePrintableHTML();
      let printFrame = document.getElementById('aesh-print-iframe') as HTMLIFrameElement | null;
      if (printFrame) {
        printFrame.remove();
      }
      printFrame = document.createElement('iframe');
      printFrame.id = 'aesh-print-iframe';
      printFrame.style.position = 'fixed';
      printFrame.style.right = '0';
      printFrame.style.bottom = '0';
      printFrame.style.width = '0';
      printFrame.style.height = '0';
      printFrame.style.border = '0';
      printFrame.setAttribute('aria-hidden', 'true');
      document.body.appendChild(printFrame);

      const frameDoc = printFrame.contentDocument || printFrame.contentWindow?.document;
      if (frameDoc) {
        frameDoc.open();
        frameDoc.write(htmlContent);
        frameDoc.close();

        // Allow Tailwind script & styles in iframe to initialize before triggering print
        setTimeout(() => {
          try {
            printFrame?.contentWindow?.focus();
            printFrame?.contentWindow?.print();
          } catch (e) {
            console.warn('Iframe print error, falling back to window.print():', e);
            window.focus();
            window.print();
          }
        }, 500);
        return;
      }
    } catch (err) {
      console.warn('Print iframe error:', err);
    }

    // Direct page print fallback
    window.focus();
    window.print();
  };

  const getAeshColor = (aeshId: string) => {
    const aesh = aeshList.find((a) => a.id === aeshId);
    return aesh?.color || '#059669';
  };

  const isConflicting = (assignmentId: string) => {
    return conflicts.some((c) => c.assignmentId1 === assignmentId || c.assignmentId2 === assignmentId);
  };

  const daysToDisplay = selectedDay === 'all' ? DAYS.slice(0, 5) : DAYS.filter((d) => d.id === selectedDay);

  // Helper function to render the clean, official printable schedule table (with optional interactive mode for on-screen editing)
  const renderPrintableTableContent = (
    format: 'grid' | 'list' | 'both',
    withSignatures: boolean,
    interactive: boolean = false
  ) => {
    const selectedAeshObj = aeshList.find((a) => a.id === selectedAesh);
    const selectedStudentObj = students.find((s) => s.id === selectedStudent);
    const selectedEstObj = establishments.find((e) => e.id === selectedEstablishment);

    const pialDisplay = userSession?.pialName || selectedEstObj?.pialName || 'Coordination PIAL';
    const academyDisplay = userSession?.academyName || 'Académie';

    const sortedAssignments = [...filteredAssignments].sort((a, b) => {
      const dayOrder: Record<DayOfWeek, number> = {
        lundi: 1,
        mardi: 2,
        mercredi: 3,
        jeudi: 4,
        vendredi: 5,
        samedi: 6,
      };
      const dayDiff = (dayOrder[a.dayOfWeek] || 99) - (dayOrder[b.dayOfWeek] || 99);
      if (dayDiff !== 0) return dayDiff;
      return a.startTime.localeCompare(b.startTime);
    });

    return (
      <div className="bg-white text-slate-900 font-sans p-1.5 sm:p-3 space-y-2 print:p-0 print:space-y-1.5 print-single-page">
        {/* Entête officiel du document */}
        <div className="border-b-2 border-slate-900 pb-1.5 flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-0.5">
            <div className="text-[9px] uppercase font-extrabold tracking-wider text-slate-600">
              RÉPUBLIQUE FRANÇAISE • MINISTÈRE DE L'ÉDUCATION NATIONALE
            </div>
            <div className="text-xs sm:text-sm font-black text-slate-900 uppercase">
              {academyDisplay} — {pialDisplay}
            </div>
            <div className="text-[10px] text-slate-600 font-medium">
              Année scolaire 2026 - 2027 • Coordination Inclusive
            </div>
          </div>

          <div className="text-right space-y-0.5">
            <h1 className="text-sm sm:text-base font-black tracking-tight text-slate-900 uppercase">
              Planning Hebdomadaire d'Accompagnement AESH
            </h1>
            <div className="text-xs font-bold text-emerald-900">
              {selectedAeshObj
                ? `AESH : ${selectedAeshObj.firstName} ${selectedAeshObj.lastName} (Contrat : ${selectedAeshObj.contractHours}h)`
                : selectedStudentObj
                ? `Élève : ${selectedStudentObj.firstName} ${selectedStudentObj.lastName} (${selectedStudentObj.classLevel})`
                : selectedEstObj
                ? `Établissement : ${selectedEstObj.name} (${selectedEstObj.city})`
                : 'Planning Global du PIAL'}
            </div>
            <div className="text-[10px] text-slate-600">
              Volume effectif : <strong className="text-slate-950 font-bold">{Math.round(totalEffectiveHours * 10) / 10}h / sem.</strong> • {filteredAssignments.length} créneau(x)
            </div>
          </div>
        </div>

        {/* 1. Format Grille Horaires x Jours (Matrice Tabulaire) */}
        {(format === 'grid' || format === 'both') && (
          <div className="print-break-inside-avoid">
            <div className="text-[11px] font-bold text-slate-800 uppercase tracking-wide mb-1 flex items-center justify-between">
              <span>Grille Horaire Hebdomadaire</span>
              <span className="text-[9px] text-slate-500 font-normal italic">
                Créneau Hebdo = 1h/h • Quinzaine Q1/Q2 = 0.5h/h
              </span>
            </div>
            <div className="w-full overflow-x-auto overflow-y-visible">
              <table className="w-full border-collapse border-2 border-slate-900 text-[10px] table-fixed">
                <thead>
                  <tr className="bg-slate-100 border-b-2 border-slate-900 text-slate-900 font-bold">
                    <th className="w-[10%] min-w-[50px] p-1 text-center border-r border-slate-700 bg-slate-200">
                      Horaires
                    </th>
                    {daysToDisplay.map((day) => {
                      const dayAbsCount = filteredAssignments.filter((a) => {
                        if (a.dayOfWeek !== day.id) return false;
                        const info = getSlotAbsenceInfo(a);
                        return !!info;
                      }).length;

                      return (
                        <th
                          key={day.id}
                          className="w-[18%] p-1 text-center border-r border-slate-700 last:border-r-0"
                        >
                          <div>{day.label}</div>
                          {weekDayDates[day.id] && (
                            <div className="text-[8px] font-semibold text-teal-800">
                              {weekDayDates[day.id].formatted}
                            </div>
                          )}
                          {(() => {
                            const dayEvts = getDayEventsList(day.id);
                            if (dayEvts.length === 0) return null;
                            return (
                              <div className="space-y-0.5 mt-0.5">
                                {dayEvts.map((e) => (
                                  <span key={e.id} className="block text-[7px] font-black px-1 rounded bg-amber-500 text-white truncate" title={e.title}>
                                    📢 {e.title} (Banalisé)
                                  </span>
                                ))}
                              </div>
                            );
                          })()}
                          {showAbsencesOnSchedule && dayAbsCount > 0 && (
                            <span className="inline-block text-[7.5px] font-black px-1 rounded bg-rose-600 text-white">
                              ⚠️ {dayAbsCount} abs.
                            </span>
                          )}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-400">
                  {TIME_SLOTS.map((timeSlot) => {
                    const slotHour = parseInt(timeSlot.split(':')[0], 10);

                    // Calculer le nombre max de créneaux sur cette heure parmi tous les jours affichés
                    const maxSlotsInRow = Math.max(
                      1,
                      ...daysToDisplay.map((day) => {
                        return filteredAssignments.filter((asg) => {
                          if (asg.dayOfWeek !== day.id) return false;
                          const startH = parseTime(asg.startTime);
                          const endH = parseTime(asg.endTime);
                          return (startH >= slotHour && startH < slotHour + 1) || (startH < slotHour && endH > slotHour + 0.1);
                        }).length;
                      })
                    );

                    // Hauteur cible combinée : si un jour a 2 créneaux empilés (ex: Q1 et Q2 le lundi),
                    // la carte unique ("Toutes") du mardi prend la hauteur correspondante
                    // En mode impression (!interactive), les dimensions sont compactes pour garantir un format A4 parfait
                    const targetMinHeight = interactive
                      ? (maxSlotsInRow >= 2 ? `${maxSlotsInRow * 54}px` : '48px')
                      : (maxSlotsInRow >= 2 ? `${maxSlotsInRow * 32}px` : '28px');

                    return (
                      <tr key={timeSlot} className="border-b border-slate-300" style={{ height: '100%' }}>
                        <td className="p-0.5 text-center font-bold bg-slate-50 text-slate-800 border-r border-slate-700 text-[9px] align-middle">
                          <div>{timeSlot}</div>
                          <div className="text-slate-400 font-normal">{String(slotHour + 1).padStart(2, '0')}:00</div>
                        </td>
                        {daysToDisplay.map((day) => {
                          const slotAssignments = filteredAssignments.filter((asg) => {
                            if (asg.dayOfWeek !== day.id) return false;
                            const startH = parseTime(asg.startTime);
                            const endH = parseTime(asg.endTime);
                            return (startH >= slotHour && startH < slotHour + 1) || (startH < slotHour && endH > slotHour + 0.1);
                          });

                          const isSingle = slotAssignments.length === 1;

                            const contextEst = selectedEstablishment !== 'all'
                              ? establishments.find((e) => e.id === selectedEstablishment)
                              : (selectedAesh !== 'all' ? establishments.find((e) => aeshList.find((a) => a.id === selectedAesh)?.establishmentIds?.includes(e.id)) : null);
                            const cellEstHours = getEstablishmentDayHours(contextEst, day.id);
                            const isCellPastClosing = contextEst && (timeSlot >= cellEstHours.closingTime || !cellEstHours.isOpen);
                            const isCellEndingHour = contextEst && slotHour === Math.floor(parseTime(cellEstHours.closingTime)) && cellEstHours.closingTime.endsWith(':30');

                            return (
                              <td
                                key={`${day.id}-${timeSlot}`}
                                className={`p-1 border-r border-slate-300 last:border-r-0 align-top relative group/cell ${
                                  isCellPastClosing && slotAssignments.length === 0 ? 'bg-slate-50/60' : ''
                                }`}
                                style={{ height: '100%', verticalAlign: 'top' }}
                              >
                                <div
                                  className="w-full h-full flex flex-col justify-between gap-1"
                                  style={{
                                    height: '100%',
                                    minHeight: isSingle && maxSlotsInRow >= 2 ? targetMinHeight : undefined,
                                  }}
                                >
                                  {/* Si fermé ou après la fermeture des cours */}
                                  {slotAssignments.length === 0 && isCellPastClosing && (
                                    <div className="w-full h-full min-h-[44px] py-1 px-1 rounded-lg bg-slate-100/75 border border-dashed border-slate-200 text-slate-500 flex flex-col items-center justify-center text-center text-[7.5px] select-none">
                                      <span className="font-bold flex items-center gap-0.5 text-slate-600">
                                        <span>🔒</span>
                                        <span>{!cellEstHours.isOpen ? 'Fermé ce jour' : `Fin cours : ${cellEstHours.closingTime}`}</span>
                                      </span>
                                      <span className="text-[7px] text-slate-400">Aucun cours</span>
                                    </div>
                                  )}

                                  {/* Bouton Ajouter au survol en mode interactif sur cellule vide */}
                                  {interactive && slotAssignments.length === 0 && !isCellPastClosing && (userSession?.role !== 'aesh' || selectedAesh === connectedAesh?.id) && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleOpenNewSlot({
                                          establishmentId: contextEst?.id || undefined,
                                          dayOfWeek: day.id,
                                          startTime: `${String(slotHour).padStart(2, '0')}:00`,
                                          endTime: isCellEndingHour ? cellEstHours.closingTime : `${String(slotHour + 1).padStart(2, '0')}:00`,
                                        })
                                      }
                                      className="opacity-0 group-hover/cell:opacity-100 w-full h-full min-h-[48px] py-1 rounded-lg border border-dashed border-emerald-300 bg-emerald-50/60 text-emerald-700 flex items-center justify-center text-[9px] font-bold hover:bg-emerald-100 transition-all cursor-pointer"
                                      title={isCellEndingHour ? `Ajouter un créneau jusqu'à la fin des cours (${cellEstHours.closingTime})` : "Ajouter un créneau ici"}
                                    >
                                      <Plus className="w-3 h-3 mr-1" />
                                      <span>Ajouter {isCellEndingHour ? `(jusqu'à ${cellEstHours.closingTime})` : ''}</span>
                                    </button>
                                  )}

                                {slotAssignments.map((asg) => {
                                  const aesh = aeshList.find((a) => a.id === asg.aeshId);
                                  const student = students.find((s) => s.id === asg.studentId);
                                  const teacher = teachers.find((t) => t.id === asg.teacherId);
                                  const subjectTheme = getSubjectTheme(asg.subject);
                                  const teacherNameFormatted = formatTeacherName(teacher);
                                  const slotAbsence = getSlotAbsenceInfo(asg);

                                  return (
                                    <div
                                      key={asg.id}
                                      onClick={interactive ? () => handleOpenEditSlot(asg) : undefined}
                                      className={`rounded-lg text-left text-[9px] leading-tight print-break-inside-avoid shadow-2xs border w-full min-w-0 overflow-hidden flex flex-col justify-between ${
                                        interactive ? 'p-1.5' : 'p-1'
                                      } ${
                                        isSingle
                                          ? 'flex-1 h-full'
                                          : interactive
                                          ? 'flex-1 min-h-[44px]'
                                          : 'flex-1 min-h-[26px]'
                                      } ${
                                        interactive
                                          ? 'cursor-pointer hover:shadow-md transition-all group/card relative'
                                          : ''
                                      } ${
                                        slotAbsence?.aeshAbs
                                          ? 'ring-2 ring-rose-500/30 border-rose-500 bg-rose-50/70'
                                          : slotAbsence?.teacherAbs
                                          ? 'ring-2 ring-purple-500/30 border-purple-500 bg-purple-50/70'
                                          : slotAbsence?.studentAbs
                                          ? 'ring-2 ring-blue-500/30 border-blue-500 bg-blue-50/70'
                                          : ''
                                      }`}
                                      style={{
                                        backgroundColor: slotAbsence?.aeshAbs
                                          ? '#fff1f2'
                                          : slotAbsence?.teacherAbs
                                          ? '#faf5ff'
                                          : slotAbsence?.studentAbs
                                          ? '#eff6ff'
                                          : subjectTheme.bg,
                                        borderColor: slotAbsence?.aeshAbs
                                          ? '#f43f5e'
                                          : slotAbsence?.teacherAbs
                                          ? '#a855f7'
                                          : slotAbsence?.studentAbs
                                          ? '#3b82f6'
                                          : subjectTheme.border,
                                        borderLeftWidth: '3.5px',
                                        borderLeftColor: slotAbsence?.aeshAbs
                                          ? '#e11d48'
                                          : slotAbsence?.teacherAbs
                                          ? '#7c3aed'
                                          : slotAbsence?.studentAbs
                                          ? '#2563eb'
                                          : subjectTheme.primary,
                                        minHeight: isSingle && maxSlotsInRow >= 2 ? targetMinHeight : undefined,
                                        height: '100%',
                                      }}
                                      title={interactive ? "Cliquer pour modifier ce créneau" : undefined}
                                    >
                                      {/* Événement banalisé compact : Cours annulés */}
                                      {(() => {
                                        const slotEvent = getSlotEventInfo(asg);
                                        if (!slotEvent) return null;
                                        return (
                                          <div className="px-1 py-0.5 mb-0.5 rounded bg-amber-500 text-white text-[7.5px] font-black flex items-center justify-between">
                                            <span>🛑 COURS ANNULÉS</span>
                                            <span className="truncate max-w-[95px]">{slotEvent.event.title}</span>
                                          </div>
                                        );
                                      })()}

                                      {/* Signalement d'absence compact pour mode table / impression */}
                                      {slotAbsence && (
                                        <div className="space-y-0.5 pb-0.5">
                                          {slotAbsence.aeshAbs && (
                                            <div className="px-1 py-0.2 rounded bg-rose-600 text-white text-[7.5px] font-black flex items-center justify-between">
                                              <span>⚠️ AESH ABSENT(E)</span>
                                              <span>{slotAbsence.aeshReplacement ? `Rempl: ${slotAbsence.aeshReplacement.firstName}` : 'Non remplacé(e)'}</span>
                                            </div>
                                          )}
                                          {(() => {
                                            const asgEst = establishments.find((e) => e.id === asg.establishmentId);
                                            const asgEstHours = getEstablishmentDayHours(asgEst, asg.dayOfWeek);
                                            const isAsgPastClosing = !asgEstHours.isOpen || asg.startTime >= asgEstHours.closingTime || asg.endTime > asgEstHours.closingTime;

                                            return (
                                              <>
                                                {slotAbsence.teacherAbs && (
                                                  <div className="px-1 py-0.2 rounded bg-purple-700 text-white text-[7.5px] font-black flex items-center justify-between">
                                                    <span>⚠️ PROF ABSENT</span>
                                                    <span>{slotAbsence.teacherRealloc ? `Réaff: ${slotAbsence.teacherRealloc.targetStudentName}` : isAsgPastClosing ? `🔒 FIN COURS (${asgEstHours.closingTime})` : 'AESH LIBRE'}</span>
                                                  </div>
                                                )}
                                                {slotAbsence.studentAbs && (
                                                  <div className="px-1 py-0.2 rounded bg-blue-700 text-white text-[7.5px] font-black flex items-center justify-between">
                                                    <span>⚠️ ÉLÈVE ABSENT(E)</span>
                                                    <span>{slotAbsence.studentRealloc ? `Réaff: ${slotAbsence.studentRealloc.targetStudentName}` : isAsgPastClosing ? `🔒 FIN COURS (${asgEstHours.closingTime})` : 'AESH LIBRE'}</span>
                                                  </div>
                                                )}
                                              </>
                                            );
                                          })()}
                                        </div>
                                      )}

                                      {/* En-tête : horaires, périodicité et actions */}
                                      <div className="flex items-center justify-between font-bold text-slate-900 pb-0.5">
                                        <span className="font-extrabold text-[8.5px]">{asg.startTime} - {asg.endTime}</span>
                                        <div className="flex items-center gap-1">
                                          <span
                                            className="text-[8px] px-1 py-0.2 rounded font-bold"
                                            style={{ backgroundColor: subjectTheme.badgeBg, color: subjectTheme.badgeText }}
                                          >
                                            {asg.weekType || 'Toutes'}
                                          </span>
                                          {/* Boutons d'action rapides au survol en mode interactif */}
                                          {interactive && (
                                            <div className="opacity-0 group-hover/card:opacity-100 flex items-center gap-0.5">
                                              <button
                                                type="button"
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  handleOpenEditSlot(asg);
                                                }}
                                                className="p-0.5 rounded bg-white hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 shadow-2xs transition-colors"
                                                title="Modifier ce créneau"
                                              >
                                                <Edit2 className="w-2.5 h-2.5" />
                                              </button>
                                              <button
                                                type="button"
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  onDeleteAssignment(asg.id);
                                                }}
                                                className="p-0.5 rounded bg-white hover:bg-rose-50 text-slate-600 hover:text-rose-600 shadow-2xs transition-colors"
                                                title="Supprimer ce créneau"
                                              >
                                                <Trash2 className="w-2.5 h-2.5" />
                                              </button>
                                            </div>
                                          )}
                                        </div>
                                      </div>

                                      {/* Contenu intermédiaire verticalement centré / équilibré */}
                                      <div className={`space-y-0.5 my-auto ${interactive ? 'py-0.5' : 'py-0'}`}>
                                        {/* Cours / Matière avec couleur dédiée */}
                                        <div className="font-black text-[9.5px] truncate" style={{ color: subjectTheme.text }}>
                                          {asg.subject || 'Accompagnement'}
                                          {asg.room ? ` • S.${asg.room}` : ''}
                                        </div>

                                        {/* Nom du professeur : "Nom et Initiale du prénom" (ex: MARTIN P.) */}
                                        <div className="text-slate-800 font-bold text-[8.5px] truncate flex items-center gap-1">
                                          <span className="text-[8px] text-slate-500 font-normal">Prof:</span>
                                          {teacherNameFormatted ? (
                                            <span className="font-black text-slate-900">{teacherNameFormatted}</span>
                                          ) : (
                                            <span className="text-slate-400 font-normal italic">Non assigné</span>
                                          )}
                                        </div>

                                        {/* Élève */}
                                        <div className="font-extrabold text-slate-950 truncate text-[9px]">
                                          {student ? `${student.firstName} ${student.lastName}` : 'Élève'}
                                          {student?.classLevel ? ` (${student.classLevel})` : ''}
                                        </div>
                                      </div>

                                      {/* AESH en pied de carte */}
                                      {!selectedAeshObj && aesh && (
                                        <div className="text-emerald-900 font-semibold truncate text-[8px] flex items-center gap-1 pt-0.5 border-t border-slate-200/40 mt-auto">
                                          <span
                                            className="w-1.5 h-1.5 rounded-full shrink-0"
                                            style={{ backgroundColor: aesh.color || '#059669' }}
                                          />
                                          <span className="truncate">{aesh.firstName} {aesh.lastName}</span>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 2. Format Tableau Synthétique Détaillé (Liste des créneaux) */}
        {(format === 'list' || format === 'both') && (
          <div className="print-break-inside-avoid pt-2">
            <div className="text-xs font-bold text-slate-800 uppercase tracking-wide mb-1.5 flex items-center justify-between">
              <span>Tableau Récapitulatif Détaillé des Séances</span>
              <span className="text-[10px] text-slate-500">
                {sortedAssignments.length} séance(s) programmée(s)
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse border-2 border-slate-900 text-[10px] table-auto">
                <thead>
                  <tr className="bg-slate-100 border-b-2 border-slate-900 text-slate-900 font-bold">
                    <th className="p-1.5 border border-slate-700 text-left">Jour</th>
                    <th className="p-1.5 border border-slate-700 text-center">Horaires</th>
                    <th className="p-1.5 border border-slate-700 text-center">Durée</th>
                    <th className="p-1.5 border border-slate-700 text-center">Périodicité</th>
                    <th className="p-1.5 border border-slate-700 text-left">Élève & Classe</th>
                    <th className="p-1.5 border border-slate-700 text-left">AESH</th>
                    <th className="p-1.5 border border-slate-700 text-left">Établissement & Salle</th>
                    <th className="p-1.5 border border-slate-700 text-left">Matière</th>
                    <th className="p-1.5 border border-slate-700 text-left">Professeur</th>
                    {interactive && (
                      <th className="p-1.5 border border-slate-700 text-center w-20">Actions</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-300">
                  {sortedAssignments.map((asg, idx) => {
                    const student = students.find((s) => s.id === asg.studentId);
                    const aesh = aeshList.find((a) => a.id === asg.aeshId);
                    const est = establishments.find((e) => e.id === asg.establishmentId);
                    const teacher = teachers.find((t) => t.id === asg.teacherId);
                    const subjectTheme = getSubjectTheme(asg.subject);
                    const teacherNameFormatted = formatTeacherName(teacher);
                    const durationHours = calculateSlotHours({
                      startTime: asg.startTime,
                      endTime: asg.endTime,
                      weekType: asg.weekType,
                    });

                    return (
                      <tr key={asg.id} className={idx % 2 === 1 ? 'bg-slate-50/80' : 'bg-white'}>
                        <td className="p-1.5 border border-slate-300 font-bold capitalize text-slate-900">
                          {asg.dayOfWeek}
                        </td>
                        <td className="p-1.5 border border-slate-300 text-center font-semibold text-slate-800 whitespace-nowrap">
                          {asg.startTime} - {asg.endTime}
                        </td>
                        <td className="p-1.5 border border-slate-300 text-center font-bold text-emerald-900">
                          {durationHours}h
                        </td>
                        <td className="p-1.5 border border-slate-300 text-center">
                          <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-800 font-semibold text-[9px]">
                            {asg.weekType || 'Toutes'}
                          </span>
                        </td>
                        <td className="p-1.5 border border-slate-300 font-bold text-slate-900">
                          {student ? `${student.firstName} ${student.lastName}` : 'Élève'}
                          {student?.classLevel ? ` (${student.classLevel})` : ''}
                        </td>
                        <td className="p-1.5 border border-slate-300 text-slate-800 font-medium">
                          {aesh ? `${aesh.firstName} ${aesh.lastName}` : '—'}
                        </td>
                        <td className="p-1.5 border border-slate-300 text-slate-700">
                          <div>{est?.name || '—'}</div>
                          {asg.room && <div className="text-[9px] text-slate-500">Salle: {asg.room}</div>}
                        </td>
                        <td className="p-1.5 border border-slate-300 font-bold" style={{ color: subjectTheme.text }}>
                          <span
                            className="px-1.5 py-0.5 rounded"
                            style={{ backgroundColor: subjectTheme.badgeBg, color: subjectTheme.badgeText }}
                          >
                            {asg.subject || 'Accompagnement'}
                          </span>
                        </td>
                        <td className="p-1.5 border border-slate-300 text-slate-900 font-bold">
                          {teacherNameFormatted || '—'}
                        </td>
                        {interactive && (
                          <td className="p-1.5 border border-slate-300 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleOpenEditSlot(asg)}
                                className="p-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors cursor-pointer"
                                title="Modifier"
                              >
                                <Edit2 className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteAssignment(asg.id);
                                }}
                                className="p-1 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 transition-colors cursor-pointer"
                                title="Supprimer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-100 border-t-2 border-slate-900 font-bold text-slate-900">
                    <td colSpan={2} className="p-2 border border-slate-700 text-right">
                      Total général effectif :
                    </td>
                    <td className="p-2 border border-slate-700 text-center text-emerald-900 text-xs font-black">
                      {Math.round(totalEffectiveHours * 10) / 10}h
                    </td>
                    <td
                      colSpan={interactive ? 7 : 6}
                      className="p-2 border border-slate-700 text-slate-600 text-left font-normal text-[10px]"
                    >
                      Règle officielle : 1h/h pour semaine "Toutes", 0.5h/h pour quinzaines Q1 ou Q2.
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {/* 3. Visas & Signatures */}
        {withSignatures && (
          <div className="pt-1 border-t border-slate-400 print-break-inside-avoid">
            <div className="grid grid-cols-3 gap-2.5 text-[9px]">
              <div className="border border-slate-400 rounded-lg p-1 h-11 flex flex-col justify-between bg-slate-50/50">
                <div>
                  <div className="font-bold text-slate-900 uppercase text-[8.5px]">Le Coordonnateur PIAL</div>
                  <div className="text-slate-500 text-[7.5px]">Date et signature :</div>
                </div>
                <div className="border-b border-dashed border-slate-400"></div>
              </div>

              <div className="border border-slate-400 rounded-lg p-1 h-11 flex flex-col justify-between bg-slate-50/50">
                <div>
                  <div className="font-bold text-slate-900 uppercase text-[8.5px]">Direction de l'Établissement</div>
                  <div className="text-slate-500 text-[7.5px]">Date, visa et cachet :</div>
                </div>
                <div className="border-b border-dashed border-slate-400"></div>
              </div>

              <div className="border border-slate-400 rounded-lg p-1 h-11 flex flex-col justify-between bg-slate-50/50">
                <div>
                  <div className="font-bold text-slate-900 uppercase text-[8.5px]">L'Accompagnant(e) AESH</div>
                  <div className="text-slate-500 text-[7.5px]">Date et signature :</div>
                </div>
                <div className="border-b border-dashed border-slate-400"></div>
              </div>
            </div>
            <div className="mt-0.5 text-right text-[7.5px] text-slate-500 italic">
              Document officiel édité le {new Date().toLocaleDateString('fr-FR')} • Coordination PIAL
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Top Filter & Toolbar Bar */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-4 no-print schedule-screen-view">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-800 flex items-center justify-center">
              <CalendarIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Planning Hebdomadaire Interactif</h2>
              <p className="text-xs text-slate-500">
                Visualisation des créneaux horaires, répartition des accompagnants et détection de conflits
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* View Mode Toggle: Grille Visuelle vs Vue Tableau */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
              <button
                type="button"
                onClick={() => setScreenViewMode('grid')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                  screenViewMode === 'grid'
                    ? 'bg-white text-emerald-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Grille Visuelle</span>
              </button>
              <button
                type="button"
                onClick={() => setScreenViewMode('table')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                  screenViewMode === 'table'
                    ? 'bg-white text-emerald-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <TableIcon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Vue Tableau</span>
              </button>
            </div>

            {/* Partager avec un collègue */}
            <button
              onClick={() => setIsShareModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all cursor-pointer shadow-xs"
              title="Partager le planning avec un collègue (Lien Web public ou PDF)"
            >
              <Share2 className="w-4 h-4" />
              <span>Partager avec un collègue</span>
            </button>

            {/* Imprimer le planning sous forme de tableau */}
            <button
              onClick={() => {
                setIsPrintModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-all cursor-pointer shadow-xs"
              title="Ouvrir le centre d'impression et options de tableau"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimer Tableau</span>
            </button>

            {/* Télécharger la fiche HTML autonome */}
            <button
              onClick={handleExportPrintableHTML}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl transition-all cursor-pointer"
              title="Télécharger la fiche imprimable au format HTML prêt pour impression A4 Paysage"
            >
              <Download className="w-4 h-4 text-slate-600" />
              <span className="hidden sm:inline">Télécharger Fiche HTML</span>
            </button>

            {/* Importer EDT Classes & Générer Plannings AESH */}
            {userSession?.role !== 'aesh' && onOpenBatchImport && (
              <button
                type="button"
                onClick={() => onOpenBatchImport('classes_schedule')}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-black text-teal-950 bg-teal-300 hover:bg-teal-200 border border-teal-400 rounded-xl transition-all shadow-sm cursor-pointer hover:scale-102"
                title="Importer un fichier Excel ou PDF des emplois du temps de toutes les classes pour générer les plannings des AESH"
              >
                <Upload className="w-4 h-4 text-teal-950" />
                <span>Importer EDT Classes & Générer</span>
              </button>
            )}

            {/* Télécharger le fichier Excel ou PDF de tous les emplois du temps de toutes les classes */}
            <button
              type="button"
              onClick={() => setIsClassesExportModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-teal-800 hover:bg-teal-900 border border-teal-700 rounded-xl transition-all cursor-pointer shadow-xs"
              title="Télécharger l'Excel ou PDF des emplois du temps de toutes les classes pour générer les EDT AESH"
            >
              <FileSpreadsheet className="w-4 h-4 text-teal-200" />
              <span>EDT Toutes Classes (Excel/PDF)</span>
              {uniqueClassNames.length > 0 && (
                <span className="px-1.5 py-0.2 bg-teal-950 text-teal-200 text-[10px] rounded-full font-black">
                  {uniqueClassNames.length}
                </span>
              )}
            </button>

            {onNavigateToEvents && (
              <button
                type="button"
                onClick={onNavigateToEvents}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-xl transition-all cursor-pointer shadow-2xs"
                title="Déclarer un événement (Brevet blanc, DNB, Journée banalisée) pour annuler les cours"
              >
                <CalendarIcon className="w-4 h-4 text-amber-700" />
                <span className="hidden sm:inline">Banalisation & Événements</span>
                {events && events.length > 0 && (
                  <span className="px-1.5 py-0.2 bg-amber-600 text-white text-[10px] rounded-full font-black">
                    {events.length}
                  </span>
                )}
              </button>
            )}

            {userSession?.role === 'aesh' && selectedAesh !== connectedAesh?.id && (
              <button
                type="button"
                onClick={() => connectedAesh && setSelectedAesh(connectedAesh.id)}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-purple-900 bg-purple-100 hover:bg-purple-200 rounded-xl transition-all cursor-pointer shadow-2xs"
                title="Afficher mon propre planning"
              >
                <Users2 className="w-4 h-4 text-purple-700" />
                <span className="hidden sm:inline">Mon planning</span>
              </button>
            )}

            <button
              onClick={() => {
                if (userSession?.role === 'aesh' && connectedAesh && selectedAesh !== connectedAesh.id) {
                  setSelectedAesh(connectedAesh.id);
                }
                handleOpenNewSlot();
              }}
              className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{userSession?.role === 'aesh' ? 'Ajouter à mon planning' : 'Nouveau Créneau'}</span>
            </button>
          </div>
        </div>

        {/* Filters Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-3 border-t border-slate-100 text-xs">
          {/* Établissement Filter */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Établissement</label>
            <select
              value={selectedEstablishment}
              onChange={(e) => setSelectedEstablishment(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="all">Tous les établissements ({establishments.length})</option>
              {establishments.map((est) => (
                <option key={est.id} value={est.id}>
                  {est.name}
                </option>
              ))}
            </select>
            {selectedEstablishment !== 'all' && (() => {
              const currentEst = establishments.find((e) => e.id === selectedEstablishment);
              if (!currentEst) return null;
              const h = getEstablishmentDayHours(currentEst);
              return (
                <div className="mt-1 flex items-center gap-1 text-[10px] text-amber-800 font-semibold truncate">
                  <Clock className="w-3 h-3 text-amber-600 shrink-0" />
                  <span className="truncate">Cours : {currentEst.openingTime || h.openingTime} - {currentEst.closingTime || h.closingTime}</span>
                </div>
              );
            })()}
          </div>

          {/* AESH Filter */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Accompagnant(e) AESH</label>
            <select
              value={selectedAesh}
              onChange={(e) => setSelectedAesh(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="all">Tous les AESH ({aeshList.length})</option>
              {aeshList.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.firstName} {a.lastName} ({a.contractHours}h)
                </option>
              ))}
            </select>
          </div>

          {/* Student Filter */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Élève accompagné</label>
            <select
              value={selectedStudent}
              onChange={(e) => setSelectedStudent(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="all">Tous les élèves ({students.length})</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.firstName} {s.lastName} ({s.classLevel})
                </option>
              ))}
            </select>
          </div>

          {/* Day View Filter */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Jour sélectionné</label>
            <select
              value={selectedDay}
              onChange={(e) => setSelectedDay(e.target.value as DayOfWeek | 'all')}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="all">Semaine complète (Lun - Ven)</option>
              {DAYS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          {/* Periodicity Filter */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Semaine / Quinzaine</label>
            <select
              value={selectedWeekType}
              onChange={(e) => setSelectedWeekType(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="all">Toutes semaines (Toutes + Q1 + Q2)</option>
              <option value="Q1">Semaine Q1 (Toutes + Q1)</option>
              <option value="Q2">Semaine Q2 (Toutes + Q2)</option>
              <option value="Toutes_only">Uniquement "Toutes"</option>
            </select>
          </div>
        </div>

        {/* Dynamic Hours Calculation Summary Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl text-xs">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-emerald-700 shrink-0" />
            <span className="text-slate-700">
              <strong className="text-emerald-950 font-bold">Règle de décompte appliquée :</strong> 1h par heure de créneau pour semaine <em>"Toutes"</em> • 0.5h par heure pour quinzaines <em>"Q1"</em> ou <em>"Q2"</em>.
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-slate-600">
              {filteredAssignments.length} créneau(x) affiché(s)
            </span>
            <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-700 text-white rounded-xl font-bold shadow-2xs">
              <span>Total effectif :</span>
              <span className="text-sm">{Math.round(totalEffectiveHours * 10) / 10}h</span>
            </div>
          </div>
        </div>

        {/* Semaine Calendaire & Signalement des Absences sur l'Emploi du Temps */}
        <div className="p-3.5 bg-gradient-to-r from-teal-900/10 via-purple-900/10 to-slate-100 rounded-2xl border border-teal-600/20 text-xs space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Week navigation */}
            <div className="flex items-center gap-2">
              <div className="flex items-center bg-white rounded-xl border border-slate-300 shadow-2xs p-0.5">
                <button
                  type="button"
                  onClick={handlePrevWeek}
                  className="p-1 text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                  title="Semaine précédente"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="px-2.5 py-0.5 font-extrabold text-slate-900 text-xs flex items-center gap-1.5">
                  <CalendarIcon className="w-3.5 h-3.5 text-teal-700" />
                  <span>{weekTitle}</span>
                </div>

                <button
                  type="button"
                  onClick={handleNextWeek}
                  className="p-1 text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                  title="Semaine suivante"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleTodayWeek}
                className="px-2.5 py-1 text-xs font-bold text-teal-800 bg-white hover:bg-teal-50 border border-teal-200 rounded-xl transition-all cursor-pointer shadow-2xs"
              >
                Aujourd'hui
              </button>

              {/* Jump to specific date */}
              <input
                type="date"
                value={selectedMondayStr}
                onChange={(e) => {
                  if (e.target.value) {
                    const [y, m, d] = e.target.value.split('-').map(Number);
                    setSelectedMondayStr(formatDateYMD(getMondayDate(new Date(y, m - 1, d))));
                  }
                }}
                className="px-2 py-1 bg-white border border-slate-300 rounded-xl text-slate-700 text-xs font-medium cursor-pointer"
                title="Choisir une date pour afficher la semaine correspondante"
              />
            </div>

            {/* Toggle absences signaling */}
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1.5 px-3 py-1 bg-white border border-teal-300 rounded-xl cursor-pointer shadow-2xs font-bold text-teal-950">
                <input
                  type="checkbox"
                  checked={showAbsencesOnSchedule}
                  onChange={(e) => setShowAbsencesOnSchedule(e.target.checked)}
                  className="w-4 h-4 accent-teal-700 rounded cursor-pointer"
                />
                <Bell className="w-3.5 h-3.5 text-teal-700" />
                <span>Signaler les absences sur l'EDT</span>
              </label>

              {showAbsencesOnSchedule && (
                <div className="flex items-center gap-1 bg-white p-0.5 rounded-xl border border-slate-200 shadow-2xs">
                  <button
                    type="button"
                    onClick={() => setAbsenceFilterType('all')}
                    className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                      absenceFilterType === 'all'
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Toutes
                  </button>
                  <button
                    type="button"
                    onClick={() => setAbsenceFilterType('aesh')}
                    className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                      absenceFilterType === 'aesh'
                        ? 'bg-rose-600 text-white'
                        : 'text-rose-800 hover:bg-rose-50'
                    }`}
                  >
                    AESH
                  </button>
                  <button
                    type="button"
                    onClick={() => setAbsenceFilterType('teacher')}
                    className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                      absenceFilterType === 'teacher'
                        ? 'bg-purple-700 text-white'
                        : 'text-purple-800 hover:bg-purple-50'
                    }`}
                  >
                    Profs
                  </button>
                  <button
                    type="button"
                    onClick={() => setAbsenceFilterType('student')}
                    className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                      absenceFilterType === 'student'
                        ? 'bg-blue-700 text-white'
                        : 'text-blue-800 hover:bg-blue-50'
                    }`}
                  >
                    Élèves
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Absence summary for active week */}
          {showAbsencesOnSchedule && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-teal-200/50 text-[11px]">
              <div className="flex flex-wrap items-center gap-2">
                {(() => {
                  const stats = filteredAssignments.reduce(
                    (acc, asg) => {
                      const info = getSlotAbsenceInfo(asg);
                      if (info) {
                        acc.total++;
                        if (info.aeshAbs) acc.aesh++;
                        if (info.teacherAbs) acc.teacher++;
                        if (info.studentAbs) acc.student++;
                      }
                      return acc;
                    },
                    { total: 0, aesh: 0, teacher: 0, student: 0 }
                  );

                  if (stats.total > 0) {
                    return (
                      <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-amber-100 text-amber-950 font-bold border border-amber-300">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
                        <span>
                          {stats.total} créneau(x) impacté(s) cette semaine :{' '}
                          {stats.aesh > 0 && `${stats.aesh} AESH abs. `}
                          {stats.teacher > 0 && `${stats.teacher} Prof abs. `}
                          {stats.student > 0 && `${stats.student} Élève abs.`}
                        </span>
                      </span>
                    );
                  }
                  return (
                    <span className="text-slate-600 font-medium">
                      ✓ Aucune absence détectée sur les créneaux affichés cette semaine.
                    </span>
                  );
                })()}

                {onNavigateToAbsences && (
                  <button
                    type="button"
                    onClick={onNavigateToAbsences}
                    className="text-purple-700 hover:text-purple-900 font-bold underline flex items-center gap-0.5 cursor-pointer ml-1"
                  >
                    <span>Ouvrir le module Absences</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                )}
              </div>

              {/* Quick links to weeks with recorded absences */}
              {weeksWithAbsences.length > 0 && (
                <div className="flex items-center gap-1">
                  <span className="text-slate-400 font-medium">Semaines avec absences :</span>
                  {weeksWithAbsences.slice(0, 3).map(({ mondayStr, count }) => {
                    const [y, m, d] = mondayStr.split('-').map(Number);
                    const mon = new Date(y, m - 1, d);
                    const label = mon.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
                    const isActive = selectedMondayStr === mondayStr;

                    return (
                      <button
                        key={mondayStr}
                        type="button"
                        onClick={() => setSelectedMondayStr(mondayStr)}
                        className={`px-2 py-0.5 rounded-lg font-bold text-[10px] transition-all cursor-pointer ${
                          isActive
                            ? 'bg-teal-700 text-white shadow-xs'
                            : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-300'
                        }`}
                        title={`Sauter à la semaine du ${label} (${count} absence(s))`}
                      >
                        {label} ({count})
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Role Permissions Notification Banner for AESH */}
        {userSession?.role === 'aesh' && (
          <div
            className={`p-3.5 rounded-2xl border text-xs flex flex-wrap items-center justify-between gap-3 ${
              selectedAesh === connectedAesh?.id
                ? 'bg-purple-50/80 border-purple-200 text-purple-950'
                : 'bg-amber-50/80 border-amber-200 text-amber-950'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {selectedAesh === connectedAesh?.id ? (
                <div className="p-1.5 rounded-xl bg-purple-600 text-white">
                  <Users2 className="w-4 h-4" />
                </div>
              ) : (
                <div className="p-1.5 rounded-xl bg-amber-600 text-white">
                  <Eye className="w-4 h-4" />
                </div>
              )}
              <div>
                <span className="font-bold block">
                  {selectedAesh === connectedAesh?.id
                    ? `Espace Personnel : Planning de ${connectedAesh?.firstName} ${connectedAesh?.lastName}`
                    : `Mode Consultation : Planning de ${aeshList.find((a) => a.id === selectedAesh)?.firstName || 'Collègue'} ${aeshList.find((a) => a.id === selectedAesh)?.lastName || 'AESH'}`}
                </span>
                <span className="text-[11px] opacity-90">
                  {selectedAesh === connectedAesh?.id
                    ? 'Vous avez un accès complet pour intervenir sur vos créneaux et modifier vos informations.'
                    : 'Affichage en lecture seule. Vous pouvez consulter les plannings des autres AESH sans pouvoir les modifier.'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {selectedAesh !== connectedAesh?.id && (
                <button
                  type="button"
                  onClick={() => connectedAesh && setSelectedAesh(connectedAesh.id)}
                  className="px-3 py-1.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                >
                  Revenir à mon planning
                </button>
              )}
              <span
                className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold border ${
                  selectedAesh === connectedAesh?.id
                    ? 'bg-purple-100 text-purple-800 border-purple-300'
                    : 'bg-amber-100 text-amber-800 border-amber-300'
                }`}
              >
                {selectedAesh === connectedAesh?.id ? '✓ Accès Édition' : '🔒 Lecture Seule'}
              </span>
            </div>
          </div>
        )}

        {/* School Holiday Week Notice Banner */}
        {weekHolidayInfo && (
          <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/15 via-sky-500/15 to-emerald-500/15 border-2 border-amber-300 text-amber-950 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs animate-in fade-in">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500 text-amber-950 flex items-center justify-center shrink-0 shadow-xs text-xl">
                🏖️
              </div>
              <div>
                <div className="font-black text-sm flex items-center gap-2 text-slate-950">
                  <span>Période de Vacances Scolaires : {weekHolidayInfo.title}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-200 text-amber-900 border border-amber-300">
                    Congés scolaires
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Du <strong>{weekHolidayInfo.startDate}</strong> au <strong>{weekHolidayInfo.endDate}</strong>. Les cours et accompagnements AESH en classe sont suspendus durant cette période.
                </p>
              </div>
            </div>
            {onNavigateToEvents && (
              <button
                type="button"
                onClick={onNavigateToEvents}
                className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs transition-colors shrink-0 cursor-pointer shadow-xs"
              >
                Gérer les vacances & événements →
              </button>
            )}
          </div>
        )}

        {/* Conflict Warning Banner if conflicts detected */}
        {conflicts.length > 0 && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-center justify-between gap-3 animate-in fade-in">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
              <div>
                <span className="font-bold">Alerte Chevauchement Horaires :</span>{' '}
                {conflicts.length} conflit(s) détecté(s) pour un même AESH assigné sur plusieurs créneaux simultanés !
              </div>
            </div>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-rose-200 text-rose-800">
              Vérifiez les cartes rouges
            </span>
          </div>
        )}
      </div>

      {/* Schedule Display: Interactive Calendar Grid OR Table View */}
      {screenViewMode === 'grid' ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden no-print schedule-screen-view">
          <div className="overflow-x-auto">
            <div className="min-w-[800px]">
              {/* Days Header */}
              <div className="grid grid-cols-6 border-b border-slate-200 bg-slate-50/80">
                <div className="p-3 text-center text-xs font-bold text-slate-400 border-r border-slate-200/80 uppercase tracking-wider">
                  Heure
                </div>
                {daysToDisplay.map((day) => {
                  const dayAssignmentsCount = filteredAssignments.filter((a) => a.dayOfWeek === day.id).length;
                  const dayAbsCount = filteredAssignments.filter((a) => {
                    if (a.dayOfWeek !== day.id) return false;
                    const info = getSlotAbsenceInfo(a);
                    return !!info;
                  }).length;

                  return (
                    <div
                      key={day.id}
                      className="p-3 text-center border-r border-slate-200/80 last:border-r-0"
                    >
                      <div className="text-sm font-bold text-slate-800">{day.label}</div>
                      {weekDayDates[day.id] && (
                        <div className="text-[11px] font-bold text-teal-800">
                          {weekDayDates[day.id].formatted}
                        </div>
                      )}
                      <div className="text-[11px] text-slate-500 font-medium flex items-center justify-center gap-1 mt-0.5">
                        <span>{dayAssignmentsCount} créneau(x)</span>
                        {showAbsencesOnSchedule && dayAbsCount > 0 && (
                          <span className="px-1.5 py-0.2 rounded-full text-[9px] font-black bg-rose-100 text-rose-800 border border-rose-300">
                            ⚠️ {dayAbsCount} abs.
                          </span>
                        )}
                      </div>

                      {/* Active Day Events Banner (Brevet blanc, DNB, Journée banalisée) */}
                      {(() => {
                        const dayEvts = getDayEventsList(day.id);
                        if (dayEvts.length === 0) return null;
                        return (
                          <div className="mt-1 space-y-0.5">
                            {dayEvts.map((evt) => {
                              const isVac =
                                evt.eventType === 'vacances' ||
                                evt.title.toLowerCase().includes('vacances');
                              return (
                                <div
                                  key={evt.id}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (onNavigateToEvents) onNavigateToEvents();
                                  }}
                                  title={`${evt.title} — ${
                                    evt.description ||
                                    (isVac
                                      ? 'Période de vacances scolaires (cours suspendus)'
                                      : 'Journée banalisée (cours annulés)')
                                  }`}
                                  className={`px-1.5 py-0.5 rounded-md text-white text-[9px] font-extrabold flex items-center justify-center gap-1 shadow-2xs cursor-pointer transition-colors ${
                                    isVac
                                      ? 'bg-amber-600 hover:bg-amber-700'
                                      : 'bg-rose-600 hover:bg-rose-700'
                                  }`}
                                >
                                  <span className="truncate">
                                    {isVac ? '🏖️' : '📢'} {evt.title}
                                  </span>
                                  <span className="text-[7.5px] font-normal opacity-90 shrink-0">
                                    (
                                    {isVac
                                      ? 'Vacances'
                                      : evt.period === 'all_day'
                                      ? 'Journée banalisée'
                                      : evt.period === 'morning'
                                      ? 'Matinée banalisée'
                                      : evt.period === 'afternoon'
                                      ? 'A-midi banalisée'
                                      : 'Banalisé'}
                                    )
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })()}
                    </div>
                  );
                })}
              </div>

              {/* Time Rows */}
              <div className="divide-y divide-slate-100">
                {TIME_SLOTS.map((timeSlot) => {
                  const slotHour = parseInt(timeSlot.split(':')[0], 10);

                  // Calculer le nombre max de créneaux sur cette heure parmi les jours affichés
                  const maxSlotsInRow = Math.max(
                    1,
                    ...daysToDisplay.map((day) => {
                      return filteredAssignments.filter((asg) => {
                        if (asg.dayOfWeek !== day.id) return false;
                        const startH = parseTime(asg.startTime);
                        const endH = parseTime(asg.endTime);
                        return (startH >= slotHour && startH < slotHour + 1) || (startH < slotHour && endH > slotHour + 0.1);
                      }).length;
                    })
                  );

                  const targetGridMinHeight = maxSlotsInRow >= 2 ? `${maxSlotsInRow * 84}px` : '78px';

                  return (
                    <div key={timeSlot} className="grid grid-cols-6 min-h-[90px] group/row">
                      {/* Time Column */}
                      <div className="p-2.5 text-center text-xs font-bold text-slate-500 border-r border-slate-200/80 bg-slate-50/50 flex flex-col justify-start">
                        <span>{timeSlot}</span>
                        <span className="text-[10px] text-slate-400 font-normal">
                          {`${String(slotHour + 1).padStart(2, '0')}:00`}
                        </span>
                      </div>

                      {/* Day Cells */}
                      {daysToDisplay.map((day) => {
                        // Find assignments that fall into this hour
                        const slotAssignments = filteredAssignments.filter((asg) => {
                          if (asg.dayOfWeek !== day.id) return false;
                          const startH = parseTime(asg.startTime);
                          const endH = parseTime(asg.endTime);
                          return (startH >= slotHour && startH < slotHour + 1) || (startH < slotHour && endH > slotHour + 0.1);
                        });

                        const isSingle = slotAssignments.length === 1;

                        const contextEst = selectedEstablishment !== 'all'
                          ? establishments.find((e) => e.id === selectedEstablishment)
                          : (selectedAesh !== 'all' ? establishments.find((e) => aeshList.find((a) => a.id === selectedAesh)?.establishmentIds?.includes(e.id)) : null);
                        const cellEstHours = getEstablishmentDayHours(contextEst, day.id);
                        const isCellPastClosing = contextEst && (timeSlot >= cellEstHours.closingTime || !cellEstHours.isOpen);
                        const isCellEndingHour = contextEst && slotHour === Math.floor(parseTime(cellEstHours.closingTime)) && cellEstHours.closingTime.endsWith(':30');

                        return (
                          <div
                            key={`${day.id}-${timeSlot}`}
                            className={`p-1.5 border-r border-slate-100 last:border-r-0 relative hover:bg-slate-50/60 transition-colors flex flex-col justify-stretch ${
                              isCellPastClosing && slotAssignments.length === 0 ? 'bg-slate-50/50' : ''
                            }`}
                            style={{ height: '100%' }}
                          >
                            {/* Closed cell past school closing hours */}
                            {slotAssignments.length === 0 && isCellPastClosing && (
                              <div className="w-full h-full min-h-[64px] p-2 rounded-xl bg-slate-100/70 border border-dashed border-slate-200 text-slate-500 flex flex-col items-center justify-center text-center text-[10px] select-none">
                                <span className="font-bold text-slate-700 flex items-center gap-1">
                                  <span>🔒</span>
                                  <span>{!cellEstHours.isOpen ? 'Fermé ce jour' : `Fin des cours à ${cellEstHours.closingTime}`}</span>
                                </span>
                                <span className="text-[9px] text-slate-400">Aucun cours • Pas d'AESH requise</span>
                              </div>
                            )}

                            {/* Quick Add Plus button on hover if empty and open */}
                            {slotAssignments.length === 0 && !isCellPastClosing && (userSession?.role !== 'aesh' || selectedAesh === connectedAesh?.id) && (
                              <button
                                onClick={() =>
                                  handleOpenNewSlot({
                                    establishmentId: contextEst?.id || undefined,
                                    dayOfWeek: day.id,
                                    startTime: `${String(slotHour).padStart(2, '0')}:00`,
                                    endTime: isCellEndingHour ? cellEstHours.closingTime : `${String(slotHour + 1).padStart(2, '0')}:00`,
                                  })
                                }
                                className="opacity-0 group-hover/row:opacity-100 absolute inset-2 rounded-xl border border-dashed border-emerald-300 bg-emerald-50/40 text-emerald-700 flex items-center justify-center text-xs font-medium hover:bg-emerald-100/60 transition-all cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5 mr-1" />
                                <span>Ajouter {isCellEndingHour ? `(jusqu'à ${cellEstHours.closingTime})` : ''}</span>
                              </button>
                            )}

                            {/* Render Assignment Cards - Full width & fill the cell space */}
                            <div className="space-y-1.5 w-full flex-1 flex flex-col justify-between">
                              {slotAssignments.map((asg) => {
                                const aesh = aeshList.find((a) => a.id === asg.aeshId);
                                const student = students.find((s) => s.id === asg.studentId);
                                const teacher = teachers.find((t) => t.id === asg.teacherId);
                                const hasConflict = isConflicting(asg.id);
                                const subjectTheme = getSubjectTheme(asg.subject);
                                const teacherNameFormatted = formatTeacherName(teacher);
                                const slotAbsence = getSlotAbsenceInfo(asg);
                                const slotEvent = getSlotEventInfo(asg);

                                return (
                                  <div
                                    key={asg.id}
                                    onClick={() => setSelectedSlotForDetail(asg)}
                                    className={`w-full p-2.5 rounded-xl text-left shadow-2xs cursor-pointer transition-all duration-150 transform hover:-translate-y-0.5 hover:shadow-md relative group/card border ${
                                      hasConflict
                                        ? 'border-rose-500'
                                        : slotEvent
                                        ? 'border-amber-500 ring-2 ring-amber-500/30'
                                        : slotAbsence?.aeshAbs
                                        ? 'border-rose-500 ring-2 ring-rose-500/20'
                                        : slotAbsence?.teacherAbs
                                        ? 'border-purple-500 ring-2 ring-purple-500/20'
                                        : slotAbsence?.studentAbs
                                        ? 'border-blue-500 ring-2 ring-blue-500/20'
                                        : ''
                                    } ${
                                      isSingle ? 'flex-1 flex flex-col justify-between' : ''
                                    }`}
                                    style={{
                                      backgroundColor: hasConflict
                                        ? '#fff1f2'
                                        : slotEvent
                                        ? '#fffbeb'
                                        : slotAbsence?.aeshAbs
                                        ? '#fff1f2'
                                        : slotAbsence?.teacherAbs
                                        ? '#faf5ff'
                                        : slotAbsence?.studentAbs
                                        ? '#eff6ff'
                                        : subjectTheme.bg,
                                      borderColor: hasConflict
                                        ? '#f43f5e'
                                        : slotEvent
                                        ? '#f59e0b'
                                        : slotAbsence?.aeshAbs
                                        ? '#f43f5e'
                                        : slotAbsence?.teacherAbs
                                        ? '#a855f7'
                                        : slotAbsence?.studentAbs
                                        ? '#3b82f6'
                                        : subjectTheme.border,
                                      borderLeftWidth: '4px',
                                      borderLeftColor: hasConflict
                                        ? '#e11d48'
                                        : slotEvent
                                        ? '#d97706'
                                        : slotAbsence?.aeshAbs
                                        ? '#e11d48'
                                        : slotAbsence?.teacherAbs
                                        ? '#7c3aed'
                                        : slotAbsence?.studentAbs
                                        ? '#2563eb'
                                        : subjectTheme.primary,
                                      minHeight: isSingle && maxSlotsInRow >= 2 ? targetGridMinHeight : undefined,
                                      height: '100%',
                                    }}
                                  >
                                    {/* School Event Banalisation Banner: Cours annulés */}
                                    {slotEvent && (
                                      <div
                                        className="p-1.5 rounded-lg bg-amber-500 text-white text-[8.5px] font-black flex items-center justify-between gap-1 shadow-xs mb-1.5 animate-in fade-in"
                                        title={slotEvent.reason}
                                      >
                                        <span className="flex items-center gap-1 truncate">
                                          <span className="shrink-0 text-amber-100">🛑</span>
                                          <span className="truncate">COURS ANNULÉS • {slotEvent.event.title}</span>
                                        </span>
                                        <span className="bg-amber-700 text-amber-100 text-[8px] px-1 py-0.2 rounded font-bold shrink-0">
                                          Banalisé
                                        </span>
                                      </div>
                                    )}

                                    {/* Absence Badges on EDT Slot */}
                                    {slotAbsence && (
                                      <div className="space-y-1 mb-1.5 animate-in fade-in">
                                        {/* AESH ABSENT */}
                                        {slotAbsence.aeshAbs && (
                                          <div
                                            className="p-1 rounded-lg bg-rose-600 text-white text-[8.5px] font-black flex items-center justify-between gap-1 shadow-xs"
                                            title={`AESH absente : ${slotAbsence.aesh?.firstName} ${slotAbsence.aesh?.lastName} (${slotAbsence.aeshAbs.reason})`}
                                          >
                                            <span className="flex items-center gap-1 truncate">
                                              <AlertTriangle className="w-3 h-3 text-white shrink-0" />
                                              <span className="truncate">⚠️ AESH ABSENT(E)</span>
                                            </span>
                                            {slotAbsence.aeshReplacement ? (
                                              <span className="bg-emerald-800 text-emerald-100 text-[8px] px-1 py-0.2 rounded font-bold shrink-0">
                                                Remplacée : {slotAbsence.aeshReplacement.firstName} {slotAbsence.aeshReplacement.lastName.charAt(0)}.
                                              </span>
                                            ) : (
                                              <span className="bg-rose-900 text-rose-200 text-[8px] px-1 py-0.2 rounded font-bold shrink-0">
                                                Non remplacé(e)
                                              </span>
                                            )}
                                          </div>
                                        )}

                                        {/* PROFESSEUR ABSENT */}
                                        {slotAbsence.teacherAbs && (
                                          <div
                                            className="p-1 rounded-lg bg-purple-700 text-white text-[8.5px] font-black flex items-center justify-between gap-1 shadow-xs"
                                            title={`Professeur absent : ${slotAbsence.teacher?.firstName} ${slotAbsence.teacher?.lastName} (${slotAbsence.teacherAbs.reason}) - L'AESH est libre ou réaffectée`}
                                          >
                                            <span className="flex items-center gap-1 truncate">
                                              <GraduationCap className="w-3 h-3 text-purple-200 shrink-0" />
                                              <span className="truncate">⚠️ PROFESSEUR ABSENT</span>
                                            </span>
                                            {(() => {
                                              const asgEst = establishments.find((e) => e.id === asg.establishmentId);
                                              const asgEstHours = getEstablishmentDayHours(asgEst, asg.dayOfWeek);
                                              const isAsgPastClosing = !asgEstHours.isOpen || asg.startTime >= asgEstHours.closingTime || asg.endTime > asgEstHours.closingTime;

                                              if (slotAbsence.teacherRealloc) {
                                                return (
                                                  <span className="bg-purple-950 text-purple-200 text-[8px] px-1 py-0.2 rounded font-bold shrink-0">
                                                    Réaffecté(e) : {slotAbsence.teacherRealloc.targetStudentName}
                                                  </span>
                                                );
                                              }
                                              if (isAsgPastClosing) {
                                                return (
                                                  <span
                                                    className="bg-slate-700 text-slate-100 text-[8px] px-1 py-0.2 rounded font-bold shrink-0 flex items-center gap-0.5"
                                                    title={`Fin des cours à ${asgEstHours.closingTime} dans cet établissement (${asgEst?.name || 'Établissement'})`}
                                                  >
                                                    <Clock className="w-2.5 h-2.5 text-slate-300" /> COURS FINIS ({asgEstHours.closingTime})
                                                  </span>
                                                );
                                              }
                                              return (
                                                <span className="bg-emerald-600 text-emerald-100 text-[8px] px-1 py-0.2 rounded font-bold shrink-0 flex items-center gap-0.5">
                                                  <Sparkles className="w-2.5 h-2.5 text-emerald-200" /> AESH LIBRE
                                                </span>
                                              );
                                            })()}
                                          </div>
                                        )}

                                        {/* ÉLÈVE ABSENT */}
                                        {slotAbsence.studentAbs && (
                                          <div
                                            className="p-1 rounded-lg bg-blue-700 text-white text-[8.5px] font-black flex items-center justify-between gap-1 shadow-xs"
                                            title={`Élève absent(e) : ${slotAbsence.student?.firstName} ${slotAbsence.student?.lastName} (${slotAbsence.studentAbs.reason}) - L'AESH est libre ou réaffectée`}
                                          >
                                            <span className="flex items-center gap-1 truncate">
                                              <UserCheck className="w-3 h-3 text-blue-200 shrink-0" />
                                              <span className="truncate">⚠️ ÉLÈVE ABSENT(E)</span>
                                            </span>
                                            {(() => {
                                              const asgEst = establishments.find((e) => e.id === asg.establishmentId);
                                              const asgEstHours = getEstablishmentDayHours(asgEst, asg.dayOfWeek);
                                              const isAsgPastClosing = !asgEstHours.isOpen || asg.startTime >= asgEstHours.closingTime || asg.endTime > asgEstHours.closingTime;

                                              if (slotAbsence.studentRealloc) {
                                                return (
                                                  <span className="bg-blue-950 text-blue-200 text-[8px] px-1 py-0.2 rounded font-bold shrink-0">
                                                    Réaffecté(e) : {slotAbsence.studentRealloc.targetStudentName}
                                                  </span>
                                                );
                                              }
                                              if (isAsgPastClosing) {
                                                return (
                                                  <span
                                                    className="bg-slate-700 text-slate-100 text-[8px] px-1 py-0.2 rounded font-bold shrink-0 flex items-center gap-0.5"
                                                    title={`Fin des cours à ${asgEstHours.closingTime} dans cet établissement (${asgEst?.name || 'Établissement'})`}
                                                  >
                                                    <Clock className="w-2.5 h-2.5 text-slate-300" /> COURS FINIS ({asgEstHours.closingTime})
                                                  </span>
                                                );
                                              }
                                              return (
                                                <span className="bg-emerald-600 text-emerald-100 text-[8px] px-1 py-0.2 rounded font-bold shrink-0 flex items-center gap-0.5">
                                                  <Sparkles className="w-2.5 h-2.5 text-emerald-200" /> AESH LIBRE
                                                </span>
                                              );
                                            })()}
                                          </div>
                                        )}
                                      </div>
                                    )}

                                    {/* Time & Badges & Quick Edit */}
                                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-800">
                                      <span className="font-extrabold text-slate-900">
                                        {asg.startTime} - {asg.endTime}
                                      </span>
                                      <div className="flex items-center gap-1">
                                        <span
                                          className="text-[9px] font-bold px-1.5 py-0.5 rounded shadow-2xs"
                                          style={{
                                            backgroundColor: subjectTheme.badgeBg,
                                            color: subjectTheme.badgeText,
                                          }}
                                        >
                                          {asg.weekType || 'Toutes'}
                                        </span>
                                        {hasConflict && (
                                          <span className="p-0.5 rounded bg-rose-600 text-white" title="Conflit horaire">
                                            <AlertTriangle className="w-3 h-3" />
                                          </span>
                                        )}
                                        {/* Bouton rapide Modifier protégé selon les droits */}
                                        {canEditSlot(asg) ? (
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleOpenEditSlot(asg);
                                            }}
                                            className="opacity-0 group-hover/card:opacity-100 p-0.5 rounded bg-white hover:bg-emerald-50 text-slate-500 hover:text-emerald-700 shadow-2xs transition-all cursor-pointer"
                                            title="Modifier ce créneau"
                                          >
                                            <Edit2 className="w-3 h-3" />
                                          </button>
                                        ) : (
                                          <span
                                            className="text-[10px] opacity-60 group-hover/card:opacity-100 p-0.5"
                                            title="Lecture seule (Créneau d'un autre collègue)"
                                          >
                                            🔒
                                          </span>
                                        )}
                                      </div>
                                    </div>

                                    {/* Cours / Matière */}
                                    <div
                                      className="text-xs font-black truncate mt-1 flex items-center justify-between"
                                      style={{ color: slotEvent ? '#92400e' : subjectTheme.text }}
                                    >
                                      <span className={`truncate ${slotEvent ? 'line-through opacity-70' : ''}`}>
                                        {asg.subject || 'Accompagnement'}
                                      </span>
                                      {asg.room && (
                                        <span className="text-[10px] opacity-75 font-semibold shrink-0 ml-1">
                                          S.{asg.room}
                                        </span>
                                      )}
                                    </div>

                                    {/* Sub-banner if cancelled by school event */}
                                    {slotEvent && (
                                      <div className="text-[9.5px] font-extrabold text-amber-900 bg-amber-100/90 border border-amber-300 px-1.5 py-0.5 rounded mt-0.5 flex items-center gap-1">
                                        <span>⚠️ {slotEvent.event.title} (cours annulés)</span>
                                      </div>
                                    )}

                                    {/* Nom du professeur : "Nom et Initiale du prénom" (ex: MARTIN P.) */}
                                    {teacherNameFormatted && (
                                      <div className="text-[10px] font-bold text-slate-800 flex items-center gap-1 truncate mt-0.5">
                                        <span className="text-[9px] text-slate-500 font-normal">Prof:</span>
                                        <span className="truncate font-extrabold">{teacherNameFormatted}</span>
                                      </div>
                                    )}

                                    {/* Student Name */}
                                    <div className="text-[11px] font-bold text-slate-900 truncate mt-0.5">
                                      {student ? `${student.firstName} ${student.lastName}` : 'Élève'}
                                      {student?.classLevel ? ` (${student.classLevel})` : ''}
                                    </div>

                                    {/* AESH Badge */}
                                    <div className="text-[10px] font-medium text-emerald-900 truncate flex items-center gap-1 mt-0.5">
                                      <span
                                        className="w-1.5 h-1.5 rounded-full shrink-0"
                                        style={{ backgroundColor: aesh?.color || '#059669' }}
                                      />
                                      <span className="truncate">
                                        {aesh ? `${aesh.firstName} ${aesh.lastName}` : 'AESH non assigné'}
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-3 sm:p-6 border border-slate-200/80 shadow-xs no-print space-y-4 schedule-screen-view overflow-visible">
          <div className="flex flex-wrap items-center justify-between pb-4 border-b border-slate-100 gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-xl bg-emerald-50 text-emerald-800">
                  <TableIcon className="w-4 h-4" />
                </span>
                <h3 className="font-bold text-slate-900 text-sm">Vue Planning sous forme de Tableau (Interactif)</h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Cliquez sur n'importe quel créneau pour le modifier. Vous pouvez également ajouter des créneaux ou imprimer.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Filtre AESH direct */}
              <div className="flex items-center gap-1.5 text-xs">
                <label className="font-bold text-slate-700 whitespace-nowrap">AESH :</label>
                <select
                  value={selectedAesh}
                  onChange={(e) => setSelectedAesh(e.target.value)}
                  className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                >
                  <option value="all">Tous les AESH ({aeshList.length})</option>
                  {aeshList.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.firstName} {a.lastName} ({a.contractHours}h)
                    </option>
                  ))}
                </select>
              </div>

              {/* Format selection */}
              <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
                <button
                  type="button"
                  onClick={() => setPrintFormat('grid')}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    printFormat === 'grid' ? 'bg-white text-emerald-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Grille
                </button>
                <button
                  type="button"
                  onClick={() => setPrintFormat('list')}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    printFormat === 'list' ? 'bg-white text-emerald-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Liste
                </button>
                <button
                  type="button"
                  onClick={() => setPrintFormat('both')}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    printFormat === 'both' ? 'bg-white text-emerald-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Tout
                </button>
              </div>

              {/* Bouton Nouveau Créneau */}
              <button
                type="button"
                onClick={() => handleOpenNewSlot()}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold rounded-xl text-xs transition-colors cursor-pointer border border-emerald-200"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Nouveau Créneau</span>
              </button>

              <button
                type="button"
                onClick={() => setIsPrintModalOpen(true)}
                className="flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer shadow-xs"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimer ce tableau</span>
              </button>
            </div>
          </div>
          {renderPrintableTableContent(printFormat, includeSignatures, true)}
        </div>
      )}

      {/* Slot Detail Modal */}
      {selectedSlotForDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[88vh]">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-emerald-950 text-white shrink-0">
              <div>
                <h3 className="font-bold text-base">Détail du Créneau d'Accompagnement</h3>
                <p className="text-xs text-emerald-300">
                  {selectedSlotForDetail.dayOfWeek.toUpperCase()} • {selectedSlotForDetail.startTime} - {selectedSlotForDetail.endTime}
                </p>
              </div>
              <button
                onClick={() => setSelectedSlotForDetail(null)}
                className="p-1 rounded-lg text-emerald-300 hover:text-white hover:bg-emerald-900 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs flex-1 min-h-0 custom-modal-scrollbar">
              {/* Conflict notice if any */}
              {isConflicting(selectedSlotForDetail.id) && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span className="font-semibold">
                    Attention : cet accompagnant est déjà prévu sur un autre créneau qui chevauche ces horaires.
                  </span>
                </div>
              )}

              {/* School Event Banalisation Impact Alert */}
              {(() => {
                const detailEventInfo = getSlotEventInfo(selectedSlotForDetail);
                if (!detailEventInfo) return null;

                return (
                  <div className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 text-xs space-y-2.5 shadow-2xs animate-in fade-in">
                    <div className="flex items-center justify-between font-extrabold text-amber-950">
                      <span className="flex items-center gap-1.5">
                        <ShieldAlert className="w-4 h-4 text-amber-600" />
                        <span>Événement scolaire : {detailEventInfo.event.title}</span>
                      </span>
                      <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-white border border-amber-300 text-amber-900 font-bold">
                        {detailEventInfo.formattedDate}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-white border border-amber-200 text-amber-950 space-y-1.5">
                      <div className="font-bold flex items-center justify-between text-amber-900">
                        <span className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-amber-600" />
                          <span>COURS ANNULÉS • {getEventPeriodLabel(detailEventInfo.event)}</span>
                        </span>
                        <span className="bg-amber-100 text-amber-900 text-[10px] px-2 py-0.5 rounded font-bold">
                          Journée / demi-journée banalisée
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-700">
                        {detailEventInfo.reason}
                      </div>
                      {detailEventInfo.event.description && (
                        <div className="text-[11px] text-slate-600 italic border-t border-slate-100 pt-1">
                          « {detailEventInfo.event.description} »
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* Active Absence Details Alert Block */}
              {(() => {
                const detailAbsInfo = getSlotAbsenceInfo(selectedSlotForDetail);
                if (!detailAbsInfo) return null;

                return (
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-rose-50 via-amber-50 to-purple-50 border-2 border-rose-300 text-xs space-y-2.5 shadow-2xs">
                    <div className="flex items-center justify-between font-extrabold">
                      <span className="flex items-center gap-1.5 text-rose-900">
                        <AlertTriangle className="w-4 h-4 text-rose-600" />
                        <span>Signalement d'absence actif sur ce créneau</span>
                      </span>
                      <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-white border border-rose-200 text-rose-800 font-bold">
                        {detailAbsInfo.formattedDate} ({detailAbsInfo.dateStr})
                      </span>
                    </div>

                    {detailAbsInfo.aeshAbs && (
                      <div className="p-3 rounded-xl bg-white border border-rose-200 text-rose-950 space-y-1">
                        <div className="font-bold flex items-center gap-1.5 text-rose-800">
                          <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                          <span>AESH ABSENT(E) : {detailAbsInfo.aesh?.firstName} {detailAbsInfo.aesh?.lastName}</span>
                        </div>
                        <div className="text-[11px] text-slate-600">
                          Motif : {detailAbsInfo.aeshAbs.reason} • Du {detailAbsInfo.aeshAbs.startDate} au {detailAbsInfo.aeshAbs.endDate}
                        </div>
                        <div className="text-[11px] font-bold">
                          {detailAbsInfo.aeshReplacement ? (
                            <span className="text-emerald-700">✅ Remplacée par {detailAbsInfo.aeshReplacement.firstName} {detailAbsInfo.aeshReplacement.lastName}</span>
                          ) : (
                            <span className="text-rose-700">⚡ Remplacement non pourvu (nécessite une remplaçante)</span>
                          )}
                        </div>
                      </div>
                    )}

                    {detailAbsInfo.teacherAbs && (
                      <div className="p-3 rounded-xl bg-white border border-purple-200 text-purple-950 space-y-1">
                        <div className="font-bold flex items-center gap-1.5 text-purple-800">
                          <GraduationCap className="w-3.5 h-3.5 text-purple-600" />
                          <span>PROFESSEUR ABSENT : {detailAbsInfo.teacher?.firstName} {detailAbsInfo.teacher?.lastName}</span>
                        </div>
                        <div className="text-[11px] text-slate-600">
                          Motif : {detailAbsInfo.teacherAbs.reason} • Du {detailAbsInfo.teacherAbs.startDate} au {detailAbsInfo.teacherAbs.endDate}
                        </div>
                        <div className="text-[11px] font-bold">
                          {detailAbsInfo.teacherRealloc ? (
                            <span className="text-purple-700">✨ AESH réaffectée sur l'élève : {detailAbsInfo.teacherRealloc.targetStudentName}</span>
                          ) : (() => {
                            const asgEst = establishments.find((e) => e.id === selectedSlotForDetail.establishmentId);
                            const asgEstHours = getEstablishmentDayHours(asgEst, selectedSlotForDetail.dayOfWeek);
                            const isAsgPastClosing = !asgEstHours.isOpen || selectedSlotForDetail.startTime >= asgEstHours.closingTime || selectedSlotForDetail.endTime > asgEstHours.closingTime;

                            if (isAsgPastClosing) {
                              return (
                                <span className="text-slate-600 font-semibold">
                                  🔒 Cours terminés à {asgEstHours.closingTime} dans cet établissement ({asgEst?.name || 'Établissement'}) — Fin de journée, pas d'AESH requise ni libre.
                                </span>
                              );
                            }
                            return <span className="text-emerald-700">✨ AESH libre et disponible sur ce créneau (cours annulé)</span>;
                          })()}
                        </div>
                      </div>
                    )}

                    {detailAbsInfo.studentAbs && (
                      <div className="p-3 rounded-xl bg-white border border-blue-200 text-blue-950 space-y-1">
                        <div className="font-bold flex items-center gap-1.5 text-blue-800">
                          <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                          <span>ÉLÈVE ABSENT(E) : {detailAbsInfo.student?.firstName} {detailAbsInfo.student?.lastName}</span>
                        </div>
                        <div className="text-[11px] text-slate-600">
                          Motif : {detailAbsInfo.studentAbs.reason} • Du {detailAbsInfo.studentAbs.startDate} au {detailAbsInfo.studentAbs.endDate}
                        </div>
                        <div className="text-[11px] font-bold">
                          {detailAbsInfo.studentRealloc ? (
                            <span className="text-blue-700">✨ AESH réaffectée sur : {detailAbsInfo.studentRealloc.targetStudentName}</span>
                          ) : (() => {
                            const asgEst = establishments.find((e) => e.id === selectedSlotForDetail.establishmentId);
                            const asgEstHours = getEstablishmentDayHours(asgEst, selectedSlotForDetail.dayOfWeek);
                            const isAsgPastClosing = !asgEstHours.isOpen || selectedSlotForDetail.startTime >= asgEstHours.closingTime || selectedSlotForDetail.endTime > asgEstHours.closingTime;

                            if (isAsgPastClosing) {
                              return (
                                <span className="text-slate-600 font-semibold">
                                  🔒 Cours terminés à {asgEstHours.closingTime} dans cet établissement ({asgEst?.name || 'Établissement'}) — Fin de journée, pas d'AESH requise ni libre.
                                </span>
                              );
                            }
                            return <span className="text-emerald-700">✨ AESH libre et disponible sur ce créneau (élève absent)</span>;
                          })()}
                        </div>
                      </div>
                    )}

                    {onNavigateToAbsences && (
                      <div className="pt-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSlotForDetail(null);
                            onNavigateToAbsences();
                          }}
                          className="px-3.5 py-1.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
                        >
                          <span>Gérer cette absence dans l'onglet Absences</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })()}

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Élève</span>
                  <div className="font-bold text-slate-900">
                    {(() => {
                      const s = students.find((st) => st.id === selectedSlotForDetail.studentId);
                      return s ? `${s.firstName} ${s.lastName} (${s.classLevel})` : 'Inconnu';
                    })()}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">AESH</span>
                  <div className="font-bold text-emerald-800">
                    {(() => {
                      const a = aeshList.find((ae) => ae.id === selectedSlotForDetail.aeshId);
                      return a ? `${a.firstName} ${a.lastName}` : 'Non assigné';
                    })()}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Établissement</span>
                  <div className="font-semibold text-slate-800">
                    {(() => {
                      const e = establishments.find((es) => es.id === selectedSlotForDetail.establishmentId);
                      return e ? e.name : 'Inconnu';
                    })()}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Salle & Matière</span>
                  <div className="font-semibold text-slate-800">
                    {selectedSlotForDetail.room || 'Salle N/C'} • {selectedSlotForDetail.subject || 'Général'}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Professeur</span>
                  <div className="font-semibold text-slate-800">
                    {(() => {
                      const t = teachers.find((tea) => tea.id === selectedSlotForDetail.teacherId);
                      return t ? `${t.firstName} ${t.lastName} ${t.subject ? `(${t.subject})` : ''}` : 'Non spécifié';
                    })()}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 col-span-2 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Périodicité & Décompte</span>
                    <span className="font-bold text-slate-900">
                      {(selectedSlotForDetail.weekType || 'Toutes') === 'Toutes'
                        ? 'Toutes les semaines (hebdo)'
                        : `Semaine ${selectedSlotForDetail.weekType} (Quinzaine)`}
                    </span>
                  </div>
                  <div className="px-3 py-1 rounded-xl bg-emerald-100 text-emerald-900 font-extrabold text-xs">
                    {calculateSlotHours(selectedSlotForDetail)}h décomptée(s)
                  </div>
                </div>
              </div>

              {selectedSlotForDetail.notes && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                    Consignes & Besoins particuliers
                  </span>
                  <p className="text-slate-700 italic">{selectedSlotForDetail.notes}</p>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
              {canEditSlot(selectedSlotForDetail) ? (
                <>
                  <button
                    onClick={() => {
                      const toDelete = selectedSlotForDetail.id;
                      setSelectedSlotForDetail(null);
                      onDeleteAssignment(toDelete);
                    }}
                    className="flex items-center gap-1.5 px-3 py-2 text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer text-xs font-semibold"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Supprimer</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleOpenEditSlot(selectedSlotForDetail)}
                      className="flex items-center gap-1.5 px-4 py-2 text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors cursor-pointer text-xs font-semibold"
                    >
                      <Edit2 className="w-4 h-4" />
                      <span>Modifier</span>
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <span className="text-xs text-slate-500 flex items-center gap-1.5 font-medium">
                    <span>🔒 Créneau en mode lecture seule (appartenant à un autre AESH)</span>
                  </span>
                  <button
                    onClick={() => setSelectedSlotForDetail(null)}
                    className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Fermer
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal d'Ajout / Modification d'un créneau dans le planning */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in overflow-hidden">
          <div className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-slate-200 flex flex-col h-[92vh] max-h-[92vh] overflow-hidden">
            {/* Header fixe en haut */}
            <div className="flex-none p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-white z-10">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {slotFormData.id ? 'Modifier le créneau d’accompagnement' : 'Nouveau créneau d’accompagnement'}
                </h3>
                <p className="text-xs text-slate-500">
                  {slotFormData.id
                    ? 'Modifiez les informations puis cliquez sur Mettre à jour'
                    : 'Configuration des élèves, AESH, professeurs, matières et horaires'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Corps du formulaire défilable avec barre de défilement verticale visible */}
            <div
              className="flex-1 min-h-0 custom-modal-scrollbar p-4 sm:p-6 pr-2 sm:pr-4"
              style={{
                overflowY: 'scroll',
                scrollbarGutter: 'stable',
                scrollbarWidth: 'auto',
                scrollbarColor: '#047857 #e2e8f0',
                maxHeight: 'calc(90vh - 135px)',
              }}
            >
              {/* Indicateur visuel de défilement */}
              <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-100 text-[11px] text-slate-500 font-medium">
                <span>Champs du créneau :</span>
                <span className="text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 font-bold flex items-center gap-1 text-[10px]">
                  <span>↕️ Barre de défilement active</span>
                </span>
              </div>

              <form id="slot-edit-form" onSubmit={handleSlotFormSubmit} className="space-y-4 text-xs">
                {slotFormError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-950 text-xs flex items-center gap-2 shadow-2xs">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span className="font-semibold">{slotFormError}</span>
                  </div>
                )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Élève accompagné *</label>
                  <select
                    required
                    value={slotFormData.studentId || ''}
                    onChange={(e) => {
                      const stId = e.target.value;
                      const st = students.find((s) => s.id === stId);
                      setSlotFormData({
                        ...slotFormData,
                        studentId: stId,
                        establishmentId: st?.establishmentId || slotFormData.establishmentId,
                        aeshId: st?.assignedAeshId || slotFormData.aeshId,
                      });
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-xs"
                  >
                    <option value="">Sélectionner un élève</option>
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.firstName} {s.lastName} ({s.classLevel})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">AESH Assigné(e) *</label>
                  {userSession?.role === 'aesh' && connectedAesh ? (
                    <div className="w-full px-3 py-2 bg-purple-50 border border-purple-200 rounded-xl text-xs font-bold text-purple-900 flex items-center justify-between">
                      <span>{connectedAesh.firstName} {connectedAesh.lastName} (Vous)</span>
                      <span className="text-[10px] bg-purple-200 text-purple-900 px-2 py-0.5 rounded-full font-semibold">
                        Intervention personnelle
                      </span>
                    </div>
                  ) : (
                    <select
                      required
                      value={slotFormData.aeshId || ''}
                      onChange={(e) => setSlotFormData({ ...slotFormData, aeshId: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-xs"
                    >
                      <option value="">Sélectionner un AESH</option>
                      {aeshList.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.firstName} {a.lastName} ({a.contractHours}h)
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Établissement *</label>
                  <select
                    required
                    value={slotFormData.establishmentId || ''}
                    onChange={(e) => setSlotFormData({ ...slotFormData, establishmentId: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-xs"
                  >
                    <option value="">Sélectionner un établissement</option>
                    {establishments.map((est) => (
                      <option key={est.id} value={est.id}>
                        {est.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Jour de la semaine *</label>
                  <select
                    required
                    value={slotFormData.dayOfWeek || 'lundi'}
                    onChange={(e) => setSlotFormData({ ...slotFormData, dayOfWeek: e.target.value as DayOfWeek })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-xs"
                  >
                    {DAYS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Périodicité Semaine: Toutes, Q1, Q2 */}
              <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-slate-800 font-bold text-xs">
                    Périodicité de la semaine *
                  </label>
                  <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                    {calculateSlotHours({
                      startTime: slotFormData.startTime || '08:30',
                      endTime: slotFormData.endTime || '10:30',
                      weekType: slotFormData.weekType || 'Toutes',
                    })}h comptabilisée(s)
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setSlotFormData({ ...slotFormData, weekType: 'Toutes' })}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer text-center ${
                      (slotFormData.weekType || 'Toutes') === 'Toutes'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div>Toutes</div>
                    <div className="text-[10px] opacity-80 font-normal">Hebdo (1h / h)</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSlotFormData({ ...slotFormData, weekType: 'Q1' })}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer text-center ${
                      slotFormData.weekType === 'Q1'
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div>Semaine Q1</div>
                    <div className="text-[10px] opacity-80 font-normal">Quinzaine 1 (0.5h / h)</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSlotFormData({ ...slotFormData, weekType: 'Q2' })}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer text-center ${
                      slotFormData.weekType === 'Q2'
                        ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div>Semaine Q2</div>
                    <div className="text-[10px] opacity-80 font-normal">Quinzaine 2 (0.5h / h)</div>
                  </button>
                </div>
              </div>

              {/* Horaires des cours de l'établissement et sélection des heures */}
              {(() => {
                const currentEst = establishments.find((e) => e.id === slotFormData.establishmentId);
                const currentDay = (slotFormData.dayOfWeek as DayOfWeek) || 'lundi';
                const estHours = getEstablishmentDayHours(currentEst, currentDay);
                const slotCheck = isSlotWithinEstablishmentHours(
                  slotFormData.startTime || '08:30',
                  slotFormData.endTime || '10:30',
                  currentEst,
                  currentDay
                );

                return (
                  <div className="space-y-2">
                    <div className="p-2.5 rounded-xl bg-amber-50/80 border border-amber-200 text-xs flex items-center justify-between gap-2 shadow-2xs">
                      <div className="flex items-center gap-1.5 text-amber-950 font-bold truncate">
                        <Clock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                        <span className="truncate">
                          Horaires ({currentEst?.name || 'Établissement'}) :{' '}
                          <strong>{estHours.isOpen ? `${estHours.openingTime} - ${estHours.closingTime}` : 'Fermé ce jour'}</strong>
                        </span>
                      </div>
                      {estHours.isOpen && (
                        <span className="text-[10px] bg-amber-100 text-amber-900 px-2 py-0.5 rounded-md font-bold shrink-0">
                          Fin des cours à {estHours.closingTime}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-700 font-semibold mb-1">Heure de début *</label>
                        <input
                          type="time"
                          required
                          value={slotFormData.startTime || '08:30'}
                          onChange={(e) => setSlotFormData({ ...slotFormData, startTime: e.target.value })}
                          className={`w-full px-3 py-2 bg-slate-50 border rounded-xl focus:outline-none focus:ring-2 text-xs font-mono font-semibold ${
                            !slotCheck.isValid && slotCheck.reason === 'before_opening'
                              ? 'border-rose-300 focus:ring-rose-500/20 text-rose-900'
                              : 'border-slate-200 focus:ring-emerald-500/20'
                          }`}
                        />
                      </div>
                      <div>
                        <label className="block text-slate-700 font-semibold mb-1">Heure de fin *</label>
                        <input
                          type="time"
                          required
                          value={slotFormData.endTime || '10:30'}
                          onChange={(e) => setSlotFormData({ ...slotFormData, endTime: e.target.value })}
                          className={`w-full px-3 py-2 bg-slate-50 border rounded-xl focus:outline-none focus:ring-2 text-xs font-mono font-semibold ${
                            !slotCheck.isValid && slotCheck.reason === 'after_closing'
                              ? 'border-rose-400 focus:ring-rose-500/20 text-rose-900 font-bold'
                              : 'border-slate-200 focus:ring-emerald-500/20'
                          }`}
                        />
                      </div>
                    </div>

                    {/* Alerte si hors horaires cours */}
                    {!slotCheck.isValid && (
                      <div className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-950 text-xs space-y-1.5 shadow-2xs animate-in fade-in">
                        <div className="font-bold flex items-center gap-1.5 text-rose-800">
                          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                          <span>Créneau hors horaires des cours de l'établissement</span>
                        </div>
                        <p className="text-[11px] text-rose-900 font-medium">
                          {slotCheck.message}
                        </p>
                        {estHours.isOpen && (
                          <div className="pt-1 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setSlotFormData({
                                  ...slotFormData,
                                  startTime: estHours.openingTime,
                                  endTime: estHours.closingTime,
                                });
                              }}
                              className="px-2.5 py-1 rounded-lg bg-rose-700 hover:bg-rose-800 text-white font-bold text-[10px] cursor-pointer transition-colors shadow-2xs"
                            >
                              Ajuster automatiquement ({estHours.openingTime} - {estHours.closingTime})
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Professeur & Cours / Matière */}
              <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-800 font-bold text-xs mb-1">
                      Professeur
                    </label>
                    <select
                      value={slotFormData.teacherId || ''}
                      onChange={(e) => {
                        const selectedId = e.target.value;
                        const teacherObj = teachers.find((t) => t.id === selectedId);
                        setSlotFormData({
                          ...slotFormData,
                          teacherId: selectedId,
                          subject: teacherObj?.subject ? teacherObj.subject : (slotFormData.subject || ''),
                        });
                      }}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-xs"
                    >
                      <option value="">-- Aucun professeur assigné --</option>
                      {teachers
                        .filter((t) => !slotFormData.establishmentId || t.establishmentId === slotFormData.establishmentId)
                        .map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.lastName.toUpperCase()} {t.firstName} {t.subject ? `(${t.subject})` : ''}
                          </option>
                        ))}
                      {teachers
                        .filter((t) => slotFormData.establishmentId && t.establishmentId !== slotFormData.establishmentId)
                        .map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.lastName.toUpperCase()} {t.firstName} {t.subject ? `(${t.subject})` : ''}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-slate-800 font-bold text-xs">
                        Cours / Matière
                      </label>
                      {slotFormData.subject && (
                        <span
                          className="text-[10px] font-bold px-1.5 py-0.5 rounded border"
                          style={{
                            backgroundColor: getSubjectTheme(slotFormData.subject).badgeBg,
                            color: getSubjectTheme(slotFormData.subject).badgeText,
                            borderColor: getSubjectTheme(slotFormData.subject).border,
                          }}
                        >
                          Couleur carte
                        </span>
                      )}
                    </div>
                    <input
                      type="text"
                      value={slotFormData.subject || ''}
                      onChange={(e) => setSlotFormData({ ...slotFormData, subject: e.target.value })}
                      placeholder="Ex: Mathématiques, Français, Histoire..."
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-xs"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="text-[10px] text-slate-400 font-medium">Suggestions :</span>
                  {['Mathématiques', 'Français', 'Histoire-Géo', 'Anglais', 'SVT', 'Physique-Chimie', 'Arts plastiques', 'EPS', 'Technologie', 'Musique', 'Philosophie'].map((subj) => {
                    const theme = getSubjectTheme(subj);
                    const isSelected = (slotFormData.subject || '').toLowerCase() === subj.toLowerCase();
                    return (
                      <button
                        key={subj}
                        type="button"
                        onClick={() => setSlotFormData({ ...slotFormData, subject: subj })}
                        className="text-[10px] px-2 py-0.5 rounded-md border flex items-center gap-1 transition-all cursor-pointer font-medium"
                        style={{
                          backgroundColor: isSelected ? theme.badgeBg : '#ffffff',
                          color: isSelected ? theme.badgeText : '#475569',
                          borderColor: isSelected ? theme.border : '#e2e8f0',
                        }}
                      >
                        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: theme.primary }} />
                        <span>{subj}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Salle de classe</label>
                <input
                  type="text"
                  value={slotFormData.room || ''}
                  onChange={(e) => setSlotFormData({ ...slotFormData, room: e.target.value })}
                  placeholder="Ex: Salle 204, Salle multimédia..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Consignes et observations</label>
                <textarea
                  rows={2}
                  value={slotFormData.notes || ''}
                  onChange={(e) => setSlotFormData({ ...slotFormData, notes: e.target.value })}
                  placeholder="Ex: Prise de notes, adaptation du support..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-xs"
                />
              </div>

              </form>
            </div>

            {/* Footer fixe en bas — Toujours visible à 100% sans défilement */}
            <div className="flex-none px-5 py-3.5 border-t border-slate-100 bg-slate-50/95 flex items-center justify-between z-10">
              <div>
                {slotFormData.id && (
                  <button
                    type="button"
                    onClick={() => {
                      const idToDelete = slotFormData.id;
                      if (idToDelete) {
                        onDeleteAssignment(idToDelete);
                        setIsEditModalOpen(false);
                      }
                    }}
                    className="flex items-center gap-1.5 px-3 py-2 text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer text-xs font-semibold"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Supprimer</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  form="slot-edit-form"
                  disabled={!modalSlotCheck.isValid}
                  className={`flex items-center gap-2 px-5 py-2.5 font-bold rounded-xl transition-all text-xs ${
                    !modalSlotCheck.isValid
                      ? 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none'
                      : 'bg-emerald-700 hover:bg-emerald-800 text-white cursor-pointer shadow-md hover:shadow-lg'
                  }`}
                  title={!modalSlotCheck.isValid ? modalSlotCheck.message : ''}
                >
                  <Check className="w-4 h-4" />
                  <span>{slotFormData.id ? 'Mettre à jour' : 'Créer le créneau'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Target for window.print() — solely visible when printing on paper / PDF */}
      <div id="printable-schedule-area">
        {renderPrintableTableContent(printFormat, includeSignatures)}
      </div>

      {/* Print Preview & Options Modal */}
      {isPrintModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 no-print overflow-hidden">
          <div className="bg-white rounded-3xl max-w-6xl w-full shadow-2xl border border-slate-200 flex flex-col h-[94vh] max-h-[94vh] overflow-hidden">
            {/* Modal Header — Fixed / Sticky */}
            <div className="flex-none p-4 sm:p-5 border-b border-slate-200 bg-white z-10 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-2xl bg-emerald-100 text-emerald-800 shadow-2xs">
                    <Printer className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                      Aperçu avant impression — Planning sous forme de tableau
                    </h3>
                    <p className="text-xs text-slate-500">
                      Imprime exclusivement le tableau sélectionné (sans boutons ni barres de navigation)
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportPrintableHTML}
                    className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl transition-all cursor-pointer"
                    title="Télécharger la fiche imprimable autonome au format HTML"
                  >
                    <Download className="w-4 h-4 text-slate-600" />
                    <span className="hidden sm:inline">Télécharger HTML</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenPrintTab}
                    className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl transition-all cursor-pointer"
                    title="Ouvrir dans un nouvel onglet autonome prêt pour impression ou export PDF"
                  >
                    <ExternalLink className="w-4 h-4 text-slate-600" />
                    <span className="hidden sm:inline">Nouvel onglet</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      handlePrint();
                    }}
                    className="flex items-center gap-2 px-4 sm:px-5 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl shadow-md hover:shadow-lg transition-all cursor-pointer"
                    title="Imprimer directement ou enregistrer en PDF"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Lancer l'impression / PDF</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsPrintModalOpen(false)}
                    className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                    title="Fermer (Échap)"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Direct Filter & Print Options Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  {/* Selecteur d'AESH */}
                  <div className="flex items-center gap-1.5">
                    <label className="text-[11px] font-bold text-slate-700 whitespace-nowrap">
                      AESH :
                    </label>
                    <select
                      value={selectedAesh}
                      onChange={(e) => setSelectedAesh(e.target.value)}
                      className="px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                    >
                      <option value="all">Tous les AESH ({aeshList.length})</option>
                      {aeshList.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.firstName} {a.lastName} ({a.contractHours}h)
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Selecteur d'Établissement */}
                  <div className="flex items-center gap-1.5">
                    <label className="text-[11px] font-bold text-slate-700 whitespace-nowrap">
                      Établissement :
                    </label>
                    <select
                      value={selectedEstablishment}
                      onChange={(e) => setSelectedEstablishment(e.target.value)}
                      className="px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 max-w-[200px] truncate cursor-pointer"
                    >
                      <option value="all">Tous les établissements</option>
                      {establishments.map((est) => (
                        <option key={est.id} value={est.id}>
                          {est.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Selecteur de Semaine */}
                  <div className="flex items-center gap-1.5">
                    <label className="text-[11px] font-bold text-slate-700 whitespace-nowrap">
                      Semaine :
                    </label>
                    <select
                      value={selectedWeekType}
                      onChange={(e) => setSelectedWeekType(e.target.value)}
                      className="px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                    >
                      <option value="all">Toutes semaines</option>
                      <option value="Toutes_only">Hebdo uniquement</option>
                      <option value="Q1">Quinzaine 1 (Q1)</option>
                      <option value="Q2">Quinzaine 2 (Q2)</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Format de tableau */}
                  <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
                    <button
                      type="button"
                      onClick={() => setPrintFormat('grid')}
                      className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                        printFormat === 'grid'
                          ? 'bg-white text-emerald-900 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Grille (Horaires × Jours)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPrintFormat('list')}
                      className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                        printFormat === 'list'
                          ? 'bg-white text-emerald-900 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Tableau Détaillé
                    </button>
                    <button
                      type="button"
                      onClick={() => setPrintFormat('both')}
                      className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                        printFormat === 'both'
                          ? 'bg-white text-emerald-900 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Complet
                    </button>
                  </div>

                  {/* Case à cocher Visas & Signatures */}
                  <label className="flex items-center gap-1.5 text-xs text-slate-700 font-semibold cursor-pointer px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 select-none">
                    <input
                      type="checkbox"
                      checked={includeSignatures}
                      onChange={(e) => setIncludeSignatures(e.target.checked)}
                      className="rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                    <span>Visas & Signatures</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Scrollable Printable Paper Preview with proper min-h-0 */}
            <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-6 bg-slate-100/90">
              <div className="bg-white max-w-5xl mx-auto p-4 sm:p-8 rounded-2xl shadow-lg border border-slate-300 min-w-0">
                {renderPrintableTableContent(printFormat, includeSignatures)}
              </div>
            </div>

            {/* Modal Footer — Fixed */}
            <div className="flex-none p-3.5 sm:p-4 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-500 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
                <span>Seul le tableau sera imprimé, sans menu de navigation ni boutons.</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleOpenPrintTab}
                  className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl transition-all cursor-pointer"
                  title="Ouvrir dans un nouvel onglet"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-slate-600" />
                  <span>Nouvel onglet</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPrintModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Fermer
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handlePrint();
                  }}
                  className="flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl shadow-xs transition-all cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Lancer l'impression / PDF</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de partage avec un collègue */}
      {isShareModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 no-print overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-auto animate-in fade-in zoom-in-95">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 bg-gradient-to-r from-blue-700 to-indigo-800 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-white/10 text-white backdrop-blur-xs">
                  <Share2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold">
                    Partager ce planning avec un collègue
                  </h3>
                  <p className="text-xs text-blue-100">
                    Lien public direct pour smartphone & ordinateur ou export PDF
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsShareModalOpen(false)}
                className="p-1.5 rounded-xl text-blue-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 space-y-5 text-slate-800">
              {/* Explication du problème rencontré */}
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-amber-950">
                  <span>💡 Pourquoi votre collègue n'a pas pu ouvrir le lien ?</span>
                </div>
                <p className="text-amber-800">
                  Lorsqu'on clique sur "Télécharger HTML" ou qu'on ouvre une page locale, le navigateur crée une adresse temporaire de type <code className="bg-amber-100 px-1 py-0.5 rounded font-mono text-[11px]">blob:https://...</code> ou un lien <code className="bg-amber-100 px-1 py-0.5 rounded font-mono text-[11px]">ais-dev-...</code> (qui est réservé à votre session privée d'administration). Ces adresses n'existent pas sur le téléphone ou l'ordinateur de votre collègue.
                </p>
              </div>

              {/* Solution 1 : Le vrai lien Web public direct */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                    <span>Solution 1 : Lien Web public direct (Recommandé)</span>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    Accessible par tous sans connexion
                  </span>
                </div>

                <p className="text-xs text-slate-600">
                  Envoyez ce lien officiel : votre collègue pourra consulter l'emploi du temps directement depuis son smartphone (iPhone / Android) ou son ordinateur sans aucun identifiant.
                </p>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={getPublicShareUrl()}
                    className="flex-1 px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono text-slate-700 select-all focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    className="flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-all shadow-xs shrink-0 cursor-pointer"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-200" />
                        <span>Lien copié !</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copier le lien</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Solution 2 : Enregistrer et envoyer le document en PDF */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                    <span>Solution 2 : Exporter en PDF et l'envoyer en pièce jointe</span>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                    Format officiel A4 Paysage
                  </span>
                </div>

                <p className="text-xs text-slate-600">
                  Vous pouvez également générer un fichier <strong className="text-slate-900">.PDF</strong> et l'envoyer en pièce jointe sur WhatsApp, par e-mail ou sur Pronote :
                </p>

                <ol className="text-xs text-slate-600 list-decimal list-inside space-y-1 pl-1">
                  <li>Cliquez sur le bouton ci-dessous pour ouvrir la fenêtre d'impression.</li>
                  <li>Dans la case <strong className="text-slate-900">Destination</strong>, sélectionnez <strong className="text-slate-900">"Enregistrer au format PDF"</strong>.</li>
                  <li>Enregistrez le document sur votre appareil puis joignez-le à votre message.</li>
                </ol>

                <div className="pt-1 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsShareModalOpen(false);
                      handlePrint();
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Ouvrir l'export PDF (A4 Paysage)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsShareModalOpen(false);
                      handleExportPrintableHTML();
                    }}
                    className="flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 rounded-xl text-xs font-semibold transition-all cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-slate-500" />
                    <span>Télécharger le fichier .HTML</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-100/80 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setIsShareModalOpen(false)}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Téléchargement Emplois du Temps de Toutes les Classes (Excel / PDF) */}
      {isClassesExportModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 no-print overflow-hidden animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-4xl w-full shadow-2xl border border-slate-200 flex flex-col max-h-[92vh] overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-200 bg-teal-950 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-teal-800 text-teal-100 shadow-2xs">
                  <FileSpreadsheet className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black text-white">
                    Emplois du Temps de Toutes les Classes
                  </h3>
                  <p className="text-xs text-teal-300">
                    Fichiers Excel, CSV et PDF servant de référence pour générer les EDT des AESH
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsClassesExportModalOpen(false)}
                className="p-1.5 rounded-xl text-teal-300 hover:text-white hover:bg-teal-900 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 space-y-5 flex-1 overflow-y-auto custom-modal-scrollbar text-xs">
              {/* Note informative */}
              <div className="p-4 rounded-2xl bg-teal-50/80 border border-teal-200 text-teal-950 space-y-1.5 shadow-2xs">
                <div className="font-bold text-sm flex items-center gap-2 text-teal-900">
                  <Sparkles className="w-4 h-4 text-teal-700" />
                  <span>Base de génération et d'attribution des plannings AESH</span>
                </div>
                <p className="text-xs text-teal-800 leading-relaxed">
                  Ce module compile l'ensemble des cours et créneaux par classe d'élèves accompagnés (horaires, matières, enseignants, salles et AESH affectées).
                  Téléchargez ces documents pour communiquer les emplois du temps aux équipes éducatives, préparer les attributions d'AESH ou archiver les plannings du PIAL.
                </p>
              </div>

              {/* Statistics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-center">
                  <div className="text-xl font-black text-teal-800">{uniqueClassNames.length}</div>
                  <div className="text-[11px] font-semibold text-slate-500">Classes identifiées</div>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-center">
                  <div className="text-xl font-black text-emerald-800">{assignments.length}</div>
                  <div className="text-[11px] font-semibold text-slate-500">Créneaux de cours</div>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-center">
                  <div className="text-xl font-black text-blue-800">{students.length}</div>
                  <div className="text-[11px] font-semibold text-slate-500">Élèves accompagnés</div>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-center">
                  <div className="text-xl font-black text-purple-800">{aeshList.length}</div>
                  <div className="text-[11px] font-semibold text-slate-500">Accompagnants AESH</div>
                </div>
              </div>

              {/* 4 Action Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* 1. Excel (.xls) */}
                <div className="p-4 rounded-2xl bg-white border-2 border-emerald-300 hover:border-emerald-500 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                        <FileSpreadsheet className="w-5 h-5 text-emerald-700" />
                        <span>Fichier Excel (.xls)</span>
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                        Recommandé
                      </span>
                    </div>
                    <p className="text-slate-600 text-[11.5px] leading-relaxed">
                      Tableur complet avec toutes les classes, horaires, matières, enseignants, salles et élèves avec AESH assigné(e).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      downloadAllClassesScheduleExcel(assignments, students, teachers, establishments, aeshList, 'xls');
                    }}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl transition-all shadow-xs cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Télécharger l'Excel (.xls)</span>
                  </button>
                </div>

                {/* 2. PDF / Print Document */}
                <div className="p-4 rounded-2xl bg-white border-2 border-teal-300 hover:border-teal-500 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                        <Printer className="w-5 h-5 text-teal-700" />
                        <span>Document PDF / Impression</span>
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 border border-teal-200">
                        Format A4 Paysage
                      </span>
                    </div>
                    <p className="text-slate-600 text-[11.5px] leading-relaxed">
                      Recueil officiel imprimable de toutes les classes avec grilles hebdomadaires et en-tête académique.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      openAllClassesSchedulePDF(assignments, students, teachers, establishments, aeshList, userSession?.pialName || 'PIAL Coordinateur');
                    }}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-teal-800 hover:bg-teal-900 text-white font-bold rounded-xl transition-all shadow-xs cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Imprimer / Enregistrer en PDF</span>
                  </button>
                </div>

                {/* 3. CSV File */}
                <div className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-slate-400 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                        <Download className="w-5 h-5 text-slate-700" />
                        <span>Fichier CSV Universel</span>
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                        UTF-8 BOM (;)
                      </span>
                    </div>
                    <p className="text-slate-600 text-[11.5px] leading-relaxed">
                      Fichier texte universel pour intégration dans d'autres bases de données scolaires ou logiciels de vie scolaire.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      downloadAllClassesScheduleExcel(assignments, students, teachers, establishments, aeshList, 'csv');
                    }}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-xl transition-all shadow-xs cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Télécharger le CSV (.csv)</span>
                  </button>
                </div>

                {/* 4. Import Template */}
                <div className="p-4 rounded-2xl bg-white border border-amber-200 hover:border-amber-400 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                        <FileText className="w-5 h-5 text-amber-700" />
                        <span>Modèle d'import EDT Classes</span>
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                        Prêt à remplir
                      </span>
                    </div>
                    <p className="text-slate-600 text-[11.5px] leading-relaxed">
                      Téléchargez le modèle vierge avec exemples de cours pour que les établissements vous transmettent les horaires.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      downloadClassScheduleTemplate('xls');
                    }}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl transition-all shadow-xs cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Télécharger le Modèle Vierge</span>
                  </button>
                </div>

                {/* 5. Modèle Nouveaux Élèves */}
                <div className="p-4 rounded-2xl bg-white border border-emerald-200 hover:border-emerald-400 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                        <UserCheck className="w-5 h-5 text-emerald-700" />
                        <span>Modèle Nouveaux Élèves</span>
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                        Excel (.xls)
                      </span>
                    </div>
                    <p className="text-slate-600 text-[11.5px] leading-relaxed">
                      Fiche type pour inscrire de nouveaux élèves avec notifications MDPH, niveau de classe et besoins d'accompagnement.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadNewStudentsTemplate('xls')}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition-all shadow-xs cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Télécharger Modèle Nouveaux Élèves</span>
                  </button>
                </div>

                {/* 6. Modèle Nouveaux Professeurs */}
                <div className="p-4 rounded-2xl bg-white border border-purple-200 hover:border-purple-400 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                        <GraduationCap className="w-5 h-5 text-purple-700" />
                        <span>Modèle Nouveaux Professeurs</span>
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 border border-purple-200">
                        Excel (.xls)
                      </span>
                    </div>
                    <p className="text-slate-600 text-[11.5px] leading-relaxed">
                      Fiche type pour déclarer de nouveaux enseignants, leurs matières, classes attribuées et coordonnées académiques.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadNewTeachersTemplate('xls')}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-purple-700 hover:bg-purple-800 text-white font-bold rounded-xl transition-all shadow-xs cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Télécharger Modèle Nouveaux Profs</span>
                  </button>
                </div>
              </div>

              {/* Detected classes pill preview */}
              {uniqueClassNames.length > 0 && (
                <div className="pt-2 border-t border-slate-100">
                  <span className="text-[11px] font-bold text-slate-600 block mb-2">
                    Classes concernées ({uniqueClassNames.length}) :
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {uniqueClassNames.map((cls) => (
                      <span
                        key={cls}
                        className="px-2.5 py-1 rounded-xl bg-slate-100 text-slate-800 font-bold text-[11px] border border-slate-200"
                      >
                        {cls}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-100/80 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setIsClassesExportModalOpen(false)}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
