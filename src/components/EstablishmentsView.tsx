import React, { useState } from 'react';
import {
  Building2,
  Plus,
  Search,
  Phone,
  Mail,
  MapPin,
  User,
  School,
  Edit2,
  Trash2,
  Users2,
  GraduationCap,
  Clock,
  Calendar,
  Check,
  AlertCircle,
  CalendarClock,
  Sparkles,
} from 'lucide-react';
import { Establishment, EstablishmentType, Aesh, Student, DayOfWeek, EstablishmentDaySchedule } from '../types';
import {
  getEstablishmentDayHours,
  DEFAULT_ESTABLISHMENT_HOURS,
  getEstablishmentWeeklySummary,
} from '../utils/establishmentHours';

interface EstablishmentsViewProps {
  establishments: Establishment[];
  aeshList: Aesh[];
  students: Student[];
  onSaveEstablishment: (est: Establishment) => void;
  onDeleteEstablishment: (id: string) => void;
  searchQuery: string;
  userSession?: import('../data/academies').UserSessionProfile | null;
}

export const EstablishmentsView: React.FC<EstablishmentsViewProps> = ({
  establishments,
  aeshList,
  students,
  onSaveEstablishment,
  onDeleteEstablishment,
  searchQuery,
  userSession,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEst, setEditingEst] = useState<Establishment | null>(null);
  const [filterType, setFilterType] = useState<string>('all');
  const [scheduleTab, setScheduleTab] = useState<'standard' | 'detailed'>('standard');

  const generateDefaultDaySchedules = (
    opening: string,
    closing: string,
    wedOpen: boolean,
    wedClosing: string
  ): Record<DayOfWeek, EstablishmentDaySchedule> => ({
    lundi: { isOpen: true, startTime: opening, endTime: closing },
    mardi: { isOpen: true, startTime: opening, endTime: closing },
    mercredi: { isOpen: wedOpen, startTime: opening, endTime: wedClosing },
    jeudi: { isOpen: true, startTime: opening, endTime: closing },
    vendredi: { isOpen: true, startTime: opening, endTime: closing },
    samedi: { isOpen: false, startTime: '08:00', endTime: '12:00' },
  });

  // Form State
  const defaultPial = userSession?.pialName || 'PIAL Lyon Gerland - Métropole';
  const [formData, setFormData] = useState<Partial<Establishment>>({
    name: '',
    type: 'college',
    address: '',
    city: '',
    postalCode: '',
    phone: '',
    email: '',
    directorName: '',
    pialName: defaultPial,
    openingTime: '08:00',
    closingTime: '17:00',
    wednesdayIsOpen: true,
    wednesdayClosingTime: '12:30',
    daySchedules: generateDefaultDaySchedules('08:00', '17:00', true, '12:30'),
  });

  const handleOpenAdd = () => {
    setEditingEst(null);
    const def = DEFAULT_ESTABLISHMENT_HOURS.college;
    setFormData({
      name: '',
      type: 'college',
      address: '',
      city: '',
      postalCode: '',
      phone: '',
      email: '',
      directorName: '',
      pialName: defaultPial,
      openingTime: def.openingTime,
      closingTime: def.closingTime,
      wednesdayIsOpen: def.wednesdayIsOpen,
      wednesdayClosingTime: def.wednesdayClosingTime,
      daySchedules: generateDefaultDaySchedules(def.openingTime, def.closingTime, def.wednesdayIsOpen, def.wednesdayClosingTime),
    });
    setScheduleTab('standard');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (est: Establishment, focusScheduleTab?: 'standard' | 'detailed') => {
    setEditingEst(est);
    const def = DEFAULT_ESTABLISHMENT_HOURS[est.type] || DEFAULT_ESTABLISHMENT_HOURS.college;
    const opening = est.openingTime || def.openingTime;
    const closing = est.closingTime || def.closingTime;
    const wedOpen = est.wednesdayIsOpen !== undefined ? est.wednesdayIsOpen : def.wednesdayIsOpen;
    const wedClosing = est.wednesdayClosingTime || def.wednesdayClosingTime;

    setFormData({
      ...est,
      openingTime: opening,
      closingTime: closing,
      wednesdayIsOpen: wedOpen,
      wednesdayClosingTime: wedClosing,
      daySchedules: est.daySchedules || generateDefaultDaySchedules(opening, closing, wedOpen, wedClosing),
    });
    setScheduleTab(focusScheduleTab || 'standard');
    setIsModalOpen(true);
  };

  const handleDayScheduleChange = (
    day: DayOfWeek,
    field: keyof EstablishmentDaySchedule,
    value: any
  ) => {
    setFormData((prev) => {
      const currentDaySchedules = prev.daySchedules || generateDefaultDaySchedules(
        prev.openingTime || '08:30',
        prev.closingTime || '16:30',
        prev.wednesdayIsOpen ?? false,
        prev.wednesdayClosingTime || '11:30'
      );
      const currentDay = currentDaySchedules[day] || {
        isOpen: day !== 'samedi',
        startTime: prev.openingTime || '08:30',
        endTime: prev.closingTime || '16:30',
      };

      const updatedDay: EstablishmentDaySchedule = {
        ...currentDay,
        [field]: value,
      };

      return {
        ...prev,
        daySchedules: {
          ...currentDaySchedules,
          [day]: updatedDay,
        },
      };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name?.trim()) return;

    onSaveEstablishment({
      id: editingEst ? editingEst.id : `est_${Date.now()}`,
      name: formData.name.trim(),
      type: (formData.type as EstablishmentType) || 'college',
      address: formData.address || '',
      city: formData.city || '',
      postalCode: formData.postalCode || '',
      phone: formData.phone || '',
      email: formData.email || '',
      directorName: formData.directorName || '',
      pialName: formData.pialName || 'PIAL Lyon Gerland',
      openingTime: formData.openingTime || '08:00',
      closingTime: formData.closingTime || '17:00',
      wednesdayIsOpen: formData.wednesdayIsOpen ?? true,
      wednesdayClosingTime: formData.wednesdayClosingTime || '12:30',
      daySchedules: formData.daySchedules,
    });

    setIsModalOpen(false);
  };

  const getTypeLabel = (type: EstablishmentType) => {
    switch (type) {
      case 'ecole_maternelle':
        return 'École Maternelle (1er degré)';
      case 'ecole_elementaire':
        return 'École Élémentaire (1er degré)';
      case 'college':
        return 'Collège (2nd degré)';
      case 'lycee':
        return 'Lycée Général & Techno (2nd degré)';
      case 'lycee_pro':
        return 'Lycée Professionnel (2nd degré)';
      case 'cite_scolaire':
        return 'Cité Scolaire (Collège + Lycée)';
      default:
        return 'Structure / Établissement';
    }
  };

  const getAuthorityLabel = (type: EstablishmentType) => {
    switch (type) {
      case 'ecole_maternelle':
      case 'ecole_elementaire':
        return { label: 'Commune / Mairie', badge: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
      case 'college':
        return { label: 'Conseil Départemental', badge: 'bg-blue-50 text-blue-800 border-blue-200' };
      case 'lycee':
      case 'lycee_pro':
        return { label: 'Conseil Régional', badge: 'bg-purple-50 text-purple-800 border-purple-200' };
      case 'cite_scolaire':
        return { label: 'Département & Région', badge: 'bg-indigo-50 text-indigo-800 border-indigo-200' };
      default:
        return { label: 'Éducation Nationale / Autre', badge: 'bg-slate-50 text-slate-800 border-slate-200' };
    }
  };

  const getTypeBadge = (type: EstablishmentType) => {
    switch (type) {
      case 'college':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'ecole_elementaire':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'ecole_maternelle':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'lycee':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'lycee_pro':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'cite_scolaire':
        return 'bg-cyan-50 text-cyan-700 border-cyan-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  const filtered = establishments.filter((est) => {
    if (filterType !== 'all') {
      if (filterType === 'premier_degre') {
        if (est.type !== 'ecole_maternelle' && est.type !== 'ecole_elementaire') return false;
      } else if (filterType === 'second_degre') {
        if (est.type !== 'college' && est.type !== 'lycee' && est.type !== 'lycee_pro' && est.type !== 'cite_scolaire') return false;
      } else if (filterType === 'lycees_tous') {
        if (est.type !== 'lycee' && est.type !== 'lycee_pro') return false;
      } else if (est.type !== filterType) {
        return false;
      }
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        est.name.toLowerCase().includes(q) ||
        est.city?.toLowerCase().includes(q) ||
        est.directorName?.toLowerCase().includes(q) ||
        est.pialName?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Établissements Scolaires</h2>
          <p className="text-xs text-slate-500">
            {establishments.length} établissement(s) rattaché(s) au PIAL (Écoles, Collèges, Lycées)
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
            <option value="all">Tous les types ({establishments.length})</option>
            <option value="premier_degre">🏫 1er Degré : Écoles (Maternelles & Élémentaires)</option>
            <option value="second_degre">🏛️ 2nd Degré : Collèges & Lycées</option>
            <option value="ecole_elementaire">Écoles Élémentaires</option>
            <option value="ecole_maternelle">Écoles Maternelles</option>
            <option value="college">Collèges</option>
            <option value="lycees_tous">Lycées (LGT & Professionnels)</option>
            <option value="cite_scolaire">Cités Scolaires</option>
          </select>

          {userSession?.role !== 'aesh' && (
            <button
              onClick={handleOpenAdd}
              className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nouvel Établissement</span>
            </button>
          )}
        </div>
      </div>

      {/* Grid of establishments */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((est) => {
          // Count linked AESH and Students
          const linkedAesh = aeshList.filter((a) => a.establishmentIds?.includes(est.id));
          const linkedStudents = students.filter((s) => s.establishmentId === est.id);
          const authority = getAuthorityLabel(est.type);

          return (
            <div
              key={est.id}
              className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:shadow-md hover:border-emerald-300 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${getTypeBadge(est.type)}`}>
                      {getTypeLabel(est.type)}
                    </span>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${authority.badge}`} title="Collectivité territoriale de rattachement pour les locaux et l'équipement">
                      {authority.label}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    {userSession?.role !== 'aesh' ? (
                      <>
                        <button
                          onClick={() => handleOpenEdit(est)}
                          className="p-1 rounded-lg text-slate-400 hover:text-emerald-700 hover:bg-slate-100 transition-colors cursor-pointer"
                          title="Modifier"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteEstablishment(est.id)}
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

                <h3 className="font-bold text-slate-900 text-base mt-2.5">{est.name}</h3>

                <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                  {est.address && (
                    <div className="flex items-center gap-2 text-slate-500">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">
                        {est.address}, {est.postalCode} {est.city}
                      </span>
                    </div>
                  )}

                  {est.directorName && (
                    <div className="flex items-center gap-2 text-slate-600">
                      <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-medium truncate">{est.directorName}</span>
                    </div>
                  )}

                  {est.phone && (
                    <div className="flex items-center gap-2 text-slate-500">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{est.phone}</span>
                    </div>
                  )}

                  {est.email && (
                    <div className="flex items-center gap-2 text-slate-500">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{est.email}</span>
                    </div>
                  )}
                </div>

                {/* Horaires des cours de l'établissement (planning complet jour par jour) */}
                {(() => {
                  const dayH = getEstablishmentDayHours(est);
                  const weeklySummary = getEstablishmentWeeklySummary(est).filter((d) => d.day !== 'samedi' || d.isOpen);
                  return (
                    <div className="mt-3 p-3 rounded-2xl bg-amber-50/70 border border-amber-200/90 text-xs space-y-2 shadow-2xs">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-amber-950 font-bold truncate">
                          <Clock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                          <span className="truncate">
                            Fin des cours : <strong className="text-amber-900">{est.closingTime || dayH.closingTime}</strong>
                          </span>
                        </div>
                        {userSession?.role !== 'aesh' && (
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(est, 'detailed')}
                            className="text-[10px] text-amber-900 hover:text-amber-950 font-bold underline cursor-pointer shrink-0 flex items-center gap-1"
                            title="Personnaliser les horaires jour par jour"
                          >
                            <CalendarClock className="w-3 h-3 text-amber-700" />
                            <span>Horaires jour par jour</span>
                          </button>
                        )}
                      </div>

                      {/* Grille jour par jour */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1 pt-0.5">
                        {weeklySummary.map((item) => (
                          <div
                            key={item.day}
                            className={`px-1.5 py-1 rounded-lg text-[10.5px] border flex items-center justify-between gap-1 font-mono ${
                              item.isOpen
                                ? 'bg-white/90 border-amber-200 text-amber-950 font-semibold'
                                : 'bg-slate-100/90 border-slate-200 text-slate-500 font-normal'
                            }`}
                          >
                            <span className="font-sans font-bold text-slate-700">{item.short}</span>
                            <span className="text-[10px]">{item.isOpen ? `${item.openingTime}-${item.closingTime}` : 'Fermé'}</span>
                          </div>
                        ))}
                      </div>

                      <div className="text-[10px] text-amber-800 font-medium flex items-center gap-1 pt-0.5">
                        <AlertCircle className="w-3 h-3 text-amber-700 shrink-0" />
                        <span>Règle : un(e) AESH n'est pas comptabilisé(e) libre après {est.closingTime || dayH.closingTime}.</span>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Footer with badges */}
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-emerald-800 font-semibold">
                  <Users2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{linkedAesh.length} AESH</span>
                </div>

                <div className="flex items-center gap-1.5 text-blue-800 font-semibold">
                  <GraduationCap className="w-3.5 h-3.5 text-blue-600" />
                  <span>{linkedStudents.length} élèves</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Add / Edit */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] my-auto flex flex-col">
            <div className="p-4 sm:p-5 border-b border-slate-100 bg-emerald-950 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-base">
                  {editingEst ? "Modifier l'Établissement" : 'Ajouter un Nouvel Établissement'}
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
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Nom de l'établissement *</label>
                <input
                  type="text"
                  required
                  value={formData.name || ''}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ex: Collège Jean Moulin"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Type *</label>
                  <select
                    value={formData.type || 'college'}
                    onChange={(e) => {
                      const newType = e.target.value as EstablishmentType;
                      const defH = DEFAULT_ESTABLISHMENT_HOURS[newType] || DEFAULT_ESTABLISHMENT_HOURS.college;
                      setFormData({
                        ...formData,
                        type: newType,
                        openingTime: defH.openingTime,
                        closingTime: defH.closingTime,
                        wednesdayIsOpen: defH.wednesdayIsOpen,
                        wednesdayClosingTime: defH.wednesdayClosingTime,
                      });
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  >
                    <option value="ecole_maternelle">École Maternelle (1er degré • Commune)</option>
                    <option value="ecole_elementaire">École Élémentaire (1er degré • Commune)</option>
                    <option value="college">Collège (2nd degré • Conseil Départemental)</option>
                    <option value="lycee">Lycée Général & Techno (2nd degré • Région)</option>
                    <option value="lycee_pro">Lycée Professionnel (2nd degré • Région)</option>
                    <option value="cite_scolaire">Cité Scolaire (Collège + Lycée)</option>
                    <option value="autre">Autre structure (EREA, IME, Spécialisé)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Nom du PIAL</label>
                  <input
                    type="text"
                    value={formData.pialName || ''}
                    onChange={(e) => setFormData({ ...formData, pialName: e.target.value })}
                    placeholder="Ex: PIAL Lyon Gerland"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
              </div>

              {/* SECTION CRITIQUE : HORAIRES DES COURS DE L'ÉTABLISSEMENT */}
              <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/90 space-y-3.5 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-amber-600 text-white shadow-2xs">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="font-bold text-amber-950 text-xs sm:text-sm">
                        Horaires des cours de l'établissement
                      </h4>
                      <p className="text-[10.5px] text-amber-900">
                        Règle stricte : si les cours se terminent à 16h30, un(e) AESH ne peut être disponible ou affecté(e) après 16h30.
                      </p>
                    </div>
                  </div>

                  {/* Switch Mode Rapide / Jour par Jour */}
                  <div className="flex items-center p-0.5 rounded-xl bg-amber-200/60 border border-amber-300/80 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setScheduleTab('standard')}
                      className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                        scheduleTab === 'standard'
                          ? 'bg-white text-amber-950 shadow-xs'
                          : 'text-amber-900 hover:text-amber-950'
                      }`}
                    >
                      ⚡ Mode Rapide (Global)
                    </button>
                    <button
                      type="button"
                      onClick={() => setScheduleTab('detailed')}
                      className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                        scheduleTab === 'detailed'
                          ? 'bg-white text-amber-950 shadow-xs'
                          : 'text-amber-900 hover:text-amber-950'
                      }`}
                    >
                      <CalendarClock className="w-3.5 h-3.5" />
                      <span>📅 Jour par jour</span>
                    </button>
                  </div>
                </div>

                {/* Préréglages rapides */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-amber-200/60">
                  <span className="text-slate-600 font-bold text-[10px] flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-amber-600" />
                    <span>Préréglages types :</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const def = { opening: '08:30', closing: '16:30', wedOpen: false, wedClose: '11:30' };
                      setFormData({
                        ...formData,
                        openingTime: def.opening,
                        closingTime: def.closing,
                        wednesdayIsOpen: def.wedOpen,
                        wednesdayClosingTime: def.wedClose,
                        daySchedules: generateDefaultDaySchedules(def.opening, def.closing, def.wedOpen, def.wedClose),
                      });
                    }}
                    className="px-2 py-1 rounded-lg bg-white border border-amber-300 text-amber-950 hover:bg-amber-100 font-semibold cursor-pointer text-[10.5px] shadow-2xs"
                  >
                    École élémentaire (08h30 - 16h30 • Mercredi fermé)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const def = { opening: '08:00', closing: '17:00', wedOpen: true, wedClose: '12:30' };
                      setFormData({
                        ...formData,
                        openingTime: def.opening,
                        closingTime: def.closing,
                        wednesdayIsOpen: def.wedOpen,
                        wednesdayClosingTime: def.wedClose,
                        daySchedules: generateDefaultDaySchedules(def.opening, def.closing, def.wedOpen, def.wedClose),
                      });
                    }}
                    className="px-2 py-1 rounded-lg bg-white border border-amber-300 text-amber-950 hover:bg-amber-100 font-semibold cursor-pointer text-[10.5px] shadow-2xs"
                  >
                    Collège (08h00 - 17h00 • Mercredi 12h30)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const def = { opening: '08:00', closing: '18:00', wedOpen: true, wedClose: '13:00' };
                      setFormData({
                        ...formData,
                        openingTime: def.opening,
                        closingTime: def.closing,
                        wednesdayIsOpen: def.wedOpen,
                        wednesdayClosingTime: def.wedClose,
                        daySchedules: generateDefaultDaySchedules(def.opening, def.closing, def.wedOpen, def.wedClose),
                      });
                    }}
                    className="px-2 py-1 rounded-lg bg-white border border-amber-300 text-amber-950 hover:bg-amber-100 font-semibold cursor-pointer text-[10.5px] shadow-2xs"
                  >
                    Lycée (08h00 - 18h00 • Mercredi 13h00)
                  </button>
                </div>

                {/* CONTENU MODE 1 : RAPIDE / HEBDOMADAIRE */}
                {scheduleTab === 'standard' ? (
                  <div className="space-y-3 pt-1">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-800 font-bold mb-1 text-xs">
                          Début des cours (Ouverture) *
                        </label>
                        <input
                          type="time"
                          required
                          value={formData.openingTime || '08:30'}
                          onChange={(e) => {
                            const val = e.target.value;
                            setFormData((prev) => ({
                              ...prev,
                              openingTime: val,
                              daySchedules: generateDefaultDaySchedules(
                                val,
                                prev.closingTime || '16:30',
                                prev.wednesdayIsOpen ?? false,
                                prev.wednesdayClosingTime || '11:30'
                              ),
                            }));
                          }}
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/20 font-mono text-xs font-semibold"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-800 font-bold mb-1 text-xs">
                          Fin des cours (Fermeture) *
                        </label>
                        <input
                          type="time"
                          required
                          value={formData.closingTime || '16:30'}
                          onChange={(e) => {
                            const val = e.target.value;
                            setFormData((prev) => ({
                              ...prev,
                              closingTime: val,
                              daySchedules: generateDefaultDaySchedules(
                                prev.openingTime || '08:30',
                                val,
                                prev.wednesdayIsOpen ?? false,
                                prev.wednesdayClosingTime || '11:30'
                              ),
                            }));
                          }}
                          className="w-full px-3 py-2 bg-white border border-amber-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/20 font-mono text-xs font-bold text-amber-950"
                        />
                        <span className="text-[10px] text-amber-900 mt-0.5 block font-medium">
                          Les cours se terminent à {formData.closingTime || '16:30'} (aucun créneau AESH libre au-delà).
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-2 border-t border-amber-200/60">
                      <div>
                        <label className="block text-slate-800 font-bold mb-1 text-xs">
                          Cours le mercredi matin ?
                        </label>
                        <select
                          value={formData.wednesdayIsOpen ? 'yes' : 'no'}
                          onChange={(e) => {
                            const isOpen = e.target.value === 'yes';
                            setFormData((prev) => ({
                              ...prev,
                              wednesdayIsOpen: isOpen,
                              daySchedules: generateDefaultDaySchedules(
                                prev.openingTime || '08:30',
                                prev.closingTime || '16:30',
                                isOpen,
                                prev.wednesdayClosingTime || '11:30'
                              ),
                            }));
                          }}
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/20 text-xs cursor-pointer font-medium"
                        >
                          <option value="no">Non (Fermé le mercredi • 1er degré)</option>
                          <option value="yes">Oui (Cours le mercredi matin • 2nd degré)</option>
                        </select>
                      </div>

                      {formData.wednesdayIsOpen ? (
                        <div>
                          <label className="block text-slate-800 font-bold mb-1 text-xs">
                            Fin des cours le mercredi
                          </label>
                          <input
                            type="time"
                            value={formData.wednesdayClosingTime || '12:00'}
                            onChange={(e) => {
                              const val = e.target.value;
                              setFormData((prev) => ({
                                ...prev,
                                wednesdayClosingTime: val,
                                daySchedules: generateDefaultDaySchedules(
                                  prev.openingTime || '08:30',
                                  prev.closingTime || '16:30',
                                  true,
                                  val
                                ),
                              }));
                            }}
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/20 font-mono text-xs"
                          />
                        </div>
                      ) : (
                        <div className="flex items-center text-[11px] text-slate-600 pt-5 font-medium">
                          <span>Établissement fermé le mercredi toute la journée</span>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  /* CONTENU MODE 2 : JOUR PAR JOUR DÉTAILLÉ */
                  <div className="space-y-2 pt-1">
                    <div className="text-[11px] text-amber-950 font-medium pb-1 flex items-center justify-between">
                      <span>Personnalisez les heures d'ouverture et de fermeture pour chaque jour de la semaine :</span>
                      <button
                        type="button"
                        onClick={() => {
                          const lun = formData.daySchedules?.lundi || { isOpen: true, startTime: '08:30', endTime: '16:30' };
                          ['mardi', 'jeudi', 'vendredi'].forEach((d) => {
                            handleDayScheduleChange(d as DayOfWeek, 'isOpen', lun.isOpen);
                            handleDayScheduleChange(d as DayOfWeek, 'startTime', lun.startTime);
                            handleDayScheduleChange(d as DayOfWeek, 'endTime', lun.endTime);
                          });
                        }}
                        className="text-[10px] text-amber-900 hover:text-amber-950 font-bold underline cursor-pointer"
                        title="Copier les horaires du lundi sur mardi, jeudi et vendredi"
                      >
                        Copier Lundi sur Mar / Jeu / Ven
                      </button>
                    </div>

                    <div className="space-y-1.5 max-h-[300px] overflow-y-auto pr-1">
                      {([
                        { id: 'lundi', label: 'Lundi' },
                        { id: 'mardi', label: 'Mardi' },
                        { id: 'mercredi', label: 'Mercredi' },
                        { id: 'jeudi', label: 'Jeudi' },
                        { id: 'vendredi', label: 'Vendredi' },
                        { id: 'samedi', label: 'Samedi' },
                      ] as { id: DayOfWeek; label: string }[]).map((d) => {
                        const daySched = formData.daySchedules?.[d.id] || {
                          isOpen: d.id !== 'samedi' && (d.id !== 'mercredi' || formData.wednesdayIsOpen),
                          startTime: formData.openingTime || '08:30',
                          endTime: d.id === 'mercredi' ? (formData.wednesdayClosingTime || '11:30') : (formData.closingTime || '16:30'),
                        };

                        return (
                          <div
                            key={d.id}
                            className={`p-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs transition-colors ${
                              daySched.isOpen
                                ? 'bg-white border-amber-200/90 shadow-2xs'
                                : 'bg-slate-100/80 border-slate-200 text-slate-500'
                            }`}
                          >
                            <div className="flex items-center gap-2 w-28">
                              <input
                                type="checkbox"
                                id={`check-${d.id}`}
                                checked={daySched.isOpen}
                                onChange={(e) => handleDayScheduleChange(d.id, 'isOpen', e.target.checked)}
                                className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 cursor-pointer"
                              />
                              <label htmlFor={`check-${d.id}`} className="font-bold cursor-pointer text-slate-900">
                                {d.label}
                              </label>
                            </div>

                            {daySched.isOpen ? (
                              <div className="flex items-center gap-2">
                                <div className="flex items-center gap-1">
                                  <span className="text-[10px] text-slate-500 font-medium">Début :</span>
                                  <input
                                    type="time"
                                    value={daySched.startTime || '08:30'}
                                    onChange={(e) => handleDayScheduleChange(d.id, 'startTime', e.target.value)}
                                    className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-semibold"
                                  />
                                </div>
                                <span className="text-slate-400 font-bold">→</span>
                                <div className="flex items-center gap-1">
                                  <span className="text-[10px] text-slate-500 font-medium">Fin :</span>
                                  <input
                                    type="time"
                                    value={daySched.endTime || '16:30'}
                                    onChange={(e) => handleDayScheduleChange(d.id, 'endTime', e.target.value)}
                                    className="px-2 py-1 bg-amber-50 border border-amber-300 rounded-lg text-xs font-mono font-bold text-amber-950"
                                  />
                                </div>
                                <span className="text-[10px] bg-amber-100 text-amber-900 px-2 py-0.5 rounded font-mono font-bold">
                                  Fin : {daySched.endTime}
                                </span>
                              </div>
                            ) : (
                              <div className="text-[11px] text-slate-500 italic">
                                Fermé ce jour (aucun cours ni accompagnement AESH)
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Directeur / Chef d'établissement</label>
                <input
                  type="text"
                  value={formData.directorName || ''}
                  onChange={(e) => setFormData({ ...formData, directorName: e.target.value })}
                  placeholder="Ex: M. Gérard Valette (Principal)"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Adresse postale</label>
                <input
                  type="text"
                  value={formData.address || ''}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Ex: 14 Rue des Alouettes"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Code postal</label>
                  <input
                    type="text"
                    value={formData.postalCode || ''}
                    onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                    placeholder="69007"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Ville</label>
                  <input
                    type="text"
                    value={formData.city || ''}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="Lyon"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Téléphone</label>
                  <input
                    type="text"
                    value={formData.phone || ''}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="04 78 52 14 00"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Email académique</label>
                  <input
                    type="email"
                    value={formData.email || ''}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="ce.0691234a@ac-lyon.fr"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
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
                  {editingEst ? 'Mettre à jour' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
