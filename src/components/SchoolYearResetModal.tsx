import React, { useState } from 'react';
import {
  Calendar,
  AlertTriangle,
  Download,
  CheckCircle2,
  Trash2,
  ArrowUpRight,
  ShieldAlert,
  X,
  Sparkles,
  Check,
  RefreshCw,
} from 'lucide-react';
import {
  Establishment,
  Aesh,
  Student,
  Teacher,
  Assignment,
  Absence,
} from '../types';
import { performSchoolYearReset, SchoolYearResetOptions } from '../firebase/firestoreService';

interface SchoolYearResetModalProps {
  isOpen: boolean;
  onClose: () => void;
  establishments: Establishment[];
  aeshList: Aesh[];
  students: Student[];
  teachers: Teacher[];
  assignments: Assignment[];
  absences: Absence[];
  onResetCompleted: (stats: {
    assignmentsDeleted: number;
    absencesDeleted: number;
    studentsPromoted: number;
  }) => void;
}

export const SchoolYearResetModal: React.FC<SchoolYearResetModalProps> = ({
  isOpen,
  onClose,
  establishments,
  aeshList,
  students,
  teachers,
  assignments,
  absences,
  onResetCompleted,
}) => {
  const [resetAssignments, setResetAssignments] = useState(true);
  const [resetAbsences, setResetAbsences] = useState(true);
  const [promoteStudents, setPromoteStudents] = useState(true);
  const [confirmationInput, setConfirmationInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [backupDownloaded, setBackupDownloaded] = useState(false);

  if (!isOpen) return null;

  // Download complete full backup of the previous year
  const handleDownloadBackup = () => {
    const backupData = {
      exportDate: new Date().toISOString(),
      schoolYear: '2025-2026',
      dataset: {
        establishments,
        aeshList,
        students,
        teachers,
        assignments,
        absences,
      },
    };

    const blob = new Blob([JSON.stringify(backupData, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sauvegarde_PIAL_rentree_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setBackupDownloaded(true);
  };

  const handleExecuteReset = async () => {
    if (confirmationInput.trim().toUpperCase() !== 'RENTREE') return;

    setIsProcessing(true);
    try {
      const options: SchoolYearResetOptions = {
        resetAssignments,
        resetAbsences,
        promoteStudents,
        backupNote: `Rentrée scolaire exécutée le ${new Date().toLocaleDateString('fr-FR')}`,
      };

      const result = await performSchoolYearReset(options);
      setIsProcessing(false);
      onResetCompleted(result);
      onClose();
    } catch (err) {
      console.error('Reset error:', err);
      setIsProcessing(false);
    }
  };

  const isConfirmed = confirmationInput.trim().toUpperCase() === 'RENTREE';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto animate-in fade-in">
      <div className="w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto flex flex-col">
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center text-purple-200">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base">
                Préparation de la Rentrée Scolaire
              </h3>
              <p className="text-xs text-purple-200">
                Réinitialisation annuelle des plannings & Montée pédagogique
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-purple-300 hover:text-white p-1 rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 space-y-4 text-xs">
          {/* Step 1: Backup */}
          <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-blue-950 flex items-center gap-1.5">
                <span>1. Sauvegarde préalable de sécurité</span>
                {backupDownloaded && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                    ✓ Sauvegarde effectuée
                  </span>
                )}
              </span>
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="px-3 py-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Télécharger la sauvegarde (JSON)</span>
              </button>
            </div>
            <p className="text-[11px] text-blue-800">
              Sauvegardez l'intégralité des plannings ({assignments.length} créneaux) et des absences ({absences.length}) de l'année passée avant toute réinitialisation.
            </p>
          </div>

          {/* Step 2: Selectable actions */}
          <div className="space-y-2.5">
            <div className="font-bold text-slate-800">
              2. Sélectionnez les opérations à appliquer pour la rentrée :
            </div>

            <label className="flex items-start gap-3 p-3 rounded-2xl border border-slate-200 hover:bg-slate-50 transition-all cursor-pointer">
              <input
                type="checkbox"
                checked={resetAssignments}
                onChange={(e) => setResetAssignments(e.target.checked)}
                className="mt-0.5 rounded text-purple-600 focus:ring-purple-500 w-4 h-4 cursor-pointer"
              />
              <div className="space-y-0.5">
                <div className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                  <span>Réinitialiser la grille des plannings ({assignments.length} créneaux)</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Supprime tous les créneaux hebdomadaires existants pour repartir d'un planning vierge lors de l'arrivée des nouveaux emplois du temps enseignants.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3 rounded-2xl border border-slate-200 hover:bg-slate-50 transition-all cursor-pointer">
              <input
                type="checkbox"
                checked={resetAbsences}
                onChange={(e) => setResetAbsences(e.target.checked)}
                className="mt-0.5 rounded text-purple-600 focus:ring-purple-500 w-4 h-4 cursor-pointer"
              />
              <div className="space-y-0.5">
                <div className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Trash2 className="w-3.5 h-3.5 text-amber-600" />
                  <span>Remettre à zéro l'historique des absences ({absences.length} déclarations)</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Efface l'historique des absences de l'année scolaire écoulée pour ouvrir un registre neuf.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3 rounded-2xl border border-slate-200 hover:bg-slate-50 transition-all cursor-pointer">
              <input
                type="checkbox"
                checked={promoteStudents}
                onChange={(e) => setPromoteStudents(e.target.checked)}
                className="mt-0.5 rounded text-purple-600 focus:ring-purple-500 w-4 h-4 cursor-pointer"
              />
              <div className="space-y-0.5">
                <div className="font-bold text-slate-900 flex items-center gap-1.5">
                  <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Montée pédagogique automatique des élèves (+1 an)</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Incrémente les niveaux : 6° → 5°, 5° → 4°, 4° → 3°, CM2 → 6ème. Les élèves de 3ème sont marqués comme « Sortants ».
                </p>
              </div>
            </label>
          </div>

          {/* Step 3: Security keyword confirmation */}
          <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200 space-y-2">
            <div className="font-bold text-rose-950 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              <span>Confirmation obligatoire de sécurité</span>
            </div>
            <p className="text-[11px] text-rose-800">
              Pour confirmer la réinitialisation de rentrée, veuillez saisir le mot <strong>RENTREE</strong> en majuscules ci-dessous :
            </p>
            <input
              type="text"
              value={confirmationInput}
              onChange={(e) => setConfirmationInput(e.target.value)}
              placeholder="Tapez RENTREE pour débloquer..."
              className="w-full px-3 py-2 bg-white border border-rose-300 rounded-xl text-xs font-mono font-bold tracking-widest text-rose-950 outline-none focus:ring-2 focus:ring-rose-500/20"
            />
          </div>

          {/* Buttons */}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="button"
              disabled={!isConfirmed || isProcessing}
              onClick={handleExecuteReset}
              className={`px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md transition-all cursor-pointer ${
                isConfirmed && !isProcessing
                  ? 'bg-rose-700 hover:bg-rose-800 text-white shadow-rose-900/30'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Réinitialisation en cours...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>Valider la Rentrée Scolaire & Réinitialiser</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
