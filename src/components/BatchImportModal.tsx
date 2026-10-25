import React, { useState, useRef } from 'react';
import {
  FileSpreadsheet,
  Upload,
  CheckCircle2,
  AlertTriangle,
  X,
  Sparkles,
  Clock,
  GraduationCap,
  Users2,
  Building2,
  School,
  Download,
  ArrowRight,
  RefreshCw,
  Info,
  Calendar,
  Layers,
  Check,
} from 'lucide-react';
import {
  Establishment,
  Aesh,
  Student,
  Teacher,
  Assignment,
  DayOfWeek,
} from '../types';
import { UserSessionProfile } from '../data/academies';
import {
  parseExcelOrCsv,
  extractClassSchedulesFromRows,
  extractStudentsFromRows,
  extractTeachersFromRows,
  extractAeshFromRows,
  extractWithGeminiAI,
  generateAeshSchedulesFromClasses,
  ImportedClassCourse,
  GeneratedAeshSlot,
  GenerationSummary,
} from '../utils/batchImportParser';
import {
  downloadClassScheduleTemplate,
  downloadNewStudentsTemplate,
  downloadNewTeachersTemplate,
  downloadNewAeshTemplate,
} from '../utils/exportHelpers';

export type ImportType = 'classes_schedule' | 'students' | 'teachers' | 'aesh';

interface BatchImportModalProps {
  isOpen: boolean;
  initialType?: ImportType;
  onClose: () => void;
  establishments: Establishment[];
  aeshList: Aesh[];
  students: Student[];
  teachers: Teacher[];
  assignments: Assignment[];
  onBatchSaveAssignments: (assignments: Assignment[]) => Promise<number | void>;
  onBatchSaveStudents: (students: Student[]) => Promise<number | void>;
  onBatchSaveTeachers: (teachers: Teacher[]) => Promise<number | void>;
  onBatchSaveAesh: (aeshList: Aesh[]) => Promise<number | void>;
  onSuccessMessage: (msg: string) => void;
  userSession?: UserSessionProfile | null;
}

export const BatchImportModal: React.FC<BatchImportModalProps> = ({
  isOpen,
  initialType = 'classes_schedule',
  onClose,
  establishments,
  aeshList,
  students,
  teachers,
  assignments,
  onBatchSaveAssignments,
  onBatchSaveStudents,
  onBatchSaveTeachers,
  onBatchSaveAesh,
  onSuccessMessage,
  userSession,
}) => {
  const isAeshRole = userSession?.role === 'aesh';
  const connectedAesh = isAeshRole
    ? aeshList.find(
        (a) =>
          a.id === userSession?.aeshId ||
          a.email?.toLowerCase() === userSession?.email?.toLowerCase() ||
          `${a.firstName} ${a.lastName}`.toLowerCase() === (userSession?.name || '').toLowerCase()
      ) || aeshList[0] || null
    : null;

  const [activeType, setActiveType] = useState<ImportType>(initialType);
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStatus, setProcessingStatus] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Parsed results
  const [parsedCourses, setParsedCourses] = useState<ImportedClassCourse[]>([]);
  const [generationResult, setGenerationResult] = useState<GenerationSummary | null>(null);

  const [parsedStudents, setParsedStudents] = useState<Partial<Student>[]>([]);
  const [parsedTeachers, setParsedTeachers] = useState<Partial<Teacher>[]>([]);
  const [parsedAesh, setParsedAesh] = useState<Partial<Aesh>[]>([]);

  // Default establishment for student/teacher import
  const [selectedEstablishmentId, setSelectedEstablishmentId] = useState<string>(
    establishments[0]?.id || ''
  );

  const fileInputRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    setActiveType(initialType);
    resetState();
  }, [initialType, isOpen]);

  const resetState = () => {
    setFile(null);
    setIsProcessing(false);
    setProcessingStatus('');
    setErrorMessage(null);
    setParsedCourses([]);
    setGenerationResult(null);
    setParsedStudents([]);
    setParsedTeachers([]);
    setParsedAesh([]);
  };

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      await processUploadedFile(selectedFile);
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) {
      await processUploadedFile(droppedFile);
    }
  };

  const processUploadedFile = async (uploadedFile: File) => {
    setFile(uploadedFile);
    setErrorMessage(null);
    setIsProcessing(true);

    const isPdf = uploadedFile.name.toLowerCase().endsWith('.pdf') || uploadedFile.type === 'application/pdf';
    const isExcelOrCsv =
      uploadedFile.name.toLowerCase().endsWith('.xlsx') ||
      uploadedFile.name.toLowerCase().endsWith('.xls') ||
      uploadedFile.name.toLowerCase().endsWith('.csv');

    try {
      if (activeType === 'classes_schedule') {
        setProcessingStatus("Lecture de l'emploi du temps des classes...");
        let courses: ImportedClassCourse[] = [];

        if (isExcelOrCsv) {
          const rows = await parseExcelOrCsv(uploadedFile);
          courses = extractClassSchedulesFromRows(rows);
        } else if (isPdf) {
          setProcessingStatus("Analyse IA du document PDF des classes avec Gemini...");
          try {
            const rawAiData = await extractWithGeminiAI(uploadedFile, 'classes_schedule');
            courses = rawAiData.map((item) => ({
              classLevel: item.classLevel || 'Classe',
              establishmentName: item.establishmentName || '',
              dayOfWeek: (item.dayOfWeek as DayOfWeek) || 'lundi',
              startTime: item.startTime || '08:30',
              endTime: item.endTime || '10:30',
              subject: item.subject || 'Cours',
              teacherName: item.teacherName || '',
              room: item.room || '',
              accompaniedStudentName: item.accompaniedStudentName || '',
              assignedAeshName: item.assignedAeshName || '',
              weekType: item.weekType || 'Toutes',
              notes: item.notes || '',
            }));
          } catch (err: any) {
            console.error('Erreur Gemini PDF:', err);
            throw new Error(
              err.message ||
                "Impossible d'analyser ce fichier PDF. Utilisez de préférence le modèle Excel (.xlsx/.xls) ou vérifiez la clé Gemini."
            );
          }
        }

        if (courses.length === 0) {
          throw new Error(
            "Aucun créneau de cours valide n'a été trouvé dans ce fichier. Vérifiez les colonnes (Classe, Jour, Heure début, Heure fin, Matière)."
          );
        }

        setParsedCourses(courses);
        setProcessingStatus("Génération intelligente des plannings AESH à partir des classes...");

        // Generate AESH schedules
        const result = generateAeshSchedulesFromClasses(
          courses,
          students,
          aeshList,
          establishments,
          teachers,
          assignments
        );
        setGenerationResult(result);
      } else if (activeType === 'students') {
        setProcessingStatus("Extraction de la liste des élèves...");
        let stuList: Partial<Student>[] = [];

        if (isExcelOrCsv) {
          const rows = await parseExcelOrCsv(uploadedFile);
          stuList = extractStudentsFromRows(rows, selectedEstablishmentId);
        } else if (isPdf) {
          setProcessingStatus("Extraction IA des élèves depuis le PDF...");
          const rawAiData = await extractWithGeminiAI(uploadedFile, 'students');
          stuList = rawAiData.map((s) => ({
            lastName: (s.lastName || '').toUpperCase(),
            firstName: s.firstName || 'Élève',
            classLevel: s.classLevel || 'Non précisé',
            mdphHours: Number(s.mdphHours) || 12,
            specialNeeds: s.specialNeeds || '',
            birthDate: s.birthDate || '',
            establishmentId: selectedEstablishmentId,
            active: true,
          }));
        }

        if (stuList.length === 0) {
          throw new Error("Aucun élève identifié dans ce fichier. Assurez-vous d'avoir des colonnes Nom et Prénom.");
        }
        setParsedStudents(stuList);
      } else if (activeType === 'teachers') {
        setProcessingStatus("Extraction de la liste des professeurs...");
        let teaList: Partial<Teacher>[] = [];

        if (isExcelOrCsv) {
          const rows = await parseExcelOrCsv(uploadedFile);
          teaList = extractTeachersFromRows(rows, selectedEstablishmentId);
        } else if (isPdf) {
          setProcessingStatus("Extraction IA des professeurs depuis le PDF...");
          const rawAiData = await extractWithGeminiAI(uploadedFile, 'teachers');
          teaList = rawAiData.map((t) => ({
            lastName: (t.lastName || '').toUpperCase(),
            firstName: t.firstName || 'Professeur',
            subject: t.subject || 'Enseignement général',
            email: t.email || '',
            phone: t.phone || '',
            classes: Array.isArray(t.classes) ? t.classes : [],
            establishmentId: selectedEstablishmentId,
            active: true,
          }));
        }

        if (teaList.length === 0) {
          throw new Error("Aucun professeur identifié dans ce fichier.");
        }
        setParsedTeachers(teaList);
      } else if (activeType === 'aesh') {
        setProcessingStatus("Extraction de la liste des accompagnants AESH...");
        let aeshParsed: Partial<Aesh>[] = [];

        if (isExcelOrCsv) {
          const rows = await parseExcelOrCsv(uploadedFile);
          aeshParsed = extractAeshFromRows(rows);
        } else if (isPdf) {
          setProcessingStatus("Extraction IA des AESH depuis le PDF...");
          const rawAiData = await extractWithGeminiAI(uploadedFile, 'aesh');
          aeshParsed = rawAiData.map((a) => ({
            lastName: (a.lastName || '').toUpperCase(),
            firstName: a.firstName || 'AESH',
            contractHours: Number(a.contractHours) || 24,
            email: a.email || '',
            phone: a.phone || '',
            status: 'actif',
            establishmentIds: selectedEstablishmentId ? [selectedEstablishmentId] : [],
          }));
        }

        if (aeshParsed.length === 0) {
          throw new Error("Aucune AESH identifiée dans ce fichier.");
        }
        setParsedAesh(aeshParsed);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || "Une erreur est survenue lors de l'analyse du fichier.");
    } finally {
      setIsProcessing(false);
      setProcessingStatus('');
    }
  };

  // Toggle selection of a generated slot
  const handleToggleSlot = (tempId: string) => {
    if (!generationResult) return;
    setGenerationResult({
      ...generationResult,
      proposedSlots: generationResult.proposedSlots.map((slot) =>
        slot.tempId === tempId ? { ...slot, selected: !slot.selected } : slot
      ),
    });
  };

  // Change assigned AESH for a generated slot
  const handleChangeAeshForSlot = (tempId: string, newAeshId: string) => {
    if (!generationResult) return;
    const newAesh = aeshList.find((a) => a.id === newAeshId);
    setGenerationResult({
      ...generationResult,
      proposedSlots: generationResult.proposedSlots.map((slot) => {
        if (slot.tempId !== tempId) return slot;
        return {
          ...slot,
          aeshId: newAeshId,
          aeshName: newAesh ? `${newAesh.firstName} ${newAesh.lastName}` : 'AESH à pourvoir',
          status: newAeshId ? 'ok' : 'no_aesh',
          warningMessage: undefined,
        };
      }),
    });
  };

  // Save generated AESH schedules
  const handleSaveGeneratedSchedules = async () => {
    if (!generationResult) return;
    const selectedSlots = generationResult.proposedSlots.filter((s) => s.selected && s.aeshId);

    if (selectedSlots.length === 0) {
      setErrorMessage("Veuillez sélectionner au moins un créneau avec une AESH assignée.");
      return;
    }

    setIsProcessing(true);
    setProcessingStatus(`Enregistrement de ${selectedSlots.length} créneaux d'EDT AESH...`);

    const newAssignments: Assignment[] = selectedSlots.map((slot) => ({
      id: `asg_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      studentId: slot.studentId,
      aeshId: isAeshRole && connectedAesh ? connectedAesh.id : slot.aeshId,
      establishmentId: slot.establishmentId,
      teacherId: slot.teacherId,
      dayOfWeek: slot.dayOfWeek,
      startTime: slot.startTime,
      endTime: slot.endTime,
      subject: slot.subject,
      room: slot.room,
      weekType: slot.weekType || 'Toutes',
      color: isAeshRole && connectedAesh ? connectedAesh.color || '#059669' : '#059669',
      notes: slot.notes,
      active: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }));

    try {
      await onBatchSaveAssignments(newAssignments);
      onSuccessMessage(
        `✨ Succès ! ${newAssignments.length} créneaux d'emplois du temps AESH ont été générés et enregistrés avec succès depuis les classes.`
      );
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || "Erreur lors de l'enregistrement des créneaux.");
    } finally {
      setIsProcessing(false);
    }
  };

  // Save imported Students
  const handleSaveImportedStudents = async () => {
    if (parsedStudents.length === 0) return;
    setIsProcessing(true);
    setProcessingStatus(`Enregistrement de ${parsedStudents.length} élèves...`);

    const newStudents: Student[] = parsedStudents.map((s) => ({
      id: `stu_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      firstName: s.firstName || 'Élève',
      lastName: (s.lastName || '').toUpperCase(),
      classLevel: s.classLevel || 'Non précisé',
      establishmentId: s.establishmentId || selectedEstablishmentId || establishments[0]?.id || '',
      mdphHours: s.mdphHours || 12,
      specialNeeds: s.specialNeeds || '',
      birthDate: s.birthDate || '',
      active: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }));

    try {
      await onBatchSaveStudents(newStudents);
      onSuccessMessage(`🎉 ${newStudents.length} nouveau(x) élève(s) importé(s) avec succès !`);
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || "Erreur lors de l'import des élèves.");
    } finally {
      setIsProcessing(false);
    }
  };

  // Save imported Teachers
  const handleSaveImportedTeachers = async () => {
    if (parsedTeachers.length === 0) return;
    setIsProcessing(true);
    setProcessingStatus(`Enregistrement de ${parsedTeachers.length} professeurs...`);

    const newTeachers: Teacher[] = parsedTeachers.map((t) => ({
      id: `tea_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      firstName: t.firstName || 'Professeur',
      lastName: (t.lastName || '').toUpperCase(),
      subject: t.subject || 'Enseignement général',
      email: t.email || '',
      phone: t.phone || '',
      classes: t.classes || [],
      establishmentId: t.establishmentId || selectedEstablishmentId || establishments[0]?.id || '',
      active: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }));

    try {
      await onBatchSaveTeachers(newTeachers);
      onSuccessMessage(`🎉 ${newTeachers.length} nouveau(x) professeur(s) importé(s) avec succès !`);
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || "Erreur lors de l'import des professeurs.");
    } finally {
      setIsProcessing(false);
    }
  };

  // Save imported AESH
  const handleSaveImportedAesh = async () => {
    if (parsedAesh.length === 0) return;
    setIsProcessing(true);
    setProcessingStatus(`Enregistrement de ${parsedAesh.length} accompagnants AESH...`);

    const newAesh: Aesh[] = parsedAesh.map((a) => ({
      id: `aesh_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      firstName: a.firstName || 'AESH',
      lastName: (a.lastName || '').toUpperCase(),
      contractHours: a.contractHours || 24,
      email: a.email || '',
      phone: a.phone || '',
      status: a.status || 'actif',
      establishmentIds: a.establishmentIds?.length ? a.establishmentIds : selectedEstablishmentId ? [selectedEstablishmentId] : [],
      color: '#059669',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }));

    try {
      await onBatchSaveAesh(newAesh);
      onSuccessMessage(`🎉 ${newAesh.length} accompagnant(e)(s) AESH importé(e)(s) avec succès !`);
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || "Erreur lors de l'import des AESH.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 no-print overflow-hidden animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-5xl w-full shadow-2xl border border-slate-200 flex flex-col max-h-[94vh] overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-slate-200 bg-gradient-to-r from-teal-950 via-emerald-950 to-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-white/10 text-emerald-300 border border-white/10 shadow-2xs">
              <Upload className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                <span>
                  {isAeshRole
                    ? 'Importer mon Emploi du Temps Personnel'
                    : "Centre d'Importation & Générateur d'EDT AESH"}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
                  Excel (.xlsx, .xls, .csv) & PDF
                </span>
              </h3>
              <p className="text-xs text-emerald-200/80">
                {isAeshRole
                  ? `Chargez votre fichier d'emploi du temps pour enregistrer automatiquement vos créneaux${
                      connectedAesh ? ` pour ${connectedAesh.firstName} ${connectedAesh.lastName}` : ''
                    }`
                  : "Importez les emplois du temps des classes pour générer les plannings AESH ou ajoutez des élèves, professeurs et AESH"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-emerald-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs (Admin / Coordonnateur only) */}
        {!isAeshRole && (
          <div className="flex items-center gap-1.5 p-3 bg-slate-100 border-b border-slate-200 overflow-x-auto shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveType('classes_schedule');
                resetState();
              }}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeType === 'classes_schedule'
                  ? 'bg-teal-800 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white'
              }`}
            >
              <Calendar className="w-4 h-4 text-emerald-300" />
              <span>1. EDT Toutes Classes & Générateur AESH</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveType('students');
                resetState();
              }}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeType === 'students'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white'
              }`}
            >
              <GraduationCap className="w-4 h-4 text-emerald-300" />
              <span>2. Importer Nouveaux Élèves</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveType('teachers');
                resetState();
              }}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeType === 'teachers'
                  ? 'bg-purple-800 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white'
              }`}
            >
              <School className="w-4 h-4 text-purple-300" />
              <span>3. Importer Professeurs</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveType('aesh');
                resetState();
              }}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeType === 'aesh'
                  ? 'bg-blue-800 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white'
              }`}
            >
              <Users2 className="w-4 h-4 text-blue-300" />
              <span>4. Importer Personnel AESH</span>
            </button>
          </div>
        )}

        {/* Modal Scrollable Content */}
        <div className="p-5 sm:p-6 space-y-5 flex-1 overflow-y-auto custom-modal-scrollbar text-xs">
          {/* Target establishment selector for students/teachers/aesh */}
          {activeType !== 'classes_schedule' && (
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200">
              <span className="font-bold text-slate-700 text-xs flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-slate-500" />
                <span>Rattacher les données importées à l'établissement :</span>
              </span>
              <select
                value={selectedEstablishmentId}
                onChange={(e) => setSelectedEstablishmentId(e.target.value)}
                className="px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {establishments.map((est) => (
                  <option key={est.id} value={est.id}>
                    {est.name} {est.city ? `(${est.city})` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Upload Drop Zone */}
          {!generationResult && parsedStudents.length === 0 && parsedTeachers.length === 0 && parsedAesh.length === 0 && (
            <div className="space-y-4">
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-teal-300 hover:border-teal-500 bg-teal-50/40 hover:bg-teal-50/80 rounded-3xl p-8 sm:p-10 text-center transition-all cursor-pointer flex flex-col items-center justify-center space-y-3 shadow-2xs group"
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".xlsx,.xls,.csv,.pdf"
                  className="hidden"
                />
                <div className="w-16 h-16 rounded-3xl bg-teal-100 text-teal-800 flex items-center justify-center group-hover:scale-110 transition-transform shadow-xs">
                  <Upload className="w-8 h-8 text-teal-700" />
                </div>
                <div>
                  <h4 className="text-sm sm:text-base font-extrabold text-slate-900">
                    Glissez-déposez votre fichier Excel ou PDF ici
                  </h4>
                  <p className="text-slate-500 text-xs mt-1">
                    ou cliquez pour parcourir vos fichiers (formats acceptés : <strong>.xlsx, .xls, .csv, .pdf</strong>)
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 text-[10px] text-slate-500 pt-1">
                  <span className="px-2.5 py-0.5 rounded-full bg-white border border-slate-200 font-bold">
                    📊 Tableur Excel / CSV (Pronote, EDT, SIECLE, ONDE)
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-white border border-slate-200 font-bold">
                    📑 Fichier PDF (Grille hebdomadaire, récapitulatif)
                  </span>
                </div>
              </div>

              {/* Download templates quick card */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Info className="w-4 h-4 text-teal-700 shrink-0" />
                  <span className="text-xs text-slate-700">
                    Vous souhaitez utiliser un modèle préformaté ?
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {activeType === 'classes_schedule' && (
                    <button
                      type="button"
                      onClick={() => downloadClassScheduleTemplate('xls')}
                      className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-teal-900 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-teal-700" />
                      <span>Télécharger Modèle Excel Classes</span>
                    </button>
                  )}
                  {activeType === 'students' && (
                    <button
                      type="button"
                      onClick={() => downloadNewStudentsTemplate('xls')}
                      className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-emerald-900 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Télécharger Modèle Nouveaux Élèves</span>
                    </button>
                  )}
                  {activeType === 'teachers' && (
                    <button
                      type="button"
                      onClick={() => downloadNewTeachersTemplate('xls')}
                      className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-purple-900 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-purple-700" />
                      <span>Télécharger Modèle Nouveaux Profs</span>
                    </button>
                  )}
                  {activeType === 'aesh' && (
                    <button
                      type="button"
                      onClick={() => downloadNewAeshTemplate('xls')}
                      className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-blue-900 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-blue-700" />
                      <span>Télécharger Modèle Nouvelles AESH</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Loading status */}
          {isProcessing && (
            <div className="p-8 text-center bg-teal-50/60 rounded-3xl border border-teal-200 space-y-3 animate-pulse">
              <RefreshCw className="w-8 h-8 text-teal-700 animate-spin mx-auto" />
              <h4 className="font-extrabold text-sm text-teal-950">{processingStatus}</h4>
              <p className="text-xs text-slate-500">
                Veuillez patienter pendant le traitement et l'analyse intelligente des données...
              </p>
            </div>
          )}

          {/* Error Message */}
          {errorMessage && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-950 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="font-bold text-xs block">Erreur lors du traitement</span>
                <p className="text-xs text-rose-900/90 leading-relaxed">{errorMessage}</p>
              </div>
            </div>
          )}

          {/* STEP 2 : RESULTS & GENERATOR FOR CLASSES SCHEDULE */}
          {activeType === 'classes_schedule' && generationResult && (
            <div className="space-y-5">
              {/* Top Banner KPI */}
              <div className="p-4 rounded-3xl bg-gradient-to-r from-teal-900 to-emerald-900 text-white space-y-3 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 font-black text-sm">
                    <Sparkles className="w-4 h-4 text-emerald-300" />
                    <span>Plannings AESH Prêts à Générer</span>
                  </div>
                  <button
                    type="button"
                    onClick={resetState}
                    className="px-3 py-1 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Changer de fichier
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-white/10 text-center">
                  <div className="bg-white/10 p-2.5 rounded-2xl">
                    <div className="text-lg font-black text-emerald-200">{generationResult.classesCount}</div>
                    <div className="text-[10px] text-white/80">Classes détectées</div>
                  </div>
                  <div className="bg-white/10 p-2.5 rounded-2xl">
                    <div className="text-lg font-black text-emerald-200">{generationResult.coursesCount}</div>
                    <div className="text-[10px] text-white/80">Cours répertoriés</div>
                  </div>
                  <div className="bg-white/10 p-2.5 rounded-2xl">
                    <div className="text-lg font-black text-amber-200">{generationResult.matchedStudentsCount}</div>
                    <div className="text-[10px] text-white/80">Élèves accompagnés</div>
                  </div>
                  <div className="bg-white/10 p-2.5 rounded-2xl">
                    <div className="text-lg font-black text-teal-200">{generationResult.assignedAeshCount}</div>
                    <div className="text-[10px] text-white/80">AESH mobilisées</div>
                  </div>
                  <div className="bg-white/10 p-2.5 rounded-2xl col-span-2 sm:col-span-1">
                    <div className="text-lg font-black text-white">{generationResult.totalGeneratedHours}h</div>
                    <div className="text-[10px] text-white/80">Heures d'accompagnement</div>
                  </div>
                </div>
              </div>

              {/* Informative Guidance */}
              <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200 text-amber-950 flex items-start gap-2.5 text-xs">
                <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <strong>Comment fonctionne la génération automatique ?</strong>
                  <p className="text-[11.5px] text-amber-900/90 mt-0.5">
                    L'application a apparié les cours de chaque classe (ex: 6ème A) avec les élèves ayant une notification AESH inscrits dans cette même classe. Chaque créneau a été attribué en priorité à l'AESH référente de l'élève ou à une AESH disponible dans cet établissement respectant ses heures de contrat. Vous pouvez modifier manuellement l'AESH affectée à chaque créneau avant d'enregistrer.
                  </p>
                </div>
              </div>

              {/* List of Generated Slots */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                  <span>Créneaux d'EDT AESH générés ({generationResult.proposedSlots.length}) :</span>
                  <span className="text-[11px] text-slate-500 font-normal">
                    {generationResult.proposedSlots.filter((s) => s.selected).length} sélectionné(s)
                  </span>
                </div>

                <div className="border border-slate-200 rounded-3xl overflow-hidden divide-y divide-slate-100 bg-white shadow-2xs">
                  {generationResult.proposedSlots.map((slot) => (
                    <div
                      key={slot.tempId}
                      className={`p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                        !slot.selected
                          ? 'bg-slate-50/60 opacity-60'
                          : slot.status === 'quota_warning'
                          ? 'bg-amber-50/40 hover:bg-amber-50/70'
                          : slot.status === 'no_aesh'
                          ? 'bg-rose-50/40 hover:bg-rose-50/70'
                          : 'hover:bg-slate-50/80'
                      }`}
                    >
                      {/* Checkbox and Class info */}
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={slot.selected}
                          onChange={() => handleToggleSlot(slot.tempId)}
                          className="w-4 h-4 rounded text-teal-600 focus:ring-teal-500 cursor-pointer accent-teal-600 mt-1"
                        />
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2 py-0.5 rounded-lg bg-teal-100 text-teal-900 font-black text-[11px]">
                              {slot.classLevel}
                            </span>
                            <span className="font-extrabold text-slate-900 text-xs">
                              {slot.subject}
                            </span>
                            <span className="text-slate-500 font-mono text-[11px]">
                              ({slot.dayOfWeek} {slot.startTime}-{slot.endTime} • {slot.durationHours}h)
                            </span>
                            {slot.room && (
                              <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 font-mono">
                                S.{slot.room}
                              </span>
                            )}
                          </div>

                          <div className="text-[11.5px] text-slate-600 flex flex-wrap items-center gap-2">
                            <span>Élève accompagné : <strong>{slot.studentName}</strong> ({slot.studentClass})</span>
                            {slot.teacherName && (
                              <>
                                <span>•</span>
                                <span>Prof : {slot.teacherName}</span>
                              </>
                            )}
                            <span>•</span>
                            <span>{slot.establishmentName}</span>
                          </div>

                          {slot.warningMessage && (
                            <div className="text-[10.5px] font-bold text-amber-800 flex items-center gap-1 mt-0.5">
                              <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
                              <span>{slot.warningMessage}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* AESH Selector */}
                      <div className="flex items-center gap-2 sm:self-center shrink-0">
                        <span className="text-[11px] font-semibold text-slate-600">AESH :</span>
                        <select
                          value={slot.aeshId}
                          onChange={(e) => handleChangeAeshForSlot(slot.tempId, e.target.value)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                            !slot.aeshId
                              ? 'bg-rose-50 border-rose-300 text-rose-900'
                              : 'bg-emerald-50 border-emerald-300 text-emerald-950'
                          }`}
                        >
                          <option value="">Sélectionner une AESH...</option>
                          {aeshList.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.firstName} {a.lastName} ({a.contractHours}h)
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Unmatched Courses Notification */}
              {generationResult.unmatchedCourses.length > 0 && (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-slate-600 text-xs space-y-1">
                  <div className="font-bold text-slate-800">
                    ℹ️ {generationResult.unmatchedCourses.length} cours sans élève AESH identifié
                  </div>
                  <p className="text-[11px]">
                    Ces cours appartiennent à des classes dans lesquelles aucun élève n'a de notification AESH active dans votre base.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* STEP 2 : PREVIEW FOR STUDENTS */}
          {activeType === 'students' && parsedStudents.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between font-bold text-xs text-slate-800">
                <span>Élèves identifiés à importer ({parsedStudents.length}) :</span>
                <button
                  type="button"
                  onClick={resetState}
                  className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors cursor-pointer"
                >
                  Changer de fichier
                </button>
              </div>

              <div className="border border-slate-200 rounded-3xl overflow-hidden max-h-72 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold text-[11px]">
                    <tr>
                      <th className="p-3">Nom & Prénom</th>
                      <th className="p-3">Classe</th>
                      <th className="p-3">Heures MDPH</th>
                      <th className="p-3">Besoins Particuliers</th>
                      <th className="p-3">Naissance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {parsedStudents.map((st, i) => (
                      <tr key={i} className="hover:bg-slate-50/80">
                        <td className="p-3 font-bold text-slate-900">
                          {st.lastName} {st.firstName}
                        </td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 font-semibold text-[11px]">
                            {st.classLevel}
                          </span>
                        </td>
                        <td className="p-3 font-mono font-bold text-emerald-700">{st.mdphHours}h</td>
                        <td className="p-3 text-slate-600 truncate max-w-xs">{st.specialNeeds || '-'}</td>
                        <td className="p-3 text-slate-500 font-mono text-[11px]">{st.birthDate || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* STEP 2 : PREVIEW FOR TEACHERS */}
          {activeType === 'teachers' && parsedTeachers.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between font-bold text-xs text-slate-800">
                <span>Professeurs identifiés à importer ({parsedTeachers.length}) :</span>
                <button
                  type="button"
                  onClick={resetState}
                  className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors cursor-pointer"
                >
                  Changer de fichier
                </button>
              </div>

              <div className="border border-slate-200 rounded-3xl overflow-hidden max-h-72 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold text-[11px]">
                    <tr>
                      <th className="p-3">Nom & Prénom</th>
                      <th className="p-3">Matière</th>
                      <th className="p-3">Email Académique</th>
                      <th className="p-3">Téléphone</th>
                      <th className="p-3">Classes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {parsedTeachers.map((tea, i) => (
                      <tr key={i} className="hover:bg-slate-50/80">
                        <td className="p-3 font-bold text-slate-900">
                          {tea.lastName} {tea.firstName}
                        </td>
                        <td className="p-3 font-semibold text-purple-900">{tea.subject}</td>
                        <td className="p-3 text-slate-600 font-mono text-[11px]">{tea.email || '-'}</td>
                        <td className="p-3 text-slate-500 font-mono text-[11px]">{tea.phone || '-'}</td>
                        <td className="p-3 text-slate-600">{tea.classes?.join(', ') || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* STEP 2 : PREVIEW FOR AESH */}
          {activeType === 'aesh' && parsedAesh.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between font-bold text-xs text-slate-800">
                <span>Accompagnants AESH identifiés à importer ({parsedAesh.length}) :</span>
                <button
                  type="button"
                  onClick={resetState}
                  className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors cursor-pointer"
                >
                  Changer de fichier
                </button>
              </div>

              <div className="border border-slate-200 rounded-3xl overflow-hidden max-h-72 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold text-[11px]">
                    <tr>
                      <th className="p-3">Nom & Prénom</th>
                      <th className="p-3">Contrat Hebdo</th>
                      <th className="p-3">Email</th>
                      <th className="p-3">Téléphone</th>
                      <th className="p-3">Statut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {parsedAesh.map((a, i) => (
                      <tr key={i} className="hover:bg-slate-50/80">
                        <td className="p-3 font-bold text-slate-900">
                          {a.lastName} {a.firstName}
                        </td>
                        <td className="p-3 font-mono font-bold text-teal-800">{a.contractHours}h / sem</td>
                        <td className="p-3 text-slate-600 font-mono text-[11px]">{a.email || '-'}</td>
                        <td className="p-3 text-slate-500 font-mono text-[11px]">{a.phone || '-'}</td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                            {a.status || 'actif'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-slate-100/90 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
          >
            Fermer
          </button>

          <div className="flex items-center gap-2">
            {activeType === 'classes_schedule' && generationResult && (
              <button
                type="button"
                disabled={isProcessing || generationResult.proposedSlots.filter((s) => s.selected && s.aeshId).length === 0}
                onClick={handleSaveGeneratedSchedules}
                className="px-5 py-2.5 bg-teal-800 hover:bg-teal-900 text-white rounded-xl text-xs font-extrabold shadow-xs transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Sparkles className="w-4 h-4 text-emerald-300" />
                <span>
                  Valider et Enregistrer {generationResult.proposedSlots.filter((s) => s.selected && s.aeshId).length} Plannings AESH
                </span>
              </button>
            )}

            {activeType === 'students' && parsedStudents.length > 0 && (
              <button
                type="button"
                disabled={isProcessing}
                onClick={handleSaveImportedStudents}
                className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-extrabold shadow-xs transition-all flex items-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Enregistrer les {parsedStudents.length} Nouveaux Élèves</span>
              </button>
            )}

            {activeType === 'teachers' && parsedTeachers.length > 0 && (
              <button
                type="button"
                disabled={isProcessing}
                onClick={handleSaveImportedTeachers}
                className="px-5 py-2.5 bg-purple-700 hover:bg-purple-800 text-white rounded-xl text-xs font-extrabold shadow-xs transition-all flex items-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Enregistrer les {parsedTeachers.length} Nouveaux Professeurs</span>
              </button>
            )}

            {activeType === 'aesh' && parsedAesh.length > 0 && (
              <button
                type="button"
                disabled={isProcessing}
                onClick={handleSaveImportedAesh}
                className="px-5 py-2.5 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-extrabold shadow-xs transition-all flex items-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Enregistrer les {parsedAesh.length} Nouvelles AESH</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
