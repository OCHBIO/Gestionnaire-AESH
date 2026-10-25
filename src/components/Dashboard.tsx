import React, { useState, useMemo } from 'react';
import {
  Users2,
  GraduationCap,
  Building2,
  Briefcase,
  AlertTriangle,
  Clock,
  CheckCircle2,
  TrendingUp,
  Plus,
  ArrowRight,
  ShieldCheck,
  Calendar,
  Sparkles,
  School,
  Landmark,
  FileText,
  Info,
  X,
  Layers,
  Award,
  Database,
  Search,
  FileSpreadsheet,
  Download,
  Printer,
  Upload,
  Palmtree,
} from 'lucide-react';
import { getUpcomingHoliday } from '../data/schoolHolidays';
import {
  downloadAllClassesScheduleExcel,
  openAllClassesSchedulePDF,
  downloadNewStudentsTemplate,
  downloadNewTeachersTemplate,
  downloadNewAeshTemplate,
} from '../utils/exportHelpers';
import { ImportType } from './BatchImportModal';
import {
  Establishment,
  Aesh,
  Student,
  Teacher,
  Assignment,
  Absence,
  ActiveTab,
  DayOfWeek,
  SchoolEvent,
} from '../types';
import { calculateSlotHours, calculateTotalHours } from '../utils/hoursCalculator';
import { UserSessionProfile } from '../data/academies';
import { TechArchitectureModal } from './TechArchitectureModal';

interface DashboardProps {
  establishments: Establishment[];
  aeshList: Aesh[];
  students: Student[];
  teachers: Teacher[];
  assignments: Assignment[];
  absences: Absence[];
  events?: SchoolEvent[];
  setActiveTab: (tab: ActiveTab) => void;
  onOpenQuickModal: (type: 'establishment' | 'aesh' | 'student' | 'teacher' | 'assignment' | 'absence') => void;
  onOpenBatchImport?: (type?: ImportType) => void;
  userSession?: UserSessionProfile | null;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  establishments,
  aeshList,
  students,
  teachers,
  assignments,
  absences,
  events = [],
  setActiveTab,
  onOpenQuickModal,
  onOpenBatchImport,
  userSession,
  searchQuery = '',
  onSearchChange,
}) => {
  const currentPialName =
    userSession?.pialName ||
    establishments.find((e) => e.pialName)?.pialName ||
    'PIAL Coordinateur';
  const currentAcademyName = userSession?.academyName || 'Académie';

  const [showInstitutionalGuide, setShowInstitutionalGuide] = useState(false);
  const [showTechModal, setShowTechModal] = useState(false);

  // Breakdown by educational degree (1er degré / 2nd degré Collèges / 2nd degré Lycées)
  const primaryEstablishments = establishments.filter((e) => e.type === 'ecole_maternelle' || e.type === 'ecole_elementaire');
  const collegeEstablishments = establishments.filter((e) => e.type === 'college');
  const lyceeEstablishments = establishments.filter((e) => e.type === 'lycee' || e.type === 'lycee_pro' || e.type === 'cite_scolaire');

  const primaryStudents = students.filter((s) => {
    const est = establishments.find((e) => e.id === s.establishmentId);
    return est?.type === 'ecole_maternelle' || est?.type === 'ecole_elementaire';
  });
  const collegeStudents = students.filter((s) => {
    const est = establishments.find((e) => e.id === s.establishmentId);
    return est?.type === 'college';
  });
  const lyceeStudents = students.filter((s) => {
    const est = establishments.find((e) => e.id === s.establishmentId);
    return est?.type === 'lycee' || est?.type === 'lycee_pro' || est?.type === 'cite_scolaire';
  });

  const primaryHours = calculateTotalHours(assignments.filter((a) => {
    const est = establishments.find((e) => e.id === a.establishmentId);
    return est?.type === 'ecole_maternelle' || est?.type === 'ecole_elementaire';
  }));
  const collegeHours = calculateTotalHours(assignments.filter((a) => {
    const est = establishments.find((e) => e.id === a.establishmentId);
    return est?.type === 'college';
  }));
  const lyceeHours = calculateTotalHours(assignments.filter((a) => {
    const est = establishments.find((e) => e.id === a.establishmentId);
    return est?.type === 'lycee' || est?.type === 'lycee_pro' || est?.type === 'cite_scolaire';
  }));

  // Operational Calculations
  const activeAesh = aeshList.filter((a) => a.status === 'actif');
  const activeStudents = students.filter((s) => s.active);
  const activeAbsences = absences.filter((a) => a.status !== 'remplacee');

  // Total Contract Hours
  const totalContractHours = aeshList.reduce((acc, curr) => acc + (curr.contractHours || 0), 0);

  // Total MDPH Hours required
  const totalMdphHours = students.reduce((acc, curr) => acc + (curr.mdphHours || 0), 0);

  // Total Assigned Hours from slots considering week periodicity (Toutes = 1h, Q1/Q2 = 0.5h)
  const totalAssignedHours = calculateTotalHours(assignments);

  // Coverage percentage
  const coverageRate = totalMdphHours > 0
    ? Math.min(100, Math.round((totalAssignedHours / totalMdphHours) * 100))
    : 100;

  // School Holidays calculation & Vacation Period detection
  const holidayStatus = useMemo(() => getUpcomingHoliday(events), [events]);
  const isHolidayOngoing = holidayStatus.status === 'ongoing' && !!holidayStatus.holiday;
  const currentHoliday = holidayStatus.holiday;

  const vacancesEvents = useMemo(
    () => events.filter((e) => e.eventType === 'vacances' || e.title.toLowerCase().includes('vacances')),
    [events]
  );

  // Determine today's day of week in French
  const daysMap: Record<number, DayOfWeek> = {
    1: 'lundi',
    2: 'mardi',
    3: 'mercredi',
    4: 'jeudi',
    5: 'vendredi',
    6: 'samedi',
    0: 'lundi', // fallback for sunday
  };
  const currentDayIndex = new Date().getDay();
  const currentDayName = daysMap[currentDayIndex] || 'lundi';

  // Day to display: if school holiday is active, display the return-to-school day (e.g. 'lundi')
  // Otherwise, display today's day
  const displayDayName: DayOfWeek = isHolidayOngoing
    ? holidayStatus.rentreeDayOfWeek
    : currentDayName;

  // Today's assignments (strictly for today's day)
  const todayAssignments = assignments.filter((a) => a.dayOfWeek === currentDayName);

  // Active slots to display on dashboard (rentrée day if holiday, today if regular school session)
  const displayAssignments = useMemo(() => {
    return assignments
      .filter((a) => a.dayOfWeek === displayDayName)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [assignments, displayDayName]);

  // Vigilance alerts
  const underAssignedStudents = students.filter((s) => {
    const studentSlots = assignments.filter((a) => a.studentId === s.id);
    const studentHours = calculateTotalHours(studentSlots);
    return studentHours < s.mdphHours;
  });

  // Global search filtering across all entities when user types in the search bar
  const trimmedSearch = searchQuery.trim().toLowerCase();
  const isSearching = trimmedSearch.length > 0;

  const matchedAesh = isSearching
    ? aeshList.filter(
        (a) =>
          `${a.firstName} ${a.lastName}`.toLowerCase().includes(trimmedSearch) ||
          (a.email && a.email.toLowerCase().includes(trimmedSearch)) ||
          (a.phone && a.phone.toLowerCase().includes(trimmedSearch))
      )
    : [];

  const matchedStudents = isSearching
    ? students.filter(
        (s) =>
          `${s.firstName} ${s.lastName}`.toLowerCase().includes(trimmedSearch) ||
          (s.classLevel && s.classLevel.toLowerCase().includes(trimmedSearch)) ||
          (s.specialNeeds && s.specialNeeds.toLowerCase().includes(trimmedSearch))
      )
    : [];

  const matchedEstablishments = isSearching
    ? establishments.filter(
        (e) =>
          e.name.toLowerCase().includes(trimmedSearch) ||
          (e.city && e.city.toLowerCase().includes(trimmedSearch)) ||
          (e.postalCode && e.postalCode.includes(trimmedSearch))
      )
    : [];

  const matchedTeachers = isSearching
    ? teachers.filter(
        (t) =>
          `${t.firstName} ${t.lastName}`.toLowerCase().includes(trimmedSearch) ||
          (t.subject && t.subject.toLowerCase().includes(trimmedSearch)) ||
          (t.email && t.email.toLowerCase().includes(trimmedSearch))
      )
    : [];

  const totalMatchesCount =
    matchedAesh.length +
    matchedStudents.length +
    matchedEstablishments.length +
    matchedTeachers.length;

  // ==========================================
  // VUE SPÉCIFIQUE & SIMPLIFIÉE POUR LES AESH
  // (Pas de gestion administrative globale, focus sur :
  //  1. Déclarer une absence
  //  2. Importer son emploi du temps personnel
  //  3. Consulter ses créneaux et ses élèves)
  // ==========================================
  const isAeshRole = userSession?.role === 'aesh';

  const currentAesh = useMemo(() => {
    if (!isAeshRole) return null;
    if (userSession?.aeshId) {
      const match = aeshList.find((a) => a.id === userSession.aeshId);
      if (match) return match;
    }
    if (userSession?.email) {
      const match = aeshList.find(
        (a) => a.email && a.email.toLowerCase() === userSession.email.toLowerCase()
      );
      if (match) return match;
    }
    if (userSession?.name) {
      const match = aeshList.find(
        (a) =>
          `${a.firstName} ${a.lastName}`.toLowerCase() ===
          userSession.name.toLowerCase()
      );
      if (match) return match;
    }
    return aeshList[0] || null;
  }, [isAeshRole, userSession, aeshList]);

  const myAssignments = useMemo(() => {
    if (!currentAesh) return [];
    return assignments.filter((a) => a.aeshId === currentAesh.id);
  }, [assignments, currentAesh]);

  const myTodayAssignments = useMemo(() => {
    return myAssignments
      .filter((a) => a.dayOfWeek === currentDayName)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [myAssignments, currentDayName]);

  const myDisplayAssignments = useMemo(() => {
    return myAssignments
      .filter((a) => a.dayOfWeek === displayDayName)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [myAssignments, displayDayName]);

  const myAbsences = useMemo(() => {
    if (!currentAesh) return [];
    return absences.filter(
      (abs) =>
        abs.personType === 'aesh' &&
        (abs.personId === currentAesh.id ||
          abs.personName.toLowerCase().includes(currentAesh.lastName.toLowerCase()))
    );
  }, [absences, currentAesh]);

  const myTotalHours = useMemo(() => {
    return calculateTotalHours(myAssignments);
  }, [myAssignments]);

  const myContractHours = currentAesh?.contractHours || 24;
  const myComplianceRate = myContractHours > 0
    ? Math.min(100, Math.round((myTotalHours / myContractHours) * 100))
    : 100;

  const myStudents = useMemo(() => {
    const studentIds = Array.from(new Set(myAssignments.map((a) => a.studentId)));
    return students.filter((s) => studentIds.includes(s.id));
  }, [myAssignments, students]);

  const myEstablishments = useMemo(() => {
    const estIds = Array.from(new Set(myAssignments.map((a) => a.establishmentId)));
    return establishments.filter((e) => estIds.includes(e.id));
  }, [myAssignments, establishments]);

  if (isAeshRole) {
    const aeshDisplayName = currentAesh
      ? `${currentAesh.firstName} ${currentAesh.lastName}`
      : userSession?.name || 'AESH';

    return (
      <div className="space-y-6">
        {/* Banner Espace Personnel AESH */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-900 p-6 md:p-8 text-white shadow-xl shadow-emerald-950/20 border border-emerald-700/40">
          <div className="absolute right-0 top-0 -mt-10 -mr-10 w-72 h-72 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />
          <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-700/60 border border-emerald-500/40 text-emerald-200 text-xs font-semibold">
                  <Briefcase className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Mon Espace AESH • {currentPialName}</span>
                </div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/25 border border-teal-400/40 text-teal-200 text-xs font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-teal-300" />
                  <span>{currentAcademyName}</span>
                </div>
              </div>
              <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
                Bonjour, {aeshDisplayName} 👋
              </h2>
              <p className="text-emerald-100/90 text-sm leading-relaxed">
                Bienvenue sur votre portail d'accompagnement. Vous pouvez directement déclarer une absence, importer votre emploi du temps et consulter vos créneaux d'accompagnement.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-2 text-xs text-emerald-200/90">
                <span className="inline-flex items-center gap-1 bg-emerald-950/40 px-2.5 py-1 rounded-lg border border-emerald-700/40">
                  <Clock className="w-3.5 h-3.5 text-emerald-400" />
                  Contrat : <strong className="text-white">{myContractHours}h / semaine</strong>
                </span>
                <span className="inline-flex items-center gap-1 bg-emerald-950/40 px-2.5 py-1 rounded-lg border border-emerald-700/40">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Planifié : <strong className="text-white">{myTotalHours}h</strong> ({myComplianceRate}%)
                </span>
                {myEstablishments.length > 0 && (
                  <span className="inline-flex items-center gap-1 bg-emerald-950/40 px-2.5 py-1 rounded-lg border border-emerald-700/40">
                    <School className="w-3.5 h-3.5 text-emerald-400" />
                    {myEstablishments.map((e) => e.name).join(' • ')}
                  </span>
                )}
              </div>
            </div>

            {/* Quick Status Box */}
            <div className="bg-emerald-950/60 backdrop-blur-md rounded-2xl p-5 border border-emerald-600/40 shadow-inner flex flex-col gap-3 min-w-[240px]">
              <span className="text-xs uppercase tracking-wider text-emerald-300 font-bold">Statut de service</span>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-sm font-semibold text-white">En poste & Actif</span>
              </div>
              <div className="w-full bg-emerald-900/60 rounded-full h-2 overflow-hidden border border-emerald-700/40">
                <div
                  className="bg-emerald-400 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, myComplianceRate)}%` }}
                />
              </div>
              <span className="text-xs text-emerald-300/80">
                {myTotalHours}h planifiées sur vos {myContractHours}h contractuelles
              </span>
            </div>
          </div>
        </div>

        {/* 2 ACTIONS PRINCIPALES POUR L'AESH (Import EDT & Déclaration Absence) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Action 1 : Importer son emploi du temps */}
          <div className="relative group overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/30 dark:to-teal-950/30 border-2 border-emerald-300 dark:border-emerald-700/50 p-6 shadow-md hover:shadow-xl transition-all duration-200">
            <div className="flex items-start justify-between gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-lg shadow-emerald-600/30 shrink-0">
                <Upload className="w-6 h-6" />
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-200 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200">
                <FileSpreadsheet className="w-3.5 h-3.5" />
                Excel / PDF
              </span>
            </div>
            <div className="mt-4 space-y-2">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Importer mon Emploi du Temps Personnel
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Importez votre grille horaire hebdomadaire ou votre export Pronote/EDT en format Excel (.xlsx, .csv) ou PDF. Vos créneaux seront automatiquement affectés à votre profil.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-emerald-200/60 dark:border-emerald-800/40 flex items-center justify-between">
              <button
                onClick={() => onOpenBatchImport?.('classes_schedule')}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-bold text-sm shadow-md shadow-emerald-600/25 transition-all cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>Importer mon planning maintenant</span>
                <ArrowRight className="w-4 h-4 ml-1" />
              </button>
            </div>
          </div>

          {/* Action 2 : Déclarer une absence */}
          <div className="relative group overflow-hidden rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/30 border-2 border-amber-300 dark:border-amber-700/50 p-6 shadow-md hover:shadow-xl transition-all duration-200">
            <div className="flex items-start justify-between gap-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-600 text-white flex items-center justify-center shadow-lg shadow-amber-600/30 shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-200 text-amber-800 dark:bg-amber-900 dark:text-amber-200">
                <Calendar className="w-3.5 h-3.5" />
                Formulaire Direct
              </span>
            </div>
            <div className="mt-4 space-y-2">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Déclarer une Absence ou un Arrêt
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Signalez un arrêt maladie, une formation, une garde d'enfant malade ou une absence autorisée. La coordination PIAL sera alertée pour organiser les remplacements nécessaires.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-amber-200/60 dark:border-amber-800/40 flex items-center justify-between">
              <button
                onClick={() => onOpenQuickModal('absence')}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-amber-600 hover:bg-amber-700 active:scale-[0.98] text-white font-bold text-sm shadow-md shadow-amber-600/25 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Déclarer une nouvelle absence</span>
                <ArrowRight className="w-4 h-4 ml-1" />
              </button>
            </div>
          </div>
        </div>

        {/* 4 Indicateurs Personnels */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Heures & Contrat */}
          <div className="bg-white dark:bg-slate-800/90 rounded-2xl p-5 border border-slate-200 dark:border-slate-700/60 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Volume Horaire</span>
              <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 flex items-center justify-center">
                <Clock className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl font-black text-slate-900 dark:text-white">{myTotalHours}h</span>
              <span className="text-xs font-semibold text-slate-500">/ {myContractHours}h contrat</span>
            </div>
            <div className="mt-2 w-full bg-slate-100 dark:bg-slate-700 rounded-full h-1.5 overflow-hidden">
              <div
                className={`h-1.5 rounded-full ${myComplianceRate >= 90 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                style={{ width: `${Math.min(100, myComplianceRate)}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              {myComplianceRate}% du contrat hebdomadaire
            </p>
          </div>

          {/* Élèves suivis */}
          <div className="bg-white dark:bg-slate-800/90 rounded-2xl p-5 border border-slate-200 dark:border-slate-700/60 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Élèves Suivis</span>
              <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-900/40 text-blue-600 flex items-center justify-center">
                <GraduationCap className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl font-black text-slate-900 dark:text-white">{myStudents.length}</span>
              <span className="text-xs font-semibold text-slate-500">élève(s) notifié(s)</span>
            </div>
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              Accompagnements individuels ou mutualisés
            </p>
          </div>

          {/* Créneaux du jour ou de la rentrée */}
          <div className="bg-white dark:bg-slate-800/90 rounded-2xl p-5 border border-slate-200 dark:border-slate-700/60 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                {isHolidayOngoing ? `Rentrée (${holidayStatus.rentreeDayOfWeek})` : `Aujourd'hui (${currentDayName})`}
              </span>
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${isHolidayOngoing ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' : 'bg-teal-100 dark:bg-teal-900/40 text-teal-600'}`}>
                {isHolidayOngoing ? <Palmtree className="w-5 h-5" /> : <Calendar className="w-5 h-5" />}
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl font-black text-slate-900 dark:text-white">{myDisplayAssignments.length}</span>
              <span className="text-xs font-semibold text-slate-500">
                créneau(x) ({calculateTotalHours(myDisplayAssignments)}h)
              </span>
            </div>
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              {isHolidayOngoing ? `Prévus pour la rentrée du ${holidayStatus.rentreeFormattedDate}` : 'Prévus au planning pour la journée'}
            </p>
          </div>

          {/* Prochaines vacances ou vacances en cours */}
          <div className="bg-white dark:bg-slate-800/90 rounded-2xl p-5 border border-slate-200 dark:border-slate-700/60 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                {isHolidayOngoing ? 'Vacances en Cours' : 'Prochaines Vacances'}
              </span>
              <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-900/40 text-amber-600 flex items-center justify-center">
                <Palmtree className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-base font-bold text-slate-900 dark:text-white truncate">
                {currentHoliday?.title || holidayStatus.holiday?.title || 'Vacances de la Toussaint'}
              </p>
              <p className="text-xs text-amber-600 dark:text-amber-400 font-semibold mt-1">
                {isHolidayOngoing
                  ? `Reprise le ${holidayStatus.rentreeFormattedDate} (dans ${holidayStatus.daysUntilRentree}j)`
                  : holidayStatus.status === 'upcoming'
                  ? `Dans ${holidayStatus.daysDifference} jour(s)`
                  : 'Zone PIAL'}
              </p>
            </div>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 truncate">
              {currentHoliday ? `Du ${currentHoliday.startDate} au ${currentHoliday.endDate}` : 'Calendrier national'}
            </p>
          </div>
        </div>

        {/* PLANNING DU JOUR OU DE LA RENTRÉE POUR L'AESH */}
        <div className="bg-white dark:bg-slate-800/90 rounded-3xl p-6 border border-slate-200 dark:border-slate-700/60 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-700/60">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  {isHolidayOngoing
                    ? `Mes Créneaux du jour de la rentrée (${holidayStatus.rentreeFormattedDate})`
                    : `Mes Créneaux d'Aujourd'hui (${currentDayName.charAt(0).toUpperCase() + currentDayName.slice(1)})`}
                </h3>
                {isHolidayOngoing ? (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300 border border-amber-300">
                    🌴 {currentHoliday?.title || 'Vacances de la Toussaint'} (reprise dans {holidayStatus.daysUntilRentree} jours)
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                    {myDisplayAssignments.length} intervention(s)
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {isHolidayOngoing
                  ? `Établissements fermés aux élèves • ${myDisplayAssignments.length} accompagnement(s) prévus pour votre jour de reprise (${holidayStatus.rentreeDayOfWeek})`
                  : `Uniquement vos créneaux d'accompagnement personnels planifiés ce jour`}
              </p>
            </div>
            <button
              onClick={() => setActiveTab('schedule')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all cursor-pointer shrink-0"
            >
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              <span>Voir mon planning de la semaine complète</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Bannière explicative vacances scolaires */}
          {isHolidayOngoing && (
            <div className="p-4 rounded-2xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-700/50 text-amber-950 dark:text-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-200 dark:bg-amber-900/60 text-amber-900 dark:text-amber-300 flex items-center justify-center shrink-0">
                  <Palmtree className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-extrabold text-sm text-amber-900 dark:text-amber-100">
                      {currentHoliday?.title || 'Vacances de la Toussaint'}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-amber-200 text-amber-900 dark:bg-amber-800 dark:text-amber-100">
                      Du {currentHoliday?.startDate} au {currentHoliday?.endDate}
                    </span>
                  </div>
                  <p className="text-xs text-amber-800 dark:text-amber-300/90 mt-0.5">
                    Période de vacances scolaires. Les établissements sont fermés aux élèves. Vos accompagnements reprendront officiellement le <strong>{holidayStatus.rentreeFormattedDate}</strong> (dans {holidayStatus.daysUntilRentree} jours).
                  </p>
                </div>
              </div>
              <button
                onClick={() => setActiveTab('events')}
                className="shrink-0 text-xs font-bold text-amber-900 dark:text-amber-200 bg-amber-200/80 hover:bg-amber-300/80 dark:bg-amber-900/60 dark:hover:bg-amber-800 px-3 py-1.5 rounded-xl transition-all cursor-pointer"
              >
                Calendrier scolaire →
              </button>
            </div>
          )}

          {myDisplayAssignments.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <p className="text-base font-bold text-slate-800 dark:text-white">
                {isHolidayOngoing
                  ? `Aucun créneau d'accompagnement prévu pour le jour de rentrée (${holidayStatus.rentreeFormattedDate})`
                  : `Aucun créneau d'accompagnement prévu aujourd'hui (${currentDayName})`}
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {isHolidayOngoing
                  ? 'Vous n\'avez pas d\'intervention programmée pour cette journée de reprise. Vous pouvez vérifier l\'ensemble de votre emploi du temps ou importer vos créneaux.'
                  : 'Vous n\'avez pas de créneau attribué pour cette journée dans votre planning. Vous pouvez consulter l\'ensemble de votre semaine ou importer vos créneaux.'}
              </p>
              <div className="pt-2 flex justify-center gap-3">
                <button
                  onClick={() => setActiveTab('schedule')}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs"
                >
                  Ouvrir mon planning complet
                </button>
                <button
                  onClick={() => onOpenBatchImport?.('classes_schedule')}
                  className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold transition-all"
                >
                  Importer mon emploi du temps
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {myDisplayAssignments.map((slot) => {
                const student = students.find((s) => s.id === slot.studentId);
                const est = establishments.find((e) => e.id === slot.establishmentId);
                const teacher = teachers.find((t) => t.id === slot.teacherId);
                const slotDuration = calculateSlotHours(slot.startTime, slot.endTime);

                return (
                  <div
                    key={slot.id}
                    className="p-4 rounded-2xl border border-slate-200 dark:border-slate-700/70 bg-slate-50/70 dark:bg-slate-800/50 hover:border-emerald-400 dark:hover:border-emerald-600 transition-all flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 font-black text-sm">
                        <Clock className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{slot.startTime} - {slot.endTime}</span>
                        <span className="text-xs font-semibold opacity-75">({slotDuration}h)</span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200">
                        {isHolidayOngoing ? `Rentrée : ${holidayStatus.rentreeDayOfWeek}` : (slot.weekType && slot.weekType !== 'Toutes' ? slot.weekType : slot.dayOfWeek)}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white text-sm">
                        <GraduationCap className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>{student ? `${student.firstName} ${student.lastName}` : 'Élève'}</span>
                        {student?.classLevel && (
                          <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                            {student.classLevel}
                          </span>
                        )}
                      </div>
                      {student?.specialNeeds && (
                        <p className="text-xs text-amber-700 dark:text-amber-400 line-clamp-1 italic">
                          Besoins : {student.specialNeeds}
                        </p>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/50 text-xs space-y-1 text-slate-600 dark:text-slate-400">
                      <div className="flex items-center gap-1.5 truncate">
                        <School className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{est?.name || 'Établissement'}</span>
                      </div>
                      {teacher && (
                        <div className="flex items-center gap-1.5 truncate text-slate-500">
                          <Users2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">Prof. {teacher.firstName} {teacher.lastName} {teacher.subject ? `(${teacher.subject})` : ''}</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 2 Colonnes : Mes Élèves & Mes Absences */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Colonne 1 : Mes Élèves Accompagnés */}
          <div className="bg-white dark:bg-slate-800/90 rounded-3xl p-6 border border-slate-200 dark:border-slate-700/60 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-700/60">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-emerald-600" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Mes Élèves Accompagnés ({myStudents.length})
                </h3>
              </div>
            </div>

            {myStudents.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">
                Aucun élève actuellement rattaché à vos créneaux.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
                {myStudents.map((st) => {
                  const est = establishments.find((e) => e.id === st.establishmentId);
                  const stSlots = myAssignments.filter((a) => a.studentId === st.id);
                  const stHours = calculateTotalHours(stSlots);

                  return (
                    <div
                      key={st.id}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/70 bg-slate-50/50 dark:bg-slate-800/40 flex items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 dark:text-white text-sm truncate">
                            {st.firstName} {st.lastName}
                          </span>
                          <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 shrink-0">
                            {st.classLevel}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {est?.name || 'Établissement'}
                        </p>
                        {st.specialNeeds && (
                          <p className="text-xs text-amber-700 dark:text-amber-400 truncate">
                            {st.specialNeeds}
                          </p>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200">
                          {stHours}h / sem
                        </span>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          MDPH : {st.mdphHours}h
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Colonne 2 : Mes Déclarations d'Absence */}
          <div className="bg-white dark:bg-slate-800/90 rounded-3xl p-6 border border-slate-200 dark:border-slate-700/60 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-700/60">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Mes Absences Déclarées ({myAbsences.length})
                </h3>
              </div>
              <button
                onClick={() => onOpenQuickModal('absence')}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition-all cursor-pointer shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Déclarer</span>
              </button>
            </div>

            {myAbsences.length === 0 ? (
              <div className="text-center py-8 space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto opacity-80" />
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Aucune absence en cours ou déclarée
                </p>
                <p className="text-[11px] text-slate-400">
                  Vos journées de présence sont conformes à votre planning.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
                {myAbsences.map((abs) => (
                  <div
                    key={abs.id}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/70 bg-slate-50/50 dark:bg-slate-800/40 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 dark:text-white text-xs">
                        Du {abs.startDate} au {abs.endDate}
                      </span>
                      <span
                        className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${
                          abs.status === 'justifiee'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300'
                            : abs.status === 'remplacee' || abs.status === 'reaffectee'
                            ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300'
                        }`}
                      >
                        {abs.status === 'declaree'
                          ? 'Déclarée'
                          : abs.status === 'justifiee'
                          ? 'Justifiée'
                          : abs.status === 'remplacee'
                          ? 'Remplacée'
                          : abs.status === 'reaffectee'
                          ? 'Réaffectée'
                          : abs.status || 'En attente'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Motif : <strong className="text-slate-800 dark:text-white">{abs.reason}</strong>
                    </p>
                    {abs.notes && (
                      <p className="text-[11px] text-slate-500 italic line-clamp-1">
                        Note : {abs.notes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // VUE TABLEAU DE BORD ADMIN / COORDONNATEUR
  // ==========================================
  return (
    <div className="space-y-6">
      {/* Top Banner with Quick Actions */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-900 p-6 md:p-8 text-white shadow-xl shadow-emerald-950/20 border border-emerald-700/40">
        <div className="absolute right-0 top-0 -mt-10 -mr-10 w-72 h-72 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-700/50 border border-emerald-500/30 text-emerald-200 text-xs font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                <span>Pilotage & Coordination • {currentPialName} {userSession?.academyName ? `(${currentAcademyName})` : ''}</span>
              </div>
              <button
                onClick={() => setShowInstitutionalGuide(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 hover:bg-amber-400/30 text-amber-200 border border-amber-400/40 text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95"
              >
                <Landmark className="w-3.5 h-3.5 text-amber-300" />
                <span>Guide Institutionnel (Département, Région, Communes & DSDEN)</span>
              </button>
              <button
                onClick={() => setShowTechModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/25 hover:bg-indigo-500/35 text-indigo-200 border border-indigo-400/40 text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95"
              >
                <Database className="w-3.5 h-3.5 text-indigo-300" />
                <span>Architecture MAUI Blazor, PostgreSQL & SQLite</span>
              </button>
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
              Gestionnaire des Emplois du Temps AESH
            </h2>
            <p className="text-sm text-emerald-100/90 leading-relaxed">
              Supervision en temps réel des accompagnements scolaires, suivi des notifications MDPH, plannings hebdomadaires et remplacements d’urgence.
            </p>
          </div>

          {/* Quick Action Group Buttons */}
          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
            <button
              onClick={() => onOpenQuickModal('establishment')}
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 text-white text-xs font-semibold backdrop-blur-md border border-white/20 transition-all cursor-pointer shadow-xs"
            >
              <Building2 className="w-4 h-4 text-emerald-300" />
              <span>+ Établissement</span>
            </button>
            <button
              onClick={() => onOpenQuickModal('aesh')}
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 text-white text-xs font-semibold backdrop-blur-md border border-white/20 transition-all cursor-pointer shadow-xs"
            >
              <Users2 className="w-4 h-4 text-emerald-300" />
              <span>+ AESH</span>
            </button>
            <button
              onClick={() => onOpenQuickModal('student')}
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 text-white text-xs font-semibold backdrop-blur-md border border-white/20 transition-all cursor-pointer shadow-xs"
            >
              <GraduationCap className="w-4 h-4 text-emerald-300" />
              <span>+ Élève</span>
            </button>
            <button
              onClick={() => onOpenQuickModal('teacher')}
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 text-white text-xs font-semibold backdrop-blur-md border border-white/20 transition-all cursor-pointer shadow-xs"
            >
              <Building2 className="w-4 h-4 text-emerald-300" />
              <span>+ Professeur</span>
            </button>
            <button
              onClick={() => onOpenQuickModal('assignment')}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-emerald-950 font-bold text-xs shadow-lg shadow-emerald-950/30 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>+ Affectation</span>
            </button>
            <button
              onClick={() => onOpenQuickModal('absence')}
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 active:scale-95 text-amber-200 text-xs font-semibold border border-amber-400/40 transition-all cursor-pointer"
            >
              <AlertTriangle className="w-4 h-4 text-amber-300" />
              <span>+ Absence</span>
            </button>
          </div>
        </div>

        {/* Home Page Search Bar (visible right on the home dashboard) */}
        <div className="mt-6 pt-5 border-t border-emerald-700/50">
          <div className="relative max-w-2xl">
            <Search className="w-5 h-5 text-emerald-300 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange?.(e.target.value)}
              placeholder="Recherche rapide sur tout le PIAL (nom d'AESH, élève, établissement, professeur)..."
              className="w-full pl-12 pr-10 py-3 text-sm bg-white/10 hover:bg-white/15 focus:bg-white/20 text-white placeholder-emerald-200/70 border border-white/20 focus:border-emerald-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-emerald-400/30 backdrop-blur-md transition-all shadow-inner"
            />
            {isSearching && (
              <button
                type="button"
                onClick={() => onSearchChange?.('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-emerald-200 hover:text-white hover:bg-white/20 transition-colors"
                title="Effacer la recherche"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          {isSearching && (
            <div className="mt-2 text-xs text-emerald-200 flex items-center gap-2">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>
                {totalMatchesCount === 0
                  ? `Aucun résultat trouvé pour « ${searchQuery} »`
                  : `${totalMatchesCount} résultat(s) correspondant à « ${searchQuery} » :`}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Live Search Results Drawer / Card when Searching from Home Page */}
      {isSearching && (
        <div className="p-5 md:p-6 rounded-3xl bg-white border-2 border-emerald-500/30 shadow-xl space-y-5 animate-in fade-in duration-200">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                <Search className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Résultats de recherche pour « <span className="text-emerald-700">{searchQuery}</span> »
                </h3>
                <p className="text-xs text-slate-500">
                  Cliquez sur un résultat pour accéder à sa fiche ou à sa liste
                </p>
              </div>
            </div>
            <button
              onClick={() => onSearchChange?.('')}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 px-3 py-1.5 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Fermer la recherche
            </button>
          </div>

          {totalMatchesCount === 0 ? (
            <div className="py-8 text-center text-slate-500 text-sm italic">
              Aucun résultat ne correspond à « {searchQuery} » parmi les AESH, élèves, établissements ou professeurs.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Matched AESH */}
              {matchedAesh.length > 0 && (
                <div className="space-y-2 p-3.5 rounded-2xl bg-teal-50/60 border border-teal-100">
                  <div className="flex items-center justify-between text-xs font-bold text-teal-900 mb-1">
                    <span className="flex items-center gap-1.5">
                      <Users2 className="w-3.5 h-3.5 text-teal-700" />
                      <span>AESH ({matchedAesh.length})</span>
                    </span>
                    <button
                      onClick={() => setActiveTab('aesh')}
                      className="text-[11px] text-teal-700 hover:underline cursor-pointer"
                    >
                      Voir tout →
                    </button>
                  </div>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {matchedAesh.map((a) => (
                      <div
                        key={a.id}
                        onClick={() => setActiveTab('aesh')}
                        className="p-2 rounded-xl bg-white hover:bg-teal-100/60 border border-teal-200/50 cursor-pointer transition-colors"
                      >
                        <div className="text-xs font-bold text-slate-900">
                          {a.firstName} {a.lastName}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center justify-between mt-0.5">
                          <span>{a.contractHours}h/sem</span>
                          <span className={`px-1.5 py-0.2 rounded text-[10px] font-semibold ${a.status === 'actif' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
                            {a.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Matched Students */}
              {matchedStudents.length > 0 && (
                <div className="space-y-2 p-3.5 rounded-2xl bg-blue-50/60 border border-blue-100">
                  <div className="flex items-center justify-between text-xs font-bold text-blue-900 mb-1">
                    <span className="flex items-center gap-1.5">
                      <GraduationCap className="w-3.5 h-3.5 text-blue-700" />
                      <span>Élèves ({matchedStudents.length})</span>
                    </span>
                    <button
                      onClick={() => setActiveTab('students')}
                      className="text-[11px] text-blue-700 hover:underline cursor-pointer"
                    >
                      Voir tout →
                    </button>
                  </div>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {matchedStudents.map((s) => (
                      <div
                        key={s.id}
                        onClick={() => setActiveTab('students')}
                        className="p-2 rounded-xl bg-white hover:bg-blue-100/60 border border-blue-200/50 cursor-pointer transition-colors"
                      >
                        <div className="text-xs font-bold text-slate-900">
                          {s.firstName} {s.lastName}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center justify-between mt-0.5">
                          <span>{s.classLevel}</span>
                          <span className="font-semibold text-blue-700">{s.mdphHours}h MDPH</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Matched Establishments */}
              {matchedEstablishments.length > 0 && (
                <div className="space-y-2 p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-100">
                  <div className="flex items-center justify-between text-xs font-bold text-emerald-900 mb-1">
                    <span className="flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Établissements ({matchedEstablishments.length})</span>
                    </span>
                    <button
                      onClick={() => setActiveTab('establishments')}
                      className="text-[11px] text-emerald-700 hover:underline cursor-pointer"
                    >
                      Voir tout →
                    </button>
                  </div>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {matchedEstablishments.map((e) => (
                      <div
                        key={e.id}
                        onClick={() => setActiveTab('establishments')}
                        className="p-2 rounded-xl bg-white hover:bg-emerald-100/60 border border-emerald-200/50 cursor-pointer transition-colors"
                      >
                        <div className="text-xs font-bold text-slate-900 truncate">
                          {e.name}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 capitalize">
                          {e.type} • {e.city || 'Non renseigné'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Matched Teachers */}
              {matchedTeachers.length > 0 && (
                <div className="space-y-2 p-3.5 rounded-2xl bg-amber-50/60 border border-amber-100">
                  <div className="flex items-center justify-between text-xs font-bold text-amber-900 mb-1">
                    <span className="flex items-center gap-1.5">
                      <School className="w-3.5 h-3.5 text-amber-700" />
                      <span>Professeurs ({matchedTeachers.length})</span>
                    </span>
                    <button
                      onClick={() => setActiveTab('teachers')}
                      className="text-[11px] text-amber-700 hover:underline cursor-pointer"
                    >
                      Voir tout →
                    </button>
                  </div>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {matchedTeachers.map((t) => (
                      <div
                        key={t.id}
                        onClick={() => setActiveTab('teachers')}
                        className="p-2 rounded-xl bg-white hover:bg-amber-100/60 border border-amber-200/50 cursor-pointer transition-colors"
                      >
                        <div className="text-xs font-bold text-slate-900">
                          {t.firstName} {t.lastName}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {t.subject || 'Enseignant'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Primary KPI Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* AESH Personnel */}
        <div
          onClick={() => setActiveTab('aesh')}
          className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:shadow-md hover:border-emerald-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-700 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Users2 className="w-6 h-6" />
            </div>
            <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
              {activeAesh.length} actives
            </span>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-slate-900">{aeshList.length}</div>
            <div className="text-xs font-medium text-slate-500 mt-0.5">Accompagnants AESH</div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Contrats hebdo :</span>
            <span className="font-semibold text-slate-800">{totalContractHours}h</span>
          </div>
        </div>

        {/* Accompanied Students */}
        <div
          onClick={() => setActiveTab('students')}
          className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:shadow-md hover:border-blue-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 text-blue-700 flex items-center justify-center group-hover:scale-105 transition-transform">
              <GraduationCap className="w-6 h-6" />
            </div>
            <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100">
              {activeStudents.length} suivis
            </span>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-slate-900">{students.length}</div>
            <div className="text-xs font-medium text-slate-500 mt-0.5">Élèves notifiés MDPH</div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Besoins notifiés :</span>
            <span className="font-semibold text-slate-800">{totalMdphHours}h / sem</span>
          </div>
        </div>

        {/* Establishments */}
        <div
          onClick={() => setActiveTab('establishments')}
          className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:shadow-md hover:border-teal-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <div className="w-12 h-12 rounded-2xl bg-teal-50 border border-teal-100 text-teal-700 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Building2 className="w-6 h-6" />
            </div>
            <span className="text-xs font-semibold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-100">
              Écoles, Collèges & Lycées
            </span>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-slate-900">{establishments.length}</div>
            <div className="text-xs font-medium text-slate-500 mt-0.5">Établissements rattachés</div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>1er & 2nd degré :</span>
            <span className="font-semibold text-slate-800 text-[11px]">
              {primaryEstablishments.length} école(s) • {collegeEstablishments.length} collège(s) • {lyceeEstablishments.length} lycée(s)
            </span>
          </div>
        </div>

        {/* Coverage Rate */}
        <div
          onClick={() => setActiveTab('schedule')}
          className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:shadow-md hover:border-emerald-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-700 flex items-center justify-center group-hover:scale-105 transition-transform">
              <TrendingUp className="w-6 h-6" />
            </div>
            <span
              className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${
                coverageRate >= 90
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}
            >
              {coverageRate}% couvert
            </span>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-slate-900">{Math.round(totalAssignedHours)}h</div>
            <div className="text-xs font-medium text-slate-500 mt-0.5">Heures créneaux planifiées</div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100">
            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
              <div
                className="bg-emerald-600 h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, coverageRate)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Widget Vacances Scolaires & Événements Institutionnels */}
      <div className="p-5 rounded-3xl bg-gradient-to-r from-amber-500/10 via-sky-500/10 to-emerald-500/10 border-2 border-amber-300/80 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-amber-500 text-amber-950 flex items-center justify-center shrink-0 shadow-sm text-2xl">
            🏖️
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">
                Calendrier des Vacances Scolaires (Éducation Nationale)
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-200 text-amber-900 border border-amber-300">
                {vacancesEvents.length > 0 ? `${vacancesEvents.length} périodes actives` : 'Non configuré'}
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              {holidayStatus.status === 'ongoing' ? (
                <span>
                  🏖️ <strong>Actuellement en vacances :</strong> {holidayStatus.holiday?.title} (encore {holidayStatus.daysDifference} jour(s) de repos jusqu'au {holidayStatus.holiday?.endDate})
                </span>
              ) : holidayStatus.status === 'upcoming' ? (
                <span>
                  🏖️ <strong>Prochaines vacances :</strong> {holidayStatus.holiday?.title} du <strong>{holidayStatus.holiday?.startDate}</strong> au <strong>{holidayStatus.holiday?.endDate}</strong> (dans {holidayStatus.daysDifference} jours)
                </span>
              ) : (
                <span>
                  Importez en 1 clic les vacances officielles pour votre académie (Zone A, B, C ou Corse) pour libérer automatiquement les plannings AESH.
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('events')}
            className="px-4 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-amber-950 font-black text-xs transition-all shadow-sm hover:shadow-md flex items-center gap-1.5 cursor-pointer"
          >
            <Palmtree className="w-4 h-4 text-amber-950" />
            <span>{vacancesEvents.length > 0 ? 'Gérer les vacances & événements' : '🏖️ Importer les vacances scolaires'}</span>
          </button>
        </div>
      </div>

      {/* Continuité Inclusive Multi-Établissements (1er & 2nd Degré) */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-emerald-700" />
              <h3 className="font-bold text-slate-900 text-base">
                Continuité Inclusive du Réseau PIAL (1er & 2nd Degré)
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Suivi équilibré de l'inclusion de la Maternelle au Lycée sans rupture de parcours
            </p>
          </div>
          <button
            onClick={() => setShowInstitutionalGuide(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold transition-colors cursor-pointer self-start sm:self-auto border border-emerald-200"
          >
            <Info className="w-4 h-4 text-emerald-700" />
            <span>Qui pilote quoi ? (Guide des compétences)</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Card 1er Degré: Écoles */}
          <div
            onClick={() => setActiveTab('establishments')}
            className="p-4 rounded-2xl bg-emerald-50/50 hover:bg-emerald-50 border border-emerald-200/80 transition-all cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                  1er Degré • Primaire
                </span>
                <span className="text-[10px] font-semibold text-emerald-700 bg-white px-2 py-0.5 rounded border border-emerald-200" title="Bâtiments, équipements, ATSEM">
                  Communes / Mairies
                </span>
              </div>
              <h4 className="font-bold text-slate-900 text-sm mt-3 flex items-center gap-2">
                <School className="w-4 h-4 text-emerald-700" />
                <span>Écoles Maternelles & Élémentaires</span>
              </h4>
              <p className="text-[11px] text-slate-600 mt-1">
                Niveaux : PS, MS, GS, CP, CE1, CE2, CM1, CM2, ULIS École
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-emerald-200/60 grid grid-cols-3 gap-1 text-center">
              <div>
                <div className="text-lg font-bold text-emerald-950">{primaryEstablishments.length}</div>
                <div className="text-[10px] text-emerald-700 font-medium">Écoles</div>
              </div>
              <div>
                <div className="text-lg font-bold text-emerald-950">{primaryStudents.length}</div>
                <div className="text-[10px] text-emerald-700 font-medium">Élèves</div>
              </div>
              <div>
                <div className="text-lg font-bold text-emerald-950">{Math.round(primaryHours)}h</div>
                <div className="text-[10px] text-emerald-700 font-medium">AESH / sem</div>
              </div>
            </div>
          </div>

          {/* Card 2nd Degré: Collèges */}
          <div
            onClick={() => setActiveTab('establishments')}
            className="p-4 rounded-2xl bg-blue-50/50 hover:bg-blue-50 border border-blue-200/80 transition-all cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-300">
                  2nd Degré • Collège
                </span>
                <span className="text-[10px] font-semibold text-blue-700 bg-white px-2 py-0.5 rounded border border-blue-200" title="Bâtiments, numérique, MDPH départementale">
                  Conseil Départemental
                </span>
              </div>
              <h4 className="font-bold text-slate-900 text-sm mt-3 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-blue-700" />
                <span>Collèges & SEGPA</span>
              </h4>
              <p className="text-[11px] text-slate-600 mt-1">
                Niveaux : 6ème, 5ème, 4ème, 3ème, SEGPA, ULIS Collège
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-blue-200/60 grid grid-cols-3 gap-1 text-center">
              <div>
                <div className="text-lg font-bold text-blue-950">{collegeEstablishments.length}</div>
                <div className="text-[10px] text-blue-700 font-medium">Collèges</div>
              </div>
              <div>
                <div className="text-lg font-bold text-blue-950">{collegeStudents.length}</div>
                <div className="text-[10px] text-blue-700 font-medium">Élèves</div>
              </div>
              <div>
                <div className="text-lg font-bold text-blue-950">{Math.round(collegeHours)}h</div>
                <div className="text-[10px] text-blue-700 font-medium">AESH / sem</div>
              </div>
            </div>
          </div>

          {/* Card 2nd Degré: Lycées */}
          <div
            onClick={() => setActiveTab('establishments')}
            className="p-4 rounded-2xl bg-purple-50/50 hover:bg-purple-50 border border-purple-200/80 transition-all cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 border border-purple-300">
                  2nd Degré • Lycée
                </span>
                <span className="text-[10px] font-semibold text-purple-700 bg-white px-2 py-0.5 rounded border border-purple-200" title="Bâtiments, équipement informatique lycéens, ENT">
                  Conseil Régional
                </span>
              </div>
              <h4 className="font-bold text-slate-900 text-sm mt-3 flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-purple-700" />
                <span>Lycées LGT & Professionnels</span>
              </h4>
              <p className="text-[11px] text-slate-600 mt-1">
                Niveaux : 2nde, 1ère, Tale, CAP, Bac Pro, BTS, ULIS Lycée
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-purple-200/60 grid grid-cols-3 gap-1 text-center">
              <div>
                <div className="text-lg font-bold text-purple-950">{lyceeEstablishments.length}</div>
                <div className="text-[10px] text-purple-700 font-medium">Lycées</div>
              </div>
              <div>
                <div className="text-lg font-bold text-purple-950">{lyceeStudents.length}</div>
                <div className="text-[10px] text-purple-700 font-medium">Élèves</div>
              </div>
              <div>
                <div className="text-lg font-bold text-purple-950">{Math.round(lyceeHours)}h</div>
                <div className="text-[10px] text-purple-700 font-medium">AESH / sem</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Middle Section: Today's Schedule & Actionable Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's Schedule or Rentrée Schedule (2 Cols) */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2.5">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${isHolidayOngoing ? 'bg-amber-100 text-amber-800' : 'bg-emerald-50 text-emerald-700'}`}>
                {isHolidayOngoing ? <Palmtree className="w-5 h-5 text-amber-700" /> : <Calendar className="w-5 h-5" />}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-bold text-slate-900 text-base">
                    {isHolidayOngoing
                      ? `Créneaux du jour de la rentrée (${holidayStatus.rentreeFormattedDate})`
                      : `Créneaux d'aujourd'hui (${currentDayName.toUpperCase()})`}
                  </h3>
                  {isHolidayOngoing && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300">
                      <Palmtree className="w-3.5 h-3.5 text-amber-600" />
                      {currentHoliday?.title || 'Vacances de la Toussaint'} (en cours)
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  {isHolidayOngoing
                    ? `Établissements fermés aux élèves • ${displayAssignments.length} accompagnement(s) planifié(s) pour la rentrée (${holidayStatus.rentreeDayOfWeek.toUpperCase()})`
                    : `${todayAssignments.length} accompagnement(s) planifié(s) ce jour`}
                </p>
              </div>
            </div>

            <button
              onClick={() => setActiveTab('schedule')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 transition-colors"
            >
              <span>Voir le planning complet</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Bannière d'information pour les vacances scolaires */}
          {isHolidayOngoing && (
            <div className="p-4 rounded-2xl bg-amber-50/90 border border-amber-200 text-amber-950 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-200/90 text-amber-900 flex items-center justify-center shrink-0">
                  <Palmtree className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-black text-sm text-amber-900">
                      {currentHoliday?.title || 'Vacances de la Toussaint'}
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full font-bold bg-amber-200 text-amber-900">
                      Du {currentHoliday?.startDate} au {currentHoliday?.endDate}
                    </span>
                  </div>
                  <p className="text-xs text-amber-800 mt-0.5">
                    Établissements scolaires fermés aux élèves. Reprise officielle des cours et des accompagnements le <strong>{holidayStatus.rentreeFormattedDate}</strong> (dans {holidayStatus.daysUntilRentree} jours).
                  </p>
                </div>
              </div>
              <button
                onClick={() => setActiveTab('events')}
                className="shrink-0 text-xs font-bold text-amber-900 bg-amber-200 hover:bg-amber-300 px-3 py-1.5 rounded-xl transition-all cursor-pointer"
              >
                Calendrier scolaire →
              </button>
            </div>
          )}

          {displayAssignments.length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-slate-500 text-xs">
              {isHolidayOngoing
                ? `Aucun créneau planifié pour le jour de rentrée (${holidayStatus.rentreeFormattedDate}).`
                : `Aucun créneau planifié pour aujourd'hui (${currentDayName}).`}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {displayAssignments.slice(0, 6).map((asg) => {
                const aesh = aeshList.find((a) => a.id === asg.aeshId);
                const student = students.find((s) => s.id === asg.studentId);
                const est = establishments.find((e) => e.id === asg.establishmentId);
                return (
                  <div
                    key={asg.id}
                    className="p-3.5 rounded-2xl bg-slate-50 hover:bg-emerald-50/50 border border-slate-200/70 hover:border-emerald-200 transition-all flex flex-col justify-between"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: aesh?.color || '#059669' }} />
                        <span className="text-xs font-bold text-slate-900">
                          {asg.startTime} - {asg.endTime}
                        </span>
                      </div>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600">
                        {isHolidayOngoing ? `Rentrée : ${holidayStatus.rentreeDayOfWeek}` : (asg.room || 'Salle non précisée')}
                      </span>
                    </div>

                    <div className="mt-2 space-y-1">
                      <div className="text-xs font-semibold text-slate-800 flex items-center justify-between">
                        <span>Élève : {student ? `${student.firstName} ${student.lastName}` : 'Inconnu'}</span>
                        <span className="text-[10px] text-slate-500 font-normal">{student?.classLevel}</span>
                      </div>
                      <div className="text-xs text-slate-600">
                        AESH : <span className="font-medium text-emerald-800">{aesh ? `${aesh.firstName} ${aesh.lastName}` : 'Non assigné'}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {est?.name || 'Établissement'} • {asg.subject || 'Accompagnement'}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Alerts & Absences Box (1 Col) */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Alertes & Absences</h3>
                  <p className="text-xs text-slate-500">Points de vigilance du PIAL</p>
                </div>
              </div>
            </div>

            {/* List of alerts */}
            <div className="space-y-3">
              {/* Active School Events (Brevet blanc, DNB, Banalisations) */}
              {events && events.filter((e) => e.active).length > 0 && (
                events.filter((e) => e.active).map((evt) => {
                  const est = establishments.find((e) => e.id === evt.establishmentId);
                  return (
                    <div
                      key={evt.id}
                      onClick={() => setActiveTab('events')}
                      className="p-3 rounded-2xl bg-orange-50/90 border border-orange-200 text-xs text-orange-950 cursor-pointer hover:bg-orange-100/90 transition-colors shadow-2xs"
                    >
                      <div className="font-bold flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-orange-900">
                          <span>📢</span>
                          <span>{evt.title}</span>
                        </span>
                        <span className="text-[10px] bg-orange-200 text-orange-900 px-2 py-0.5 rounded-full font-black">
                          Cours annulés
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-600 mt-1 flex items-center justify-between">
                        <span>{est ? est.name : 'Tous les établissements'}</span>
                        <span className="font-semibold text-orange-800">Du {evt.startDate} au {evt.endDate}</span>
                      </div>
                      {evt.description && (
                        <div className="text-[10.5px] text-slate-500 italic mt-0.5 truncate">
                          {evt.description}
                        </div>
                      )}
                    </div>
                  );
                })
              )}

              {/* Active absences */}
              {activeAbsences.length > 0 ? (
                activeAbsences.map((abs) => {
                  const isTeacher =
                    abs.personType === 'teacher' ||
                    teachers.some(
                      (t) =>
                        t.id === abs.personId ||
                        `${t.firstName} ${t.lastName}`.toLowerCase() === (abs.personName || '').toLowerCase()
                    );
                  const isAesh =
                    !isTeacher &&
                    (abs.personType === 'aesh' ||
                      aeshList.some(
                        (a) =>
                          a.id === abs.personId ||
                          `${a.firstName} ${a.lastName}`.toLowerCase() === (abs.personName || '').toLowerCase()
                      ));
                  const teacherObj = isTeacher
                    ? teachers.find(
                        (t) =>
                          t.id === abs.personId ||
                          `${t.firstName} ${t.lastName}`.toLowerCase() === (abs.personName || '').toLowerCase()
                      )
                    : null;
                  const reallocCount = abs.reallocations?.length || 0;

                  return (
                    <div
                      key={abs.id}
                      onClick={() => setActiveTab('absences')}
                      className={`p-3 rounded-2xl border text-xs flex items-start gap-2.5 cursor-pointer transition-colors ${
                        isTeacher
                          ? 'bg-purple-50/80 border-purple-200/90 text-purple-950 hover:bg-purple-100/80'
                          : isAesh
                          ? 'bg-amber-50/70 border-amber-200/80 text-amber-900 hover:bg-amber-100/70'
                          : 'bg-blue-50/70 border-blue-200/80 text-blue-900 hover:bg-blue-100/70'
                      }`}
                    >
                      {isTeacher ? (
                        <GraduationCap className="w-4 h-4 text-purple-700 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            isAesh ? 'text-amber-600' : 'text-blue-600'
                          }`}
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <p className="font-bold truncate">
                            Absence {isTeacher ? 'Professeur' : isAesh ? 'AESH' : 'Élève'} :{' '}
                            {abs.personName}
                          </p>
                          {isTeacher && teacherObj?.subject && (
                            <span className="text-[10px] font-semibold text-purple-700 shrink-0">
                              {teacherObj.subject}
                            </span>
                          )}
                        </div>
                        <p
                          className={`text-[11px] mt-0.5 ${
                            isTeacher
                              ? 'text-purple-800'
                              : isAesh
                              ? 'text-amber-800'
                              : 'text-blue-800'
                          }`}
                        >
                          {abs.reason} • Du {abs.startDate} au {abs.endDate}
                        </p>
                        {isTeacher ? (
                          reallocCount > 0 ? (
                            <span className="inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 border border-purple-200">
                              ✨ {reallocCount} AESH réaffectée(s)
                            </span>
                          ) : (
                            <span className="inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200">
                              ⚡ AESH à réaffecter
                            </span>
                          )
                        ) : isAesh ? (
                          abs.status === 'remplacee' || abs.replacementAeshId ? (
                            <span className="inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300">
                              ✨ AESH Remplacée
                            </span>
                          ) : (
                            <span className="inline-block mt-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-200 text-amber-800">
                              Remplacement à pourvoir
                            </span>
                          )
                        ) : (
                          /* Student absence : frees the accompanying AESH */
                          reallocCount > 0 ? (
                            <span className="inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-900 border border-blue-200">
                              ✨ {reallocCount} AESH réaffectée(s)
                            </span>
                          ) : (
                            <span className="inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300">
                              ✨ AESH libérée & disponible
                            </span>
                          )
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Aucune absence non remplacée en ce moment.</span>
                </div>
              )}

              {/* Under-assigned students alert */}
              {underAssignedStudents.length > 0 && (
                <div
                  onClick={() => setActiveTab('students')}
                  className="p-3 rounded-2xl bg-blue-50/70 border border-blue-200/80 text-xs text-blue-900 cursor-pointer hover:bg-blue-100/70 transition-colors"
                >
                  <p className="font-bold flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-blue-600" />
                    <span>{underAssignedStudents.length} élève(s) avec heures manquantes</span>
                  </p>
                  <p className="text-blue-800 text-[11px] mt-1">
                    Des élèves n'ont pas encore la totalité de leurs heures MDPH planifiées dans la semaine.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <button
              onClick={() => onOpenQuickModal('absence')}
              className="w-full py-2 px-3 text-center text-xs font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200 rounded-xl transition-colors cursor-pointer"
            >
              + Déclarer une absence / Remplacement
            </button>
          </div>
        </div>
      </div>

      {/* Import de Fichiers Excel / PDF & Générateur Intelligent de Plannings AESH */}
      {onOpenBatchImport && userSession?.role !== 'aesh' && (
        <div className="bg-gradient-to-r from-teal-900 via-emerald-900 to-slate-900 text-white rounded-3xl p-6 sm:p-7 border border-teal-500/30 shadow-lg space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-teal-500/20 border border-teal-400/40 text-teal-300">
                <Upload className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-extrabold text-white text-base sm:text-lg">
                    Importation de Fichiers (Excel & PDF) & Générateur de Plannings AESH
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full bg-teal-400/20 text-teal-200 border border-teal-400/40 text-[10px] font-black uppercase tracking-wider">
                    Automatisé
                  </span>
                </div>
                <p className="text-xs text-teal-100/80 mt-1 max-w-2xl leading-relaxed">
                  Importez vos fichiers <strong>Excel (.xlsx, .xls)</strong> ou <strong>PDF</strong> pour ajouter de nouveaux élèves, professeurs ou AESH, ou chargez les emplois du temps de toutes les classes pour générer instantanément les plannings AESH.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenBatchImport('classes_schedule')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-teal-400 hover:bg-teal-300 text-teal-950 font-black text-xs transition-all shadow-md hover:scale-102 cursor-pointer self-start sm:self-auto shrink-0"
            >
              <Sparkles className="w-4 h-4 text-teal-950" />
              <span>Ouvrir l'outil d'import complet</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {/* 1. Emplois du temps des classes -> Plannings AESH */}
            <div
              onClick={() => onOpenBatchImport('classes_schedule')}
              className="p-4 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 transition-all cursor-pointer flex flex-col justify-between space-y-3 group"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl bg-teal-400/20 text-teal-300 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-500/30 text-teal-200">
                    Générateur
                  </span>
                </div>
                <h4 className="font-bold text-white text-sm mt-2.5">
                  EDT Toutes Classes (Excel / PDF)
                </h4>
                <p className="text-[11px] text-teal-100/70 mt-1 leading-relaxed">
                  Chargez l'emploi du temps des classes pour générer et affecter automatiquement les plannings des AESH.
                </p>
              </div>
              <div className="text-[11px] font-bold text-teal-300 flex items-center gap-1">
                <span>Importer & Générer</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

            {/* 2. Nouveaux Élèves */}
            <div
              onClick={() => onOpenBatchImport('students')}
              className="p-4 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 transition-all cursor-pointer flex flex-col justify-between space-y-3 group"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl bg-emerald-400/20 text-emerald-300 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/30 text-emerald-200">
                    MDPH
                  </span>
                </div>
                <h4 className="font-bold text-white text-sm mt-2.5">
                  Nouveaux Élèves (Excel / PDF)
                </h4>
                <p className="text-[11px] text-teal-100/70 mt-1 leading-relaxed">
                  Ajoutez une liste d'élèves avec leurs notifications d'heures, classes et besoins particuliers.
                </p>
              </div>
              <div className="text-[11px] font-bold text-emerald-300 flex items-center gap-1">
                <span>Importer des élèves</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

            {/* 3. Nouveaux Professeurs */}
            <div
              onClick={() => onOpenBatchImport('teachers')}
              className="p-4 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 transition-all cursor-pointer flex flex-col justify-between space-y-3 group"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl bg-purple-400/20 text-purple-300 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <School className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/30 text-purple-200">
                    Enseignants
                  </span>
                </div>
                <h4 className="font-bold text-white text-sm mt-2.5">
                  Professeurs (Excel / PDF)
                </h4>
                <p className="text-[11px] text-teal-100/70 mt-1 leading-relaxed">
                  Importez le corps professoral avec leurs disciplines, classes enseignées et contacts académiques.
                </p>
              </div>
              <div className="text-[11px] font-bold text-purple-300 flex items-center gap-1">
                <span>Importer des professeurs</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

            {/* 4. Personnel AESH */}
            <div
              onClick={() => onOpenBatchImport('aesh')}
              className="p-4 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 transition-all cursor-pointer flex flex-col justify-between space-y-3 group"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl bg-blue-400/20 text-blue-300 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Users2 className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/30 text-blue-200">
                    Accompagnants
                  </span>
                </div>
                <h4 className="font-bold text-white text-sm mt-2.5">
                  Personnel AESH (Excel / PDF)
                </h4>
                <p className="text-[11px] text-teal-100/70 mt-1 leading-relaxed">
                  Importez de nouvelles AESH avec leurs contrats (24h, 30h), emails professionnels et statuts.
                </p>
              </div>
              <div className="text-[11px] font-bold text-blue-300 flex items-center gap-1">
                <span>Importer des AESH</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Téléchargements & Modèles Officiels pour Génération des EDT AESH */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-teal-50 border border-teal-200 text-teal-800">
              <FileSpreadsheet className="w-5 h-5 text-teal-700" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">
                Téléchargements & Modèles Officiels (Génération des EDT AESH)
              </h3>
              <p className="text-xs text-slate-500">
                Fichiers Excel et PDF de tous les emplois du temps des classes, inscriptions de nouveaux élèves et professeurs
              </p>
            </div>
          </div>
          <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 self-start sm:self-auto">
            Rentrée & Pilotage PIAL
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* 1. Excel Emplois du temps de toutes les classes */}
          <div className="p-4 rounded-2xl bg-teal-50/60 border border-teal-200 hover:border-teal-400 transition-all flex flex-col justify-between space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-teal-950 text-xs flex items-center gap-1.5">
                  <FileSpreadsheet className="w-4 h-4 text-teal-700" />
                  <span>EDT Toutes Classes (Excel)</span>
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-teal-200 text-teal-900">
                  .XLS
                </span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Tableur complet de tous les cours et horaires de toutes les classes pour générer les plannings AESH.
              </p>
            </div>
            <button
              type="button"
              onClick={() => downloadAllClassesScheduleExcel(assignments, students, teachers, establishments, aeshList, 'xls')}
              className="w-full flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-bold text-white bg-teal-800 hover:bg-teal-900 rounded-xl transition-all shadow-xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Télécharger Excel</span>
            </button>
          </div>

          {/* 2. PDF Imprimable EDT de toutes les classes */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 hover:border-slate-300 transition-all flex flex-col justify-between space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-slate-900 text-xs flex items-center gap-1.5">
                  <Printer className="w-4 h-4 text-slate-700" />
                  <span>EDT Toutes Classes (PDF)</span>
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-200 text-slate-800">
                  Imprimable
                </span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Recueil PDF A4 Paysage officiel avec grilles complètes de toutes les classes du PIAL.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openAllClassesSchedulePDF(assignments, students, teachers, establishments, aeshList, currentPialName)}
              className="w-full flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-bold text-white bg-slate-800 hover:bg-slate-900 rounded-xl transition-all shadow-xs cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimer / PDF</span>
            </button>
          </div>

          {/* 3. Modèle Nouveaux Élèves */}
          <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 hover:border-emerald-400 transition-all flex flex-col justify-between space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-emerald-950 text-xs flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4 text-emerald-700" />
                  <span>Nouveaux Élèves (Modèle)</span>
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-emerald-200 text-emerald-900">
                  Prêt à remplir
                </span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Fiche type d'inscription pour déclarer de nouveaux élèves avec notifications MDPH et besoins.
              </p>
            </div>
            <button
              type="button"
              onClick={() => downloadNewStudentsTemplate('xls')}
              className="w-full flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-all shadow-xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Télécharger Modèle</span>
            </button>
          </div>

          {/* 4. Modèle Nouveaux Professeurs */}
          <div className="p-4 rounded-2xl bg-purple-50/60 border border-purple-200 hover:border-purple-400 transition-all flex flex-col justify-between space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-purple-950 text-xs flex items-center gap-1.5">
                  <School className="w-4 h-4 text-purple-700" />
                  <span>Nouveaux Profs (Modèle)</span>
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-purple-200 text-purple-900">
                  Prêt à remplir
                </span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Fiche d'enregistrement pour les nouveaux professeurs référents, matières et classes.
              </p>
            </div>
            <button
              type="button"
              onClick={() => downloadNewTeachersTemplate('xls')}
              className="w-full flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-bold text-white bg-purple-700 hover:bg-purple-800 rounded-xl transition-all shadow-xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Télécharger Modèle</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modal Guide Institutionnel & Procédure de Présentation */}
      {showInstitutionalGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] my-auto flex flex-col animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="p-5 sm:p-6 border-b border-slate-100 bg-gradient-to-r from-emerald-950 via-teal-950 to-slate-900 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center text-amber-300 border border-white/10">
                  <Landmark className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-lg sm:text-xl text-white">
                    Guide Institutionnel : Présenter le Projet PIAL
                  </h3>
                  <p className="text-xs text-emerald-200/80 mt-0.5">
                    Compétences Écoles (Communes), Collèges (Département), Lycées (Région) & Éducation Nationale (DSDEN)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowInstitutionalGuide(false)}
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 min-h-0 overflow-y-auto custom-modal-scrollbar p-5 sm:p-7 space-y-6 text-slate-800 text-xs sm:text-sm leading-relaxed">
              {/* Introduction Callout */}
              <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 text-amber-950 flex items-start gap-3">
                <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="block font-bold text-amber-900 mb-1">
                    Point clé : Le PIAL est inter-degré et regroupe tous les ordres d'enseignement !
                  </strong>
                  <p className="text-xs leading-relaxed text-amber-900/90">
                    Les PIAL (Pôles Inclusifs d'Accompagnement Localisés) ne sont pas réservés aux collèges. Ils associent les <strong>écoles maternelles et élémentaires</strong> (1er degré), les <strong>collèges</strong> et les <strong>lycées généraux, technologiques et professionnels</strong> (2nd degré) pour assurer une continuité complète sans rupture lors des transitions scolaires.
                  </p>
                </div>
              </div>

              {/* Section 1 : Qui est responsable de quoi ? */}
              <div className="space-y-3">
                <h4 className="text-base font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-2">
                  <Layers className="w-4 h-4 text-emerald-700" />
                  <span>1. Cartographie des compétences : Qui gère quoi ?</span>
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {/* Communes */}
                  <div className="p-4 rounded-2xl bg-emerald-50/40 border border-emerald-200/70 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-emerald-950 flex items-center gap-1.5">
                        <School className="w-4 h-4 text-emerald-700" />
                        <span>Les Communes / Mairies</span>
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                        1er Degré
                      </span>
                    </div>
                    <ul className="text-xs space-y-1 text-slate-600 list-disc list-inside">
                      <li><strong>Bâtiments & équipements</strong> des écoles maternelles et élémentaires.</li>
                      <li>Agents territoriaux (ATSEM) et restauration scolaire.</li>
                      <li><em>Important :</em> Les enseignants et AESH restent rémunérés et affectés par l'Éducation Nationale (DSDEN).</li>
                    </ul>
                  </div>

                  {/* Conseil Départemental */}
                  <div className="p-4 rounded-2xl bg-blue-50/40 border border-blue-200/70 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-blue-950 flex items-center gap-1.5">
                        <Building2 className="w-4 h-4 text-blue-700" />
                        <span>Le Conseil Départemental</span>
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800">
                        Collèges & MDPH
                      </span>
                    </div>
                    <ul className="text-xs space-y-1 text-slate-600 list-disc list-inside">
                      <li><strong>Bâtiments, équipements & numérique</strong> des Collèges.</li>
                      <li>Restauration scolaire et transports adaptés des élèves en situation de handicap.</li>
                      <li><strong>Tutelle de la MDPH</strong> (Maison Départementale des Personnes Handicapées) qui émet les notifications AESH.</li>
                    </ul>
                  </div>

                  {/* Conseil Régional */}
                  <div className="p-4 rounded-2xl bg-purple-50/40 border border-purple-200/70 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-purple-950 flex items-center gap-1.5">
                        <GraduationCap className="w-4 h-4 text-purple-700" />
                        <span>Le Conseil Régional</span>
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-100 text-purple-800">
                        Lycées
                      </span>
                    </div>
                    <ul className="text-xs space-y-1 text-slate-600 list-disc list-inside">
                      <li><strong>Bâtiments & équipements</strong> des Lycées (Généraux, Technologiques, Professionnels).</li>
                      <li>Politique du numérique éducatif (ex: ordinateurs portables lycéens, ENT régional).</li>
                      <li>Formation professionnelle et apprentissage inclusif (CAP, Bac Pro).</li>
                    </ul>
                  </div>

                  {/* Éducation Nationale */}
                  <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                        <span>L'Éducation Nationale (DSDEN & Rectorat)</span>
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-800 text-white">
                        Décideur AESH
                      </span>
                    </div>
                    <ul className="text-xs space-y-1 text-slate-200 list-disc list-inside">
                      <li><strong>Employeur unique des AESH</strong> (recrutement, contrats, affectations).</li>
                      <li><strong>Pilotage des PIAL</strong> par les inspecteurs (IEN ASH et IEN 1er degré).</li>
                      <li>Attribution et régulation des enveloppes d'heures d'accompagnement.</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Section 2 : Feuille de route pour proposer le projet */}
              <div className="space-y-3">
                <h4 className="text-base font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-2">
                  <Award className="w-4 h-4 text-emerald-700" />
                  <span>2. Procédure étape par étape pour proposer ce projet</span>
                </h4>

                <div className="space-y-3 text-xs">
                  {/* Step 1 */}
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex gap-3">
                    <span className="w-6 h-6 rounded-full bg-emerald-700 text-white font-bold text-xs flex items-center justify-center shrink-0">
                      1
                    </span>
                    <div>
                      <h5 className="font-bold text-slate-900">Validation terrain avec le Pilote de votre PIAL</h5>
                      <p className="text-slate-600 mt-0.5">
                        Présentez l'outil au <strong>Coordonnateur de votre PIAL</strong> et au <strong>Chef d'établissement tête de réseau</strong> (souvent le Principal du collège ou Proviseur du lycée de secteur). Ils testeront l'application sur le quotidien (emplois du temps, alertes d'absences, réaffectation).
                      </p>
                    </div>
                  </div>

                  {/* Step 2 */}
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex gap-3">
                    <span className="w-6 h-6 rounded-full bg-emerald-700 text-white font-bold text-xs flex items-center justify-center shrink-0">
                      2
                    </span>
                    <div>
                      <h5 className="font-bold text-slate-900">Rendez-vous à la DSDEN avec l'IEN ASH (Interlocuteur clé)</h5>
                      <p className="text-slate-600 mt-0.5">
                        Sollicitez un rendez-vous auprès de l'<strong>IEN ASH</strong> (Inspecteur de l'Éducation Nationale chargé de l'Adaptation scolaire et de la Scolarisation des élèves Handicapés) et du <strong>Coordonnateur départemental des PIAL</strong>. C'est l'instance décisionnaire qui peut autoriser un déploiement expérimental sur plusieurs PIAL du département.
                      </p>
                    </div>
                  </div>

                  {/* Step 3 */}
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex gap-3">
                    <span className="w-6 h-6 rounded-full bg-emerald-700 text-white font-bold text-xs flex items-center justify-center shrink-0">
                      3
                    </span>
                    <div>
                      <h5 className="font-bold text-slate-900">Présentation au Conseil Départemental (Direction de l'Éducation & MDPH)</h5>
                      <p className="text-slate-600 mt-0.5">
                        Adressez-vous à la <strong>Direction de l'Éducation et des Collèges</strong> et à la <strong>Direction de l'Autonomie / MDPH</strong>. Mettez en avant le suivi des notifications MDPH, la traçabilité des heures d'accompagnement effectives et l'optimisation des remplacements lors d'absences.
                      </p>
                    </div>
                  </div>

                  {/* Step 4 */}
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex gap-3">
                    <span className="w-6 h-6 rounded-full bg-emerald-700 text-white font-bold text-xs flex items-center justify-center shrink-0">
                      4
                    </span>
                    <div>
                      <h5 className="font-bold text-slate-900">Présentation au Conseil Régional (Direction des Lycées)</h5>
                      <p className="text-slate-600 mt-0.5">
                        Contactez le service Numérique Éducatif et la Direction des Lycées pour proposer l'intégration de la solution dans les lycées généraux, technologiques et professionnels de la région.
                      </p>
                    </div>
                  </div>

                  {/* Step 5 */}
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex gap-3">
                    <span className="w-6 h-6 rounded-full bg-emerald-700 text-white font-bold text-xs flex items-center justify-center shrink-0">
                      5
                    </span>
                    <div>
                      <h5 className="font-bold text-slate-900">Validation RGPD & DPO Académique</h5>
                      <p className="text-slate-600 mt-0.5">
                        Les données relatives au handicap sont des données sensibles au sens du RGPD. Faites valider le registre des traitements auprès du <strong>Délégué à la Protection des Données (DPO)</strong> du Rectorat pour garantir la pleine conformité.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 3 : Arguments à faire valoir */}
              <div className="p-4 rounded-2xl bg-emerald-950 text-white space-y-2">
                <h4 className="font-bold text-emerald-300 text-sm flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                  <span>Arguments clés à mettre en avant lors de vos rendez-vous</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 text-xs text-emerald-100/90">
                  <div className="p-2.5 rounded-xl bg-white/10">
                    <strong className="block text-white font-semibold mb-1">Continuité 1er/2nd degré</strong>
                    Pas de perte d'informations lors du passage École ➔ Collège ➔ Lycée.
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/10">
                    <strong className="block text-white font-semibold mb-1">Réactivité immédiate</strong>
                    Réaffectation des AESH en temps réel lors des absences de professeurs.
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/10">
                    <strong className="block text-white font-semibold mb-1">Conformité MDPH</strong>
                    Contrôle automatique du respect des quotités horaires notifiées.
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50 flex items-center justify-between shrink-0">
              <span className="text-xs text-slate-500">
                Dossier d'aide au portage institutionnel • PIAL Inclusif
              </span>
              <button
                onClick={() => setShowInstitutionalGuide(false)}
                className="px-5 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                Fermer le guide
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Architecture Technique (.NET MAUI Blazor + PostgreSQL & SQLite) */}
      <TechArchitectureModal
        isOpen={showTechModal}
        onClose={() => setShowTechModal(false)}
        establishments={establishments}
        students={students}
        aeshList={aeshList}
        teachers={teachers}
        assignments={assignments}
        absences={absences}
      />
    </div>
  );
};
