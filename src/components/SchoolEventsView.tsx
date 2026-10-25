import React, { useState, useMemo } from 'react';
import {
  Calendar as CalendarIcon,
  Plus,
  Search,
  Filter,
  Building2,
  Trash2,
  Edit2,
  Sparkles,
  AlertTriangle,
  Clock,
  CheckCircle2,
  X,
  GraduationCap,
  Info,
  CalendarDays,
  ShieldAlert,
  Palmtree,
  Sun,
  Snowflake,
  Flower2,
  CheckCheck,
  Check,
  ArrowRight,
  Download,
  RefreshCw,
} from 'lucide-react';
import {
  SchoolEvent,
  SchoolEventType,
  EventPeriod,
  Establishment,
} from '../types';
import { UserSessionProfile } from '../data/academies';
import { getEventPeriodLabel } from '../utils/schoolEventHelpers';
import {
  SchoolHolidayZone,
  OfficialHoliday,
  OFFICIAL_SCHOOL_HOLIDAYS,
  getZoneForAcademy,
  getOfficialHolidaysForZone,
  convertOfficialHolidaysToSchoolEvents,
  getUpcomingHoliday,
} from '../data/schoolHolidays';

interface SchoolEventsViewProps {
  events: SchoolEvent[];
  establishments: Establishment[];
  onSaveEvent: (event: SchoolEvent) => Promise<void>;
  onBatchSaveEvents?: (events: SchoolEvent[]) => Promise<number | void>;
  onDeleteEvent: (id: string) => Promise<void>;
  onNavigateToSchedule?: () => void;
  userSession?: UserSessionProfile | null;
}

export const SchoolEventsView: React.FC<SchoolEventsViewProps> = ({
  events,
  establishments,
  onSaveEvent,
  onBatchSaveEvents,
  onDeleteEvent,
  onNavigateToSchedule,
  userSession,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterEst, setFilterEst] = useState<string>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<SchoolEvent | null>(null);

  // In-App Deletion Confirmation State (avoids blocked window.confirm in iframe)
  const [eventToDelete, setEventToDelete] = useState<SchoolEvent | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // School Holidays Import Modal State
  const [isHolidayModalOpen, setIsHolidayModalOpen] = useState(false);
  const detectedZone = useMemo(
    () => getZoneForAcademy(userSession?.academyName),
    [userSession?.academyName]
  );
  const [selectedZone, setSelectedZone] = useState<SchoolHolidayZone>(detectedZone);
  const [selectedYear, setSelectedYear] = useState<string>('2026-2027');
  const [selectedTargetEst, setSelectedTargetEst] = useState<string>('all');
  const [selectedHolidayIds, setSelectedHolidayIds] = useState<string[]>([]);
  const [isImportingHolidays, setIsImportingHolidays] = useState(false);

  // Form State for Single Event Creation / Edition
  const [formData, setFormData] = useState<Partial<SchoolEvent>>({
    title: '',
    eventType: 'brevet_blanc',
    establishmentId: 'all',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    period: 'all_day',
    startTime: '08:00',
    endTime: '17:00',
    targetClassLevels: [],
    description: '',
    active: true,
  });

  const [classLevelsInput, setClassLevelsInput] = useState<string>('');

  // Status for upcoming or current holidays
  const holidayStatus = useMemo(() => getUpcomingHoliday(events), [events]);

  // Counts for quick tabs
  const vacancesEvents = useMemo(
    () => events.filter((e) => e.eventType === 'vacances' || e.title.toLowerCase().includes('vacances')),
    [events]
  );
  const examEvents = useMemo(
    () =>
      events.filter((e) =>
        ['brevet_blanc', 'dnb', 'bac'].includes(e.eventType)
      ),
    [events]
  );
  const otherEvents = useMemo(
    () =>
      events.filter(
        (e) =>
          !['vacances', 'brevet_blanc', 'dnb', 'bac'].includes(e.eventType) &&
          !e.title.toLowerCase().includes('vacances')
      ),
    [events]
  );

  // Official holidays available for current zone & year in modal
  const officialHolidaysForSelection = useMemo(() => {
    return getOfficialHolidaysForZone(selectedZone, selectedYear);
  }, [selectedZone, selectedYear]);

  // Open holiday modal and preselect all periods
  const openHolidayImportModal = () => {
    const list = getOfficialHolidaysForZone(selectedZone, selectedYear);
    setSelectedHolidayIds(list.map((h) => h.id));
    setIsHolidayModalOpen(true);
  };

  const handleToggleHolidaySelect = (id: string) => {
    setSelectedHolidayIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllHolidays = () => {
    setSelectedHolidayIds(officialHolidaysForSelection.map((h) => h.id));
  };

  const handleDeselectAllHolidays = () => {
    setSelectedHolidayIds([]);
  };

  // Perform holiday batch import
  const handleImportHolidays = async () => {
    const holidaysToImport = officialHolidaysForSelection.filter((h) =>
      selectedHolidayIds.includes(h.id)
    );
    if (holidaysToImport.length === 0) return;

    setIsImportingHolidays(true);
    try {
      const schoolEvents = convertOfficialHolidaysToSchoolEvents(
        holidaysToImport,
        selectedTargetEst
      );

      if (onBatchSaveEvents) {
        await onBatchSaveEvents(schoolEvents);
      } else {
        for (const evt of schoolEvents) {
          await onSaveEvent(evt);
        }
      }
      setIsHolidayModalOpen(false);
    } catch (err) {
      console.error('Error importing school holidays:', err);
    } finally {
      setIsImportingHolidays(false);
    }
  };

  const openCreateModal = () => {
    setEditingEvent(null);
    const today = new Date().toISOString().split('T')[0];
    setFormData({
      title: 'Brevet blanc',
      eventType: 'brevet_blanc',
      establishmentId: establishments[0]?.id || 'all',
      startDate: today,
      endDate: today,
      period: 'all_day',
      startTime: '08:00',
      endTime: '17:00',
      targetClassLevels: ['3ème'],
      description: 'Journée banalisée pour les épreuves du Brevet blanc. Tous les cours ordinaires sont annulés.',
      active: true,
    });
    setClassLevelsInput('3ème');
    setIsModalOpen(true);
  };

  const openEditModal = (event: SchoolEvent) => {
    setEditingEvent(event);
    setFormData({ ...event });
    setClassLevelsInput(event.targetClassLevels ? event.targetClassLevels.join(', ') : '');
    setIsModalOpen(true);
  };

  const handleApplyPreset = (
    presetType: 'brevet' | 'dnb' | 'pedago' | 'bac' | 'conseil' | 'vacances'
  ) => {
    switch (presetType) {
      case 'vacances':
        setFormData((prev) => ({
          ...prev,
          title: 'Vacances Scolaires',
          eventType: 'vacances',
          establishmentId: 'all',
          period: 'all_day',
          targetClassLevels: [],
          description: 'Période officielle de vacances scolaires. Les cours et accompagnements AESH en classe sont suspendus.',
        }));
        setClassLevelsInput('');
        break;
      case 'brevet':
        setFormData((prev) => ({
          ...prev,
          title: 'Brevet blanc (Épreuves écrites)',
          eventType: 'brevet_blanc',
          period: 'all_day',
          targetClassLevels: ['3ème'],
          description: 'Épreuves écrites du Brevet blanc pour les classes de 3ème. Journée banalisée, cours annulés.',
        }));
        setClassLevelsInput('3ème');
        break;
      case 'dnb':
        setFormData((prev) => ({
          ...prev,
          title: 'DNB - Diplôme National du Brevet',
          eventType: 'dnb',
          period: 'all_day',
          targetClassLevels: ['3ème'],
          description: 'Sessions officielles du DNB. Établissement centre d’examen, cours ordinaires annulés.',
        }));
        setClassLevelsInput('3ème');
        break;
      case 'pedago':
        setFormData((prev) => ({
          ...prev,
          title: 'Journée pédagogique',
          eventType: 'pedagogique',
          establishmentId: 'all',
          period: 'all_day',
          targetClassLevels: [],
          description: 'Concertation pédagogique et formation. Établissement banalisé, cours annulés pour tous les élèves.',
        }));
        setClassLevelsInput('');
        break;
      case 'bac':
        setFormData((prev) => ({
          ...prev,
          title: 'Baccalauréat blanc',
          eventType: 'bac',
          period: 'all_day',
          targetClassLevels: ['Terminale', 'Première'],
          description: 'Épreuves du bac blanc. Classes banalisées, cours ordinaires annulés.',
        }));
        setClassLevelsInput('Terminale, Première');
        break;
      case 'conseil':
        setFormData((prev) => ({
          ...prev,
          title: 'Conseils de classe',
          eventType: 'conseil',
          period: 'afternoon',
          startTime: '13:30',
          endTime: '17:30',
          targetClassLevels: [],
          description: 'Après-midi banalisée pour tenue des conseils de classe.',
        }));
        setClassLevelsInput('');
        break;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.startDate || !formData.endDate) return;

    const parsedClasses = classLevelsInput
      .split(',')
      .map((c) => c.trim())
      .filter((c) => c.length > 0);

    const eventToSave: SchoolEvent = {
      id: editingEvent ? editingEvent.id : `evt_${Date.now()}`,
      title: formData.title.trim(),
      eventType: formData.eventType || 'autre',
      establishmentId: formData.establishmentId || 'all',
      startDate: formData.startDate,
      endDate: formData.endDate,
      period: formData.period || 'all_day',
      startTime: formData.startTime || '08:00',
      endTime: formData.endTime || '17:00',
      targetClassLevels: parsedClasses,
      description: formData.description || '',
      active: formData.active ?? true,
      createdAt: editingEvent?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await onSaveEvent(eventToSave);
    setIsModalOpen(false);
  };

  const filteredEvents = events.filter((evt) => {
    if (filterType === 'vacances') {
      const isVac = evt.eventType === 'vacances' || evt.title.toLowerCase().includes('vacances');
      if (!isVac) return false;
    } else if (filterType === 'exams') {
      if (!['brevet_blanc', 'dnb', 'bac'].includes(evt.eventType)) return false;
    } else if (filterType === 'pedago_other') {
      if (['vacances', 'brevet_blanc', 'dnb', 'bac'].includes(evt.eventType)) return false;
    } else if (filterType !== 'all') {
      if (evt.eventType !== filterType) return false;
    }

    if (filterEst !== 'all' && evt.establishmentId !== 'all' && evt.establishmentId !== filterEst) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = evt.title.toLowerCase().includes(q);
      const matchDesc = evt.description?.toLowerCase().includes(q);
      const matchEst = establishments.find((e) => e.id === evt.establishmentId)?.name.toLowerCase().includes(q);
      return matchTitle || matchDesc || matchEst;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner with Holidays & Events Actions */}
      <div className="bg-gradient-to-r from-slate-900 via-rose-950 to-amber-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden border border-white/10">
        {/* Decorative background glow */}
        <div className="absolute -right-16 -top-16 w-80 h-80 bg-rose-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute right-48 -bottom-20 w-80 h-80 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs font-semibold text-rose-200">
              <ShieldAlert className="w-3.5 h-3.5 text-rose-300" />
              <span>Gestion des journées banalisées & vacances</span>
            </div>

            {holidayStatus.status === 'ongoing' && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-amber-950 text-xs font-extrabold shadow-sm animate-pulse">
                <Palmtree className="w-3.5 h-3.5 text-amber-900" />
                <span>En vacances : {holidayStatus.holiday?.title}</span>
              </div>
            )}

            {holidayStatus.status === 'upcoming' && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-400/20 text-sky-200 border border-sky-300/30 text-xs font-bold">
                <Palmtree className="w-3.5 h-3.5 text-sky-300" />
                <span>
                  Prochaines vacances dans {holidayStatus.daysDifference} j ({holidayStatus.holiday?.title})
                </span>
              </div>
            )}
          </div>

          <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
            Événements, Examens & Vacances Scolaires
          </h2>
          <p className="text-sm text-slate-200/90 leading-relaxed">
            Ajoutez le <strong>calendrier officiel des vacances scolaires (Zone A, B, C, Corse)</strong> en 1 clic ou déclarez des événements institutionnels (Brevet blanc, DNB, Bac, Journée pédagogique...).
            Les cours et accompagnements AESH sont automatiquement libérés avec la mention <em>« Cours annulés »</em> ou <em>« Vacances »</em> sur tous les emplois du temps.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex flex-wrap items-center gap-3 relative z-10">
          {/* Main Button: Import Official School Holidays */}
          <button
            type="button"
            onClick={openHolidayImportModal}
            className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-300 hover:from-amber-300 hover:to-amber-200 text-amber-950 font-black text-xs sm:text-sm transition-all shadow-md hover:shadow-lg flex items-center gap-2 cursor-pointer active:scale-98"
          >
            <Palmtree className="w-4 h-4 text-amber-900" />
            <span>🏖️ Importer les Vacances Scolaires (Zone A, B, C)</span>
          </button>

          {/* Button: Declare an institutional event */}
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2.5 rounded-2xl bg-white text-slate-900 font-bold text-xs sm:text-sm hover:bg-slate-100 transition-all shadow-md hover:shadow-lg flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-rose-600" />
            <span>+ Déclarer un événement (Brevet, DNB...)</span>
          </button>

          {onNavigateToSchedule && (
            <button
              type="button"
              onClick={onNavigateToSchedule}
              className="px-4 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs sm:text-sm transition-all border border-white/20 flex items-center gap-2 cursor-pointer"
            >
              <CalendarDays className="w-4 h-4 text-rose-200" />
              <span>Consulter sur l'Emploi du Temps</span>
            </button>
          )}
        </div>
      </div>

      {/* Quick Category Tabs Bar */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => setFilterType('all')}
          className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
            filterType === 'all'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          Tous ({events.length})
        </button>

        <button
          type="button"
          onClick={() => setFilterType('vacances')}
          className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
            filterType === 'vacances'
              ? 'bg-amber-500 text-amber-950 shadow-sm'
              : 'bg-white text-amber-900 border border-amber-200 hover:bg-amber-50'
          }`}
        >
          <Palmtree className="w-3.5 h-3.5 text-amber-700" />
          <span>🏖️ Vacances scolaires ({vacancesEvents.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setFilterType('exams')}
          className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
            filterType === 'exams'
              ? 'bg-rose-700 text-white shadow-sm'
              : 'bg-white text-rose-800 border border-rose-200 hover:bg-rose-50'
          }`}
        >
          <GraduationCap className="w-3.5 h-3.5 text-rose-700" />
          <span>📝 Brevets, DNB & Bac ({examEvents.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setFilterType('pedago_other')}
          className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
            filterType === 'pedago_other'
              ? 'bg-indigo-700 text-white shadow-sm'
              : 'bg-white text-indigo-900 border border-indigo-200 hover:bg-indigo-50'
          }`}
        >
          <CalendarIcon className="w-3.5 h-3.5 text-indigo-700" />
          <span>🎓 Journées Pédagogiques & Autres ({otherEvents.length})</span>
        </button>
      </div>

      {/* Filters and Search Bar */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher (Toussaint, Noël, Brevet, DNB, date...)..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-2xl text-xs focus:outline-none focus:ring-2 focus:ring-rose-500/20 font-medium"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={filterEst}
              onChange={(e) => setFilterEst(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-2xl font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-rose-500/20 cursor-pointer"
            >
              <option value="all">Tous les établissements</option>
              {establishments.map((est) => (
                <option key={est.id} value={est.id}>
                  {est.name}
                </option>
              ))}
            </select>

            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-2xl font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-rose-500/20 cursor-pointer"
            >
              <option value="all">Tous les types</option>
              <option value="vacances">🏖️ Vacances scolaires</option>
              <option value="brevet_blanc">Brevet blanc</option>
              <option value="dnb">DNB officiel</option>
              <option value="bac">Bac blanc / Baccalauréat</option>
              <option value="pedagogique">Journée pédagogique</option>
              <option value="conseil">Conseils de classe</option>
              <option value="autre">Autre événement</option>
            </select>
          </div>
        </div>
      </div>

      {/* Events List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs font-bold text-slate-700">
          <span>
            Événements & Vacances enregistrés ({filteredEvents.length})
          </span>
          <span className="text-[11px] font-normal text-slate-400">
            Les cours et accompagnements AESH sont automatiquement libérés sur ces périodes
          </span>
        </div>

        {filteredEvents.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-3xl border border-slate-200/80 space-y-4">
            <div className="w-16 h-16 rounded-3xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto text-2xl">
              🏖️
            </div>
            <div>
              <h4 className="text-base font-bold text-slate-800">
                Aucune période de vacances ou événement trouvé
              </h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                Importez le calendrier officiel des vacances scolaires de l'Éducation Nationale pour votre académie (Zone A, B ou C), ou déclarez un Brevet blanc.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={openHolidayImportModal}
                className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-amber-950 font-black text-xs rounded-2xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Palmtree className="w-4 h-4 text-amber-950" />
                <span>🏖️ Importer les Vacances Scolaires Officielles</span>
              </button>
              <button
                type="button"
                onClick={openCreateModal}
                className="px-4 py-2.5 bg-rose-700 hover:bg-rose-800 text-white font-bold text-xs rounded-2xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Déclarer un événement (Brevet, DNB...)</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredEvents.map((evt) => {
              const estObj = establishments.find((e) => e.id === evt.establishmentId);
              const isMultiDay = evt.startDate !== evt.endDate;
              const isVacances =
                evt.eventType === 'vacances' || evt.title.toLowerCase().includes('vacances');

              // Duration calculation in days
              const startD = new Date(evt.startDate);
              const endD = new Date(evt.endDate);
              const daysCount = Math.max(
                1,
                Math.round((endD.getTime() - startD.getTime()) / (1000 * 60 * 60 * 24)) + 1
              );

              return (
                <div
                  key={evt.id}
                  className={`p-5 rounded-3xl bg-white border shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4 relative overflow-hidden ${
                    isVacances
                      ? 'border-amber-300/80 bg-gradient-to-br from-white via-amber-50/20 to-sky-50/20'
                      : 'border-rose-200/80'
                  }`}
                >
                  <div className="space-y-3">
                    {/* Top tags */}
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                          isVacances
                            ? 'bg-amber-100 text-amber-900 border-amber-300'
                            : 'bg-rose-100 text-rose-800 border-rose-200'
                        }`}
                      >
                        {isVacances ? '🏖️ Vacances scolaires' : evt.eventType.replace('_', ' ')}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-800 border border-slate-200 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-500" />
                        <span>{isVacances ? `${daysCount} jour(s)` : getEventPeriodLabel(evt)}</span>
                      </span>
                    </div>

                    {/* Title */}
                    <div>
                      <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                        <span>{evt.title}</span>
                      </h3>
                      <div className="mt-1 flex items-center gap-1.5 text-xs font-bold">
                        {isVacances ? (
                          <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300">
                            🏖️ COURS ET ACCOMPAGNEMENTS SUSPENDUS
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-900 border border-rose-200">
                            🛑 COURS ANNULÉS SUR TOUS LES EDT
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Meta info */}
                    <div className="space-y-1.5 text-xs text-slate-600 pt-1">
                      <div className="flex items-center gap-2">
                        <CalendarIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="font-semibold text-slate-800">
                          {isMultiDay
                            ? `Du ${evt.startDate} au ${evt.endDate}`
                            : `Le ${evt.startDate}`}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="font-medium text-slate-700">
                          {evt.establishmentId === 'all'
                            ? 'Tous les établissements du PIAL'
                            : estObj?.name || 'Établissement spécifique'}
                        </span>
                      </div>

                      {evt.targetClassLevels && evt.targetClassLevels.length > 0 ? (
                        <div className="flex items-center gap-2">
                          <GraduationCap className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="font-medium text-slate-700">
                            Classes concernées :{' '}
                            <strong>{evt.targetClassLevels.join(', ')}</strong>
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 text-slate-500">
                          <GraduationCap className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>Tous les élèves & AESH du PIAL</span>
                        </div>
                      )}

                      {evt.description && (
                        <p className="text-[11.5px] text-slate-500 pt-1 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                          {evt.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Actions Footer */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-[10px] text-emerald-700 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Actif sur planning</span>
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(evt)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                        title="Modifier l'événement"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEventToDelete(evt)}
                        className="p-1.5 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Supprimer la période"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ============================================================ */}
      {/* MODAL 1: OFFICIAL SCHOOL HOLIDAYS IMPORTER (ZONE A, B, C) */}
      {/* ============================================================ */}
      {isHolidayModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-6 animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="p-5 border-b border-amber-200 flex items-center justify-between bg-gradient-to-r from-amber-500 via-amber-400 to-amber-300 text-amber-950">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-amber-950 text-amber-300 shadow-md">
                  <Palmtree className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-slate-950 text-base sm:text-lg">
                    Importer les Vacances Scolaires Officielles
                  </h3>
                  <p className="text-xs text-amber-900 font-medium">
                    Calendrier officiel de l'Éducation Nationale • Zones A, B, C et Corse
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsHolidayModalOpen(false)}
                className="p-2 text-amber-950 hover:bg-white/20 rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto text-xs">
              {/* Academy detection note */}
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-amber-950">
                <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <div className="font-bold">
                    Zone détectée pour votre établissement :{' '}
                    <span className="text-amber-800 font-black underline">
                      Zone {detectedZone}
                    </span>{' '}
                    ({userSession?.academyName || 'Académie de Lyon'})
                  </div>
                  <p className="text-[11px] text-amber-900/80">
                    Sélectionnez votre zone ci-dessous pour charger les dates officielles exactes validées par le Ministère.
                  </p>
                </div>
              </div>

              {/* Zone Selector */}
              <div className="space-y-2">
                <label className="block text-slate-800 font-bold">
                  1. Choisissez votre Zone Scolaire :
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {(['A', 'B', 'C', 'Corse'] as SchoolHolidayZone[]).map((zone) => {
                    const isSelected = selectedZone === zone;
                    let academiesLabel = '';
                    if (zone === 'A') academiesLabel = 'Lyon, Bordeaux, Grenoble...';
                    if (zone === 'B') academiesLabel = 'Aix, Lille, Nantes, Rennes...';
                    if (zone === 'C') academiesLabel = 'Paris, Créteil, Versailles, Mtp...';
                    if (zone === 'Corse') academiesLabel = 'Ajaccio, Bastia';

                    return (
                      <button
                        key={zone}
                        type="button"
                        onClick={() => setSelectedZone(zone)}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-amber-500 text-amber-950 border-amber-600 shadow-sm font-black'
                            : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        <div className="text-sm font-extrabold flex items-center justify-between">
                          <span>Zone {zone}</span>
                          {isSelected && <Check className="w-4 h-4 text-amber-950" />}
                        </div>
                        <div className="text-[10px] opacity-80 mt-1 line-clamp-1">
                          {academiesLabel}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* School Year and Target Establishment */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-slate-800 font-bold mb-1">
                    2. Année scolaire :
                  </label>
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500/20 cursor-pointer"
                  >
                    <option value="2026-2027">Année 2026 - 2027 (Actuelle)</option>
                    <option value="2025-2026">Année 2025 - 2026</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-800 font-bold mb-1">
                    3. Établissements concernés :
                  </label>
                  <select
                    value={selectedTargetEst}
                    onChange={(e) => setSelectedTargetEst(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500/20 cursor-pointer"
                  >
                    <option value="all">Tous les établissements du PIAL (Recommandé)</option>
                    {establishments.map((est) => (
                      <option key={est.id} value={est.id}>
                        {est.name} ({est.city || 'Établissement'})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Holidays Preview and Selection */}
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between">
                  <label className="text-slate-800 font-bold">
                    4. Périodes de vacances à importer ({selectedHolidayIds.length}/
                    {officialHolidaysForSelection.length}) :
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSelectAllHolidays}
                      className="text-[11px] font-bold text-amber-800 hover:underline cursor-pointer"
                    >
                      Tout sélectionner
                    </button>
                    <span className="text-slate-300">•</span>
                    <button
                      type="button"
                      onClick={handleDeselectAllHolidays}
                      className="text-[11px] font-semibold text-slate-500 hover:underline cursor-pointer"
                    >
                      Désélectionner
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {officialHolidaysForSelection.map((holiday) => {
                    const isChecked = selectedHolidayIds.includes(holiday.id);
                    const isAlreadyImported = events.some(
                      (e) =>
                        (e.eventType === 'vacances' || e.title.toLowerCase().includes('vacances')) &&
                        e.startDate === holiday.startDate &&
                        e.endDate === holiday.endDate
                    );

                    // Duration
                    const startD = new Date(holiday.startDate);
                    const endD = new Date(holiday.endDate);
                    const days = Math.round((endD.getTime() - startD.getTime()) / (1000 * 60 * 60 * 24)) + 1;

                    return (
                      <div
                        key={holiday.id}
                        onClick={() => handleToggleHolidaySelect(holiday.id)}
                        className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                          isChecked
                            ? 'bg-amber-50/70 border-amber-300'
                            : 'bg-white border-slate-200 opacity-60'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {}} // Handled by container
                            className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 cursor-pointer accent-amber-600"
                          />
                          <div>
                            <div className="font-extrabold text-slate-900 flex items-center gap-2">
                              <span>{holiday.name}</span>
                              {isAlreadyImported && (
                                <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                  ✓ Déjà importé
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-600 mt-0.5">
                              Du{' '}
                              <strong>
                                {new Date(holiday.startDate).toLocaleDateString('fr-FR', {
                                  day: 'numeric',
                                  month: 'long',
                                  year: 'numeric',
                                })}
                              </strong>{' '}
                              au{' '}
                              <strong>
                                {new Date(holiday.endDate).toLocaleDateString('fr-FR', {
                                  day: 'numeric',
                                  month: 'long',
                                  year: 'numeric',
                                })}
                              </strong>{' '}
                              ({days} jours de repos)
                            </div>
                            <p className="text-[10px] text-slate-500 mt-0.5">{holiday.description}</p>
                          </div>
                        </div>

                        <div className="shrink-0 text-right">
                          <span className="px-2 py-1 rounded-xl bg-white border border-slate-200 text-[10px] font-bold text-slate-700 shadow-2xs">
                            Zone {holiday.zones.join(', ')}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-5 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setIsHolidayModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
              >
                Annuler
              </button>

              <button
                type="button"
                disabled={selectedHolidayIds.length === 0 || isImportingHolidays}
                onClick={handleImportHolidays}
                className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 active:scale-98 text-amber-950 font-black rounded-xl transition-all cursor-pointer shadow-md hover:shadow-lg flex items-center gap-2 disabled:opacity-50 disabled:pointer-events-none"
              >
                {isImportingHolidays ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Importation en cours...</span>
                  </>
                ) : (
                  <>
                    <CheckCheck className="w-4 h-4 text-amber-950" />
                    <span>
                      Importer {selectedHolidayIds.length} période(s) de vacances
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 2: CUSTOM EVENT OR HOLIDAY CREATION / EDITION MODAL    */}
      {/* ============================================================ */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-6">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-rose-50 to-amber-50">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-rose-600 text-white shadow-2xs">
                  <ShieldAlert className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">
                    {editingEvent ? "Modifier l'événement banalisé" : 'Déclarer un événement ou période de congés'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Banalise la journée ou période et affiche « Cours annulés » ou « Vacances » sur tous les emplois du temps
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
              {/* Presets Shortcuts */}
              {!editingEvent && (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <span className="text-[11px] font-bold text-slate-600 block">
                    Modèles rapides pré-remplis :
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleApplyPreset('vacances')}
                      className="px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold border border-amber-300 transition-colors cursor-pointer flex items-center gap-1"
                    >
                      <Palmtree className="w-3.5 h-3.5 text-amber-700" />
                      <span>🏖️ Vacances</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyPreset('brevet')}
                      className="px-3 py-1.5 rounded-xl bg-white hover:bg-rose-50 text-rose-800 font-semibold border border-rose-200 transition-colors cursor-pointer"
                    >
                      Brevet blanc (3ème)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyPreset('dnb')}
                      className="px-3 py-1.5 rounded-xl bg-white hover:bg-rose-50 text-rose-800 font-semibold border border-rose-200 transition-colors cursor-pointer"
                    >
                      DNB Officiel (3ème)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyPreset('pedago')}
                      className="px-3 py-1.5 rounded-xl bg-white hover:bg-rose-50 text-rose-800 font-semibold border border-rose-200 transition-colors cursor-pointer"
                    >
                      Journée Pédagogique
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyPreset('bac')}
                      className="px-3 py-1.5 rounded-xl bg-white hover:bg-rose-50 text-rose-800 font-semibold border border-rose-200 transition-colors cursor-pointer"
                    >
                      Baccalauréat blanc
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyPreset('conseil')}
                      className="px-3 py-1.5 rounded-xl bg-white hover:bg-rose-50 text-rose-800 font-semibold border border-rose-200 transition-colors cursor-pointer"
                    >
                      Conseils de classe
                    </button>
                  </div>
                </div>
              )}

              {/* Title & Type */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Nom de l'événement *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.title || ''}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="Ex: Vacances de printemps, Brevet blanc, DNB..."
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20 font-bold text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Type d'événement *
                  </label>
                  <select
                    value={formData.eventType || 'brevet_blanc'}
                    onChange={(e) => setFormData({ ...formData, eventType: e.target.value as SchoolEventType })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20 font-semibold cursor-pointer"
                  >
                    <option value="vacances">🏖️ Vacances scolaires</option>
                    <option value="brevet_blanc">Brevet blanc</option>
                    <option value="dnb">DNB (Diplôme National du Brevet)</option>
                    <option value="bac">Bac blanc / Épreuves Baccalauréat</option>
                    <option value="pedagogique">Journée pédagogique</option>
                    <option value="conseil">Conseils de classe</option>
                    <option value="autre">Autre événement banalisé</option>
                  </select>
                </div>
              </div>

              {/* Dates */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Date de début *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.startDate || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFormData({
                        ...formData,
                        startDate: val,
                        endDate: formData.endDate && formData.endDate < val ? val : (formData.endDate || val),
                      });
                    }}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20 font-mono font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Date de fin *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.endDate || ''}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20 font-mono font-semibold"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    Pour un événement d'un seul jour, conservez la même date.
                  </span>
                </div>
              </div>

              {/* Period Option */}
              <div className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-200 space-y-2">
                <label className="block text-rose-950 font-bold text-xs">
                  Période banalisée (Annulation des cours) *
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, period: 'all_day' })}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer font-bold ${
                      formData.period === 'all_day'
                        ? 'bg-rose-700 text-white border-rose-700 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div>Journée entière</div>
                    <div className="text-[9.5px] opacity-80 font-normal">Toute la journée</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, period: 'morning', startTime: '08:00', endTime: '12:30' })}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer font-bold ${
                      formData.period === 'morning'
                        ? 'bg-rose-700 text-white border-rose-700 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div>Matinée</div>
                    <div className="text-[9.5px] opacity-80 font-normal">08h00 - 12h30</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, period: 'afternoon', startTime: '13:30', endTime: '17:30' })}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer font-bold ${
                      formData.period === 'afternoon'
                        ? 'bg-rose-700 text-white border-rose-700 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div>Après-midi</div>
                    <div className="text-[9.5px] opacity-80 font-normal">13h30 - 17h30</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, period: 'custom_hours' })}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer font-bold ${
                      formData.period === 'custom_hours'
                        ? 'bg-rose-700 text-white border-rose-700 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div>Personnalisé</div>
                    <div className="text-[9.5px] opacity-80 font-normal">Heures précises</div>
                  </button>
                </div>

                {formData.period === 'custom_hours' && (
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Heure de début</label>
                      <input
                        type="time"
                        value={formData.startTime || '08:00'}
                        onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                        className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Heure de fin</label>
                      <input
                        type="time"
                        value={formData.endTime || '17:00'}
                        onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                        className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl font-mono"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Establishment Scope & Classes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Établissement concerné *
                  </label>
                  <select
                    value={formData.establishmentId || 'all'}
                    onChange={(e) => setFormData({ ...formData, establishmentId: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20 font-semibold cursor-pointer"
                  >
                    <option value="all">Tous les établissements du PIAL</option>
                    {establishments.map((est) => (
                      <option key={est.id} value={est.id}>
                        {est.name} ({est.city || 'Établissement'})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Classes ciblées (Optionnel)
                  </label>
                  <input
                    type="text"
                    value={classLevelsInput}
                    onChange={(e) => setClassLevelsInput(e.target.value)}
                    placeholder="Ex: 3ème ou 3ème A (Vide = tout l'établissement)"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20 font-medium"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    Pour le Brevet/DNB, indiquez <strong>3ème</strong>. Laissez vide pour tout l'établissement / les vacances.
                  </span>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Observations et consignes (Optionnel)
                </label>
                <textarea
                  rows={2}
                  value={formData.description || ''}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Ex: Épreuves du brevet blanc, présence requise uniquement pour surveillance..."
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                />
              </div>

              {/* Active Toggle */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="event-active-check"
                  checked={formData.active ?? true}
                  onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                  className="w-4 h-4 rounded text-rose-600 focus:ring-rose-500 cursor-pointer accent-rose-600"
                />
                <label htmlFor="event-active-check" className="font-bold text-slate-700 cursor-pointer select-none">
                  Activer cet événement et marquer automatiquement "Cours annulés" / "Vacances" sur les EDT
                </label>
              </div>

              {/* Footer */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2.5">
                {editingEvent ? (
                  <button
                    type="button"
                    onClick={() => {
                      const evt = editingEvent;
                      setIsModalOpen(false);
                      setEventToDelete(evt);
                    }}
                    className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Supprimer cet événement</span>
                  </button>
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-rose-700 hover:bg-rose-800 text-white font-bold rounded-xl transition-all cursor-pointer shadow-md hover:shadow-lg flex items-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{editingEvent ? "Mettre à jour l'événement" : 'Enregistrer et Banaliser'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 3: IN-APP DELETION CONFIRMATION MODAL                  */}
      {/* ============================================================ */}
      {eventToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-3 rounded-2xl bg-rose-100 text-rose-700 shrink-0 shadow-2xs">
                <Trash2 className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="font-extrabold text-slate-900 text-base">
                  Supprimer cet événement ?
                </h3>
                <p className="text-xs text-slate-600">
                  Êtes-vous sûr de vouloir supprimer{' '}
                  <strong className="text-slate-900 font-bold">« {eventToDelete.title} »</strong> ?
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-200 text-xs text-rose-950 space-y-1.5">
              <div className="flex items-center gap-1.5 font-bold text-rose-900">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>Rétablissement immédiat des cours ordinaires :</span>
              </div>
              <p className="text-[11px] text-rose-900/80 leading-relaxed pl-5">
                La mention « Cours annulés » sera retirée de tous les emplois du temps ({eventToDelete.startDate === eventToDelete.endDate ? `le ${eventToDelete.startDate}` : `du ${eventToDelete.startDate} au ${eventToDelete.endDate}`}) et les accompagnements AESH reprendront normalement.
              </p>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setEventToDelete(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Annuler
              </button>

              <button
                type="button"
                disabled={isDeleting}
                onClick={async () => {
                  setIsDeleting(true);
                  try {
                    await onDeleteEvent(eventToDelete.id);
                    setEventToDelete(null);
                  } catch (err) {
                    console.error('Erreur lors de la suppression de l’événement:', err);
                  } finally {
                    setIsDeleting(false);
                  }
                }}
                className="px-4 py-2.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 active:scale-98 rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Suppression en cours...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Confirmer la suppression</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
