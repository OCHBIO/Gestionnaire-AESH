import React, { useState } from 'react';
import {
  Briefcase,
  Plus,
  Search,
  Building2,
  Users2,
  GraduationCap,
  Clock,
  Calendar,
  AlertTriangle,
  Edit2,
  Trash2,
  CheckCircle2,
  FileSpreadsheet,
  Download,
  Printer,
  FileText,
  UserPlus,
  Sparkles,
  X,
  Upload,
} from 'lucide-react';
import { ImportType } from './BatchImportModal';
import {
  Assignment,
  Establishment,
  Aesh,
  Student,
  Teacher,
  DayOfWeek,
  WeekPeriodicity,
} from '../types';
import { calculateSlotHours } from '../utils/hoursCalculator';
import {
  downloadAllClassesScheduleExcel,
  openAllClassesSchedulePDF,
  downloadClassScheduleTemplate,
  downloadNewStudentsTemplate,
  downloadNewTeachersTemplate,
} from '../utils/exportHelpers';

interface AssignmentsViewProps {
  assignments: Assignment[];
  establishments: Establishment[];
  aeshList: Aesh[];
  students: Student[];
  teachers: Teacher[];
  onSaveAssignment: (assignment: Assignment) => void;
  onDeleteAssignment: (id: string) => void;
  onOpenBatchImport?: (type?: ImportType) => void;
  searchQuery: string;
  userSession?: import('../data/academies').UserSessionProfile | null;
}

const DAYS: { id: DayOfWeek; label: string }[] = [
  { id: 'lundi', label: 'Lundi' },
  { id: 'mardi', label: 'Mardi' },
  { id: 'mercredi', label: 'Mercredi' },
  { id: 'jeudi', label: 'Jeudi' },
  { id: 'vendredi', label: 'Vendredi' },
  { id: 'samedi', label: 'Samedi' },
];

export const AssignmentsView: React.FC<AssignmentsViewProps> = ({
  assignments,
  establishments,
  aeshList,
  students,
  teachers,
  onSaveAssignment,
  onDeleteAssignment,
  onOpenBatchImport,
  searchQuery,
  userSession,
}) => {
  const connectedAesh = userSession?.role === 'aesh'
    ? aeshList.find(
        (a) =>
          a.id === userSession?.aeshId ||
          a.email?.toLowerCase() === userSession?.email?.toLowerCase() ||
          `${a.firstName} ${a.lastName}`.toLowerCase() === (userSession?.name || '').toLowerCase()
      )
    : null;

  const canEditAssignment = (asg: Assignment): boolean => {
    if (userSession?.role !== 'aesh') return true;
    if (!connectedAesh) return false;
    return asg.aeshId === connectedAesh.id;
  };

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<Assignment | null>(null);
  const [filterDay, setFilterDay] = useState<string>('all');
  const [filterAesh, setFilterAesh] = useState<string>('all');
  const [isClassesExportModalOpen, setIsClassesExportModalOpen] = useState(false);

  const uniqueClassNames = React.useMemo(() => {
    const set = new Set<string>();
    students.forEach((s) => {
      if (s.classLevel && s.classLevel.trim()) set.add(s.classLevel.trim());
    });
    teachers.forEach((t) => {
      if (t.classes) {
        t.classes.forEach((c) => {
          if (c && c.trim()) set.add(c.trim());
        });
      }
    });
    return Array.from(set).sort();
  }, [students, teachers]);

  const [formData, setFormData] = useState<Partial<Assignment>>({
    studentId: students[0]?.id || '',
    aeshId: aeshList[0]?.id || '',
    establishmentId: establishments[0]?.id || '',
    teacherId: teachers[0]?.id || '',
    dayOfWeek: 'lundi',
    weekType: 'Toutes',
    startTime: '08:30',
    endTime: '10:30',
    room: '',
    subject: '',
    notes: '',
    active: true,
  });

  const handleOpenAdd = () => {
    setEditingAssignment(null);
    const defaultAeshId = userSession?.role === 'aesh' && connectedAesh ? connectedAesh.id : (aeshList[0]?.id || '');
    setFormData({
      studentId: students[0]?.id || '',
      aeshId: defaultAeshId,
      establishmentId: establishments[0]?.id || '',
      teacherId: teachers[0]?.id || '',
      dayOfWeek: 'lundi',
      weekType: 'Toutes',
      startTime: '08:30',
      endTime: '10:30',
      room: '',
      subject: '',
      notes: '',
      active: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (asg: Assignment) => {
    setEditingAssignment(asg);
    setFormData({
      ...asg,
      weekType: asg.weekType || 'Toutes',
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.studentId || !formData.aeshId || !formData.establishmentId) return;

    onSaveAssignment({
      id: editingAssignment ? editingAssignment.id : `asg_${Date.now()}`,
      studentId: formData.studentId,
      aeshId: formData.aeshId,
      establishmentId: formData.establishmentId,
      teacherId: formData.teacherId || '',
      dayOfWeek: (formData.dayOfWeek as DayOfWeek) || 'lundi',
      weekType: (formData.weekType as WeekPeriodicity) || 'Toutes',
      startTime: formData.startTime || '08:30',
      endTime: formData.endTime || '10:30',
      room: formData.room || '',
      subject: formData.subject || '',
      notes: formData.notes || '',
      active: formData.active ?? true,
    });

    setIsModalOpen(false);
  };

  const filtered = assignments.filter((a) => {
    if (filterDay !== 'all' && a.dayOfWeek !== filterDay) return false;
    if (filterAesh !== 'all' && a.aeshId !== filterAesh) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const aesh = aeshList.find((ae) => ae.id === a.aeshId);
      const stu = students.find((s) => s.id === a.studentId);
      const est = establishments.find((e) => e.id === a.establishmentId);
      const tea = teachers.find((t) => t.id === a.teacherId);
      return (
        a.subject?.toLowerCase().includes(q) ||
        a.room?.toLowerCase().includes(q) ||
        (aesh && `${aesh.firstName} ${aesh.lastName}`.toLowerCase().includes(q)) ||
        (stu && `${stu.firstName} ${stu.lastName}`.toLowerCase().includes(q)) ||
        (est && est.name.toLowerCase().includes(q)) ||
        (tea && `${tea.firstName} ${tea.lastName}`.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Affectations & Créneaux Hebdomadaires</h2>
          <p className="text-xs text-slate-500">
            {assignments.length} créneau(x) planifié(s) • Vue détaillée de chaque affectation
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Bouton pour importer les emplois du temps de toutes les classes & générer les plannings AESH */}
          {userSession?.role !== 'aesh' && onOpenBatchImport && (
            <button
              type="button"
              onClick={() => onOpenBatchImport('classes_schedule')}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-black text-teal-950 bg-teal-300 hover:bg-teal-200 border border-teal-400 rounded-xl transition-all shadow-sm cursor-pointer hover:scale-102"
              title="Importer un fichier Excel ou PDF des emplois du temps de toutes les classes pour générer les plannings des AESH"
            >
              <Upload className="w-4 h-4 text-teal-950" />
              <span>Importer EDT Classes & Générer Plannings</span>
            </button>
          )}

          {/* Bouton pour télécharger le fichier Excel ou PDF de tous les emplois du temps de toutes les classes */}
          <button
            type="button"
            onClick={() => setIsClassesExportModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-teal-800 hover:bg-teal-900 border border-teal-700 rounded-xl transition-all shadow-xs cursor-pointer"
            title="Télécharger l'Excel ou PDF des emplois du temps de toutes les classes qui serviront à générer les EDT des AESH"
          >
            <FileSpreadsheet className="w-4 h-4 text-teal-200" />
            <span>EDT Toutes Classes (Excel/PDF)</span>
            {uniqueClassNames.length > 0 && (
              <span className="px-1.5 py-0.2 bg-teal-950 text-teal-200 text-[10px] rounded-full font-black">
                {uniqueClassNames.length}
              </span>
            )}
          </button>

          {/* Bouton pour télécharger le modèle Nouveaux Élèves */}
          <button
            type="button"
            onClick={() => downloadNewStudentsTemplate('xls')}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-emerald-950 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-xl transition-all shadow-2xs cursor-pointer"
            title="Télécharger le modèle Excel pour inscrire de nouveaux élèves"
          >
            <Download className="w-4 h-4 text-emerald-700" />
            <span>Modèle Nouveaux Élèves</span>
          </button>

          {/* Bouton pour télécharger le modèle Nouveaux Professeurs */}
          <button
            type="button"
            onClick={() => downloadNewTeachersTemplate('xls')}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-purple-950 bg-purple-50 hover:bg-purple-100 border border-purple-300 rounded-xl transition-all shadow-2xs cursor-pointer"
            title="Télécharger le modèle Excel pour inscrire de nouveaux professeurs"
          >
            <Download className="w-4 h-4 text-purple-700" />
            <span>Modèle Nouveaux Profs</span>
          </button>

          <select
            value={filterDay}
            onChange={(e) => setFilterDay(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
            <option value="all">Tous les jours</option>
            {DAYS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.label}
              </option>
            ))}
          </select>

          <select
            value={filterAesh}
            onChange={(e) => setFilterAesh(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
            <option value="all">Tous les AESH</option>
            {aeshList.map((a) => (
              <option key={a.id} value={a.id}>
                {a.firstName} {a.lastName}
              </option>
            ))}
          </select>

          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl shadow-xs transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nouvelle Affectation</span>
          </button>
        </div>
      </div>

      {/* Table view */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold text-[10px]">
              <tr>
                <th className="py-3.5 px-4">Jour & Horaires</th>
                <th className="py-3.5 px-4">Élève (Besoins)</th>
                <th className="py-3.5 px-4">AESH Responsable</th>
                <th className="py-3.5 px-4">Établissement & Salle</th>
                <th className="py-3.5 px-4">Matière</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((asg) => {
                const aesh = aeshList.find((a) => a.id === asg.aeshId);
                const student = students.find((s) => s.id === asg.studentId);
                const est = establishments.find((e) => e.id === asg.establishmentId);
                const teacher = teachers.find((t) => t.id === asg.teacherId);

                return (
                  <tr key={asg.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900 capitalize flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>{asg.dayOfWeek}</span>
                        {/* Periodicity badge */}
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                            (asg.weekType || 'Toutes') === 'Toutes'
                              ? 'bg-emerald-100 text-emerald-800'
                              : asg.weekType === 'Q1'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-purple-100 text-purple-800'
                          }`}
                        >
                          {(asg.weekType || 'Toutes') === 'Toutes'
                            ? 'Hebdo (1h/h)'
                            : `${asg.weekType} (0.5h/h)`}
                        </span>
                      </div>
                      <div className="text-slate-500 text-[11px] font-medium flex items-center gap-1.5 mt-0.5">
                        <Clock className="w-3 h-3 text-slate-400" />
                        <span>{asg.startTime} - {asg.endTime}</span>
                        <span className="text-[10px] font-bold text-slate-700 bg-slate-100 px-1 rounded">
                          {calculateSlotHours(asg)}h comptée{calculateSlotHours(asg) > 1 ? 's' : ''}
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">
                        {student ? `${student.firstName} ${student.lastName}` : 'Élève inconnu'}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {student?.classLevel || ''} {student?.specialNeeds ? `• ${student.specialNeeds}` : ''}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: aesh?.color || '#059669' }}
                        />
                        <span className="font-bold text-emerald-900">
                          {aesh ? `${aesh.firstName} ${aesh.lastName}` : 'Non assigné'}
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-800">{est?.name || 'Établissement'}</div>
                      <div className="text-[11px] text-slate-500">{asg.room || 'Salle N/C'}</div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex flex-col gap-0.5">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 font-semibold text-[11px] w-fit">
                          {asg.subject || 'Accompagnement'}
                        </span>
                        {teacher && (
                          <span className="text-[11px] text-slate-500 font-medium flex items-center gap-1 mt-0.5">
                            <span className="text-slate-400">Prof:</span> {teacher.firstName} {teacher.lastName}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {canEditAssignment(asg) ? (
                          <>
                            <button
                              onClick={() => handleOpenEdit(asg)}
                              className="p-1 rounded-lg text-slate-400 hover:text-emerald-700 hover:bg-slate-100 transition-colors cursor-pointer"
                              title="Modifier"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => onDeleteAssignment(asg.id)}
                              className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Supprimer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <span className="text-[10px] text-slate-400 px-1 py-0.5" title="Mode consultation (créneau d'un autre AESH)">
                            🔒
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Add / Edit */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-slate-100 bg-emerald-950 text-white flex items-center justify-between shrink-0">
              <h3 className="font-bold text-base">
                {editingAssignment ? "Modifier l'Affectation" : 'Nouvelle Affectation / Créneau'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-emerald-300 hover:text-white p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs flex-1 min-h-0 custom-modal-scrollbar pr-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Élève accompagné *</label>
                  <select
                    required
                    value={formData.studentId || ''}
                    onChange={(e) => {
                      const selectedStudent = students.find((s) => s.id === e.target.value);
                      setFormData((prev) => ({
                        ...prev,
                        studentId: e.target.value,
                        ...(selectedStudent?.assignedAeshId ? { aeshId: selectedStudent.assignedAeshId } : {}),
                        ...(selectedStudent?.establishmentId ? { establishmentId: selectedStudent.establishmentId } : {}),
                      }));
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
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
                        Personnel
                      </span>
                    </div>
                  ) : (
                    <select
                      required
                      value={formData.aeshId || ''}
                      onChange={(e) => setFormData({ ...formData, aeshId: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Établissement *</label>
                  <select
                    required
                    value={formData.establishmentId || ''}
                    onChange={(e) => setFormData({ ...formData, establishmentId: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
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
                    value={formData.dayOfWeek || 'lundi'}
                    onChange={(e) => setFormData({ ...formData, dayOfWeek: e.target.value as DayOfWeek })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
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
                      startTime: formData.startTime || '08:30',
                      endTime: formData.endTime || '10:30',
                      weekType: formData.weekType || 'Toutes',
                    })}h comptabilisée(s)
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, weekType: 'Toutes' })}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer text-center ${
                      (formData.weekType || 'Toutes') === 'Toutes'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div>Toutes</div>
                    <div className="text-[10px] opacity-80 font-normal">Hebdo (1h / h)</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, weekType: 'Q1' })}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer text-center ${
                      formData.weekType === 'Q1'
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div>Semaine Q1</div>
                    <div className="text-[10px] opacity-80 font-normal">Quinzaine 1 (0.5h / h)</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, weekType: 'Q2' })}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer text-center ${
                      formData.weekType === 'Q2'
                        ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div>Semaine Q2</div>
                    <div className="text-[10px] opacity-80 font-normal">Quinzaine 2 (0.5h / h)</div>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Heure de début *</label>
                  <input
                    type="time"
                    required
                    value={formData.startTime || '08:30'}
                    onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Heure de fin *</label>
                  <input
                    type="time"
                    required
                    value={formData.endTime || '10:30'}
                    onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
              </div>

              {/* Professeur & Cours / Matière */}
              <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-800 font-bold text-xs mb-1">
                      Professeur
                    </label>
                    <select
                      value={formData.teacherId || ''}
                      onChange={(e) => {
                        const selectedId = e.target.value;
                        const teacherObj = teachers.find((t) => t.id === selectedId);
                        setFormData({
                          ...formData,
                          teacherId: selectedId,
                          subject: teacherObj?.subject ? teacherObj.subject : (formData.subject || ''),
                        });
                      }}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-xs"
                    >
                      <option value="">-- Aucun professeur assigné --</option>
                      {teachers
                        .filter((t) => !formData.establishmentId || t.establishmentId === formData.establishmentId)
                        .map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.firstName} {t.lastName} {t.subject ? `(${t.subject})` : ''}
                          </option>
                        ))}
                      {teachers
                        .filter((t) => formData.establishmentId && t.establishmentId !== formData.establishmentId)
                        .map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.firstName} {t.lastName} {t.subject ? `(${t.subject})` : ''}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-800 font-bold text-xs mb-1">
                      Cours / Matière
                    </label>
                    <input
                      type="text"
                      value={formData.subject || ''}
                      onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                      placeholder="Ex: Mathématiques, Français, Histoire..."
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-xs"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="text-[10px] text-slate-400 font-medium">Suggestions :</span>
                  {['Mathématiques', 'Français', 'Histoire-Géo', 'Anglais', 'SVT', 'Physique-Chimie', 'Arts plastiques', 'EPS'].map((subj) => (
                    <button
                      key={subj}
                      type="button"
                      onClick={() => setFormData({ ...formData, subject: subj })}
                      className="text-[10px] px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600 hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-800 transition-colors cursor-pointer"
                    >
                      {subj}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Salle de classe</label>
                <input
                  type="text"
                  value={formData.room || ''}
                  onChange={(e) => setFormData({ ...formData, room: e.target.value })}
                  placeholder="Ex: Salle 204"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Consignes et observations</label>
                <textarea
                  rows={2}
                  value={formData.notes || ''}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Ex: Utilisation de la tablette numérique, aide à la prise de notes..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl transition-colors cursor-pointer"
                >
                  Enregistrer
                </button>
              </div>
            </form>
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
                    Fichiers Excel, PDF et modèles servant à générer les emplois du temps des AESH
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
                <p className="text-slate-600 text-xs leading-relaxed">
                  L'emploi du temps de chaque classe regroupe l'ensemble des créneaux de cours (matière, professeur, horaires, salle). Ces fichiers permettent de calquer et générer automatiquement les plannings d'accompagnement de vos AESH.
                </p>
              </div>

              {/* Stats badges */}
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

              {/* Action Cards */}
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

                {/* 3. Modèle Nouveaux Élèves */}
                <div className="p-4 rounded-2xl bg-white border border-emerald-200 hover:border-emerald-400 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                        <UserPlus className="w-5 h-5 text-emerald-700" />
                        <span>Modèle Nouveaux Élèves</span>
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                        Excel (.xls)
                      </span>
                    </div>
                    <p className="text-slate-600 text-[11.5px] leading-relaxed">
                      Fiche type prête à l'emploi pour inscrire de nouveaux élèves avec notifications MDPH et besoins.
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

                {/* 4. Modèle Nouveaux Professeurs */}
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
                      Fiche type pour déclarer de nouveaux enseignants, leurs matières, classes et coordonnées académiques.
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
