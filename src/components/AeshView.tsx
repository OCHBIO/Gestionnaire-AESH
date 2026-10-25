import React, { useState } from 'react';
import {
  Users2,
  Plus,
  Minus,
  Mail,
  Phone,
  Clock,
  Building2,
  GraduationCap,
  Edit2,
  Trash2,
  CheckCircle,
  AlertCircle,
  Calendar,
  Sparkles,
  Shield,
  School,
  Search,
  X,
  Download,
  FileSpreadsheet,
  Upload,
} from 'lucide-react';
import { Aesh, AeshStatus, Establishment, Student, Assignment } from '../types';
import { ACADEMIES, formatAcademicEmail, UserSessionProfile } from '../data/academies';
import { calculateTotalHours } from '../utils/hoursCalculator';
import { downloadNewAeshTemplate } from '../utils/exportHelpers';
import { ImportType } from './BatchImportModal';

interface AeshViewProps {
  aeshList: Aesh[];
  establishments: Establishment[];
  students: Student[];
  assignments: Assignment[];
  onSaveAesh: (aesh: Aesh) => void;
  onDeleteAesh: (id: string) => void;
  onOpenBatchImport?: (type?: ImportType) => void;
  searchQuery: string;
  onSearchChange?: (query: string) => void;
  userSession?: UserSessionProfile | null;
}

const normalizeText = (str: string) =>
  str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

const PRESET_COLORS = [
  '#059669', // Emerald
  '#2563eb', // Blue
  '#d97706', // Amber
  '#7c3aed', // Purple
  '#db2777', // Pink
  '#0891b2', // Cyan
  '#ea580c', // Orange
  '#4f46e5', // Indigo
];

export const AeshView: React.FC<AeshViewProps> = ({
  aeshList,
  establishments,
  students,
  assignments,
  onSaveAesh,
  onDeleteAesh,
  onOpenBatchImport,
  searchQuery,
  onSearchChange,
  userSession,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAesh, setEditingAesh] = useState<Aesh | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [localSearch, setLocalSearch] = useState(searchQuery || '');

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
  const [formData, setFormData] = useState<Partial<Aesh>>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    contractHours: 24,
    status: 'actif',
    establishmentIds: [],
    pialName: userSession?.pialName || 'PIAL Lyon Gerland - Métropole',
    academyId: userSession?.academyId || 'lyon',
    color: '#059669',
    notes: '',
  });

  const [selectedAcademyId, setSelectedAcademyId] = useState(userSession?.academyId || 'lyon');
  const selectedAcademy = ACADEMIES.find((a) => a.id === selectedAcademyId) || ACADEMIES[0];

  const handleOpenAdd = () => {
    setEditingAesh(null);
    const initialAcademyId = userSession?.academyId || 'lyon';
    setSelectedAcademyId(initialAcademyId);

    const firstEst = establishments[0];
    const initialPial = firstEst?.pialName || userSession?.pialName || ACADEMIES.find((a) => a.id === initialAcademyId)?.defaultPials[0] || '';

    setFormData({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      contractHours: 24,
      status: 'actif',
      establishmentIds: firstEst ? [firstEst.id] : [],
      pialName: initialPial,
      academyId: initialAcademyId,
      color: PRESET_COLORS[Math.floor(Math.random() * PRESET_COLORS.length)],
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (aesh: Aesh) => {
    setEditingAesh(aesh);
    const acadId = aesh.academyId || userSession?.academyId || 'lyon';
    setSelectedAcademyId(acadId);
    setFormData({
      ...aesh,
      academyId: acadId,
      pialName: aesh.pialName || userSession?.pialName || ACADEMIES.find((a) => a.id === acadId)?.defaultPials[0] || '',
    });
    setIsModalOpen(true);
  };

  // Auto-fill academic email when user types first or last name
  const handleNameChange = (first: string, last: string) => {
    const domain = selectedAcademy.domain;
    const generatedEmail = formatAcademicEmail(first, last, domain);
    setFormData((prev) => ({
      ...prev,
      firstName: first,
      lastName: last,
      email: generatedEmail,
    }));
  };

  const handleAcademyChange = (acadId: string) => {
    setSelectedAcademyId(acadId);
    const acad = ACADEMIES.find((a) => a.id === acadId);
    const newDomain = acad?.domain || 'ac-lyon.fr';

    // Refresh email with new academy domain
    const newEmail = formatAcademicEmail(formData.firstName || '', formData.lastName || '', newDomain);

    // Pick first PIAL of that academy if current PIAL is not in that academy
    const pials = acad?.defaultPials || [];
    const newPial = pials.includes(formData.pialName || '') ? formData.pialName : pials[0] || '';

    setFormData((prev) => ({
      ...prev,
      academyId: acadId,
      email: newEmail,
      pialName: newPial,
    }));
  };

  // When establishment is selected in modal, auto-align its known PIAL if configured
  const handleEstablishmentChange = (estId: string) => {
    const est = establishments.find((e) => e.id === estId);
    setFormData((prev) => ({
      ...prev,
      establishmentIds: estId ? [estId] : [],
      pialName: est?.pialName || prev.pialName,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.firstName?.trim() || !formData.lastName?.trim()) return;

    onSaveAesh({
      id: editingAesh ? editingAesh.id : `aesh_${Date.now()}`,
      firstName: formData.firstName.trim(),
      lastName: formData.lastName.trim(),
      email: formData.email || '',
      phone: formData.phone || '',
      contractHours: Number(formData.contractHours) || 24,
      status: (formData.status as AeshStatus) || 'actif',
      establishmentIds: formData.establishmentIds || [],
      pialName: formData.pialName || userSession?.pialName || 'PIAL Lyon Gerland - Métropole',
      academyId: selectedAcademyId,
      color: formData.color || '#059669',
      notes: formData.notes || '',
    });

    setIsModalOpen(false);
  };

  const getStatusBadge = (status: AeshStatus) => {
    switch (status) {
      case 'actif':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'formation':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'conge':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'inactif':
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  const getStatusLabel = (status: AeshStatus) => {
    switch (status) {
      case 'actif':
        return 'En poste';
      case 'formation':
        return 'En formation';
      case 'conge':
        return 'En congé';
      case 'inactif':
        return 'Inactif';
    }
  };

  // Filter
  const currentSearch = localSearch.trim();
  const searchNormalized = normalizeText(currentSearch);

  const filtered = aeshList.filter((aesh) => {
    const matchesStatus = filterStatus === 'all' || aesh.status === filterStatus;
    if (!matchesStatus) return false;

    if (!searchNormalized) return true;

    // First and last name (in both orders)
    const fullName = normalizeText(`${aesh.firstName} ${aesh.lastName}`);
    const revFullName = normalizeText(`${aesh.lastName} ${aesh.firstName}`);
    if (fullName.includes(searchNormalized) || revFullName.includes(searchNormalized)) return true;

    // Email
    if (aesh.email && normalizeText(aesh.email).includes(searchNormalized)) return true;

    // Phone
    if (aesh.phone && aesh.phone.replace(/\s+/g, '').includes(searchNormalized.replace(/\s+/g, ''))) return true;

    // PIAL
    if (aesh.pialName && normalizeText(aesh.pialName).includes(searchNormalized)) return true;

    // Academy
    if (aesh.academyId && normalizeText(aesh.academyId).includes(searchNormalized)) return true;

    // Status label (e.g. "actif", "poste", "formation", "conge")
    const statusLabel = normalizeText(getStatusLabel(aesh.status));
    if (statusLabel.includes(searchNormalized)) return true;

    // Contract hours (e.g. "32h", "24")
    if (`${aesh.contractHours}h`.includes(searchNormalized) || `${aesh.contractHours}` === searchNormalized) return true;

    // Associated establishments
    const aeshEstIds = aesh.establishmentIds || [];
    const hasMatchingEst = aeshEstIds.some((estId) => {
      const est = establishments.find((e) => e.id === estId);
      if (!est) return false;
      return (
        normalizeText(est.name).includes(searchNormalized) ||
        (est.city && normalizeText(est.city).includes(searchNormalized))
      );
    });
    if (hasMatchingEst) return true;

    // Accompanied students
    const aeshAssignments = assignments.filter((asg) => asg.aeshId === aesh.id);
    const studentIds = Array.from(
      new Set([
        ...aeshAssignments.map((a) => a.studentId),
        ...students.filter((s) => s.assignedAeshId === aesh.id).map((s) => s.id),
      ])
    );
    const hasMatchingStudent = studentIds.some((sid) => {
      const st = students.find((s) => s.id === sid);
      if (!st) return false;
      const stName = normalizeText(`${st.firstName} ${st.lastName}`);
      return stName.includes(searchNormalized) || normalizeText(st.classLevel).includes(searchNormalized);
    });
    if (hasMatchingStudent) return true;

    // Notes
    if (aesh.notes && normalizeText(aesh.notes).includes(searchNormalized)) return true;

    return false;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900">Personnel Accompagnant (AESH)</h2>
              {(currentSearch || filterStatus !== 'all') && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                  {filtered.length} / {aeshList.length}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {aeshList.length} AESH enregistré(e)s • Coordination {userSession?.pialName || 'PIAL'} ({userSession?.academyName || 'Académie de Lyon'})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => downloadNewAeshTemplate('xls')}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-300 rounded-xl transition-all cursor-pointer shadow-2xs"
              title="Télécharger le modèle Excel pour inscrire de nouvelles AESH"
            >
              <FileSpreadsheet className="w-4 h-4 text-blue-700" />
              <span>Modèle Nouvelles AESH</span>
            </button>

            {userSession?.role !== 'aesh' && onOpenBatchImport && (
              <button
                type="button"
                onClick={() => onOpenBatchImport('aesh')}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-blue-800 hover:bg-blue-900 rounded-xl transition-all cursor-pointer shadow-xs"
                title="Importer des AESH par fichier Excel (.xlsx, .xls) ou PDF"
              >
                <Upload className="w-4 h-4 text-blue-200" />
                <span>Importer AESH (Excel / PDF)</span>
              </button>
            )}

            {userSession?.role !== 'aesh' && (
              <button
                onClick={handleOpenAdd}
                className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl shadow-xs transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Nouvel(le) AESH</span>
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
              placeholder="Rechercher un(e) AESH (nom, email, PIAL, école, élève)..."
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

          {/* Status selector */}
          <div className="sm:w-56">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="all">Tous les statuts</option>
              <option value="actif">Actif(ve)</option>
              <option value="formation">En formation</option>
              <option value="conge">En congé</option>
              <option value="inactif">Inactif</option>
            </select>
          </div>
        </div>
      </div>

      {/* Grid of AESH cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.length === 0 ? (
          <div className="col-span-full py-12 px-4 text-center bg-white rounded-3xl border border-dashed border-slate-200 shadow-2xs">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto mb-3">
              <Search className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-sm">Aucun(e) AESH trouvé(e)</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              {currentSearch
                ? `Aucun personnel ne correspond à votre recherche « ${currentSearch} »${filterStatus !== 'all' ? ' avec ce statut' : ''}.`
                : 'Aucun personnel ne correspond au filtre de statut sélectionné.'}
            </p>
            {(currentSearch || filterStatus !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  handleClearSearch();
                  setFilterStatus('all');
                }}
                className="mt-4 px-4 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-all cursor-pointer"
              >
                Réinitialiser la recherche et les filtres
              </button>
            )}
          </div>
        ) :
          filtered.map((aesh) => {
          // Calculate scheduled hours considering week periodicity (Toutes = 1h, Q1/Q2 = 0.5h)
          const aeshAssignments = assignments.filter((asg) => asg.aeshId === aesh.id);
          const assignedHours = calculateTotalHours(aeshAssignments);

          const percent = Math.min(100, Math.round((assignedHours / (aesh.contractHours || 24)) * 100));
          const remainingHours = (aesh.contractHours || 24) - assignedHours;

          // Unique accompanied students
          const studentIds = Array.from(new Set(aeshAssignments.map((a) => a.studentId)));
          const accompaniedStudents = students.filter((s) => studentIds.includes(s.id));

          // Assigned establishment
          const mainEstId = aesh.establishmentIds?.[0];
          const est = establishments.find((e) => e.id === mainEstId);

          return (
            <div
              key={aesh.id}
              className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:shadow-md hover:border-emerald-300 transition-all flex flex-col justify-between"
            >
              <div>
                {/* Header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-10 h-10 rounded-2xl text-white font-black flex items-center justify-center shadow-xs"
                      style={{ backgroundColor: aesh.color || '#059669' }}
                    >
                      {aesh.firstName.charAt(0)}
                      {aesh.lastName.charAt(0)}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm">
                        {aesh.firstName} {aesh.lastName}
                      </h3>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getStatusBadge(aesh.status)}`}>
                        {getStatusLabel(aesh.status)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    {userSession?.role !== 'aesh' ? (
                      <>
                        <button
                          onClick={() => handleOpenEdit(aesh)}
                          className="p-1 rounded-lg text-slate-400 hover:text-emerald-700 hover:bg-slate-100 transition-colors cursor-pointer"
                          title="Modifier"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteAesh(aesh.id)}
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

                {/* PIAL & Établissement de rattachement */}
                <div className="mt-3 p-2.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs text-slate-700 font-medium truncate">
                    <Building2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span className="truncate">{est ? est.name : 'Établissement à définir'}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-emerald-800 font-semibold truncate">
                    <Shield className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="truncate">{aesh.pialName || userSession?.pialName || 'PIAL Lyon Gerland'}</span>
                  </div>
                </div>

                {/* Hours Gauge */}
                <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600 font-medium">Quotité hebdomadaire :</span>
                    <span className="font-bold text-slate-900">
                      {Math.round(assignedHours * 10) / 10}h / {aesh.contractHours}h
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        percent > 100 ? 'bg-rose-500' : 'bg-emerald-600'
                      }`}
                      style={{ width: `${Math.min(100, percent)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">{percent}% planifié</span>
                    <span
                      className={`font-semibold ${
                        remainingHours < 0
                          ? 'text-rose-600'
                          : remainingHours === 0
                          ? 'text-emerald-600'
                          : 'text-amber-600'
                      }`}
                    >
                      {remainingHours < 0
                        ? `Dépassement de ${Math.abs(remainingHours)}h`
                        : remainingHours === 0
                        ? 'Quota atteint'
                        : `${remainingHours}h disponibles`}
                    </span>
                  </div>
                </div>

                {/* Accompanied Students */}
                <div className="mt-3 space-y-1">
                  <span className="text-[11px] font-semibold text-slate-500 block">
                    Élèves accompagnés ({accompaniedStudents.length}) :
                  </span>
                  {accompaniedStudents.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {accompaniedStudents.map((st) => (
                        <span
                          key={st.id}
                          className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 text-[11px] border border-emerald-100 font-medium"
                        >
                          {st.firstName} {st.lastName} ({st.classLevel})
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-slate-400 text-xs italic">Aucun élève affecté pour le moment</span>
                  )}
                </div>

                {/* Contact info */}
                <div className="mt-3 space-y-1 text-xs text-slate-500">
                  {aesh.email && (
                    <div className="flex items-center gap-1.5 truncate">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{aesh.email}</span>
                    </div>
                  )}
                  {aesh.phone && (
                    <div className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{aesh.phone}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Notes */}
              {aesh.notes && (
                <div className="mt-3 pt-3 border-t border-slate-100 text-[11px] text-slate-500 italic truncate">
                  "{aesh.notes}"
                </div>
              )}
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
                  {editingAesh ? "Modifier l'AESH" : 'Ajouter un(e) AESH'}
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
                {/* Prénom & Nom */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Prénom *</label>
                  <input
                    type="text"
                    required
                    value={formData.firstName || ''}
                    onChange={(e) => handleNameChange(e.target.value, formData.lastName || '')}
                    placeholder="Sophie"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Nom *</label>
                  <input
                    type="text"
                    required
                    value={formData.lastName || ''}
                    onChange={(e) => handleNameChange(formData.firstName || '', e.target.value)}
                    placeholder="Martin"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
              </div>

              {/* Académie & PIAL Cascading Selection */}
              <div className="p-3 bg-emerald-50/60 rounded-2xl border border-emerald-100 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  {/* Académie */}
                  <div>
                    <label className="flex items-center gap-1 text-slate-700 font-semibold mb-1">
                      <School className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Académie *</span>
                    </label>
                    <select
                      value={selectedAcademyId}
                      onChange={(e) => handleAcademyChange(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-xl font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    >
                      {ACADEMIES.map((acad) => (
                        <option key={acad.id} value={acad.id}>
                          {acad.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* PIAL (filtré selon l'académie) */}
                  <div>
                    <label className="flex items-center gap-1 text-slate-700 font-semibold mb-1">
                      <Shield className="w-3.5 h-3.5 text-emerald-700" />
                      <span>PIAL de rattachement *</span>
                    </label>
                    <select
                      value={formData.pialName || selectedAcademy.defaultPials[0]}
                      onChange={(e) => setFormData({ ...formData, pialName: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-xl font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    >
                      {selectedAcademy.defaultPials.map((pial) => (
                        <option key={pial} value={pial}>
                          {pial}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Établissement de rattachement */}
                <div>
                  <label className="flex items-center gap-1 text-slate-700 font-semibold mb-1">
                    <Building2 className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Établissement scolaire principal</span>
                  </label>
                  <select
                    value={formData.establishmentIds?.[0] || ''}
                    onChange={(e) => handleEstablishmentChange(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-xl font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  >
                    <option value="">Sélectionner un établissement...</option>
                    {establishments.map((est) => (
                      <option key={est.id} value={est.id}>
                        {est.name} {est.city ? `(${est.city})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Email académique généré automatiquement */}
              <div>
                <label className="flex items-center justify-between text-slate-700 font-semibold mb-1">
                  <span>Adresse email académique</span>
                  <span className="text-[10px] text-emerald-700 font-normal">
                    Format : prenom.nom@{selectedAcademy.domain}
                  </span>
                </label>
                <div className="relative">
                  <input
                    type="email"
                    value={formData.email || ''}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder={`sophie.martin@${selectedAcademy.domain}`}
                    className="w-full pl-3 pr-20 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold uppercase text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                    Auto
                  </span>
                </div>
              </div>

              {/* Heures & Statut */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Heures contractuelles hebdo *</label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, contractHours: Math.max(1, (Number(formData.contractHours) || 24) - 1) })}
                      className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-700 flex items-center justify-center font-bold text-base transition-colors shrink-0 cursor-pointer shadow-2xs border border-slate-200"
                      title="Diminuer d'une heure"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <input
                      type="number"
                      min="1"
                      max="45"
                      step="0.5"
                      required
                      value={formData.contractHours ?? 24}
                      onChange={(e) => setFormData({ ...formData, contractHours: Math.max(1, Number(e.target.value)) })}
                      className="w-full text-center px-2 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, contractHours: Math.min(45, (Number(formData.contractHours) || 24) + 1) })}
                      className="w-10 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white flex items-center justify-center font-bold text-base transition-colors shrink-0 cursor-pointer shadow-2xs"
                      title="Augmenter d'une heure"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  {/* Quick Select shortcuts */}
                  <div className="flex items-center gap-1 mt-1.5 overflow-x-auto py-0.5">
                    {[12, 20, 24, 30, 35, 39].map((h) => (
                      <button
                        key={h}
                        type="button"
                        onClick={() => setFormData({ ...formData, contractHours: h })}
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md border transition-all cursor-pointer ${
                          formData.contractHours === h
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
                  <label className="block text-slate-700 font-semibold mb-1">Statut *</label>
                  <select
                    value={formData.status || 'actif'}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as AeshStatus })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium"
                  >
                    <option value="actif">En poste / Actif</option>
                    <option value="formation">En formation</option>
                    <option value="conge">En congé</option>
                    <option value="inactif">Inactif</option>
                  </select>
                </div>
              </div>

              {/* Téléphone */}
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Téléphone</label>
                <input
                  type="text"
                  value={formData.phone || ''}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="06 12 34 56 78"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              {/* Color Selection for Calendar */}
              <div>
                <label className="block text-slate-700 font-semibold mb-1.5">Couleur dans le planning</label>
                <div className="flex items-center gap-2">
                  {PRESET_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setFormData({ ...formData, color: c })}
                      className={`w-7 h-7 rounded-xl transition-all cursor-pointer ${
                        formData.color === c ? 'ring-2 ring-offset-2 ring-emerald-600 scale-110' : 'opacity-80 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Remarques & Compétences spécifiques</label>
                <textarea
                  rows={2}
                  value={formData.notes || ''}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Ex: Expérimentée autisme, soutien collège, matériel adapté..."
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
                  className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl transition-colors cursor-pointer shadow-xs"
                >
                  {editingAesh ? "Enregistrer les modifications" : "Ajouter l'AESH"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
