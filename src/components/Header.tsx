import React, { useState, useRef, useEffect } from 'react';
import {
  Menu,
  Plus,
  Building2,
  Users2,
  GraduationCap,
  School,
  Briefcase,
  AlertTriangle,
  Search,
  Calendar,
  ChevronDown,
  Sparkles,
  Smartphone,
  QrCode,
  Download,
  LogOut,
  Key,
  FileSpreadsheet,
  Upload,
} from 'lucide-react';
import { ActiveTab } from '../types';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { ImportType } from './BatchImportModal';

interface HeaderProps {
  onToggleSidebar: () => void;
  onOpenQuickModal: (type: 'establishment' | 'aesh' | 'student' | 'teacher' | 'assignment' | 'absence') => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  activeTab: ActiveTab;
  onOpenSmartphoneModal: () => void;
  onOpenBatchImport?: (type?: ImportType) => void;
  onOpenResetModal?: () => void;
  onOpenChangePassword?: () => void;
  onLogout?: () => void;
  userSession?: import('../data/academies').UserSessionProfile | null;
}

export const Header: React.FC<HeaderProps> = ({
  onToggleSidebar,
  onOpenQuickModal,
  searchQuery,
  setSearchQuery,
  activeTab,
  onOpenSmartphoneModal,
  onOpenBatchImport,
  onOpenResetModal,
  onOpenChangePassword,
  onLogout,
  userSession,
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { isInstallable, install } = usePWAInstall();

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getTabTitle = () => {
    switch (activeTab) {
      case 'dashboard':
        return 'Tableau de bord & Statistiques Opérationnelles';
      case 'schedule':
        return 'Planning Hebdomadaire des Emplois du Temps';
      case 'establishments':
        return 'Gestion des Établissements Scolaires';
      case 'aesh':
        return 'Gestion du Personnel AESH';
      case 'students':
        return 'Gestion des Élèves & Notifications MDPH';
      case 'teachers':
        return 'Gestion du Corps Enseignant';
      case 'assignments':
        return 'Affectations des Créneaux & Emplois du Temps';
      case 'absences':
        return 'Gestion des Absences & Remplacements';
      default:
        return 'AESH Manager';
    }
  };

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between h-16 px-4 md:px-8 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="p-2 rounded-xl text-slate-600 hover:text-emerald-950 hover:bg-slate-100 transition-colors md:hidden"
          aria-label="Ouvrir le menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div>
          <h1 className="text-base md:text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <span>{getTabTitle()}</span>
          </h1>
          <p className="text-xs text-slate-500 hidden sm:block">
            Année scolaire 2026-2027 • {userSession?.academyName || 'Académie'} — {userSession?.pialName || 'Coordination PIAL'}
          </p>
        </div>
      </div>

      {/* Right Controls: Search & Quick Add */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Global Search Bar */}
        <div className="relative hidden lg:block w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher (AESH, élève, école, collège, lycée)..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 text-slate-800 placeholder-slate-400 transition-all"
          />
        </div>

        {/* 1-Click Install Button when browser supports it */}
        {isInstallable && (
          <button
            onClick={install}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl transition-all cursor-pointer shadow-sm animate-pulse"
            title="Installer l'application sur cet appareil"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Installer l'app</span>
          </button>
        )}

        {/* Smartphone QR & Test Button */}
        <button
          onClick={onOpenSmartphoneModal}
          className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 rounded-xl transition-all cursor-pointer shadow-2xs"
          title="Tester sur votre smartphone Android ou iPhone via QR Code"
        >
          <Smartphone className="w-4 h-4 text-emerald-700" />
          <span className="hidden md:inline">Tester sur smartphone</span>
        </button>

        {/* Batch Import Excel / PDF Button */}
        {onOpenBatchImport && userSession?.role !== 'aesh' && (
          <button
            onClick={() => onOpenBatchImport('classes_schedule')}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-teal-900 bg-teal-50 hover:bg-teal-100 border border-teal-300 rounded-xl transition-all cursor-pointer shadow-2xs"
            title="Importer des fichiers Excel ou PDF (Élèves, Professeurs, AESH, Emplois du temps des classes)"
          >
            <FileSpreadsheet className="w-4 h-4 text-teal-700" />
            <span className="hidden xl:inline">Importer Excel / PDF</span>
          </button>
        )}

        {/* Quick Add Button with Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 active:scale-98 rounded-xl shadow-sm shadow-emerald-900/10 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Ajout rapide</span>
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
          </button>

          {isDropdownOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-100 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                {userSession?.role === 'aesh' ? 'Actions AESH' : 'Créer une entité'}
              </div>

              {userSession?.role !== 'aesh' && (
                <>
                  <button
                    onClick={() => {
                      onOpenQuickModal('establishment');
                      setIsDropdownOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-slate-700 hover:bg-emerald-50 hover:text-emerald-900 transition-colors text-left"
                  >
                    <div className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center">
                      <Building2 className="w-3.5 h-3.5" />
                    </div>
                    <span>+ Établissement</span>
                  </button>
                  <button
                    onClick={() => {
                      onOpenQuickModal('aesh');
                      setIsDropdownOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-slate-700 hover:bg-emerald-50 hover:text-emerald-900 transition-colors text-left"
                  >
                    <div className="w-6 h-6 rounded-lg bg-teal-100 text-teal-800 flex items-center justify-center">
                      <Users2 className="w-3.5 h-3.5" />
                    </div>
                    <span>+ Personnel AESH</span>
                  </button>
                  <button
                    onClick={() => {
                      onOpenQuickModal('student');
                      setIsDropdownOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-slate-700 hover:bg-emerald-50 hover:text-emerald-900 transition-colors text-left"
                  >
                    <div className="w-6 h-6 rounded-lg bg-blue-100 text-blue-800 flex items-center justify-center">
                      <GraduationCap className="w-3.5 h-3.5" />
                    </div>
                    <span>+ Élève (MDPH)</span>
                  </button>
                  <button
                    onClick={() => {
                      onOpenQuickModal('teacher');
                      setIsDropdownOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-slate-700 hover:bg-emerald-50 hover:text-emerald-900 transition-colors text-left"
                  >
                    <div className="w-6 h-6 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center">
                      <School className="w-3.5 h-3.5" />
                    </div>
                    <span>+ Professeur</span>
                  </button>
                  <div className="my-1 border-t border-slate-100" />
                </>
              )}

              <button
                onClick={() => {
                  onOpenQuickModal('assignment');
                  setIsDropdownOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-slate-700 hover:bg-emerald-50 hover:text-emerald-900 transition-colors text-left"
              >
                <div className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-800 flex items-center justify-center">
                  <Briefcase className="w-3.5 h-3.5" />
                </div>
                <span className="font-medium text-emerald-900">
                  {userSession?.role === 'aesh' ? '+ Créneau sur mon planning' : '+ Créneau / Affectation'}
                </span>
              </button>
              <button
                onClick={() => {
                  onOpenQuickModal('absence');
                  setIsDropdownOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-slate-700 hover:bg-amber-50 hover:text-amber-900 transition-colors text-left"
              >
                <div className="w-6 h-6 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center">
                  <AlertTriangle className="w-3.5 h-3.5" />
                </div>
                <span>{userSession?.role === 'aesh' ? '+ Déclarer mon absence' : '+ Déclarer une Absence'}</span>
              </button>

              {userSession?.role !== 'aesh' && onOpenBatchImport && (
                <>
                  <div className="my-1 border-t border-slate-100" />
                  <button
                    onClick={() => {
                      onOpenBatchImport('classes_schedule');
                      setIsDropdownOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-teal-900 font-bold hover:bg-teal-50 transition-colors text-left"
                  >
                    <div className="w-6 h-6 rounded-lg bg-teal-100 text-teal-800 flex items-center justify-center">
                      <Upload className="w-3.5 h-3.5" />
                    </div>
                    <span>Importer Fichiers (Excel / PDF)</span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* User Role Badge & Rentrée Scolaire Button */}
        {userSession?.role === 'aesh' ? (
          <button
            type="button"
            onClick={onOpenChangePassword}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-900 border border-purple-200 text-xs font-bold transition-all cursor-pointer shadow-2xs"
            title="Modifier mon mot de passe"
          >
            <Key className="w-3.5 h-3.5 text-purple-700" />
            <span className="truncate max-w-[130px]">{userSession.name}</span>
            {userSession.isTemporaryPassword && (
              <span className="px-1.5 py-0.5 rounded-full bg-amber-200 text-amber-900 text-[9px] font-bold">
                MDP provisoire
              </span>
            )}
          </button>
        ) : (
          <div className="flex items-center gap-1.5">
            {onOpenResetModal && (
              <button
                type="button"
                onClick={onOpenResetModal}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-purple-900 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-xl transition-all cursor-pointer shadow-2xs"
                title="Préparer la rentrée scolaire (réinitialisation annuelle des plannings et montée pédagogique des élèves)"
              >
                <Calendar className="w-4 h-4 text-purple-700" />
                <span className="hidden md:inline">Rentrée Scolaire</span>
              </button>
            )}
            <span className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold">
              <span>Coordonnateur</span>
            </span>
          </div>
        )}

        {/* Logout Button */}
        {onLogout && (
          <button
            type="button"
            onClick={onLogout}
            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
            title="Se déconnecter / Changer de compte"
          >
            <LogOut className="w-4 h-4" />
          </button>
        )}
      </div>
    </header>
  );
};
