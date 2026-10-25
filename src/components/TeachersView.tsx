import React, { useState } from 'react';
import {
  School,
  Plus,
  Search,
  Building2,
  Mail,
  Phone,
  BookOpen,
  Edit2,
  Trash2,
  X,
  Download,
  FileSpreadsheet,
  Upload,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import { Teacher, Establishment, Assignment } from '../types';
import { formatAcademicEmail, ACADEMIES, getStoredSessionProfile } from '../data/academies';
import { downloadTeachersListExcel, downloadNewTeachersTemplate, downloadClassScheduleTemplate } from '../utils/exportHelpers';
import { ImportType } from './BatchImportModal';

interface TeachersViewProps {
  teachers: Teacher[];
  establishments: Establishment[];
  assignments?: Assignment[];
  onSaveTeacher: (teacher: Teacher) => void;
  onDeleteTeacher: (id: string) => void;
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

export const TeachersView: React.FC<TeachersViewProps> = ({
  teachers,
  establishments,
  assignments = [],
  onSaveTeacher,
  onDeleteTeacher,
  onOpenBatchImport,
  searchQuery,
  onSearchChange,
  userSession,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [filterEstablishment, setFilterEstablishment] = useState<string>('all');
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

  const resolveDomain = (estId?: string): string => {
    if (estId) {
      const est = establishments.find((e) => e.id === estId);
      if (est?.email && est.email.includes('@')) {
        const domainMatch = est.email.match(/@(ac-[a-z0-9\-]+\.fr)/i);
        if (domainMatch) return domainMatch[1].toLowerCase();
      }
    }
    return (
      userSession?.academyDomain ||
      userSession?.domain ||
      getStoredSessionProfile()?.academyDomain ||
      getStoredSessionProfile()?.domain ||
      'ac-toulouse.fr'
    );
  };

  const [selectedDomain, setSelectedDomain] = useState<string>(() => resolveDomain());
  const [isEmailManuallyEdited, setIsEmailManuallyEdited] = useState(false);

  const [formData, setFormData] = useState<Partial<Teacher>>({
    firstName: '',
    lastName: '',
    subject: '',
    establishmentId: establishments.length > 0 ? establishments[0].id : '',
    email: '',
    phone: '',
  });

  const handleOpenAdd = () => {
    setEditingTeacher(null);
    const initialEstId = establishments.length > 0 ? establishments[0].id : '';
    const domain = resolveDomain(initialEstId);
    setSelectedDomain(domain);
    setIsEmailManuallyEdited(false);
    setFormData({
      firstName: '',
      lastName: '',
      subject: '',
      establishmentId: initialEstId,
      email: '',
      phone: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (teacher: Teacher) => {
    setEditingTeacher(teacher);
    let domain = resolveDomain(teacher.establishmentId);
    if (teacher.email && teacher.email.includes('@')) {
      const parts = teacher.email.split('@');
      if (parts[1]) domain = parts[1].toLowerCase().trim();
    }
    setSelectedDomain(domain);
    setIsEmailManuallyEdited(Boolean(teacher.email));
    setFormData({ ...teacher });
    setIsModalOpen(true);
  };

  const handleFirstNameChange = (newFirst: string) => {
    setFormData((prev) => {
      const updated = { ...prev, firstName: newFirst };
      if (!isEmailManuallyEdited) {
        updated.email = formatAcademicEmail(newFirst, prev.lastName || '', selectedDomain);
      }
      return updated;
    });
  };

  const handleLastNameChange = (newLast: string) => {
    setFormData((prev) => {
      const updated = { ...prev, lastName: newLast };
      if (!isEmailManuallyEdited) {
        updated.email = formatAcademicEmail(prev.firstName || '', newLast, selectedDomain);
      }
      return updated;
    });
  };

  const handleEstablishmentChange = (estId: string) => {
    const newDomain = resolveDomain(estId);
    setSelectedDomain(newDomain);
    setFormData((prev) => {
      const updated = { ...prev, establishmentId: estId };
      if (!isEmailManuallyEdited) {
        updated.email = formatAcademicEmail(prev.firstName || '', prev.lastName || '', newDomain);
      }
      return updated;
    });
  };

  const handleDomainChange = (newDomain: string) => {
    setSelectedDomain(newDomain);
    if (!isEmailManuallyEdited) {
      setFormData((prev) => ({
        ...prev,
        email: formatAcademicEmail(prev.firstName || '', prev.lastName || '', newDomain),
      }));
    }
  };

  const handleRegenerateEmail = () => {
    setIsEmailManuallyEdited(false);
    const newEmail = formatAcademicEmail(
      formData.firstName || '',
      formData.lastName || '',
      selectedDomain
    );
    setFormData((prev) => ({ ...prev, email: newEmail }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.firstName?.trim() || !formData.lastName?.trim() || !formData.establishmentId) return;

    onSaveTeacher({
      id: editingTeacher ? editingTeacher.id : `tea_${Date.now()}`,
      firstName: formData.firstName.trim(),
      lastName: formData.lastName.trim(),
      subject: formData.subject?.trim() || 'Enseignement général',
      establishmentId: formData.establishmentId,
      email: formData.email || '',
      phone: formData.phone || '',
    });

    setIsModalOpen(false);
  };

  const currentSearch = localSearch.trim();
  const searchNormalized = normalizeText(currentSearch);

  const filtered = teachers.filter((t) => {
    if (filterEstablishment !== 'all' && t.establishmentId !== filterEstablishment) return false;
    if (!searchNormalized) return true;

    // First and last name (in both orders)
    const fullName = normalizeText(`${t.firstName} ${t.lastName}`);
    const revFullName = normalizeText(`${t.lastName} ${t.firstName}`);
    if (fullName.includes(searchNormalized) || revFullName.includes(searchNormalized)) return true;

    // Subject / discipline
    if (t.subject && normalizeText(t.subject).includes(searchNormalized)) return true;

    // Establishment name and city
    const est = establishments.find((e) => e.id === t.establishmentId);
    if (est) {
      if (normalizeText(est.name).includes(searchNormalized)) return true;
      if (est.city && normalizeText(est.city).includes(searchNormalized)) return true;
    }

    // Email
    if (t.email && normalizeText(t.email).includes(searchNormalized)) return true;

    // Phone
    if (t.phone && t.phone.replace(/\s+/g, '').includes(searchNormalized.replace(/\s+/g, ''))) return true;

    return false;
  });

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900">Corps Enseignant & Référents</h2>
              {(currentSearch || filterEstablishment !== 'all') && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                  {filtered.length} / {teachers.length}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {teachers.length} professeur(s) référent(s) dans les classes accompagnées
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Télécharger la liste des professeurs */}
            <button
              type="button"
              onClick={() => downloadTeachersListExcel(teachers, establishments, assignments, 'xls')}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl transition-all cursor-pointer shadow-2xs"
              title="Télécharger la liste complète des professeurs au format Excel"
            >
              <Download className="w-4 h-4 text-emerald-700" />
              <span>Télécharger Professeurs (Excel)</span>
            </button>

            {/* Télécharger le modèle Nouveaux Professeurs */}
            <button
              type="button"
              onClick={() => downloadNewTeachersTemplate('xls')}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-emerald-950 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-xl transition-all cursor-pointer shadow-2xs"
              title="Télécharger le modèle Excel prêt à l'emploi pour inscrire de nouveaux professeurs"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
              <span>Modèle Nouveaux Professeurs</span>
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
                onClick={() => onOpenBatchImport('teachers')}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-purple-800 hover:bg-purple-900 rounded-xl transition-all cursor-pointer shadow-xs"
                title="Importer des professeurs par fichier Excel (.xlsx, .xls) ou PDF"
              >
                <Upload className="w-4 h-4 text-purple-200" />
                <span>Importer Professeurs (Excel / PDF)</span>
              </button>
            )}

            {userSession?.role !== 'aesh' && (
              <button
                onClick={handleOpenAdd}
                className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl shadow-xs transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Nouveau Professeur</span>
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
              placeholder="Rechercher un professeur (nom, matière, établissement)..."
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

      {/* Grid of teachers */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.length === 0 ? (
          <div className="col-span-full py-12 px-4 text-center bg-white rounded-3xl border border-dashed border-slate-200 shadow-2xs">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto mb-3">
              <Search className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-sm">Aucun professeur trouvé</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              {currentSearch
                ? `Aucun professeur ne correspond à votre recherche « ${currentSearch} »${filterEstablishment !== 'all' ? ' dans cet établissement' : ''}.`
                : 'Aucun professeur ne correspond au filtre sélectionné.'}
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
          filtered.map((teacher) => {
          const est = establishments.find((e) => e.id === teacher.establishmentId);

          return (
            <div
              key={teacher.id}
              className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:shadow-md hover:border-emerald-300 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                    {teacher.subject || 'Enseignement général'}
                  </span>

                  <div className="flex items-center gap-1">
                    {userSession?.role !== 'aesh' ? (
                      <>
                        <button
                          onClick={() => handleOpenEdit(teacher)}
                          className="p-1 rounded-lg text-slate-400 hover:text-emerald-700 hover:bg-slate-100 transition-colors cursor-pointer"
                          title="Modifier"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteTeacher(teacher.id)}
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

                <h3 className="font-bold text-slate-900 text-base mt-2">
                  {teacher.firstName} {teacher.lastName}
                </h3>

                <div className="mt-2 text-xs text-slate-600 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{est ? est.name : 'Établissement non assigné'}</span>
                </div>

                <div className="mt-3 space-y-1 text-xs text-slate-500">
                  {teacher.email && (
                    <div className="flex items-center gap-1.5 truncate">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{teacher.email}</span>
                    </div>
                  )}
                  {teacher.phone && (
                    <div className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{teacher.phone}</span>
                    </div>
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
                <School className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-base">
                  {editingTeacher ? 'Modifier le Professeur' : 'Ajouter un Nouveau Professeur'}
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
                      onChange={(e) => handleFirstNameChange(e.target.value)}
                      placeholder="François"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Nom *</label>
                    <input
                      type="text"
                      required
                      value={formData.lastName || ''}
                      onChange={(e) => handleLastNameChange(e.target.value)}
                      placeholder="Bertrand"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-slate-800"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Matière enseignée</label>
                    <input
                      type="text"
                      value={formData.subject || ''}
                      onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                      placeholder="Ex: Mathématiques, Français, SVT..."
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Établissement *</label>
                    <select
                      required
                      value={formData.establishmentId || ''}
                      onChange={(e) => handleEstablishmentChange(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-slate-800"
                    >
                      <option value="">Sélectionner un établissement</option>
                      {establishments.map((est) => (
                        <option key={est.id} value={est.id}>
                          {est.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Academic Email with automatic Prenom.Nom@ac-?.fr generation */}
                <div className="rounded-2xl p-3 bg-emerald-50/50 border border-emerald-100 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-slate-700 font-semibold flex items-center gap-1.5 text-xs">
                      <Mail className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Email académique</span>
                    </label>
                    <button
                      type="button"
                      onClick={handleRegenerateEmail}
                      className="text-[11px] font-semibold text-emerald-800 hover:text-emerald-950 bg-white hover:bg-emerald-100/60 border border-emerald-300 px-2 py-0.5 rounded-lg transition-colors flex items-center gap-1 cursor-pointer shadow-2xs"
                      title="Régénérer automatiquement Prenom.Nom@ac-?.fr"
                    >
                      <Sparkles className="w-3 h-3 text-emerald-600" />
                      <span>🪄 Auto Prenom.Nom</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="email"
                      value={formData.email || ''}
                      onChange={(e) => {
                        setIsEmailManuallyEdited(true);
                        setFormData((prev) => ({ ...prev, email: e.target.value }));
                      }}
                      placeholder={`Prenom.Nom@${selectedDomain}`}
                      className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-slate-900 font-medium"
                    />
                    <select
                      value={selectedDomain}
                      onChange={(e) => handleDomainChange(e.target.value)}
                      className="px-2 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 cursor-pointer"
                      title="Académie du professeur"
                    >
                      {ACADEMIES.map((acad) => (
                        <option key={acad.id} value={acad.domain}>
                          @{acad.domain}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 px-0.5">
                    <div className="flex items-center gap-1.5 truncate">
                      <span>Génération :</span>
                      <span className="font-mono text-emerald-800 font-bold truncate">
                        {formData.firstName || formData.lastName
                          ? formatAcademicEmail(formData.firstName || '', formData.lastName || '', selectedDomain)
                          : `Prenom.Nom@${selectedDomain}`}
                      </span>
                    </div>
                    {!isEmailManuallyEdited ? (
                      <span className="text-[10px] text-emerald-700 bg-emerald-200/80 px-2 py-0.5 rounded-full font-bold shrink-0">
                        Auto actif
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-600 bg-slate-200/80 px-2 py-0.5 rounded-full font-medium shrink-0">
                        Manuel
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Téléphone</label>
                  <input
                    type="text"
                    value={formData.phone || ''}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="04 78 52 14 01"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-slate-800"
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
                  {editingTeacher ? 'Mettre à jour' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
