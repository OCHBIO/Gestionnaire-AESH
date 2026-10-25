import React, { useState } from 'react';
import {
  GraduationCap,
  Plus,
  Minus,
  Search,
  Building2,
  Clock,
  HeartHandshake,
  Users2,
  AlertCircle,
  CheckCircle,
  Edit2,
  Trash2,
  Sparkles,
  X,
  Download,
  FileSpreadsheet,
  Upload,
} from 'lucide-react';
import { Student, Establishment, Aesh, Assignment } from '../types';
import { calculateTotalHours } from '../utils/hoursCalculator';
import { downloadStudentsListExcel, downloadNewStudentsTemplate, downloadClassScheduleTemplate } from '../utils/exportHelpers';
import { ImportType } from './BatchImportModal';

interface StudentsViewProps {
  students: Student[];
  establishments: Establishment[];
  aeshList: Aesh[];
  assignments: Assignment[];
  onSaveStudent: (student: Student) => void;
  onDeleteStudent: (id: string) => void;
  onOpenBatchImport?: (type?: ImportType) => void;
  searchQuery: string;
  onSearchChange?: (query: string) => void;
  userSession?: import('../data/academies').UserSessionProfile | null;
}

const normalizeText = (str: string) =>
  str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

export const StudentsView: React.FC<StudentsViewProps> = ({
  students,
  establishments,
  aeshList,
  assignments,
  onSaveStudent,
  onDeleteStudent,
  onOpenBatchImport,
  searchQuery,
  onSearchChange,
  userSession,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [filterEstablishment, setFilterEstablishment] = useState<string>('all');
  const [localSearch, setLocalSearch] = useState(searchQuery || '');

  // Keep in sync with external searchQuery
  React.useEffect(() => {
    setLocalSearch(searchQuery || '');
  }, [searchQuery]);

  const handleSearchInput = (val: string) => {
    setLocalSearch(val);
    if (onSearchChange) {
      onSearchChange(val);
    }
  };

  const handleClearSearch = () => {
    setLocalSearch('');
    if (onSearchChange) {
      onSearchChange('');
    }
  };

  // Form State
  const [formData, setFormData] = useState<Partial<Student>>({
    firstName: '',
    lastName: '',
    birthDate: '',
    classLevel: '',
    establishmentId: establishments.length > 0 ? establishments[0].id : '',
    assignedAeshId: '',
    mdphHours: 12,
    specialNeeds: '',
    active: true,
  });

  const handleOpenAdd = () => {
    setEditingStudent(null);
    setFormData({
      firstName: '',
      lastName: '',
      birthDate: '',
      classLevel: '',
      establishmentId: establishments.length > 0 ? establishments[0].id : '',
      assignedAeshId: '',
      mdphHours: 12,
      specialNeeds: '',
      active: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (student: Student) => {
    setEditingStudent(student);
    setFormData({ ...student });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.firstName?.trim() || !formData.lastName?.trim() || !formData.establishmentId) return;

    const rawClass = formData.classLevel?.trim() || 'Non précisé';
    const normalizedClass = rawClass;

    onSaveStudent({
      id: editingStudent ? editingStudent.id : `stu_${Date.now()}`,
      firstName: formData.firstName.trim(),
      lastName: formData.lastName.trim(),
      birthDate: formData.birthDate || '',
      classLevel: normalizedClass,
      establishmentId: formData.establishmentId,
      assignedAeshId: formData.assignedAeshId || '',
      mdphHours: Number(formData.mdphHours) || 12,
      specialNeeds: formData.specialNeeds || '',
      active: formData.active ?? true,
    });

    setIsModalOpen(false);
  };

  const currentSearch = localSearch.trim();
  const searchNormalized = normalizeText(currentSearch);

  const filtered = students.filter((s) => {
    if (filterEstablishment !== 'all' && s.establishmentId !== filterEstablishment) return false;
    if (!searchNormalized) return true;

    // Search student name
    const fullName = normalizeText(`${s.firstName} ${s.lastName}`);
    const revFullName = normalizeText(`${s.lastName} ${s.firstName}`);
    if (fullName.includes(searchNormalized) || revFullName.includes(searchNormalized)) return true;

    // Search class
    if (normalizeText(s.classLevel).includes(searchNormalized)) return true;

    // Search special needs
    if (s.specialNeeds && normalizeText(s.specialNeeds).includes(searchNormalized)) return true;

    // Search establishment name and city
    const est = establishments.find((e) => e.id === s.establishmentId);
    if (est) {
      if (normalizeText(est.name).includes(searchNormalized)) return true;
      if (est.city && normalizeText(est.city).includes(searchNormalized)) return true;
    }

    // Search assigned AESH name (referent or scheduled)
    const assignedAesh = s.assignedAeshId ? aeshList.find((a) => a.id === s.assignedAeshId) : null;
    if (assignedAesh) {
      const aeshName = normalizeText(`${assignedAesh.firstName} ${assignedAesh.lastName}`);
      if (aeshName.includes(searchNormalized)) return true;
    }
    const studentAsgs = assignments.filter((asg) => asg.studentId === s.id);
    const hasMatchingScheduledAesh = studentAsgs.some((asg) => {
      const aesh = aeshList.find((a) => a.id === asg.aeshId);
      if (!aesh) return false;
      return normalizeText(`${aesh.firstName} ${aesh.lastName}`).includes(searchNormalized);
    });
    if (hasMatchingScheduledAesh) return true;

    // Search hours (e.g. "12h")
    if (`${s.mdphHours}h`.includes(searchNormalized) || `${s.mdphHours}` === searchNormalized) return true;

    return false;
  });

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900">Élèves & Notifications MDPH</h2>
              {(currentSearch || filterEstablishment !== 'all') && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                  {filtered.length} / {students.length}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {students.length} élève(s) accompagné(s) • Suivi des heures notifiées vs heures planifiées
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Télécharger la liste des élèves */}
            <button
              type="button"
              onClick={() => downloadStudentsListExcel(students, establishments, assignments, aeshList, 'xls')}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl transition-all cursor-pointer shadow-2xs"
              title="Télécharger la liste complète des élèves au format Excel"
            >
              <Download className="w-4 h-4 text-emerald-700" />
              <span>Télécharger Élèves (Excel)</span>
            </button>

            {/* Télécharger le modèle Nouveaux Élèves */}
            <button
              type="button"
              onClick={() => downloadNewStudentsTemplate('xls')}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-xl transition-all cursor-pointer shadow-2xs"
              title="Télécharger le modèle Excel prêt à l'emploi pour inscrire de nouveaux élèves"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
              <span>Modèle Nouveaux Élèves</span>
            </button>

            {/* Télécharger le modèle EDT Classes */}
            <button
              type="button"
              onClick={() => downloadClassScheduleTemplate('xls')}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-teal-900 bg-teal-50 hover:bg-teal-100 border border-teal-300 rounded-xl transition-all cursor-pointer shadow-2xs"
              title="Télécharger le modèle Excel d'emploi du temps des classes servant à générer les EDT AESH"
            >
              <FileSpreadsheet className="w-4 h-4 text-teal-700" />
              <span>Modèle EDT Classes</span>
            </button>

            {userSession?.role !== 'aesh' && onOpenBatchImport && (
              <button
                type="button"
                onClick={() => onOpenBatchImport('students')}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-all cursor-pointer shadow-xs"
                title="Importer des élèves par fichier Excel (.xlsx, .xls) ou PDF"
              >
                <Upload className="w-4 h-4 text-teal-200" />
                <span>Importer Élèves (Excel / PDF)</span>
              </button>
            )}

            {userSession?.role !== 'aesh' && (
              <button
                onClick={handleOpenAdd}
                className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl shadow-xs transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Nouvel Élève</span>
              </button>
            )}
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-3 border-t border-slate-100">
          {/* Search bar */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => handleSearchInput(e.target.value)}
              placeholder="Rechercher un élève (nom, classe, AESH, école, besoins)..."
              className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all"
            />
            {localSearch && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-200/60 transition-colors"
                title="Effacer la recherche"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Establishment selector */}
          <div className="sm:w-64">
            <select
              value={filterEstablishment}
              onChange={(e) => setFilterEstablishment(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="all">Tous les établissements</option>
              {establishments.map((est) => (
                <option key={est.id} value={est.id}>
                  {est.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Grid of students */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.length === 0 ? (
          <div className="col-span-full py-12 px-4 text-center bg-white rounded-3xl border border-dashed border-slate-200 shadow-2xs">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto mb-3">
              <Search className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-sm">Aucun élève trouvé</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              {currentSearch
                ? `Aucun élève ne correspond à votre recherche « ${currentSearch} »${filterEstablishment !== 'all' ? ' dans cet établissement' : ''}.`
                : 'Aucun élève ne correspond au filtre sélectionné.'}
            </p>
            {(currentSearch || filterEstablishment !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  handleClearSearch();
                  setFilterEstablishment('all');
                }}
                className="mt-4 px-4 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-all cursor-pointer"
              >
                Réinitialiser la recherche et les filtres
              </button>
            )}
          </div>
        ) :
          filtered.map((student) => {
          const est = establishments.find((e) => e.id === student.establishmentId);

          // Calculate student scheduled hours considering week periodicity (Toutes = 1h, Q1/Q2 = 0.5h)
          const studentAssignments = assignments.filter((asg) => asg.studentId === student.id);
          const scheduledHours = calculateTotalHours(studentAssignments);

          const percent = student.mdphHours > 0
            ? Math.min(100, Math.round((scheduledHours / student.mdphHours) * 100))
            : 100;
          const diffHours = student.mdphHours - scheduledHours;

          // Assigned AESH names from schedule and from student.assignedAeshId
          const aeshIds = Array.from(new Set([
            ...studentAssignments.map((a) => a.aeshId),
            ...(student.assignedAeshId ? [student.assignedAeshId] : [])
          ]));
          const assignedAeshList = aeshList.filter((a) => aeshIds.includes(a.id));
          const primaryAesh = student.assignedAeshId ? aeshList.find((a) => a.id === student.assignedAeshId) : null;

          return (
            <div
              key={student.id}
              className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:shadow-md hover:border-emerald-300 transition-all flex flex-col justify-between"
            >
              <div>
                {/* Header */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                      Classe : {student.classLevel}
                    </span>
                    <h3 className="font-bold text-slate-900 text-base mt-1.5">
                      {student.firstName} {student.lastName}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1">
                    {userSession?.role !== 'aesh' ? (
                      <>
                        <button
                          onClick={() => handleOpenEdit(student)}
                          className="p-1 rounded-lg text-slate-400 hover:text-emerald-700 hover:bg-slate-100 transition-colors cursor-pointer"
                          title="Modifier"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteStudent(student.id)}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Supprimer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      <span className="text-[10px] text-slate-400 font-medium px-2 py-0.5 rounded bg-slate-100" title="Mode consultation">
                        Consultation
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-2 text-xs text-slate-600 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{est ? est.name : 'Établissement non assigné'}</span>
                </div>

                {/* MDPH Coverage Indicator */}
                <div className="mt-4 p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600 font-medium">Notification MDPH :</span>
                    <span className="font-bold text-slate-900">
                      {Math.round(scheduledHours * 10) / 10}h / {student.mdphHours}h
                    </span>
                  </div>

                  <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        percent >= 100
                          ? 'bg-emerald-600'
                          : percent >= 70
                          ? 'bg-teal-600'
                          : 'bg-amber-500'
                      }`}
                      style={{ width: `${Math.min(100, percent)}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">{percent}% couvert</span>
                    <span
                      className={`font-semibold ${
                        diffHours <= 0
                          ? 'text-emerald-600'
                          : 'text-amber-600'
                      }`}
                    >
                      {diffHours <= 0
                        ? 'Accompagnement complet'
                        : `${diffHours}h restantes à planifier`}
                    </span>
                  </div>
                </div>

                {/* Needs description */}
                {student.specialNeeds && (
                  <div className="mt-3 p-2.5 rounded-xl bg-amber-50/60 border border-amber-200/60 text-xs text-amber-900">
                    <span className="font-bold block text-[10px] uppercase text-amber-700">
                      Besoins éducatifs particuliers :
                    </span>
                    <p className="mt-0.5">{student.specialNeeds}</p>
                  </div>
                )}
              </div>

              {/* Assigned AESH Badges */}
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-slate-600">
                  <HeartHandshake className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="font-medium">AESH assigné(e)s :</span>
                </div>

                <div className="flex flex-wrap gap-1">
                  {assignedAeshList.length > 0 ? (
                    assignedAeshList.map((a) => (
                      <span
                        key={a.id}
                        className="px-2 py-0.5 rounded-md text-[11px] font-semibold text-white flex items-center gap-1"
                        style={{ backgroundColor: a.color || '#059669' }}
                      >
                        <span>{a.firstName} {a.lastName}</span>
                        {student.assignedAeshId === a.id && (
                          <span className="text-[9px] bg-black/25 px-1 py-0.2 rounded font-normal">
                            Référent
                          </span>
                        )}
                      </span>
                    ))
                  ) : (
                    <span className="text-slate-400 text-xs italic">Aucun</span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Add / Edit */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] my-auto flex flex-col">
            <div className="p-4 sm:p-5 border-b border-slate-100 bg-emerald-950 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Users2 className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-base">
                  {editingStudent ? "Modifier l'Élève" : 'Ajouter un Nouvel Élève'}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-emerald-300 hover:text-white p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 min-h-0 custom-modal-scrollbar p-4 sm:p-6 pr-3 sm:pr-4 flex flex-col justify-between">
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Prénom *</label>
                  <input
                    type="text"
                    required
                    value={formData.firstName || ''}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    placeholder="Lucas"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Nom *</label>
                  <input
                    type="text"
                    required
                    value={formData.lastName || ''}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    placeholder="Petit"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
              </div>

              <div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Classe / Niveau *</label>
                    <input
                      type="text"
                      required
                      value={formData.classLevel || ''}
                      onChange={(e) => setFormData({ ...formData, classLevel: e.target.value })}
                      placeholder="Ex: CP, CM2, 6e 2, 3e, 2nde 4, 1ère STMG, Tale, CAP, ULIS..."
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Date de naissance</label>
                    <input
                      type="date"
                      value={formData.birthDate || ''}
                      onChange={(e) => setFormData({ ...formData, birthDate: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                </div>

                {/* Quick Class Level Suggestions by Educational Degree */}
                <div className="mt-2 p-2 bg-slate-50 border border-slate-100 rounded-xl space-y-1.5 text-[11px]">
                  <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Suggestions de niveau rapide :</div>
                  <div className="flex flex-wrap gap-1 items-center">
                    <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100/70 px-1.5 py-0.5 rounded">Écoles (1er degré) :</span>
                    {['PS', 'MS', 'GS', 'CP', 'CE1', 'CE2', 'CM1', 'CM2', 'ULIS École'].map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setFormData({ ...formData, classLevel: lvl })}
                        className="px-1.5 py-0.5 rounded bg-white hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 border border-slate-200 text-[10px] cursor-pointer"
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1 items-center">
                    <span className="text-[10px] font-bold text-blue-800 bg-blue-100/70 px-1.5 py-0.5 rounded">Collèges :</span>
                    {['6e', '5e', '4e', '3e', 'SEGPA', 'ULIS Collège'].map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setFormData({ ...formData, classLevel: lvl })}
                        className="px-1.5 py-0.5 rounded bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 text-[10px] cursor-pointer"
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1 items-center">
                    <span className="text-[10px] font-bold text-purple-800 bg-purple-100/70 px-1.5 py-0.5 rounded">Lycées :</span>
                    {['2nde', '1ère', 'Terminale', 'CAP', 'Bac Pro', 'ULIS Lycée'].map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setFormData({ ...formData, classLevel: lvl })}
                        className="px-1.5 py-0.5 rounded bg-white hover:bg-purple-50 text-slate-700 hover:text-purple-700 border border-slate-200 text-[10px] cursor-pointer"
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Établissement *</label>
                  <select
                    required
                    value={formData.establishmentId || ''}
                    onChange={(e) => setFormData({ ...formData, establishmentId: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium"
                  >
                    <option value="">Sélectionner un établissement</option>
                    {establishments.map((est) => {
                      const typeLabel =
                        est.type === 'ecole_maternelle' ? 'Maternelle' :
                        est.type === 'ecole_elementaire' ? 'Élémentaire' :
                        est.type === 'college' ? 'Collège' :
                        est.type === 'lycee' || est.type === 'lycee_pro' ? 'Lycée' : 'Établissement';
                      return (
                        <option key={est.id} value={est.id}>
                          {est.name} ({typeLabel})
                        </option>
                      );
                    })}
                  </select>
                </div>

                {/* Champ AESH assigné(e) */}
                <div>
                  <label className="flex items-center justify-between text-slate-700 font-semibold mb-1">
                    <span className="flex items-center gap-1.5">
                      <Users2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>AESH assigné(e)</span>
                    </span>
                    <span className="text-[10px] text-slate-400 font-normal">Optionnel</span>
                  </label>
                  <select
                    value={formData.assignedAeshId || ''}
                    onChange={(e) => setFormData({ ...formData, assignedAeshId: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium text-slate-800"
                  >
                    <option value="">Non assigné pour l'instant</option>
                    {aeshList.map((aesh) => (
                      <option key={aesh.id} value={aesh.id}>
                        {aesh.firstName} {aesh.lastName} ({aesh.contractHours}h - {aesh.status === 'actif' ? 'En poste' : aesh.status})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Heures notifiées MDPH / sem *</label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, mdphHours: Math.max(1, (Number(formData.mdphHours) || 12) - 1) })}
                    className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-700 flex items-center justify-center font-bold text-base transition-colors shrink-0 cursor-pointer shadow-2xs border border-slate-200"
                    title="Diminuer d'une heure"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    type="number"
                    min="1"
                    max="35"
                    step="0.5"
                    required
                    value={formData.mdphHours ?? 12}
                    onChange={(e) => setFormData({ ...formData, mdphHours: Math.max(1, Number(e.target.value)) })}
                    className="w-full text-center px-2 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, mdphHours: Math.min(35, (Number(formData.mdphHours) || 12) + 1) })}
                    className="w-10 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white flex items-center justify-center font-bold text-base transition-colors shrink-0 cursor-pointer shadow-2xs"
                    title="Augmenter d'une heure"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                {/* Quick Select shortcuts for mobile convenience */}
                <div className="flex items-center gap-1 mt-1.5 overflow-x-auto py-0.5">
                  {[3, 6, 9, 12, 15, 18, 24].map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setFormData({ ...formData, mdphHours: h })}
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md border transition-all cursor-pointer ${
                        formData.mdphHours === h
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {h}h
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Besoins spécifiques & Aménagements pédagogiques
                </label>
                <textarea
                  rows={3}
                  value={formData.specialNeeds || ''}
                  onChange={(e) => setFormData({ ...formData, specialNeeds: e.target.value })}
                  placeholder="Ex: Troubles du Spectre Autistique (besoin repères temporels, écouteurs anti-bruit, adaptations examens)..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2 shrink-0 mt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
                >
                  {editingStudent ? 'Mettre à jour' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
