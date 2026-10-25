import React, { useState, useMemo } from 'react';
import {
  AlertTriangle,
  Plus,
  Search,
  Users2,
  GraduationCap,
  Calendar,
  CheckCircle2,
  Clock,
  UserCheck,
  Edit2,
  Trash2,
  Sparkles,
  ArrowRight,
  Shuffle,
  BookOpen,
  Building2,
  Check,
  X,
  ChevronDown,
  ChevronUp,
  Briefcase,
  CalendarCheck,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import {
  Absence,
  AbsenceStatus,
  PersonType,
  Aesh,
  Student,
  Teacher,
  Assignment,
  Establishment,
  AbsenceReallocation,
  DayOfWeek,
} from '../types';
import { getEstablishmentDayHours, isSlotWithinEstablishmentHours } from '../utils/establishmentHours';

interface AbsencesViewProps {
  absences: Absence[];
  aeshList: Aesh[];
  students: Student[];
  teachers: Teacher[];
  assignments: Assignment[];
  establishments: Establishment[];
  onSaveAbsence: (absence: Absence) => void;
  onDeleteAbsence: (id: string) => void;
  searchQuery: string;
  userSession?: import('../data/academies').UserSessionProfile | null;
}

const DAYS_ORDER: Record<DayOfWeek, number> = {
  lundi: 1,
  mardi: 2,
  mercredi: 3,
  jeudi: 4,
  vendredi: 5,
  samedi: 6,
};

const DAY_LABELS: Record<DayOfWeek, string> = {
  lundi: 'Lundi',
  mardi: 'Mardi',
  mercredi: 'Mercredi',
  jeudi: 'Jeudi',
  vendredi: 'Vendredi',
  samedi: 'Samedi',
};

const DAY_LABELS_SHORT: Record<DayOfWeek, string> = {
  lundi: 'Lun',
  mardi: 'Mar',
  mercredi: 'Mer',
  jeudi: 'Jeu',
  vendredi: 'Ven',
  samedi: 'Sam',
};

export interface DateOccurrence {
  dateStr: string;        // "2026-10-05"
  formattedDate: string;  // "Lundi 5 oct."
  dayOfWeek: DayOfWeek;   // "lundi"
}

// Compute all school days occurring between two dates [startDateStr, endDateStr]
export function getCalendarOccurrences(startDateStr?: string, endDateStr?: string): DateOccurrence[] {
  if (!startDateStr || !endDateStr) return [];
  const [sY, sM, sD] = startDateStr.split('-').map(Number);
  const [eY, eM, eD] = endDateStr.split('-').map(Number);
  if (!sY || !sM || !sD || !eY || !eM || !eD) return [];

  const start = new Date(sY, sM - 1, sD, 12, 0, 0);
  const end = new Date(eY, eM - 1, eD, 12, 0, 0);
  if (start > end) return [];

  const dayMap: Record<number, DayOfWeek | null> = {
    1: 'lundi',
    2: 'mardi',
    3: 'mercredi',
    4: 'jeudi',
    5: 'vendredi',
    6: 'samedi',
    0: null, // dimanche (pas de classe ordinaire)
  };

  const results: DateOccurrence[] = [];
  const curr = new Date(start);
  let limit = 0;
  while (curr <= end && limit < 90) {
    const dNum = curr.getDay();
    const dayOfWeek = dayMap[dNum];
    if (dayOfWeek) {
      const y = curr.getFullYear();
      const m = String(curr.getMonth() + 1).padStart(2, '0');
      const d = String(curr.getDate()).padStart(2, '0');
      const dateStr = `${y}-${m}-${d}`;
      const fDate = curr.toLocaleDateString('fr-FR', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
      });
      results.push({
        dateStr,
        formattedDate: fDate.charAt(0).toUpperCase() + fDate.slice(1),
        dayOfWeek,
      });
    }
    curr.setDate(curr.getDate() + 1);
    limit++;
  }
  return results;
}

export interface ImpactedSlotInstance {
  instanceKey: string;      // `${dateStr}_${assignment.id}`
  dateStr: string;          // "2026-10-05"
  formattedDate: string;    // "Lundi 5 oct."
  dayOfWeek: DayOfWeek;
  assignment: Assignment;
}

export interface ImpactedAeshSlotInstance {
  instanceKey: string;
  dateStr: string;
  formattedDate: string;
  dayOfWeek: DayOfWeek;
  assignment: Assignment;
  student?: Student;
  establishment?: Establishment;
  durationHours: number;
}

// Find slots impacted when an AESH is absent during the specified date range
export function getImpactedSlotsForAeshPeriod(
  aeshId: string,
  startDateStr?: string,
  endDateStr?: string,
  assignments: Assignment[] = [],
  students: Student[] = [],
  establishments: Establishment[] = []
): ImpactedAeshSlotInstance[] {
  if (!aeshId || !startDateStr || !endDateStr) return [];
  const occurrences = getCalendarOccurrences(startDateStr, endDateStr);
  const aeshAssignments = assignments.filter((a) => a.aeshId === aeshId && a.active);

  const instances: ImpactedAeshSlotInstance[] = [];

  occurrences.forEach((occ) => {
    const matching = aeshAssignments.filter((a) => a.dayOfWeek === occ.dayOfWeek);
    matching.sort((a, b) => a.startTime.localeCompare(b.startTime));

    matching.forEach((asg) => {
      const [sh, sm] = asg.startTime.split(':').map(Number);
      const [eh, em] = asg.endTime.split(':').map(Number);
      const durationHours = (eh * 60 + em - (sh * 60 + sm)) / 60;
      instances.push({
        instanceKey: `${occ.dateStr}_${asg.id}`,
        dateStr: occ.dateStr,
        formattedDate: occ.formattedDate,
        dayOfWeek: occ.dayOfWeek,
        assignment: asg,
        student: students.find((s) => s.id === asg.studentId),
        establishment: establishments.find((e) => e.id === asg.establishmentId),
        durationHours: Math.max(0, durationHours),
      });
    });
  });

  return instances;
}

export const AbsencesView: React.FC<AbsencesViewProps> = ({
  absences,
  aeshList,
  students,
  teachers,
  assignments,
  establishments,
  onSaveAbsence,
  onDeleteAbsence,
  searchQuery,
  userSession,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAbsence, setEditingAbsence] = useState<Absence | null>(null);

  // Detect connected AESH for role permissions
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

  // Permission check: an AESH can only edit or delete her own declared absences
  const canManageAbsence = (abs: Absence): boolean => {
    if (userSession?.role !== 'aesh') return true;
    if (!connectedAesh) return false;
    return abs.personType === 'aesh' && abs.personId === connectedAesh.id;
  };
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [expandedAbsenceIds, setExpandedAbsenceIds] = useState<Record<string, boolean>>({});

  // Availability Search Drawer / Modal state for AESH replacements
  const [availabilitySearchAbsence, setAvailabilitySearchAbsence] = useState<Absence | null>(null);
  const [isAvailModalMaximized, setIsAvailModalMaximized] = useState<boolean>(false);
  const [availFilterStatus, setAvailFilterStatus] = useState<'all' | 'has_dispo' | 'available' | 'freed_by_absence' | 'present_days' | 'same_establishment' | 'has_hours'>('has_dispo');
  const [availPresenceMode, setAvailPresenceMode] = useState<'schedule_only' | 'service_window' | 'all_days'>('schedule_only');
  const [availSearchQuery, setAvailSearchQuery] = useState<string>('');
  const [availShowOnlyFreeSlots, setAvailShowOnlyFreeSlots] = useState<boolean>(true);

  // Quick Reallocation Drawer / Modal state
  const [quickReallocTarget, setQuickReallocTarget] = useState<{
    absence: Absence;
    slot: {
      assignmentId: string;
      instanceKey: string;
      dateStr: string;
      formattedDate: string;
      aeshId: string;
      aeshName: string;
      originalStudentId?: string;
      originalStudentName?: string;
      dayOfWeek: DayOfWeek;
      startTime: string;
      endTime: string;
      subject?: string;
      room?: string;
    };
  } | null>(null);

  // Form State
  const [formData, setFormData] = useState<Partial<Absence>>({
    personType: 'teacher',
    personId: teachers[0]?.id || '',
    personName: teachers[0] ? `${teachers[0].firstName} ${teachers[0].lastName}` : '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    reason: '',
    status: 'declaree',
    replacementAeshId: '',
    reallocations: [],
    notes: '',
  });

  // Toggle card expansion
  const toggleExpand = (id: string) => {
    setExpandedAbsenceIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Compute student accompaniment stats for smart reallocation
  const studentAccompanimentStats = useMemo(() => {
    const stats: Record<string, { totalHours: number; deficit: number }> = {};
    students.forEach((stu) => {
      const stuAssignments = assignments.filter((a) => a.studentId === stu.id && a.active);
      let totalH = 0;
      stuAssignments.forEach((a) => {
        const [sh, sm] = a.startTime.split(':').map(Number);
        const [eh, em] = a.endTime.split(':').map(Number);
        const dur = (eh * 60 + em - (sh * 60 + sm)) / 60;
        const coef = a.weekType === 'Q1' || a.weekType === 'Q2' ? 0.5 : 1;
        totalH += dur * coef;
      });
      const deficit = Math.max(0, stu.mdphHours - totalH);
      stats[stu.id] = { totalHours: totalH, deficit };
    });
    return stats;
  }, [students, assignments]);

  // Find candidate students for a freed slot on a specific day/hour
  const getCandidateStudentsForSlot = (
    day: DayOfWeek,
    startTime: string,
    endTime: string,
    currentStudentId?: string
  ) => {
    return students
      .filter((s) => s.id !== currentStudentId && s.active)
      .map((s) => {
        const isBusy = assignments.some(
          (a) =>
            a.studentId === s.id &&
            a.active &&
            a.dayOfWeek === day &&
            a.startTime === startTime
        );
        const stats = studentAccompanimentStats[s.id] || { totalHours: 0, deficit: 0 };
        return {
          student: s,
          isBusy,
          stats,
        };
      })
      .filter((item) => !item.isBusy) // Only free students during that hour
      .sort((a, b) => b.stats.deficit - a.stats.deficit); // Prioritize highest MDPH deficit
  };

  // Find slots impacted when a teacher is absent ONLY during the specified calendar date range
  const getImpactedSlotsForTeacherPeriod = (
    teacherId: string,
    startDateStr?: string,
    endDateStr?: string
  ): ImpactedSlotInstance[] => {
    if (!teacherId || !startDateStr || !endDateStr) return [];
    const occurrences = getCalendarOccurrences(startDateStr, endDateStr);
    const teacherAssignments = assignments.filter((a) => a.teacherId === teacherId && a.active);

    const instances: ImpactedSlotInstance[] = [];

    occurrences.forEach((occ) => {
      // Find all assignments of this teacher on occ.dayOfWeek
      const matching = teacherAssignments.filter((a) => a.dayOfWeek === occ.dayOfWeek);
      matching.sort((a, b) => a.startTime.localeCompare(b.startTime));

      matching.forEach((asg) => {
        instances.push({
          instanceKey: `${occ.dateStr}_${asg.id}`,
          dateStr: occ.dateStr,
          formattedDate: occ.formattedDate,
          dayOfWeek: occ.dayOfWeek,
          assignment: asg,
        });
      });
    });

    return instances;
  };

  // Find slots impacted when a student is absent ONLY during the specified calendar date range (AESH is freed!)
  const getImpactedSlotsForStudentPeriod = (
    studentId: string,
    startDateStr?: string,
    endDateStr?: string
  ): ImpactedSlotInstance[] => {
    if (!studentId || !startDateStr || !endDateStr) return [];
    const occurrences = getCalendarOccurrences(startDateStr, endDateStr);
    const studentAssignments = assignments.filter((a) => a.studentId === studentId && a.active);

    const instances: ImpactedSlotInstance[] = [];

    occurrences.forEach((occ) => {
      const matching = studentAssignments.filter((a) => a.dayOfWeek === occ.dayOfWeek);
      matching.sort((a, b) => a.startTime.localeCompare(b.startTime));

      matching.forEach((asg) => {
        instances.push({
          instanceKey: `${occ.dateStr}_${asg.id}`,
          dateStr: occ.dateStr,
          formattedDate: occ.formattedDate,
          dayOfWeek: occ.dayOfWeek,
          assignment: asg,
        });
      });
    });

    return instances;
  };

  const handleOpenAdd = (defaultType: PersonType = 'teacher') => {
    setEditingAbsence(null);
    let firstPersonId = '';
    let firstPersonName = '';

    if (userSession?.role === 'aesh' && connectedAesh) {
      defaultType = 'aesh';
      firstPersonId = connectedAesh.id;
      firstPersonName = `${connectedAesh.firstName} ${connectedAesh.lastName}`;
    } else if (defaultType === 'teacher') {
      const t = teachers[0];
      firstPersonId = t?.id || '';
      firstPersonName = t ? `${t.firstName} ${t.lastName}` : '';
    } else if (defaultType === 'aesh') {
      const a = aeshList[0];
      firstPersonId = a?.id || '';
      firstPersonName = a ? `${a.firstName} ${a.lastName}` : '';
    } else {
      const s = students[0];
      firstPersonId = s?.id || '';
      firstPersonName = s ? `${s.firstName} ${s.lastName}` : '';
    }

    setFormData({
      personType: defaultType,
      personId: firstPersonId,
      personName: firstPersonName,
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
      reason: '',
      status: 'declaree',
      replacementAeshId: '',
      reallocations: [],
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (abs: Absence) => {
    setEditingAbsence(abs);
    setFormData({
      ...abs,
      reallocations: abs.reallocations || [],
    });
    setIsModalOpen(true);
  };

  const handlePersonTypeChange = (type: PersonType) => {
    let pId = '';
    let pName = '';

    if (type === 'teacher') {
      const t = teachers[0];
      pId = t?.id || '';
      pName = t ? `${t.firstName} ${t.lastName}` : '';
    } else if (type === 'aesh') {
      const a = aeshList[0];
      pId = a?.id || '';
      pName = a ? `${a.firstName} ${a.lastName}` : '';
    } else {
      const s = students[0];
      pId = s?.id || '';
      pName = s ? `${s.firstName} ${s.lastName}` : '';
    }

    setFormData({
      ...formData,
      personType: type,
      personId: pId,
      personName: pName,
      reallocations: [],
    });
  };

  const handlePersonSelect = (id: string) => {
    if (formData.personType === 'teacher') {
      const t = teachers.find((tea) => tea.id === id);
      setFormData({
        ...formData,
        personId: id,
        personName: t ? `${t.firstName} ${t.lastName}` : '',
        reallocations: [],
      });
    } else if (formData.personType === 'aesh') {
      const a = aeshList.find((ae) => ae.id === id);
      setFormData({
        ...formData,
        personId: id,
        personName: a ? `${a.firstName} ${a.lastName}` : '',
      });
    } else {
      const s = students.find((st) => st.id === id);
      setFormData({
        ...formData,
        personId: id,
        personName: s ? `${s.firstName} ${s.lastName}` : '',
      });
    }
  };

  const handleReallocateInForm = (
    instanceKey: string,
    assignmentId: string,
    targetStudentId: string,
    instance: ImpactedSlotInstance
  ) => {
    const aesh = aeshList.find((a) => a.id === instance.assignment.aeshId);
    const origStu = students.find((s) => s.id === instance.assignment.studentId);
    const targetStu = students.find((s) => s.id === targetStudentId);

    // Remove any previous reallocation for this specific instanceKey
    const updated = (formData.reallocations || []).filter(
      (r) => (r.instanceKey || r.assignmentId) !== instanceKey
    );

    if (targetStudentId && targetStu) {
      updated.push({
        assignmentId,
        instanceKey,
        dateStr: instance.dateStr,
        formattedDate: instance.formattedDate,
        aeshId: instance.assignment.aeshId,
        aeshName: aesh ? `${aesh.firstName} ${aesh.lastName}` : 'AESH',
        originalStudentId: instance.assignment.studentId,
        originalStudentName: origStu ? `${origStu.firstName} ${origStu.lastName}` : '',
        targetStudentId,
        targetStudentName: `${targetStu.firstName} ${targetStu.lastName}`,
        targetClass: targetStu.classLevel,
        targetRoom: instance.assignment.room,
        dayOfWeek: instance.dayOfWeek,
        startTime: instance.assignment.startTime,
        endTime: instance.assignment.endTime,
        subject: instance.assignment.subject,
        notes: `Réaffectation le ${instance.formattedDate} pendant absence prof ${formData.personName}`,
      });
    }

    setFormData({
      ...formData,
      reallocations: updated,
      status: updated.length > 0 ? 'reaffectee' : formData.status,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.personId || !formData.personName || !formData.reason?.trim()) return;

    onSaveAbsence({
      id: editingAbsence ? editingAbsence.id : `abs_${Date.now()}`,
      personType: (formData.personType as PersonType) || 'teacher',
      personId: formData.personId,
      personName: formData.personName,
      startDate: formData.startDate || new Date().toISOString().split('T')[0],
      endDate: formData.endDate || new Date().toISOString().split('T')[0],
      reason: formData.reason.trim(),
      status: (formData.status as AbsenceStatus) || (formData.reallocations?.length ? 'reaffectee' : 'declaree'),
      replacementAeshId: formData.replacementAeshId || '',
      reallocations: formData.reallocations || [],
      notes: formData.notes || '',
    });

    setIsModalOpen(false);
  };

  // Quick Direct Reallocation from Card Action
  const handleQuickReallocateSave = (targetStudentId: string) => {
    if (!quickReallocTarget) return;
    const { absence, slot } = quickReallocTarget;
    const targetStu = students.find((s) => s.id === targetStudentId);
    if (!targetStu) return;

    const currentReallocs = absence.reallocations || [];
    const updatedReallocs = currentReallocs.filter(
      (r) => (r.instanceKey || r.assignmentId) !== slot.instanceKey
    );

    updatedReallocs.push({
      assignmentId: slot.assignmentId,
      instanceKey: slot.instanceKey,
      dateStr: slot.dateStr,
      formattedDate: slot.formattedDate,
      aeshId: slot.aeshId,
      aeshName: slot.aeshName,
      originalStudentId: slot.originalStudentId,
      originalStudentName: slot.originalStudentName,
      targetStudentId,
      targetStudentName: `${targetStu.firstName} ${targetStu.lastName}`,
      targetClass: targetStu.classLevel,
      targetRoom: slot.room,
      dayOfWeek: slot.dayOfWeek,
      startTime: slot.startTime,
      endTime: slot.endTime,
      subject: slot.subject,
      notes: `Réaffecté(e) le ${slot.formattedDate} sur ${targetStu.firstName} ${targetStu.lastName}`,
    });

    onSaveAbsence({
      ...absence,
      reallocations: updatedReallocs,
      status: 'reaffectee',
      updatedAt: new Date().toISOString(),
    });

    setQuickReallocTarget(null);
  };

  const getStatusBadge = (status: AbsenceStatus) => {
    switch (status) {
      case 'declaree':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'justifiee':
        return 'bg-blue-50 text-blue-800 border-blue-200';
      case 'remplacee':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'rabattue':
      case 'reaffectee':
        return 'bg-purple-50 text-purple-800 border-purple-200';
      default:
        return 'bg-slate-50 text-slate-800 border-slate-200';
    }
  };

  const getStatusLabel = (status: AbsenceStatus) => {
    switch (status) {
      case 'declaree':
        return 'Déclarée (À traiter)';
      case 'justifiee':
        return 'Justifiée';
      case 'remplacee':
        return 'AESH Remplacée';
      case 'rabattue':
      case 'reaffectee':
        return 'AESH Réaffectée';
      default:
        return status;
    }
  };

  // Filtered absences
  const filtered = absences.filter((a) => {
    if (filterStatus !== 'all') {
      if (filterStatus === 'reaffectee') {
        if (a.status !== 'reaffectee' && a.status !== 'rabattue') return false;
      } else if (a.status !== filterStatus) {
        return false;
      }
    }
    if (filterType !== 'all') {
      if (filterType === 'freed_aesh') {
        if (a.personType !== 'teacher' && a.personType !== 'student') return false;
      } else if (a.personType !== filterType) {
        return false;
      }
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        a.personName.toLowerCase().includes(q) ||
        a.reason.toLowerCase().includes(q) ||
        a.notes?.toLowerCase().includes(q) ||
        a.reallocations?.some((r) => r.targetStudentName.toLowerCase().includes(q) || r.aeshName.toLowerCase().includes(q))
      );
    }
    return true;
  });

  // Impacted slot instances for current modal (dynamically computed from selected dates for teacher or student)
  const formImpactedInstances = useMemo(() => {
    if (!formData.personId || !formData.startDate || !formData.endDate) return [];
    if (formData.personType === 'teacher') {
      return getImpactedSlotsForTeacherPeriod(formData.personId, formData.startDate, formData.endDate);
    }
    if (formData.personType === 'student') {
      return getImpactedSlotsForStudentPeriod(formData.personId, formData.startDate, formData.endDate);
    }
    return [];
  }, [formData.personType, formData.personId, formData.startDate, formData.endDate, assignments]);

  // Overall statistics for Continuity Banner (calculating exact freed slots for teachers and students)
  const statsSummary = useMemo(() => {
    const teacherAbsences = absences.filter((a) => a.personType === 'teacher');
    const studentAbsences = absences.filter((a) => a.personType === 'student');
    let totalFreedSlots = 0;
    let totalReallocatedSlots = 0;

    teacherAbsences.forEach((a) => {
      const instances = getImpactedSlotsForTeacherPeriod(a.personId, a.startDate, a.endDate);
      totalFreedSlots += instances.length;
      totalReallocatedSlots += (a.reallocations || []).length;
    });

    studentAbsences.forEach((a) => {
      const instances = getImpactedSlotsForStudentPeriod(a.personId, a.startDate, a.endDate);
      totalFreedSlots += instances.length;
      totalReallocatedSlots += (a.reallocations || []).length;
    });

    return {
      teacherAbsencesCount: teacherAbsences.length,
      studentAbsencesCount: studentAbsences.length,
      totalFreedSlots,
      totalReallocatedSlots,
      pendingSlots: Math.max(0, totalFreedSlots - totalReallocatedSlots),
    };
  }, [absences, assignments]);

  // Availability candidate analysis for availabilitySearchAbsence
  const availabilityData = useMemo(() => {
    if (!availabilitySearchAbsence || availabilitySearchAbsence.personType !== 'aesh') {
      return {
        targetAesh: null,
        impactedSlots: [],
        impactedDays: [],
        totalHoursToReplace: 0,
        candidates: [],
      };
    }

    const targetAesh = aeshList.find((a) => a.id === availabilitySearchAbsence.personId) || null;
    const impactedSlots = getImpactedSlotsForAeshPeriod(
      availabilitySearchAbsence.personId,
      availabilitySearchAbsence.startDate,
      availabilitySearchAbsence.endDate,
      assignments,
      students,
      establishments
    );

    const totalHoursToReplace = impactedSlots.reduce((acc, s) => acc + s.durationHours, 0);

    const impactedEstIds = Array.from(
      new Set(impactedSlots.map((s) => s.assignment.establishmentId).filter(Boolean))
    );

    const impactedDays = Array.from(new Set(impactedSlots.map((s) => s.dayOfWeek)));

    const candidates = aeshList
      .filter((cand) => cand.id !== availabilitySearchAbsence.personId)
      .map((cand) => {
        // Calculate candidate's current weekly scheduled hours
        const candAssignments = assignments.filter((a) => a.aeshId === cand.id && a.active);
        let candWeeklyHours = 0;
        candAssignments.forEach((a) => {
          const [sh, sm] = a.startTime.split(':').map(Number);
          const [eh, em] = a.endTime.split(':').map(Number);
          const dur = (eh * 60 + em - (sh * 60 + sm)) / 60;
          const coef = a.weekType === 'Q1' || a.weekType === 'Q2' ? 0.5 : 1;
          candWeeklyHours += dur * coef;
        });
        const remainingHours = Math.max(0, cand.contractHours - candWeeklyHours);

        // Days when this candidate AESH actually works in their schedule
        const candWorkingDays = Array.from(new Set(candAssignments.map((a) => a.dayOfWeek)));
        const worksOnAllImpactedDays = impactedDays.length > 0 && impactedDays.every((d) => candWorkingDays.includes(d));
        const worksOnSomeImpactedDays = impactedDays.some((d) => candWorkingDays.includes(d));

        // Check if candidate is absent on these dates
        const isCandAbsent = absences.some(
          (otherAbs) =>
            otherAbs.personType === 'aesh' &&
            otherAbs.personId === cand.id &&
            otherAbs.status !== 'remplacee' &&
            otherAbs.startDate <= availabilitySearchAbsence.endDate &&
            otherAbs.endDate >= availabilitySearchAbsence.startDate
        );

        // Check slot compatibility taking schedule, presence and establishment operating hours into account
        const slotResults = impactedSlots.map((slot) => {
          const candDayAssignments = candAssignments.filter((a) => a.dayOfWeek === slot.dayOfWeek);
          const isPresentOnDay = candDayAssignments.length > 0;

          // Check establishment course operating hours (strict rule: if school ends at 16h30, no AESH is free after 16h30)
          const slotEst = establishments.find((e) => e.id === slot.assignment.establishmentId);
          const estHours = getEstablishmentDayHours(slotEst, slot.dayOfWeek);
          const estCheck = isSlotWithinEstablishmentHours(
            slot.assignment.startTime,
            slot.assignment.endTime,
            slotEst,
            slot.dayOfWeek
          );

          let dayStart = '';
          let dayEnd = '';
          if (isPresentOnDay) {
            dayStart = candDayAssignments.reduce((min, a) => (a.startTime < min ? a.startTime : min), '99:99');
            dayEnd = candDayAssignments.reduce((max, a) => (a.endTime > max ? a.endTime : max), '00:00');
          }

          const isWithinServiceWindow = isPresentOnDay && (slot.assignment.startTime >= dayStart && slot.assignment.endTime <= dayEnd);

          const overlappingConflicts = candAssignments.filter((a) => {
            if (a.dayOfWeek !== slot.dayOfWeek) return false;
            return a.startTime < slot.assignment.endTime && a.endTime > slot.assignment.startTime;
          });

          const conflict = overlappingConflicts[0] || null;
          const conflictStudent = conflict ? students.find((s) => s.id === conflict.studentId) : null;
          const conflictTeacher = conflict?.teacherId ? teachers.find((t) => t.id === conflict.teacherId) : null;

          // Check if candidate AESH is freed by an absence of student or teacher on this slot's date:
          // Rule: "Un aesh est libre quand un prof est absent ou quand un des élèves qu'il accompagne est absent"
          let isFreedByAbsence = false;
          let freedType: 'student' | 'teacher' | 'both' | null = null;
          let freedPersonName = '';

          if (overlappingConflicts.length > 0) {
            // Check each overlapping assignment: if ANY accompanied student or teacher is absent, the AESH is freed!
            for (const asg of overlappingConflicts) {
              const asgStudent = students.find((s) => s.id === asg.studentId);
              const asgTeacher = asg.teacherId ? teachers.find((t) => t.id === asg.teacherId) : null;

              // 1. Is the student of this assignment absent on slot.dateStr?
              const studentAbs = absences.find(
                (a) =>
                  a.personType === 'student' &&
                  (a.personId === asg.studentId ||
                    (asgStudent &&
                      a.personName.trim().toLowerCase() ===
                        `${asgStudent.firstName} ${asgStudent.lastName}`.trim().toLowerCase())) &&
                  a.startDate <= slot.dateStr &&
                  a.endDate >= slot.dateStr
              );

              // 2. Is the teacher of this assignment absent on slot.dateStr?
              const teacherAbs = absences.find(
                (a) =>
                  a.personType === 'teacher' &&
                  ((asg.teacherId && a.personId === asg.teacherId) ||
                    (asgTeacher &&
                      a.personName.trim().toLowerCase() ===
                        `${asgTeacher.firstName} ${asgTeacher.lastName}`.trim().toLowerCase()) ||
                    (!asg.teacherId &&
                      asg.subject &&
                      teachers.some(
                        (tea) =>
                          tea.id === a.personId &&
                          tea.establishmentId === asg.establishmentId &&
                          tea.subject?.toLowerCase() === asg.subject?.toLowerCase()
                      ))) &&
                  a.startDate <= slot.dateStr &&
                  a.endDate >= slot.dateStr
              );

              if (studentAbs || teacherAbs) {
                // Check if this slot instance has already been reallocated to another student on this date
                const reallocation = absences
                  .flatMap((a) => a.reallocations || [])
                  .find(
                    (r) =>
                      r.assignmentId === asg.id &&
                      (r.dateStr === slot.dateStr || r.instanceKey === `${slot.dateStr}_${asg.id}`)
                  );

                if (!reallocation) {
                  isFreedByAbsence = true;
                  if (studentAbs && teacherAbs) {
                    freedType = 'both';
                    const stuName = asgStudent ? `${asgStudent.firstName} ${asgStudent.lastName}` : studentAbs.personName;
                    const teaName = asgTeacher ? `${asgTeacher.firstName} ${asgTeacher.lastName}` : teacherAbs.personName;
                    freedPersonName = `${stuName} (Élève) & ${teaName} (Prof)`;
                  } else if (studentAbs) {
                    freedType = 'student';
                    freedPersonName = asgStudent ? `${asgStudent.firstName} ${asgStudent.lastName}` : studentAbs.personName;
                  } else if (teacherAbs) {
                    freedType = 'teacher';
                    freedPersonName = asgTeacher ? `${asgTeacher.firstName} ${asgTeacher.lastName}` : teacherAbs.personName;
                  }
                  break; // Found freed reason for this slot
                }
              }
            }
          }

          // Reason calculation
          type SlotReason =
            | 'free_service_window'
            | 'freed_by_absence'
            | 'free_day_extension'
            | 'not_present_day'
            | 'outside_service_window'
            | 'outside_establishment_hours'
            | 'conflict'
            | 'absent'
            | 'inactive';

          let reason: SlotReason = 'free_service_window';
          let isFree = false;

          if (!cand || cand.status !== 'actif') {
            reason = 'inactive';
            isFree = false;
          } else if (isCandAbsent) {
            reason = 'absent';
            isFree = false;
          } else if (!estCheck.isValid) {
            // RÈGLE MÉTIER STRICTE : si les cours se terminent à 16h30, on ne peut pas mettre qu'un AESH est libre après 16h30
            reason = 'outside_establishment_hours';
            isFree = false;
          } else if (isFreedByAbsence) {
            // FREED BY ABSENCE of student or teacher!
            reason = 'freed_by_absence';
            isFree = true;
          } else if (conflict) {
            reason = 'conflict';
            isFree = false;
          } else if (!isPresentOnDay) {
            reason = 'not_present_day';
            // Only considered free if the user explicitly switches to 'all_days' AND within open hours
            isFree = availPresenceMode === 'all_days';
          } else if (!isWithinServiceWindow) {
            reason = 'outside_service_window';
            // In strict service_window mode: not free. In schedule_only: works on this day, available as day extension
            isFree = availPresenceMode !== 'service_window';
          } else {
            reason = 'free_service_window';
            isFree = true;
          }

          return {
            instanceKey: slot.instanceKey,
            slot,
            slotEst,
            estHours,
            estCheck,
            isFree,
            reason,
            isFreedByAbsence,
            freedType,
            freedPersonName,
            isPresentOnDay,
            isWithinServiceWindow,
            dayStart,
            dayEnd,
            conflict,
            conflictStudent,
            conflictTeacher,
          };
        });

        const freeCount = slotResults.filter((r) => r.isFree).length;
        const totalCount = impactedSlots.length;
        const isFullyAvailable = !isCandAbsent && cand.status === 'actif' && (totalCount === 0 || freeCount === totalCount);
        const isPartiallyAvailable = !isCandAbsent && cand.status === 'actif' && freeCount > 0 && freeCount < totalCount;
        const isUnavailable = isCandAbsent || cand.status !== 'actif' || (totalCount > 0 && freeCount === 0);
        const hasFreedSlots = slotResults.some((r) => r.isFreedByAbsence);

        const sharesEstablishment = cand.establishmentIds?.some((id) => impactedEstIds.includes(id)) ?? false;
        const candEstablishments = establishments.filter((e) => cand.establishmentIds?.includes(e.id));

        // Scoring for smart sorting:
        // Prioritize presence within schedule and candidates freed by absences!
        let score = 0;
        if (cand.id === availabilitySearchAbsence.replacementAeshId) score += 1000;
        if (isFullyAvailable) score += 300;
        else if (isPartiallyAvailable) score += (freeCount / (totalCount || 1)) * 120;

        if (hasFreedSlots) score += 150; // High priority: AESH actively freed by student/teacher absence!
        if (worksOnAllImpactedDays) score += 80;
        else if (worksOnSomeImpactedDays) score += 30;
        else if (availPresenceMode !== 'all_days') score -= 200; // Penalty when not scheduled on those days

        if (sharesEstablishment) score += 50;
        score += Math.min(20, remainingHours);

        return {
          cand,
          candWeeklyHours,
          remainingHours,
          candWorkingDays,
          worksOnAllImpactedDays,
          worksOnSomeImpactedDays,
          isCandAbsent,
          slotResults,
          freeCount,
          totalCount,
          isFullyAvailable,
          isPartiallyAvailable,
          isUnavailable,
          hasFreedSlots,
          sharesEstablishment,
          candEstablishments,
          score,
          isCurrentlyAssigned: cand.id === availabilitySearchAbsence.replacementAeshId,
        };
      })
      .sort((a, b) => b.score - a.score);

    return {
      targetAesh,
      impactedSlots,
      impactedDays,
      totalHoursToReplace,
      candidates,
    };
  }, [availabilitySearchAbsence, aeshList, assignments, students, establishments, absences, availPresenceMode]);

  // Filtered availability candidates
  const filteredAvailabilityCandidates = useMemo(() => {
    return availabilityData.candidates.filter((item) => {
      // Masquage strict des AESH sans temps libre pour raccourcir au maximum la page
      if (availShowOnlyFreeSlots && item.freeCount === 0) return false;

      if (availFilterStatus === 'has_dispo' && item.freeCount === 0) return false;
      if (availFilterStatus === 'available' && !item.isFullyAvailable) return false;
      if (availFilterStatus === 'freed_by_absence' && !item.hasFreedSlots) return false;
      if (availFilterStatus === 'present_days' && !item.worksOnSomeImpactedDays) return false;
      if (availFilterStatus === 'same_establishment' && !item.sharesEstablishment) return false;
      if (availFilterStatus === 'has_hours' && item.remainingHours <= 0) return false;

      if (availSearchQuery.trim()) {
        const q = availSearchQuery.toLowerCase();
        const fullName = `${item.cand.firstName} ${item.cand.lastName}`.toLowerCase();
        const estMatch = item.candEstablishments.some((e) => e.name.toLowerCase().includes(q) || e.city?.toLowerCase().includes(q));
        const dayMatch = item.candWorkingDays.some((d) => DAY_LABELS[d].toLowerCase().includes(q) || DAY_LABELS_SHORT[d].toLowerCase().includes(q));
        return fullName.includes(q) || estMatch || dayMatch;
      }
      return true;
    });
  }, [availabilityData.candidates, availFilterStatus, availSearchQuery, availShowOnlyFreeSlots]);

  const handleAssignReplacement = (candidateId: string) => {
    if (!availabilitySearchAbsence) return;
    onSaveAbsence({
      ...availabilitySearchAbsence,
      replacementAeshId: candidateId,
      status: 'remplacee',
      updatedAt: new Date().toISOString(),
    });
    setAvailabilitySearchAbsence(null);
  };

  const handleRemoveReplacement = () => {
    if (!availabilitySearchAbsence) return;
    onSaveAbsence({
      ...availabilitySearchAbsence,
      replacementAeshId: '',
      status: 'declaree',
      updatedAt: new Date().toISOString(),
    });
    setAvailabilitySearchAbsence(null);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="text-lg font-bold text-slate-900">
              Gestion des Absences & Continuité d'Accompagnement PIAL
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
              Calcul Temporel Précis par Dates
            </span>
          </div>
          <p className="text-xs text-slate-500">
            {absences.length} absence(s) enregistrée(s) • Les créneaux AESH libérés tiennent compte de la durée exacte de l'absence (du jour de début au jour de fin).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 cursor-pointer"
          >
            <option value="all">Tous les statuts</option>
            <option value="declaree">Déclarée / À traiter</option>
            <option value="reaffectee">AESH Réaffectée</option>
            <option value="remplacee">AESH Remplacée</option>
            <option value="justifiee">Justifiée</option>
          </select>

          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 cursor-pointer"
          >
            <option value="all">Tous (Professeurs, AESH, Élèves)</option>
            <option value="freed_aesh">⚡ Absences libérant des AESH (Profs & Élèves)</option>
            <option value="teacher">Professeurs uniquement (libère l'AESH)</option>
            <option value="student">Élèves uniquement (libère l'AESH)</option>
            <option value="aesh">AESH uniquement (remplacement requis)</option>
          </select>

          {userSession?.role === 'aesh' ? (
            <button
              onClick={() => handleOpenAdd('aesh')}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-purple-700 hover:bg-purple-800 rounded-xl shadow-xs transition-all cursor-pointer"
            >
              <Users2 className="w-4 h-4" />
              <span>Déclarer mon Absence AESH</span>
            </button>
          ) : (
            <>
              <button
                onClick={() => handleOpenAdd('teacher')}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-purple-700 hover:bg-purple-800 rounded-xl shadow-xs transition-all cursor-pointer"
                title="Déclarer l'absence d'un enseignant (libère l'AESH)"
              >
                <GraduationCap className="w-4 h-4" />
                <span>Professeur Absent</span>
              </button>

              <button
                onClick={() => handleOpenAdd('student')}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 rounded-xl shadow-xs transition-all cursor-pointer"
                title="Déclarer l'absence d'un élève (libère l'AESH qui l'accompagne)"
              >
                <UserCheck className="w-4 h-4" />
                <span>Élève Absent</span>
              </button>

              <button
                onClick={() => handleOpenAdd('aesh')}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl shadow-xs transition-all cursor-pointer"
                title="Déclarer l'absence d'un(e) AESH nécessitant un remplacement"
              >
                <Plus className="w-4 h-4" />
                <span>AESH Absente</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Continuity & Reallocation Real-time Summary Banner */}
      <div className="bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 rounded-3xl p-5 text-white shadow-md relative overflow-hidden">
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-purple-500/20 text-purple-300 border border-purple-400/30">
                <Shuffle className="w-4 h-4" />
              </span>
              <h3 className="font-extrabold text-sm sm:text-base">
                Tableau de Bord de la Réaffectation & Continuité PIAL
              </h3>
            </div>
            <p className="text-xs text-purple-200/90 max-w-2xl">
              Un(e) AESH est <strong>automatiquement libéré(e) et disponible</strong> dès lors qu'un professeur ou qu'un des élèves qu'elle accompagne est déclaré absent sur ces dates.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setFilterType((prev) => (prev === 'teacher' ? 'all' : 'teacher'))}
              className={`px-3.5 py-2 rounded-2xl backdrop-blur-xs border text-center transition-all cursor-pointer ${
                filterType === 'teacher'
                  ? 'bg-amber-400/30 border-amber-300 ring-2 ring-amber-400/40 shadow-xs'
                  : 'bg-white/10 hover:bg-white/15 border-white/15'
              }`}
              title="Filtrer les absences des professeurs (libérant les AESH)"
            >
              <div className="text-lg font-black text-amber-300">{statsSummary.teacherAbsencesCount}</div>
              <div className="text-[10px] font-semibold text-purple-200 uppercase tracking-wider">Prof(s) Absents</div>
            </button>

            <button
              type="button"
              onClick={() => setFilterType((prev) => (prev === 'student' ? 'all' : 'student'))}
              className={`px-3.5 py-2 rounded-2xl backdrop-blur-xs border text-center transition-all cursor-pointer ${
                filterType === 'student'
                  ? 'bg-cyan-400/30 border-cyan-300 ring-2 ring-cyan-400/40 shadow-xs'
                  : 'bg-white/10 hover:bg-white/15 border-white/15'
              }`}
              title="Filtrer les absences des élèves (libérant leur AESH)"
            >
              <div className="text-lg font-black text-cyan-300">{statsSummary.studentAbsencesCount}</div>
              <div className="text-[10px] font-semibold text-purple-200 uppercase tracking-wider">Élève(s) Absents</div>
            </button>

            <button
              type="button"
              onClick={() => setFilterType((prev) => (prev === 'freed_aesh' ? 'all' : 'freed_aesh'))}
              className={`px-3.5 py-2 rounded-2xl backdrop-blur-xs border text-center transition-all cursor-pointer ${
                filterType === 'freed_aesh'
                  ? 'bg-blue-400/30 border-blue-300 ring-2 ring-blue-400/40 shadow-xs'
                  : 'bg-white/10 hover:bg-white/15 border-white/15'
              }`}
              title="Afficher toutes les absences libérant des AESH"
            >
              <div className="text-lg font-black text-blue-300">{statsSummary.totalFreedSlots}</div>
              <div className="text-[10px] font-semibold text-purple-200 uppercase tracking-wider">Créneaux Libérés</div>
            </button>

            <button
              type="button"
              onClick={() => setFilterStatus((prev) => (prev === 'reaffectee' ? 'all' : 'reaffectee'))}
              className={`px-3.5 py-2 rounded-2xl backdrop-blur-xs border text-center transition-all cursor-pointer ${
                filterStatus === 'reaffectee'
                  ? 'bg-emerald-400/30 border-emerald-300 ring-2 ring-emerald-400/40 shadow-xs'
                  : 'bg-white/10 hover:bg-white/15 border-white/15'
              }`}
              title="Filtrer les AESH réaffectées"
            >
              <div className="text-lg font-black text-emerald-300">{statsSummary.totalReallocatedSlots}</div>
              <div className="text-[10px] font-semibold text-purple-200 uppercase tracking-wider">Réaffectations</div>
            </button>

            {statsSummary.pendingSlots > 0 && (
              <button
                type="button"
                onClick={() => {
                  setFilterType('freed_aesh');
                  setFilterStatus('declaree');
                }}
                className="px-3.5 py-2 rounded-2xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-center animate-pulse transition-all cursor-pointer"
                title="Filtrer les créneaux libérés encore disponibles"
              >
                <div className="text-lg font-black text-rose-300">{statsSummary.pendingSlots}</div>
                <div className="text-[10px] font-semibold text-rose-200 uppercase tracking-wider">Dispos / À Réaffecter</div>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Grid of Absences */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((abs) => {
          const isTeacher = abs.personType === 'teacher';
          const isAesh = abs.personType === 'aesh';
          const isStudent = abs.personType === 'student';
          const teacherObj = isTeacher ? teachers.find((t) => t.id === abs.personId) : null;
          const replacement = aeshList.find((a) => a.id === abs.replacementAeshId);

          // Get strictly the slot instances occurring on the calendar dates of this absence
          const teacherSlotInstances = isTeacher
            ? getImpactedSlotsForTeacherPeriod(abs.personId, abs.startDate, abs.endDate)
            : [];
          const studentSlotInstances = isStudent
            ? getImpactedSlotsForStudentPeriod(abs.personId, abs.startDate, abs.endDate)
            : [];
          const aeshSlotInstances = isAesh
            ? getImpactedSlotsForAeshPeriod(abs.personId, abs.startDate, abs.endDate, assignments, students, establishments)
            : [];
          const occurrences = isTeacher || isAesh || isStudent ? getCalendarOccurrences(abs.startDate, abs.endDate) : [];
          const reallocs = abs.reallocations || [];
          const isExpanded = !!expandedAbsenceIds[abs.id];

          return (
            <div
              key={abs.id}
              className={`p-5 rounded-3xl bg-white border transition-all flex flex-col justify-between shadow-xs hover:shadow-md ${
                isTeacher
                  ? 'border-purple-200/90 hover:border-purple-400'
                  : isAesh
                  ? 'border-emerald-200/90 hover:border-emerald-400'
                  : 'border-blue-200/90 hover:border-blue-400'
              }`}
            >
              <div>
                {/* Header row */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border flex items-center gap-1 ${
                        isTeacher
                          ? 'bg-purple-50 text-purple-900 border-purple-200'
                          : isAesh
                          ? 'bg-teal-50 text-teal-800 border-teal-200'
                          : 'bg-blue-50 text-blue-800 border-blue-200'
                      }`}
                    >
                      {isTeacher && <GraduationCap className="w-3 h-3" />}
                      {isAesh && <Users2 className="w-3 h-3" />}
                      {!isTeacher && !isAesh && <UserCheck className="w-3 h-3" />}
                      <span>
                        {isTeacher ? 'Professeur Absent' : isAesh ? 'Personnel AESH' : 'Élève Absent'}
                      </span>
                    </span>

                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getStatusBadge(abs.status)}`}>
                      {getStatusLabel(abs.status)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    {canManageAbsence(abs) ? (
                      <>
                        <button
                          onClick={() => handleOpenEdit(abs)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-700 hover:bg-slate-100 transition-colors cursor-pointer"
                          title="Modifier ou gérer les réaffectations"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteAbsence(abs.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Supprimer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      <span className="text-[10px] text-slate-400 px-1.5 py-0.5" title="Consultation seule">
                        🔒
                      </span>
                    )}
                  </div>
                </div>

                {/* Name & Subject */}
                <div className="mt-3">
                  <h3 className="font-extrabold text-slate-900 text-base">{abs.personName}</h3>
                  {teacherObj && teacherObj.subject && (
                    <div className="text-xs font-semibold text-purple-700 flex items-center gap-1 mt-0.5">
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>{teacherObj.subject}</span>
                    </div>
                  )}
                </div>

                {/* Dates & Reason */}
                <div className="mt-3 space-y-2 text-xs text-slate-600">
                  <div className="p-2.5 rounded-2xl bg-purple-50/60 border border-purple-100 space-y-1">
                    <div className="flex items-center gap-1.5 text-purple-950 font-bold">
                      <Calendar className="w-3.5 h-3.5 text-purple-700 shrink-0" />
                      <span>
                        Du {abs.startDate} au {abs.endDate}
                      </span>
                    </div>
                    {isTeacher && (
                      <div className="text-[11px] text-purple-800">
                        {occurrences.length === 0 ? (
                          'Dates hors jours ouvrés (week-end)'
                        ) : occurrences.length === 1 ? (
                          `1 jour ouvré concerné : ${occurrences[0].formattedDate}`
                        ) : (
                          `${occurrences.length} jours ouvrés : ${occurrences.map((o) => o.dayOfWeek).join(', ')}`
                        )}
                      </div>
                    )}
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-slate-700">
                    <span className="font-bold text-slate-800 block text-[11px] mb-0.5">Motif :</span>
                    <p>{abs.reason}</p>
                  </div>
                </div>

                {/* For AESH: designated replacement if any */}
                {replacement && (
                  <div className="mt-3 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                    <div>
                      <span className="font-bold">AESH Remplaçante :</span> {replacement.firstName} {replacement.lastName}
                    </div>
                  </div>
                )}

                {/* For TEACHER: Impacted slots during the specific absence dates ONLY */}
                {isTeacher && (
                  <div className="mt-4 pt-3 border-t border-purple-100 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Shuffle className="w-3.5 h-3.5 text-purple-700" />
                        <span className="text-xs font-bold text-purple-950">
                          Créneaux AESH libérés sur ces dates ({teacherSlotInstances.length})
                        </span>
                      </div>
                      {teacherSlotInstances.length > 2 && (
                        <button
                          type="button"
                          onClick={() => toggleExpand(abs.id)}
                          className="text-[11px] font-bold text-purple-700 hover:text-purple-900 flex items-center gap-0.5 cursor-pointer"
                        >
                          <span>{isExpanded ? 'Réduire' : 'Voir tout'}</span>
                          {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        </button>
                      )}
                    </div>

                    {teacherSlotInstances.length === 0 ? (
                      <div className="p-2.5 rounded-2xl bg-slate-50 text-[11px] text-slate-500 italic text-center border border-slate-200/60">
                        Aucun créneau d'accompagnement AESH n'était programmé sur ces dates pour cet enseignant.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {(isExpanded ? teacherSlotInstances : teacherSlotInstances.slice(0, 2)).map((instance) => {
                          const slot = instance.assignment;
                          const aesh = aeshList.find((a) => a.id === slot.aeshId);
                          const origStu = students.find((s) => s.id === slot.studentId);
                          const realloc = reallocs.find(
                            (r) => (r.instanceKey || r.assignmentId) === instance.instanceKey || r.assignmentId === slot.id
                          );

                          return (
                            <div
                              key={instance.instanceKey}
                              className={`p-2.5 rounded-2xl border text-xs space-y-1.5 transition-all ${
                                realloc
                                  ? 'bg-purple-50/70 border-purple-200'
                                  : 'bg-amber-50/70 border-amber-200'
                              }`}
                            >
                              <div className="flex items-center justify-between font-bold text-slate-900">
                                <span className="text-[11px] text-purple-950 flex items-center gap-1">
                                  <span>📅 {instance.formattedDate}</span>
                                  <span className="font-mono text-purple-700 font-semibold">({slot.startTime} - {slot.endTime})</span>
                                </span>
                                {slot.room && (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-white text-slate-600 font-mono">
                                    S.{slot.room}
                                  </span>
                                )}
                              </div>

                              <div className="text-[11px] text-slate-600">
                                <span className="font-semibold text-slate-800">AESH disponible :</span>{' '}
                                <span className="text-purple-950 font-bold">
                                  {aesh ? `${aesh.firstName} ${aesh.lastName}` : 'AESH'}
                                </span>{' '}
                                <span className="text-slate-400">
                                  (Initialement sur {origStu ? `${origStu.firstName} ${origStu.lastName}` : 'Élève'} {origStu?.classLevel ? `• ${origStu.classLevel}` : ''})
                                </span>
                              </div>

                              {/* Reallocation result / action */}
                              {realloc ? (
                                <div className="p-1.5 rounded-xl bg-purple-100/90 text-purple-950 text-[11px] font-medium flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-1.5">
                                    <Sparkles className="w-3.5 h-3.5 text-purple-700 shrink-0" />
                                    <span>
                                      Réaffecté(e) sur : <strong>{realloc.targetStudentName}</strong> ({realloc.targetClass || 'Élève'})
                                    </span>
                                  </div>
                                  <button
                                    onClick={() =>
                                      setQuickReallocTarget({
                                        absence: abs,
                                        slot: {
                                          assignmentId: slot.id,
                                          instanceKey: instance.instanceKey,
                                          dateStr: instance.dateStr,
                                          formattedDate: instance.formattedDate,
                                          aeshId: slot.aeshId,
                                          aeshName: aesh ? `${aesh.firstName} ${aesh.lastName}` : 'AESH',
                                          originalStudentId: slot.studentId,
                                          originalStudentName: origStu ? `${origStu.firstName} ${origStu.lastName}` : '',
                                          dayOfWeek: instance.dayOfWeek,
                                          startTime: slot.startTime,
                                          endTime: slot.endTime,
                                          subject: slot.subject,
                                          room: slot.room,
                                        },
                                      })
                                    }
                                    className="text-[10px] text-purple-800 hover:text-purple-950 underline font-bold cursor-pointer shrink-0"
                                  >
                                    Modifier
                                  </button>
                                </div>
                              ) : (() => {
                                const slotEst = establishments.find((e) => e.id === slot.establishmentId);
                                const slotEstHours = getEstablishmentDayHours(slotEst, instance.dayOfWeek);
                                const isPastClosing = !slotEstHours.isOpen || slot.startTime >= slotEstHours.closingTime || slot.endTime > slotEstHours.closingTime;

                                if (isPastClosing) {
                                  return (
                                    <div className="pt-1 flex items-center justify-between gap-2">
                                      <span className="text-[11px] text-slate-600 font-semibold flex items-center gap-1">
                                        <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                                        <span>🔒 Cours terminés à {slotEstHours.closingTime} ({slotEst?.name || 'Établissement'}) — Pas d'AESH requise</span>
                                      </span>
                                    </div>
                                  );
                                }

                                return (
                                  <div className="pt-1 flex items-center justify-between gap-2">
                                    <span className="text-[11px] text-amber-800 font-medium">
                                      ⚠️ AESH disponible pour ce jour
                                    </span>
                                    {userSession?.role !== 'aesh' && (
                                      <button
                                        onClick={() =>
                                          setQuickReallocTarget({
                                            absence: abs,
                                            slot: {
                                              assignmentId: slot.id,
                                              instanceKey: instance.instanceKey,
                                              dateStr: instance.dateStr,
                                              formattedDate: instance.formattedDate,
                                              aeshId: slot.aeshId,
                                              aeshName: aesh ? `${aesh.firstName} ${aesh.lastName}` : 'AESH',
                                              originalStudentId: slot.studentId,
                                              originalStudentName: origStu ? `${origStu.firstName} ${origStu.lastName}` : '',
                                              dayOfWeek: instance.dayOfWeek,
                                              startTime: slot.startTime,
                                              endTime: slot.endTime,
                                              subject: slot.subject,
                                              room: slot.room,
                                            },
                                          })
                                        }
                                        className="px-2 py-1 bg-purple-700 hover:bg-purple-800 text-white rounded-lg text-[10px] font-bold transition-all shadow-xs flex items-center gap-1 cursor-pointer"
                                      >
                                        <Shuffle className="w-3 h-3" />
                                        <span>Réaffecter le {instance.formattedDate.split(' ')[0]}</span>
                                      </button>
                                    )}
                                  </div>
                                );
                              })()}
                            </div>
                          );
                        })}

                        {!isExpanded && teacherSlotInstances.length > 2 && (
                          <div className="text-[11px] text-center text-slate-500 font-medium">
                            + {teacherSlotInstances.length - 2} autre(s) créneau(x) sur cette période
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* For Student: Impacted accompaniment slots freeing the accompanying AESH */}
                {isStudent && (
                  <div className="mt-4 pt-3 border-t border-blue-100 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-blue-700" />
                        <span className="text-xs font-bold text-blue-950">
                          Créneaux AESH libérés ({studentSlotInstances.length})
                        </span>
                      </div>
                      {studentSlotInstances.length > 2 && (
                        <button
                          type="button"
                          onClick={() => toggleExpand(abs.id)}
                          className="text-[11px] font-bold text-blue-700 hover:text-blue-900 flex items-center gap-0.5 cursor-pointer"
                        >
                          <span>{isExpanded ? 'Réduire' : 'Voir tout'}</span>
                          {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        </button>
                      )}
                    </div>

                    {studentSlotInstances.length === 0 ? (
                      <div className="p-2.5 rounded-2xl bg-slate-50 text-[11px] text-slate-500 italic text-center border border-slate-200/60">
                        Aucun créneau d'accompagnement AESH planifié sur ces dates pour cet élève.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {(isExpanded ? studentSlotInstances : studentSlotInstances.slice(0, 2)).map((instance) => {
                          const slot = instance.assignment;
                          const aesh = aeshList.find((a) => a.id === slot.aeshId);
                          const origStu = students.find((s) => s.id === slot.studentId);
                          const realloc = reallocs.find(
                            (r) => (r.instanceKey || r.assignmentId) === instance.instanceKey || r.assignmentId === slot.id
                          );

                          return (
                            <div
                              key={instance.instanceKey}
                              className={`p-2.5 rounded-2xl border text-xs space-y-1.5 transition-all ${
                                realloc
                                  ? 'bg-blue-50/70 border-blue-200'
                                  : 'bg-emerald-50/70 border-emerald-200'
                              }`}
                            >
                              <div className="flex items-center justify-between font-bold text-slate-900">
                                <span className="text-[11px] text-blue-950 flex items-center gap-1">
                                  <span>📅 {instance.formattedDate}</span>
                                  <span className="font-mono text-blue-700 font-semibold">({slot.startTime} - {slot.endTime})</span>
                                </span>
                                {slot.room && (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-white text-slate-600 font-mono">
                                    S.{slot.room}
                                  </span>
                                )}
                              </div>

                              <div className="text-[11px] text-slate-600">
                                <span className="font-semibold text-slate-800">AESH disponible :</span>{' '}
                                <span className="text-blue-950 font-bold">
                                  {aesh ? `${aesh.firstName} ${aesh.lastName}` : 'AESH'}
                                </span>{' '}
                                <span className="text-slate-400">
                                  ({origStu ? `${origStu.firstName}` : 'Élève'} absent)
                                </span>
                              </div>

                              {/* Reallocation result / action */}
                              {realloc ? (
                                <div className="p-1.5 rounded-xl bg-blue-100/90 text-blue-950 text-[11px] font-medium flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-1.5">
                                    <Sparkles className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                                    <span>
                                      Réaffecté(e) sur : <strong>{realloc.targetStudentName}</strong> ({realloc.targetClass || 'Élève'})
                                    </span>
                                  </div>
                                  <button
                                    onClick={() =>
                                      setQuickReallocTarget({
                                        absence: abs,
                                        slot: {
                                          assignmentId: slot.id,
                                          instanceKey: instance.instanceKey,
                                          dateStr: instance.dateStr,
                                          formattedDate: instance.formattedDate,
                                          aeshId: slot.aeshId,
                                          aeshName: aesh ? `${aesh.firstName} ${aesh.lastName}` : 'AESH',
                                          originalStudentId: slot.studentId,
                                          originalStudentName: origStu ? `${origStu.firstName} ${origStu.lastName}` : '',
                                          dayOfWeek: instance.dayOfWeek,
                                          startTime: slot.startTime,
                                          endTime: slot.endTime,
                                          subject: slot.subject,
                                          room: slot.room,
                                        },
                                      })
                                    }
                                    className="text-[10px] text-blue-800 hover:text-blue-950 underline font-bold cursor-pointer shrink-0"
                                  >
                                    Modifier
                                  </button>
                                </div>
                              ) : (() => {
                                const slotEst = establishments.find((e) => e.id === slot.establishmentId);
                                const slotEstHours = getEstablishmentDayHours(slotEst, instance.dayOfWeek);
                                const isPastClosing = !slotEstHours.isOpen || slot.startTime >= slotEstHours.closingTime || slot.endTime > slotEstHours.closingTime;

                                if (isPastClosing) {
                                  return (
                                    <div className="pt-1 flex items-center justify-between gap-2">
                                      <span className="text-[11px] text-slate-600 font-semibold flex items-center gap-1">
                                        <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                                        <span>🔒 Cours terminés à {slotEstHours.closingTime} ({slotEst?.name || 'Établissement'}) — Pas d'AESH requise</span>
                                      </span>
                                    </div>
                                  );
                                }

                                return (
                                  <div className="pt-1 flex items-center justify-between gap-2">
                                    <span className="text-[11px] text-emerald-800 font-bold flex items-center gap-1">
                                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                      <span>AESH disponible ce jour</span>
                                    </span>
                                    {userSession?.role !== 'aesh' && (
                                      <button
                                        onClick={() =>
                                          setQuickReallocTarget({
                                            absence: abs,
                                            slot: {
                                              assignmentId: slot.id,
                                              instanceKey: instance.instanceKey,
                                              dateStr: instance.dateStr,
                                              formattedDate: instance.formattedDate,
                                              aeshId: slot.aeshId,
                                              aeshName: aesh ? `${aesh.firstName} ${aesh.lastName}` : 'AESH',
                                              originalStudentId: slot.studentId,
                                              originalStudentName: origStu ? `${origStu.firstName} ${origStu.lastName}` : '',
                                              dayOfWeek: instance.dayOfWeek,
                                              startTime: slot.startTime,
                                              endTime: slot.endTime,
                                              subject: slot.subject,
                                              room: slot.room,
                                            },
                                          })
                                        }
                                        className="px-2 py-1 bg-blue-700 hover:bg-blue-800 text-white rounded-lg text-[10px] font-bold transition-all shadow-xs flex items-center gap-1 cursor-pointer"
                                      >
                                        <Shuffle className="w-3 h-3" />
                                        <span>Réaffecter le {instance.formattedDate.split(' ')[0]}</span>
                                      </button>
                                    )}
                                  </div>
                                );
                              })()}
                            </div>
                          );
                        })}

                        {!isExpanded && studentSlotInstances.length > 2 && (
                          <div className="text-[11px] text-center text-slate-500 font-medium">
                            + {studentSlotInstances.length - 2} autre(s) créneau(x) sur cette période
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* For AESH: Impacted accompaniment slots during the absence dates */}
                {isAesh && (
                  <div className="mt-4 pt-3 border-t border-teal-100 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-teal-700" />
                        <span className="text-xs font-bold text-teal-950">
                          Créneaux d'accompagnement à couvrir ({aeshSlotInstances.length})
                        </span>
                      </div>
                      {aeshSlotInstances.length > 2 && (
                        <button
                          type="button"
                          onClick={() => toggleExpand(abs.id)}
                          className="text-[11px] font-bold text-teal-700 hover:text-teal-900 flex items-center gap-0.5 cursor-pointer"
                        >
                          <span>{isExpanded ? 'Réduire' : 'Voir tout'}</span>
                          {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        </button>
                      )}
                    </div>

                    {aeshSlotInstances.length === 0 ? (
                      <div className="p-2.5 rounded-2xl bg-slate-50 text-[11px] text-slate-500 italic text-center border border-slate-200/60">
                        Aucun créneau d'accompagnement planifié sur ces dates pour cette AESH.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {(isExpanded ? aeshSlotInstances : aeshSlotInstances.slice(0, 2)).map((instance) => {
                          const slot = instance.assignment;
                          const stu = instance.student;

                          return (
                            <div
                              key={instance.instanceKey}
                              className={`p-2.5 rounded-2xl border text-xs space-y-1 transition-all ${
                                replacement
                                  ? 'bg-emerald-50/70 border-emerald-200'
                                  : 'bg-amber-50/70 border-amber-200'
                              }`}
                            >
                              <div className="flex items-center justify-between font-bold text-slate-900">
                                <span className="text-[11px] text-teal-950 flex items-center gap-1">
                                  <span>📅 {instance.formattedDate}</span>
                                  <span className="font-mono text-teal-700 font-semibold">({slot.startTime} - {slot.endTime})</span>
                                </span>
                                {slot.room && (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-white text-slate-600 font-mono">
                                    S.{slot.room}
                                  </span>
                                )}
                              </div>

                              <div className="text-[11px] text-slate-600 flex items-center justify-between gap-1">
                                <div>
                                  <span className="font-semibold text-slate-800">Élève :</span>{' '}
                                  <span className="text-teal-950 font-bold">
                                    {stu ? `${stu.firstName} ${stu.lastName}` : 'Élève'}
                                  </span>{' '}
                                  {stu?.classLevel && <span className="text-slate-400">({stu.classLevel})</span>}
                                </div>
                                {replacement ? (
                                  <span className="text-[10px] font-bold text-emerald-800 px-1.5 py-0.5 rounded bg-white border border-emerald-200">
                                    ✅ Remplacée
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-bold text-amber-800 px-1.5 py-0.5 rounded bg-white border border-amber-200">
                                    ⚠️ À pourvoir
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}

                        {!isExpanded && aeshSlotInstances.length > 2 && (
                          <div className="text-[11px] text-center text-slate-500 font-medium">
                            + {aeshSlotInstances.length - 2} autre(s) créneau(x) sur cette période
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Bottom Action for AESH: Availability Search / Replacement assignment */}
              {userSession?.role !== 'aesh' && isAesh && (
                <div className="mt-4 pt-3 border-t border-slate-100">
                  {!abs.replacementAeshId ? (
                    <button
                      onClick={() => {
                        setAvailabilitySearchAbsence(abs);
                        setAvailFilterStatus('all');
                        setAvailSearchQuery('');
                      }}
                      className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs"
                      title="Ouvrir la recherche de disponibilités en temps réel"
                    >
                      <UserCheck className="w-3.5 h-3.5 text-white" />
                      <span>Assigner un(e) remplaçant(e) AESH</span>
                    </button>
                  ) : (
                    <div className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-emerald-50 border border-emerald-200">
                      <div className="text-xs text-emerald-950 font-semibold flex items-center gap-1.5 truncate">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span className="truncate">
                          Remplacée par <strong>{replacement ? `${replacement.firstName} ${replacement.lastName}` : 'AESH'}</strong>
                        </span>
                      </div>
                      <button
                        onClick={() => {
                          setAvailabilitySearchAbsence(abs);
                          setAvailFilterStatus('all');
                          setAvailSearchQuery('');
                        }}
                        className="px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:text-emerald-950 bg-emerald-100 hover:bg-emerald-200 rounded-lg transition-colors cursor-pointer shrink-0"
                      >
                        Changer
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* MODAL 1 : ADD / EDIT ABSENCE */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] my-auto flex flex-col animate-in fade-in zoom-in-95">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-white/10 text-white">
                  {formData.personType === 'teacher' ? (
                    <GraduationCap className="w-5 h-5 text-purple-300" />
                  ) : formData.personType === 'aesh' ? (
                    <Users2 className="w-5 h-5 text-emerald-300" />
                  ) : (
                    <UserCheck className="w-5 h-5 text-blue-300" />
                  )}
                </div>
                <div>
                  <h3 className="font-extrabold text-base">
                    {editingAbsence ? "Modifier l'Absence" : "Déclarer une Nouvelle Absence"}
                  </h3>
                  <p className="text-xs text-slate-300">
                    {formData.personType === 'teacher'
                      ? "Enseignant absent : analyse automatique des créneaux AESH sur les dates choisies"
                      : "Personnel AESH ou élève accompagné"}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 min-h-0 custom-modal-scrollbar p-4 sm:p-6 space-y-5">
              {/* Type de personne */}
              {userSession?.role === 'aesh' && connectedAesh ? (
                <div className="p-3.5 rounded-2xl bg-purple-50 border border-purple-200 text-purple-900 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users2 className="w-4 h-4 text-purple-700" />
                    <span className="font-bold text-xs">
                      Déclaration de votre absence AESH : {connectedAesh.firstName} {connectedAesh.lastName}
                    </span>
                  </div>
                  <span className="text-[10px] font-semibold bg-purple-200 text-purple-900 px-2.5 py-0.5 rounded-full">
                    Personnel
                  </span>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label className="block text-slate-800 font-bold text-xs">Type de personne absente *</label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => handlePersonTypeChange('teacher')}
                      className={`p-2.5 rounded-2xl border text-xs font-bold flex flex-col items-center gap-1 transition-all cursor-pointer ${
                        formData.personType === 'teacher'
                          ? 'bg-purple-50 text-purple-900 border-purple-600 ring-2 ring-purple-500/20 shadow-xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <GraduationCap className="w-4 h-4 text-purple-700" />
                      <span>Professeur</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handlePersonTypeChange('aesh')}
                      className={`p-2.5 rounded-2xl border text-xs font-bold flex flex-col items-center gap-1 transition-all cursor-pointer ${
                        formData.personType === 'aesh'
                          ? 'bg-emerald-50 text-emerald-900 border-emerald-600 ring-2 ring-emerald-500/20 shadow-xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <Users2 className="w-4 h-4 text-emerald-700" />
                      <span>Personnel AESH</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handlePersonTypeChange('student')}
                      className={`p-2.5 rounded-2xl border text-xs font-bold flex flex-col items-center gap-1 transition-all cursor-pointer ${
                        formData.personType === 'student'
                          ? 'bg-blue-50 text-blue-900 border-blue-600 ring-2 ring-blue-500/20 shadow-xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <UserCheck className="w-4 h-4 text-blue-700" />
                      <span>Élève</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Personne concernée */}
              {!(userSession?.role === 'aesh' && connectedAesh) && (
                <div>
                  <label className="block text-slate-800 font-bold text-xs mb-1.5">
                    {formData.personType === 'teacher'
                      ? 'Sélectionner le Professeur absent *'
                      : formData.personType === 'aesh'
                      ? 'Sélectionner l\'AESH absente *'
                      : 'Sélectionner l\'Élève absent *'}
                  </label>
                  <select
                    required
                    value={formData.personId || ''}
                    onChange={(e) => handlePersonSelect(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-500/20 text-xs font-medium text-slate-800 cursor-pointer"
                  >
                    {formData.personType === 'teacher' ? (
                      teachers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.firstName} {t.lastName} {t.subject ? `(${t.subject})` : ''}
                        </option>
                      ))
                    ) : formData.personType === 'aesh' ? (
                      aeshList.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.firstName} {a.lastName} ({a.contractHours}h)
                        </option>
                      ))
                    ) : (
                      students.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.firstName} {s.lastName} ({s.classLevel})
                        </option>
                      ))
                    )}
                  </select>
                </div>
              )}

              {/* Dates */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-800 font-bold text-xs mb-1">Date de début *</label>
                  <input
                    type="date"
                    required
                    value={formData.startDate || ''}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/20 text-xs font-medium"
                  />
                </div>

                <div>
                  <label className="block text-slate-800 font-bold text-xs mb-1">Date de fin *</label>
                  <input
                    type="date"
                    required
                    value={formData.endDate || ''}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/20 text-xs font-medium"
                  />
                </div>
              </div>

              {/* Motif */}
              <div>
                <label className="block text-slate-800 font-bold text-xs mb-1">Motif de l'absence *</label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {['Arrêt maladie', 'Stage / Formation', 'Sortie scolaire', 'Rendez-vous médical', 'Autorisation d\'absence'].map(
                    (m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setFormData({ ...formData, reason: m })}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-medium transition-colors cursor-pointer"
                      >
                        {m}
                      </button>
                    )
                  )}
                </div>
                <input
                  type="text"
                  required
                  value={formData.reason || ''}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  placeholder="Ex: Arrêt maladie jusqu'au vendredi..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/20 text-xs"
                />
              </div>

              {/* SI PROFESSEUR OU ÉLÈVE : MODULE DE RÉAFFECTATION CALCULÉ SUR LES DATES EXACTES */}
              {(formData.personType === 'teacher' || formData.personType === 'student') && (
                <div className="p-4 rounded-3xl bg-purple-50/70 border border-purple-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 rounded-xl bg-purple-600 text-white">
                        <Shuffle className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="font-bold text-xs text-purple-950">
                          {formData.personType === 'student'
                            ? "Créneaux AESH libérés par l'absence de l'élève & Réaffectations"
                            : "Créneaux AESH libérés par l'absence du professeur & Réaffectations"}
                        </h4>
                        <p className="text-[11px] text-purple-800">
                          {formData.personType === 'student'
                            ? "L'AESH qui accompagne cet élève devient libre sur ces dates et peut être réaffectée sur un autre élève ou rester disponible."
                            : `Seuls les créneaux tombant entre le ${formData.startDate} et le ${formData.endDate} sont comptabilisés.`}
                        </p>
                      </div>
                    </div>
                  </div>

                  {formImpactedInstances.length === 0 ? (
                    <div className="p-3 bg-white rounded-2xl text-xs text-slate-500 italic text-center border border-purple-100">
                      {formData.personType === 'student'
                        ? "Aucun créneau d'accompagnement AESH n'est programmé sur cette période de dates pour cet élève."
                        : "Aucun créneau d'accompagnement AESH n'est programmé sur cette période de dates pour cet enseignant."}
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {formImpactedInstances.map((instance) => {
                        const slot = instance.assignment;
                        const aesh = aeshList.find((a) => a.id === slot.aeshId);
                        const origStu = students.find((s) => s.id === slot.studentId);
                        const existingRealloc = (formData.reallocations || []).find(
                          (r) => (r.instanceKey || r.assignmentId) === instance.instanceKey || r.assignmentId === slot.id
                        );
                        const candidates = getCandidateStudentsForSlot(instance.dayOfWeek, slot.startTime, slot.endTime, slot.studentId);

                        return (
                          <div
                            key={instance.instanceKey}
                            className="p-3 rounded-2xl bg-white border border-purple-200/90 shadow-2xs space-y-2"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                              <span className="font-bold text-purple-950">
                                📅 {instance.formattedDate} • {slot.startTime} - {slot.endTime} {slot.room ? `• Salle ${slot.room}` : ''}
                              </span>
                              <span className="text-[10px] font-semibold text-slate-500">
                                Élève initial : {origStu ? `${origStu.firstName} ${origStu.lastName} (${origStu.classLevel})` : 'Élève'}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 text-xs text-slate-700">
                              <span className="font-bold text-slate-800">AESH mobilisée :</span>
                              <span className="font-extrabold text-emerald-800">
                                {aesh ? `${aesh.firstName} ${aesh.lastName}` : 'AESH'}
                              </span>
                              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                              <span className="text-slate-500">Réaffecter le {instance.formattedDate.split(' ')[0]} sur :</span>
                            </div>

                            {/* Select candidate */}
                            <div className="flex items-center gap-2">
                              <select
                                value={existingRealloc?.targetStudentId || ''}
                                onChange={(e) =>
                                  handleReallocateInForm(instance.instanceKey, slot.id, e.target.value, instance)
                                }
                                className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500/20 cursor-pointer"
                              >
                                <option value="">⚠️ Laisser l'AESH disponible (sans réaffectation pour ce jour)</option>
                                {candidates.map((c) => (
                                  <option key={c.student.id} value={c.student.id}>
                                    ⭐ {c.student.firstName} {c.student.lastName} ({c.student.classLevel}) — Déficit MDPH : -{c.stats.deficit}h {c.student.specialNeeds ? `[${c.student.specialNeeds}]` : ''}
                                  </option>
                                ))}
                              </select>

                              {existingRealloc && (
                                <span className="p-1 rounded-lg bg-emerald-100 text-emerald-800" title="Réaffectation confirmée">
                                  <Check className="w-4 h-4" />
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Si AESH : Remplaçant */}
              {formData.personType === 'aesh' && (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-slate-800 font-bold text-xs">
                      Remplaçant(e) AESH assigné(e)
                    </label>
                    {editingAbsence && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsModalOpen(false);
                          setAvailabilitySearchAbsence(editingAbsence);
                          setAvailFilterStatus('all');
                          setAvailSearchQuery('');
                        }}
                        className="text-[11px] font-bold text-emerald-800 hover:text-emerald-950 bg-emerald-100 hover:bg-emerald-200 px-2.5 py-1 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                        title="Ouvrir la matrice des disponibilités"
                      >
                        <Search className="w-3 h-3" />
                        <span>Recherche de disponibilités</span>
                      </button>
                    )}
                  </div>
                  <select
                    value={formData.replacementAeshId || ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        replacementAeshId: e.target.value,
                        status: e.target.value ? 'remplacee' : formData.status,
                      })
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 cursor-pointer"
                  >
                    <option value="">Aucun remplaçant désigné</option>
                    {aeshList
                      .filter((a) => a.id !== formData.personId)
                      .map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.firstName} {a.lastName} ({a.contractHours}h)
                        </option>
                      ))}
                  </select>
                </div>
              )}

              {/* Notes */}
              <div>
                <label className="block text-slate-800 font-bold text-xs mb-1">Notes complémentaires</label>
                <textarea
                  rows={2}
                  value={formData.notes || ''}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Ex: Coordination effectuée avec la vie scolaire, l'élève recevra le soutien en salle d'étude..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/20 text-xs"
                />
              </div>

              {/* Submit Buttons */}
              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-purple-700 hover:bg-purple-800 text-white font-bold rounded-xl shadow-xs transition-colors cursor-pointer text-xs flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingAbsence ? 'Mettre à jour' : 'Enregistrer l\'Absence'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2 : QUICK REALLOCATION MODAL (1-click from card) */}
      {quickReallocTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto custom-modal-scrollbar">
          <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 my-auto max-h-[90vh] flex flex-col">
            <div className="p-4 sm:p-5 bg-gradient-to-r from-purple-800 to-indigo-900 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-white/10 text-white">
                  <Shuffle className="w-5 h-5 text-purple-200" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base">Réaffecter l'AESH sur un autre élève</h3>
                  <p className="text-xs text-purple-200">
                    📅 {quickReallocTarget.slot.formattedDate} • {quickReallocTarget.slot.startTime} - {quickReallocTarget.slot.endTime}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setQuickReallocTarget(null)}
                className="text-purple-300 hover:text-white p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs flex-1 min-h-0 custom-modal-scrollbar">
              <div className="p-3 rounded-2xl bg-purple-50 border border-purple-200 text-purple-950">
                <div className="font-bold mb-1">Détails du créneau libéré :</div>
                <div>Date exacte : <strong>{quickReallocTarget.slot.formattedDate} ({quickReallocTarget.slot.dateStr})</strong></div>
                <div>AESH disponible : <strong>{quickReallocTarget.slot.aeshName}</strong></div>
                <div>
                  {quickReallocTarget.absence.personType === 'student' ? 'Élève absent(e)' : 'Professeur absent'} : <strong>{quickReallocTarget.absence.personName}</strong>
                </div>
                <div>Élève initialement prévu : <strong>{quickReallocTarget.slot.originalStudentName || 'Non spécifié'}</strong></div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-slate-800 font-bold">
                  Élèves prioritaires recommandés pour la réaffectation (besoins MDPH) :
                </label>
                <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                  {getCandidateStudentsForSlot(
                    quickReallocTarget.slot.dayOfWeek,
                    quickReallocTarget.slot.startTime,
                    quickReallocTarget.slot.endTime,
                    quickReallocTarget.slot.originalStudentId
                  ).map(({ student: stu, stats }) => (
                    <div
                      key={stu.id}
                      onClick={() => handleQuickReallocateSave(stu.id)}
                      className="p-3 rounded-2xl bg-white border border-slate-200 hover:border-purple-500 hover:bg-purple-50/50 transition-all cursor-pointer flex items-center justify-between gap-3 shadow-2xs group"
                    >
                      <div>
                        <div className="font-bold text-slate-900 group-hover:text-purple-950 flex items-center gap-1.5">
                          <span>{stu.firstName} {stu.lastName}</span>
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-700">
                            {stu.classLevel}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          MDPH notifié : {stu.mdphHours}h • Actuel : {stats.totalHours}h
                          {stats.deficit > 0 && (
                            <span className="text-amber-700 font-bold ml-1">
                              (Déficit de -{stats.deficit}h)
                            </span>
                          )}
                          {stu.specialNeeds && ` • ${stu.specialNeeds}`}
                        </div>
                      </div>

                      <button
                        type="button"
                        className="px-3 py-1.5 rounded-xl bg-purple-700 text-white font-bold text-[11px] shrink-0 group-hover:bg-purple-800 shadow-xs"
                      >
                        Réaffecter ici
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex justify-end">
                <button
                  type="button"
                  onClick={() => setQuickReallocTarget(null)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3 : RECHERCHE DE DISPONIBILITÉS & REMPLACEMENT AESH (ENLARGED & FULL VERTICAL SCROLL) */}
      {availabilitySearchAbsence && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-slate-950/80 backdrop-blur-xs overflow-y-auto custom-modal-scrollbar">
          <div
            className={`w-full bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto flex flex-col transition-all duration-200 animate-in fade-in zoom-in-95 ${
              isAvailModalMaximized
                ? 'w-[98vw] max-w-none h-[98vh] max-h-[98vh]'
                : 'max-w-6xl xl:max-w-7xl 2xl:max-w-[1560px] h-[94vh] max-h-[96vh]'
            }`}
          >
            {/* Modal Header (Sticky at top) */}
            <div className="p-4 sm:p-5 bg-gradient-to-r from-teal-900 via-emerald-950 to-slate-900 text-white flex items-center justify-between shrink-0 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-white/10 text-emerald-300 border border-white/15">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-extrabold text-base sm:text-lg">
                      Recherche de Disponibilités & Remplacement AESH
                    </h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
                      Temps Réel
                    </span>
                  </div>
                  <p className="text-xs text-teal-200/90 mt-0.5">
                    Remplacement de <strong>{availabilityData.targetAesh ? `${availabilityData.targetAesh.firstName} ${availabilityData.targetAesh.lastName}` : availabilitySearchAbsence.personName}</strong>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAvailModalMaximized(!isAvailModalMaximized)}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-teal-100 hover:text-white transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-semibold border border-white/10"
                  title={isAvailModalMaximized ? "Réduire à la taille standard" : "Agrandir en plein écran"}
                >
                  {isAvailModalMaximized ? (
                    <>
                      <Minimize2 className="w-4 h-4" />
                      <span className="hidden sm:inline">Réduire</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="w-4 h-4" />
                      <span className="hidden sm:inline">Agrandir la fenêtre</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setAvailabilitySearchAbsence(null)}
                  className="text-teal-200 hover:text-white p-2 rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
                  title="Fermer la recherche"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Whole Page Scrollable Body with prominent continuous vertical scrollbar */}
            <div className="flex-1 min-h-0 overflow-y-scroll custom-modal-scrollbar p-4 sm:p-6 space-y-4">
              {/* Context Summary Bar */}
              <div className="p-4 bg-teal-50/70 rounded-2xl border border-teal-100 flex flex-wrap items-center justify-between gap-3 text-xs shadow-2xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1.5 rounded-xl bg-white text-teal-950 font-bold border border-teal-200 flex items-center gap-1.5 shadow-2xs">
                    <Calendar className="w-3.5 h-3.5 text-teal-700" />
                    <span>Du {availabilitySearchAbsence.startDate} au {availabilitySearchAbsence.endDate}</span>
                  </span>

                  <span className="px-3 py-1.5 rounded-xl bg-white text-teal-950 font-bold border border-teal-200 flex items-center gap-1.5 shadow-2xs">
                    <Clock className="w-3.5 h-3.5 text-teal-700" />
                    <span>{availabilityData.impactedSlots.length} créneau(x) à couvrir ({availabilityData.totalHoursToReplace.toFixed(1)}h)</span>
                  </span>
                </div>

                {availabilitySearchAbsence.replacementAeshId && (
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-950 font-bold border border-emerald-300 flex items-center gap-1.5 text-xs shadow-2xs">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Remplaçant(e) actuel(le) : {aeshList.find(a => a.id === availabilitySearchAbsence.replacementAeshId)?.firstName} {aeshList.find(a => a.id === availabilitySearchAbsence.replacementAeshId)?.lastName}</span>
                    </span>
                    <button
                      type="button"
                      onClick={handleRemoveReplacement}
                      className="px-2.5 py-1 text-xs font-bold text-rose-700 hover:text-rose-900 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer border border-rose-200"
                    >
                      Retirer
                    </button>
                  </div>
                )}
              </div>

              {/* Impacted slots to cover */}
              {availabilityData.impactedSlots.length > 0 && (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 text-xs space-y-2.5">
                  <div className="font-bold text-slate-800 flex items-center justify-between">
                    <span className="text-xs sm:text-sm">Créneaux d'accompagnement de l'AESH absente nécessitant une couverture :</span>
                    <span className="text-[11px] text-slate-500 font-normal">
                      Basé sur l'emploi du temps de la période ({availabilityData.impactedSlots.length} créneau(x))
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {availabilityData.impactedSlots.map((slot) => (
                      <span
                        key={slot.instanceKey}
                        className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-700 font-medium flex items-center gap-1.5 shadow-2xs"
                      >
                        <span className="font-bold text-teal-900">{slot.formattedDate}</span>
                        <span className="text-slate-400 font-mono">({slot.assignment.startTime}-{slot.assignment.endTime})</span>
                        <span className="text-slate-900 font-semibold">• {slot.student ? `${slot.student.firstName} ${slot.student.lastName}` : 'Élève'}</span>
                        {slot.assignment.room && <span className="text-slate-400 font-mono">S.{slot.assignment.room}</span>}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Filters Bar & Presence Mode Selector */}
              <div className="p-4 bg-slate-50/80 rounded-2xl border border-slate-200/80 space-y-3">
                {/* Presence Mode Switcher */}
                <div className="bg-teal-900/5 border border-teal-600/20 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-xl bg-teal-700 text-white shadow-2xs">
                      <Briefcase className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <span className="font-extrabold text-teal-950">Filtre d'emploi du temps :</span>
                      <span className="text-slate-600 ml-1">
                        {availPresenceMode === 'schedule_only'
                          ? "Uniquement les AESH présentes ce jour selon leur emploi du temps (recommandé)"
                          : availPresenceMode === 'service_window'
                          ? "Strictement sur site dans leur amplitude horaire (trous de planning)"
                          : "Tous les AESH (y compris hors jours travaillés)"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center bg-white p-1 rounded-xl border border-teal-200/80 shadow-2xs">
                    <button
                      type="button"
                      onClick={() => setAvailPresenceMode('schedule_only')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        availPresenceMode === 'schedule_only'
                          ? 'bg-teal-700 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                      title="Recherche uniquement quand l'AESH a des créneaux prévus ce jour-là"
                    >
                      🎯 Jours travaillés
                    </button>
                    <button
                      type="button"
                      onClick={() => setAvailPresenceMode('service_window')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        availPresenceMode === 'service_window'
                          ? 'bg-teal-700 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                      title="Recherche uniquement dans la plage horaire de présence de l'AESH ce jour-là"
                    >
                      ⏱️ Sur site (Amplitude)
                    </button>
                    <button
                      type="button"
                      onClick={() => setAvailPresenceMode('all_days')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        availPresenceMode === 'all_days'
                          ? 'bg-slate-700 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                      title="Affiche tous les AESH, même si ce jour n'est pas travaillé"
                    >
                      🌐 Tout inclure
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  {/* Search */}
                  <div className="relative flex-1 min-w-[240px]">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={availSearchQuery}
                      onChange={(e) => setAvailSearchQuery(e.target.value)}
                      placeholder="Filtrer par nom, établissement, ou jour (lundi, mardi...)..."
                      className="w-full pl-9 pr-8 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/20 text-slate-800"
                    />
                    {availSearchQuery && (
                      <button
                        type="button"
                        onClick={() => setAvailSearchQuery('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Filter Pills */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setAvailFilterStatus('has_dispo')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                        availFilterStatus === 'has_dispo'
                          ? 'bg-emerald-700 text-white shadow-xs'
                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>⚡ Avec créneaux libres ({availabilityData.candidates.filter(c => c.freeCount > 0).length})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAvailFilterStatus('available')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        availFilterStatus === 'available'
                          ? 'bg-emerald-700 text-white shadow-xs'
                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200'
                      }`}
                    >
                      🟢 100% Libres ({availabilityData.candidates.filter(c => c.isFullyAvailable).length})
                    </button>

                    <button
                      type="button"
                      onClick={() => setAvailFilterStatus('freed_by_absence')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        availFilterStatus === 'freed_by_absence'
                          ? 'bg-amber-600 text-white shadow-xs'
                          : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200'
                      }`}
                    >
                      ✨ Libérées par absence ({availabilityData.candidates.filter(c => c.hasFreedSlots).length})
                    </button>

                    <button
                      type="button"
                      onClick={() => setAvailFilterStatus('all')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        availFilterStatus === 'all'
                          ? 'bg-teal-800 text-white shadow-xs'
                          : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                      }`}
                    >
                      Toutes ({availabilityData.candidates.length})
                    </button>

                    <button
                      type="button"
                      onClick={() => setAvailFilterStatus('present_days')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        availFilterStatus === 'present_days'
                          ? 'bg-teal-700 text-white shadow-xs'
                          : 'bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200'
                      }`}
                    >
                      📅 Présentes ce(s) jour(s) ({availabilityData.candidates.filter(c => c.worksOnSomeImpactedDays).length})
                    </button>

                    <button
                      type="button"
                      onClick={() => setAvailFilterStatus('same_establishment')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        availFilterStatus === 'same_establishment'
                          ? 'bg-blue-700 text-white shadow-xs'
                          : 'bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200'
                      }`}
                    >
                      🏫 Même Établissement ({availabilityData.candidates.filter(c => c.sharesEstablishment).length})
                    </button>

                    <button
                      type="button"
                      onClick={() => setAvailFilterStatus('has_hours')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        availFilterStatus === 'has_hours'
                          ? 'bg-purple-700 text-white shadow-xs'
                          : 'bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200'
                      }`}
                    >
                      ⏳ Heures dispo ({availabilityData.candidates.filter(c => c.remainingHours > 0).length})
                    </button>
                  </div>
                </div>
              </div>

              {/* Raccourcissement de la page : Affichage strict des créneaux libres uniquement */}
              <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-2xl bg-emerald-50/90 border border-emerald-300 shadow-2xs">
                <div className="flex items-center gap-2 font-bold text-emerald-950 text-xs">
                  <Sparkles className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>Disponibilités optimisées : seuls les temps où l'AESH est libre sont affichés (créneaux occupés masqués pour raccourcir la page)</span>
                </div>
                <span className="text-[10.5px] text-emerald-900 bg-white border border-emerald-300 px-2.5 py-0.5 rounded-full font-bold shadow-2xs">
                  ✨ Vue compacte • Temps libres uniquement
                </span>
              </div>

              {/* Candidates List Header */}
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 pt-0.5">
                <span className="flex items-center gap-2">
                  <span>Candidats disponibles ({filteredAvailabilityCandidates.length})</span>
                  <span className="text-[11px] font-normal text-slate-500">
                    Triés par pertinence (libérées par absence, 100% libres, même établissement)
                  </span>
                </span>
                <span className="text-slate-400 font-normal text-[11px] hidden sm:inline">
                  Faites défiler vers le bas pour voir tous les candidats
                </span>
              </div>

              {/* Candidates List with Cards */}
              <div className="space-y-3">
                {filteredAvailabilityCandidates.length === 0 ? (
                  <div className="p-8 text-center bg-slate-50 rounded-3xl border border-slate-200/80 my-4">
                    <UserCheck className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <h4 className="text-sm font-bold text-slate-700">Aucun(e) candidat(e) ne correspond aux filtres</h4>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                      Essayez de réinitialiser la recherche ou de changer le mode d'emploi du temps.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setAvailFilterStatus('all');
                        setAvailSearchQuery('');
                        setAvailPresenceMode('schedule_only');
                      }}
                      className="mt-3 px-3.5 py-1.5 text-xs font-bold text-teal-800 bg-teal-100 hover:bg-teal-200 rounded-xl transition-colors cursor-pointer"
                    >
                      Réinitialiser les filtres
                    </button>
                  </div>
                ) : (
                  filteredAvailabilityCandidates.map(({
                    cand,
                    candWeeklyHours,
                    remainingHours,
                    candWorkingDays,
                    worksOnAllImpactedDays,
                    worksOnSomeImpactedDays,
                    isCandAbsent,
                    slotResults,
                    freeCount,
                    totalCount,
                    isFullyAvailable,
                    isPartiallyAvailable,
                    hasFreedSlots,
                    sharesEstablishment,
                    candEstablishments,
                    isCurrentlyAssigned,
                  }) => {
                    return (
                      <div
                        key={cand.id}
                        className={`p-4 sm:p-5 rounded-3xl border transition-all space-y-3.5 ${
                          isCurrentlyAssigned
                            ? 'bg-emerald-50/90 border-emerald-400 ring-2 ring-emerald-500/20 shadow-xs'
                            : isFullyAvailable
                            ? 'bg-white border-emerald-200/90 hover:border-emerald-400 shadow-2xs hover:shadow-xs'
                            : isPartiallyAvailable
                            ? 'bg-white border-amber-200/90 hover:border-amber-400 shadow-2xs'
                            : 'bg-slate-50/80 border-slate-200 opacity-80'
                        }`}
                      >
                        {/* Top Header of Candidate Card */}
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div
                              className="w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-white shadow-2xs shrink-0"
                              style={{ backgroundColor: cand.color || '#0d9488' }}
                            >
                              {cand.firstName.charAt(0)}{cand.lastName.charAt(0)}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <h4 className="font-extrabold text-slate-900 text-sm">
                                  {cand.firstName} {cand.lastName}
                                </h4>
                                {isCurrentlyAssigned && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-950 border border-emerald-300">
                                    ⭐ Assigné(e)
                                  </span>
                                )}
                                {hasFreedSlots && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-950 border border-amber-300 flex items-center gap-1 shadow-2xs" title="Cette AESH est libérée d'un accompagnement sur ces dates grâce à l'absence d'un prof ou d'un élève">
                                    <Sparkles className="w-3 h-3 text-amber-700" /> Libérée par absence
                                  </span>
                                )}
                                {sharesEstablishment && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-900 border border-blue-200 flex items-center gap-0.5" title="Même établissement que l'absence">
                                    <Building2 className="w-3 h-3 text-blue-700" />
                                    <span>Même Établissement</span>
                                  </span>
                                )}
                              </div>

                              <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2 mt-0.5">
                                <span>Contrat : <strong>{cand.contractHours}h</strong></span>
                                <span>•</span>
                                <span>Planifié : <strong>{candWeeklyHours.toFixed(1)}h</strong></span>
                                <span>•</span>
                                <span className={remainingHours > 0 ? 'text-teal-700 font-bold' : 'text-slate-400'}>
                                  Buffer : {remainingHours > 0 ? `+${remainingHours.toFixed(1)}h dispo` : '0h libre'}
                                </span>
                              </div>

                              {/* Working Days Badges */}
                              <div className="flex flex-wrap items-center gap-1 text-[11px] mt-1.5">
                                <span className="text-slate-400 font-medium text-[10px]">Planning hebdo :</span>
                                {candWorkingDays.length === 0 ? (
                                  <span className="text-slate-400 italic text-[10px]">Aucun créneau planifié</span>
                                ) : (
                                  candWorkingDays.map((d) => (
                                    <span
                                      key={d}
                                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                        availabilityData.impactedDays.includes(d)
                                          ? 'bg-teal-100 text-teal-900 border border-teal-300'
                                          : 'bg-slate-100 text-slate-600'
                                      }`}
                                      title={`Travaille le ${DAY_LABELS[d]}`}
                                    >
                                      {DAY_LABELS_SHORT[d]}
                                    </span>
                                  ))
                                )}
                                {worksOnAllImpactedDays && (
                                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-900 border border-emerald-300 flex items-center gap-0.5">
                                    <Check className="w-3 h-3 text-emerald-600" /> Présente sur les dates
                                  </span>
                                )}
                                {!worksOnSomeImpactedDays && candWorkingDays.length > 0 && (
                                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-0.5">
                                    <AlertTriangle className="w-3 h-3 text-amber-600" /> Hors planning sur ces dates
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Availability Pill */}
                          <div>
                            {isCandAbsent ? (
                              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 border border-rose-200 flex items-center gap-1">
                                ⚠️ En absence sur ces dates
                              </span>
                            ) : cand.status !== 'actif' ? (
                              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-200 text-slate-800">
                                Statut : {cand.status}
                              </span>
                            ) : isFullyAvailable ? (
                              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300 flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                                <span>100% Disponible ({totalCount === 0 ? 'Tous créneaux' : `${freeCount}/${totalCount} libres`})</span>
                              </span>
                            ) : isPartiallyAvailable ? (
                              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5 text-amber-700" />
                                <span>Partiellement disponible ({freeCount}/${totalCount} libres)</span>
                              </span>
                            ) : (
                              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-200 text-slate-700 border border-slate-300">
                                Indisponible (Conflits ou non présent)
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Establishments Badges */}
                        {candEstablishments.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1 text-[11px]">
                            <span className="text-slate-400 font-medium">Affectations :</span>
                            {candEstablishments.map((e) => (
                              <span
                                key={e.id}
                                className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium text-[10px]"
                              >
                                {e.name} {e.city ? `(${e.city})` : ''}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Slot by Slot Details — Affichage UNIQUEMENT des temps où l'AESH est libre */}
                        {(() => {
                          const freeSlots = slotResults.filter((s) => s.isFree);

                          if (freeSlots.length === 0) {
                            return null;
                          }

                          return (
                            <div className="pt-2 border-t border-slate-100 space-y-1.5">
                              <div className="text-[11px] font-bold text-emerald-800 flex items-center justify-between">
                                <span className="flex items-center gap-1.5">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>
                                    Temps où l'AESH est libre ({freeSlots.length} créneau{freeSlots.length > 1 ? 'x' : ''}) :
                                  </span>
                                </span>
                                <span className="text-[10px] text-slate-400 font-medium hidden sm:inline">
                                  (Créneaux occupés masqués pour raccourcir la vue)
                                </span>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                {freeSlots.map(({ instanceKey, slot, reason, freedType, freedPersonName, dayStart, dayEnd }) => (
                                  <div
                                    key={instanceKey}
                                    className={`p-2 rounded-xl text-[11px] border flex items-center justify-between gap-1.5 ${
                                      reason === 'freed_by_absence'
                                        ? 'bg-amber-50/80 border-amber-300 text-amber-950 shadow-2xs'
                                        : 'bg-emerald-50/80 border-emerald-300 text-emerald-950 shadow-2xs'
                                    }`}
                                  >
                                    <div className="flex items-center gap-1.5">
                                      <span className="font-bold">{slot.formattedDate}</span>
                                      <span className="font-mono text-[10px] text-slate-700 font-semibold">({slot.assignment.startTime}-{slot.assignment.endTime})</span>
                                    </div>
                                    <div className="text-right shrink-0">
                                      {reason === 'freed_by_absence' ? (
                                        <span
                                          className="font-bold text-emerald-900 text-[10px] flex items-center gap-1 bg-emerald-100/90 px-2 py-0.5 rounded-md border border-emerald-300 shadow-2xs"
                                          title={`Libéré(e) car ${freedType === 'student' ? 'l’élève' : 'le professeur'} ${freedPersonName} est absent(e)`}
                                        >
                                          <Sparkles className="w-3 h-3 text-emerald-700" />
                                          <span>Libéré(e) ({freedType === 'student' ? 'Élève' : 'Prof'} absent : {freedPersonName})</span>
                                        </span>
                                      ) : (
                                        <span className="font-bold text-emerald-800 text-[10px] flex items-center gap-0.5 bg-emerald-100/70 px-2 py-0.5 rounded-md border border-emerald-200">
                                          <Check className="w-3 h-3 text-emerald-600" />
                                          <span>{reason === 'free_service_window' ? `Libre sur site (${dayStart}-${dayEnd})` : 'Libre'}</span>
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        })()}

                        {/* Action Button */}
                        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                          <div className="text-xs text-slate-500 max-w-xl">
                            {isCurrentlyAssigned
                              ? 'Cette AESH est actuellement enregistrée comme remplaçante.'
                              : isFullyAvailable
                              ? 'Recommandée : présente et disponible dans son emploi du temps sur tous les créneaux.'
                              : hasFreedSlots
                              ? 'Recommandée : libérée de son créneau habituel par l\'absence d\'un professeur ou d\'un élève.'
                              : !worksOnSomeImpactedDays
                              ? 'Hors emploi du temps : cette AESH n\'a aucun créneau prévu sur ces jours.'
                              : isPartiallyAvailable
                              ? 'Attention : disponible sur certains créneaux mais indisponible sur d\'autres.'
                              : 'Forte indisponibilité ou conflits sur ces heures.'}
                          </div>

                          <div>
                            {isCurrentlyAssigned ? (
                              <button
                                type="button"
                                onClick={handleRemoveReplacement}
                                className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-xl text-xs transition-colors cursor-pointer border border-rose-200 flex items-center gap-1.5"
                              >
                                <X className="w-3.5 h-3.5" />
                                <span>Retirer le remplacement</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleAssignReplacement(cand.id)}
                                className={`px-4 py-2 font-bold rounded-xl text-xs shadow-xs transition-all cursor-pointer flex items-center gap-1.5 ${
                                  isFullyAvailable
                                    ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                                    : isPartiallyAvailable
                                    ? 'bg-amber-600 hover:bg-amber-700 text-white'
                                    : 'bg-slate-700 hover:bg-slate-800 text-white'
                                }`}
                              >
                                <UserCheck className="w-4 h-4" />
                                <span>Assigner comme remplaçant(e)</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Modal Footer (Sticky at bottom) */}
            <div className="p-4 border-t border-slate-200 bg-slate-50/95 flex items-center justify-between shrink-0 shadow-xs">
              <span className="text-xs text-slate-500">
                L'assignation d'un(e) remplaçant(e) met à jour le statut de l'absence et synchronise automatiquement le planning.
              </span>
              <button
                type="button"
                onClick={() => setAvailabilitySearchAbsence(null)}
                className="px-4 py-2 bg-slate-200/80 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold cursor-pointer transition-colors shadow-2xs"
              >
                Fermer la recherche
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
