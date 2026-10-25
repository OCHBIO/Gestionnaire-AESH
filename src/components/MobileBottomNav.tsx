import React from 'react';
import {
  LayoutDashboard,
  CalendarDays,
  Users2,
  GraduationCap,
  Plus,
  AlertTriangle,
  Calendar,
} from 'lucide-react';
import { ActiveTab } from '../types';
import { UserSessionProfile } from '../data/academies';

interface MobileBottomNavProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  onOpenQuickAdd: () => void;
  userSession?: UserSessionProfile | null;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  setActiveTab,
  onOpenQuickAdd,
  userSession,
}) => {
  const isAeshRole = userSession?.role === 'aesh';

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-lg border-t border-slate-200/80 px-2 py-1.5 flex items-center justify-around shadow-2xl md:hidden pb-[max(0.375rem,env(safe-area-inset-bottom))]">
      <button
        onClick={() => setActiveTab('dashboard')}
        className={`flex flex-col items-center justify-center w-14 py-1 rounded-xl transition-all ${
          activeTab === 'dashboard'
            ? 'text-emerald-800 font-bold'
            : 'text-slate-500 hover:text-slate-800'
        }`}
      >
        <div
          className={`p-1 rounded-xl transition-all ${
            activeTab === 'dashboard' ? 'bg-emerald-100 text-emerald-800' : ''
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
        </div>
        <span className="text-[10px] mt-0.5">Accueil</span>
      </button>

      <button
        onClick={() => setActiveTab('schedule')}
        className={`flex flex-col items-center justify-center w-14 py-1 rounded-xl transition-all ${
          activeTab === 'schedule'
            ? 'text-emerald-800 font-bold'
            : 'text-slate-500 hover:text-slate-800'
        }`}
      >
        <div
          className={`p-1 rounded-xl transition-all ${
            activeTab === 'schedule' ? 'bg-emerald-100 text-emerald-800' : ''
          }`}
        >
          <CalendarDays className="w-5 h-5" />
        </div>
        <span className="text-[10px] mt-0.5">Planning</span>
      </button>

      {/* Floating Center Action Button */}
      <button
        onClick={onOpenQuickAdd}
        className="flex flex-col items-center justify-center -mt-5 cursor-pointer"
        aria-label="Ajout rapide"
      >
        <div className="w-12 h-12 rounded-full bg-emerald-700 text-white flex items-center justify-center shadow-lg shadow-emerald-950/30 active:scale-95 transition-transform border-4 border-white">
          <Plus className="w-6 h-6" />
        </div>
        <span className="text-[10px] font-semibold text-emerald-900 mt-0.5">
          {isAeshRole ? 'Action' : 'Ajout'}
        </span>
      </button>

      {isAeshRole ? (
        <>
          <button
            onClick={() => setActiveTab('absences')}
            className={`flex flex-col items-center justify-center w-14 py-1 rounded-xl transition-all ${
              activeTab === 'absences'
                ? 'text-emerald-800 font-bold'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <div
              className={`p-1 rounded-xl transition-all ${
                activeTab === 'absences' ? 'bg-amber-100 text-amber-800' : ''
              }`}
            >
              <AlertTriangle className="w-5 h-5" />
            </div>
            <span className="text-[10px] mt-0.5">Absences</span>
          </button>

          <button
            onClick={() => setActiveTab('events')}
            className={`flex flex-col items-center justify-center w-14 py-1 rounded-xl transition-all ${
              activeTab === 'events'
                ? 'text-emerald-800 font-bold'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <div
              className={`p-1 rounded-xl transition-all ${
                activeTab === 'events' ? 'bg-emerald-100 text-emerald-800' : ''
              }`}
            >
              <Calendar className="w-5 h-5" />
            </div>
            <span className="text-[10px] mt-0.5">Vacances</span>
          </button>
        </>
      ) : (
        <>
          <button
            onClick={() => setActiveTab('aesh')}
            className={`flex flex-col items-center justify-center w-14 py-1 rounded-xl transition-all ${
              activeTab === 'aesh'
                ? 'text-emerald-800 font-bold'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <div
              className={`p-1 rounded-xl transition-all ${
                activeTab === 'aesh' ? 'bg-emerald-100 text-emerald-800' : ''
              }`}
            >
              <Users2 className="w-5 h-5" />
            </div>
            <span className="text-[10px] mt-0.5">AESH</span>
          </button>

          <button
            onClick={() => setActiveTab('students')}
            className={`flex flex-col items-center justify-center w-14 py-1 rounded-xl transition-all ${
              activeTab === 'students'
                ? 'text-emerald-800 font-bold'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <div
              className={`p-1 rounded-xl transition-all ${
                activeTab === 'students' ? 'bg-emerald-100 text-emerald-800' : ''
              }`}
            >
              <GraduationCap className="w-5 h-5" />
            </div>
            <span className="text-[10px] mt-0.5">Élèves</span>
          </button>
        </>
      )}
    </nav>
  );
};
