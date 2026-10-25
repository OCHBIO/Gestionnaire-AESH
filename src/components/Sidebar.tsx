import React from 'react';
import {
  LayoutDashboard,
  CalendarDays,
  Building2,
  Users2,
  GraduationCap,
  Briefcase,
  AlertTriangle,
  UserCheck,
  Sparkles,
  CloudCheck,
  LogIn,
  LogOut,
  Menu,
  X,
  School,
  Database,
  Calendar,
  Key,
  FileSpreadsheet,
  Download,
} from 'lucide-react';
import { ActiveTab } from '../types';
import { User } from 'firebase/auth';
import { UserSessionProfile } from '../data/academies';
import { ImportType } from './BatchImportModal';

interface SidebarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  user: User | null;
  userSession?: UserSessionProfile | null;
  onChangeAcademy?: () => void;
  onOpenBatchImport?: (type?: ImportType) => void;
  onOpenResetModal?: () => void;
  onOpenChangePassword?: () => void;
  onLogin: () => void;
  onLogout: () => void;
  counts: {
    establishments: number;
    aesh: number;
    students: number;
    teachers?: number;
    assignments: number;
    absences: number;
    events?: number;
  };
  onSeedDemo: () => void;
  isSeeding: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  isOpen,
  setIsOpen,
  user,
  userSession,
  onChangeAcademy,
  onOpenBatchImport,
  onOpenResetModal,
  onOpenChangePassword,
  onLogin,
  onLogout,
  counts,
  onSeedDemo,
  isSeeding,
}) => {
  const isAeshRole = userSession?.role === 'aesh';

  const navItems = isAeshRole
    ? [
        {
          id: 'dashboard' as ActiveTab,
          label: 'Mon Espace AESH',
          icon: LayoutDashboard,
          badge: null,
        },
        {
          id: 'schedule' as ActiveTab,
          label: 'Mon Planning Hebdomadaire',
          icon: CalendarDays,
          badge: counts.assignments > 0 ? `${counts.assignments}` : null,
          badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
        },
        {
          id: 'absences' as ActiveTab,
          label: 'Mes Absences & Déclarations',
          icon: AlertTriangle,
          badge: counts.absences > 0 ? `${counts.absences}` : null,
          badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
        },
        {
          id: 'events' as ActiveTab,
          label: 'Vacances & Calendrier',
          icon: Calendar,
          badge: (counts.events ?? 0) > 0 ? `${counts.events}` : null,
          badgeColor: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
        },
      ]
    : [
        {
          id: 'dashboard' as ActiveTab,
          label: 'Tableau de bord',
          icon: LayoutDashboard,
          badge: null,
        },
        {
          id: 'schedule' as ActiveTab,
          label: 'Planning Hebdomadaire',
          icon: CalendarDays,
          badge: counts.assignments > 0 ? `${counts.assignments}` : null,
          badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
        },
        {
          id: 'establishments' as ActiveTab,
          label: 'Établissements',
          icon: Building2,
          badge: `${counts.establishments ?? 0}`,
          badgeColor: 'bg-emerald-500/20 text-emerald-200 border-emerald-500/40 font-semibold',
        },
        {
          id: 'aesh' as ActiveTab,
          label: 'Personnel AESH',
          icon: Users2,
          badge: `${counts.aesh ?? 0}`,
          badgeColor: 'bg-teal-500/20 text-teal-200 border-teal-500/40 font-semibold',
        },
        {
          id: 'students' as ActiveTab,
          label: 'Élèves & Besoins',
          icon: GraduationCap,
          badge: `${counts.students ?? 0}`,
          badgeColor: 'bg-blue-500/20 text-blue-200 border-blue-400/40 font-semibold',
        },
        {
          id: 'teachers' as ActiveTab,
          label: 'Professeurs',
          icon: School,
          badge: `${counts.teachers ?? 0}`,
          badgeColor: 'bg-teal-500/25 text-teal-200 border-teal-400/40 shadow-xs font-bold',
        },
        {
          id: 'assignments' as ActiveTab,
          label: 'Affectations & Créneaux',
          icon: Briefcase,
          badge: counts.assignments > 0 ? `${counts.assignments}` : null,
          badgeColor: 'bg-emerald-500/20 text-emerald-200 border-emerald-500/40',
        },
        {
          id: 'absences' as ActiveTab,
          label: 'Absences & Remplacements',
          icon: AlertTriangle,
          badge: counts.absences > 0 ? `${counts.absences}` : null,
          badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
        },
        {
          id: 'events' as ActiveTab,
          label: 'Événements & Vacances',
          icon: Calendar,
          badge: (counts.events ?? 0) > 0 ? `${counts.events}` : null,
          badgeColor: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
        },
      ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Dark Green Lateral Navigation Sidebar */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col w-72 bg-emerald-950 text-emerald-100 border-r border-emerald-900/60 shadow-2xl transition-transform duration-300 ease-in-out md:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-emerald-900/70 bg-emerald-950/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-900/40 ring-2 ring-emerald-400/30">
              <UserCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-lg tracking-tight text-white">AESH Manager</span>
                <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-800/80 text-emerald-200 border border-emerald-700/50">
                  PIAL
                </span>
              </div>
              <p className="text-xs text-emerald-400 font-medium">Gestion des Emplois du Temps</p>
            </div>
          </div>

          <button
            onClick={() => setIsOpen(false)}
            className="p-1 rounded-lg hover:bg-emerald-900/60 text-emerald-300 md:hidden"
            aria-label="Fermer le menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* PIAL Context Banner */}
        <div className="mx-4 my-3 px-3 py-2.5 rounded-xl bg-emerald-900/40 border border-emerald-800/60 flex items-center justify-between">
          <div className="flex items-center gap-2 overflow-hidden flex-1">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            <div className="truncate">
              <div className="text-[10px] uppercase tracking-wider text-emerald-400 font-bold">
                {userSession?.academyName || 'Académie'}
              </div>
              <div className="text-xs font-semibold text-white truncate" title={userSession?.pialName || 'Coordination PIAL'}>
                {userSession?.pialName || 'Coordination PIAL'}
              </div>
            </div>
          </div>
          {onChangeAcademy && (
            <button
              onClick={onChangeAcademy}
              className="text-[10px] px-2 py-1 bg-emerald-800 hover:bg-emerald-700 text-emerald-200 rounded-lg transition-colors cursor-pointer shrink-0 ml-1 font-medium"
              title="Changer d'académie ou de PIAL"
            >
              Modifier
            </button>
          )}
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto scrollbar-thin scrollbar-thumb-emerald-800">
          <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
            Navigation Principale
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-200 group text-left ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-950/40 ring-1 ring-emerald-400/40 font-semibold'
                    : 'text-emerald-200/90 hover:bg-emerald-900/50 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`w-4 h-4 transition-colors ${
                      isActive ? 'text-white' : 'text-emerald-400 group-hover:text-emerald-200'
                    }`}
                  />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded-full border font-semibold ${
                      item.badgeColor ||
                      (isActive
                        ? 'bg-emerald-700/80 text-white border-emerald-400/40'
                        : 'bg-emerald-900/80 text-emerald-300 border-emerald-800')
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Database & Quick Seed Tools */}
        <div className="p-3 border-t border-emerald-900/70 bg-emerald-950/60 space-y-2">
          {userSession?.role === 'aesh' ? (
            <div className="space-y-2">
              {onOpenBatchImport && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenBatchImport('classes_schedule');
                    setIsOpen(false);
                  }}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold bg-teal-800 hover:bg-teal-700 text-teal-100 border border-teal-500/40 transition-colors cursor-pointer shadow-xs"
                  title="Importer votre grille d'emploi du temps (Excel ou PDF)"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-teal-300" />
                  <span>Importer mon EDT</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setActiveTab('absences');
                  setIsOpen(false);
                }}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/40 transition-colors cursor-pointer"
                title="Déclarer une absence"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-amber-300" />
                <span>Déclarer une absence</span>
              </button>

              <button
                type="button"
                onClick={onOpenChangePassword}
                className="w-full flex items-center justify-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold bg-purple-900/60 hover:bg-purple-800/70 text-purple-200 border border-purple-700/50 transition-colors cursor-pointer"
              >
                <Key className="w-3.5 h-3.5 text-purple-400" />
                <span>Modifier mon mot de passe</span>
              </button>
            </div>
          ) : (
            <>
              {onOpenBatchImport && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenBatchImport('classes_schedule');
                    setIsOpen(false);
                  }}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold bg-teal-800/80 hover:bg-teal-700 text-teal-100 border border-teal-500/40 transition-colors cursor-pointer shadow-xs"
                  title="Importer des fichiers Excel ou PDF (Élèves, Professeurs, AESH, Emplois du temps des classes)"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-teal-300" />
                  <span>Importer Excel / PDF</span>
                </button>
              )}

              {onOpenResetModal && (
                <button
                  type="button"
                  onClick={onOpenResetModal}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold bg-purple-900/70 hover:bg-purple-800 text-purple-200 border border-purple-600/50 transition-colors cursor-pointer shadow-xs"
                  title="Préparer la rentrée scolaire (réinitialisation annuelle des plannings)"
                >
                  <Calendar className="w-3.5 h-3.5 text-purple-400" />
                  <span>Rentrée Scolaire (Annuelle)</span>
                </button>
              )}

              <a
                href="/source-code-gestion-aesh.zip"
                download="source-code-gestion-aesh.zip"
                className="w-full flex items-center justify-center gap-2 px-3 py-1.5 rounded-xl text-[11px] font-bold bg-slate-900/80 hover:bg-slate-800 text-slate-200 border border-slate-700 transition-colors cursor-pointer shadow-xs"
                title="Télécharger l'archive ZIP complète du code source (pour export GitHub ou déploiement)"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                <span>Exporter le Code Source (.ZIP)</span>
              </a>

              <button
                onClick={onSeedDemo}
                disabled={isSeeding}
                className="w-full flex items-center justify-center gap-2 px-3 py-1.5 rounded-xl text-[11px] font-semibold bg-emerald-900/40 hover:bg-emerald-800/50 text-emerald-300 border border-emerald-700/30 transition-colors cursor-pointer"
                title="Réinitialiser ou remplir avec le jeu d'essai standard"
              >
                <Database className="w-3.5 h-3.5 text-emerald-400" />
                <span>{isSeeding ? 'Initialisation...' : 'Recharger données démo'}</span>
              </button>
            </>
          )}

          {/* Firebase Connection Status */}
          <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-emerald-900/30 border border-emerald-800/40 text-[11px] text-emerald-300">
            <div className="flex items-center gap-1.5">
              <CloudCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Firebase Firestore</span>
            </div>
            <span className="flex items-center gap-1 text-emerald-300 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              En direct
            </span>
          </div>

          {/* User Auth & Session Info */}
          <div className="pt-1 flex items-center justify-between">
            {userSession ? (
              <div className="flex items-center justify-between w-full">
                <div className="flex items-center gap-2 overflow-hidden">
                  <div className="w-7 h-7 rounded-full bg-emerald-600 flex items-center justify-center text-xs font-bold text-white shrink-0">
                    {userSession.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="truncate">
                    <p className="text-xs font-bold text-white truncate">
                      {userSession.name}
                    </p>
                    <p className="text-[10px] text-emerald-400 truncate">{userSession.email}</p>
                  </div>
                </div>
                <button
                  onClick={onChangeAcademy}
                  className="p-1.5 rounded-lg text-emerald-400 hover:text-white hover:bg-emerald-900/60 transition-colors"
                  title="Changer de session / Déconnexion"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : user ? (
              <div className="flex items-center justify-between w-full">
                <div className="flex items-center gap-2 overflow-hidden">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'Utilisateur'}
                      className="w-7 h-7 rounded-full border border-emerald-500/40"
                    />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-emerald-700 flex items-center justify-center text-xs font-bold text-white">
                      {user.displayName ? user.displayName.charAt(0).toUpperCase() : 'U'}
                    </div>
                  )}
                  <div className="truncate">
                    <p className="text-xs font-medium text-white truncate">
                      {user.displayName || user.email?.split('@')[0]}
                    </p>
                    <p className="text-[10px] text-emerald-400 truncate">{user.email}</p>
                  </div>
                </div>
                <button
                  onClick={onLogout}
                  className="p-1.5 rounded-lg text-emerald-400 hover:text-white hover:bg-emerald-900/60 transition-colors"
                  title="Déconnexion"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={onLogin}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow transition-all cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Connexion Google</span>
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};
