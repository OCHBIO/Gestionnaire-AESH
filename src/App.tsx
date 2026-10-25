/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, signInWithGoogle, logoutUser, testFirestoreConnection } from './firebase/config';
import {
  subscribeToEstablishments,
  subscribeToAeshMembers,
  subscribeToStudents,
  subscribeToTeachers,
  subscribeToAssignments,
  subscribeToAbsences,
  subscribeToSchoolEvents,
  saveEstablishment,
  deleteEstablishment,
  saveAesh,
  deleteAesh,
  saveStudent,
  deleteStudent,
  saveTeacher,
  deleteTeacher,
  saveAssignment,
  deleteAssignment,
  saveAbsence,
  deleteAbsence,
  saveSchoolEvent,
  deleteSchoolEvent,
  batchSaveSchoolEvents,
  batchSaveStudents,
  batchSaveTeachers,
  batchSaveAesh,
  batchSaveAssignments,
  seedDemoData,
  checkAndSeedIfEmpty,
} from './firebase/firestoreService';
import {
  ActiveTab,
  Establishment,
  Aesh,
  Student,
  Teacher,
  Assignment,
  Absence,
  SchoolEvent,
} from './types';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { Dashboard } from './components/Dashboard';
import { WeeklySchedule } from './components/WeeklySchedule';
import { EstablishmentsView } from './components/EstablishmentsView';
import { AeshView } from './components/AeshView';
import { StudentsView } from './components/StudentsView';
import { TeachersView } from './components/TeachersView';
import { AssignmentsView } from './components/AssignmentsView';
import { AbsencesView } from './components/AbsencesView';
import { SchoolEventsView } from './components/SchoolEventsView';
import { SmartphoneModal } from './components/SmartphoneModal';
import { MobileBottomNav } from './components/MobileBottomNav';
import { PWAInstallBanner } from './components/PWAInstallBanner';
import { LoginScreen } from './components/LoginScreen';
import { SchoolYearResetModal } from './components/SchoolYearResetModal';
import { ChangePasswordModal } from './components/ChangePasswordModal';
import { BatchImportModal, ImportType } from './components/BatchImportModal';
import { getStoredSessionProfile, clearSessionProfile, UserSessionProfile } from './data/academies';
import { CheckCircle2, CloudCheck, Monitor, Smartphone, Signal, Wifi, Battery } from 'lucide-react';

import { getAppBaseUrl } from './utils/appUrl';

export const PUBLIC_APP_URL = typeof window !== 'undefined' && window.location?.origin ? window.location.origin : '';

export default function App() {
  const [userSession, setUserSession] = useState<UserSessionProfile | null>(() => getStoredSessionProfile());
  const [activeTab, setActiveTab] = useState<ActiveTab>(() => {
    try {
      const p = new URLSearchParams(window.location.search);
      const t = p.get('tab');
      if (t && ['dashboard', 'schedule', 'establishments', 'aesh', 'students', 'teachers', 'assignments', 'absences'].includes(t)) {
        return t as ActiveTab;
      }
    } catch {}
    return 'dashboard';
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSeeding, setIsSeeding] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Smartphone Testing & Simulator State
  const [isSmartphoneModalOpen, setIsSmartphoneModalOpen] = useState(false);
  const [isSimulatorActive, setIsSimulatorActive] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [isBatchImportModalOpen, setIsBatchImportModalOpen] = useState(false);
  const [batchImportInitialType, setBatchImportInitialType] = useState<ImportType>('classes_schedule');

  const handleOpenBatchImport = (type: ImportType = 'classes_schedule') => {
    setBatchImportInitialType(type);
    setIsBatchImportModalOpen(true);
  };

  // Entities state
  const [establishments, setEstablishments] = useState<Establishment[]>([]);
  const [aeshList, setAeshList] = useState<Aesh[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [absences, setAbsences] = useState<Absence[]>([]);
  const [events, setEvents] = useState<SchoolEvent[]>([]);

  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  const handleTabChange = (tab: ActiveTab) => {
    setActiveTab(tab);
    setSearchQuery('');
  };

  // Guard for AESH role: redirect away from administrative management views
  useEffect(() => {
    if (userSession?.role === 'aesh') {
      const adminOnlyTabs: ActiveTab[] = ['establishments', 'aesh', 'students', 'teachers', 'assignments'];
      if (adminOnlyTabs.includes(activeTab)) {
        setActiveTab('dashboard');
      }
    }
  }, [userSession?.role, activeTab]);

  // Initial Auth & Firestore connection test
  useEffect(() => {
    testFirestoreConnection();

    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });

    return () => unsubscribeAuth();
  }, []);

  // Real-time Firestore Listeners
  useEffect(() => {
    const unsubEst = subscribeToEstablishments(setEstablishments);
    const unsubAesh = subscribeToAeshMembers(setAeshList);
    const unsubStudents = subscribeToStudents(setStudents);
    const unsubTeachers = subscribeToTeachers(setTeachers);
    const unsubAssignments = subscribeToAssignments(setAssignments);
    const unsubAbsences = subscribeToAbsences(setAbsences);
    const unsubEvents = subscribeToSchoolEvents(setEvents);

    // If completely empty on first launch, auto seed demo dataset
    checkAndSeedIfEmpty();

    return () => {
      unsubEst();
      unsubAesh();
      unsubStudents();
      unsubTeachers();
      unsubAssignments();
      unsubAbsences();
      unsubEvents();
    };
  }, []);

  const handleManualSeed = async () => {
    setIsSeeding(true);
    await seedDemoData();
    setIsSeeding(false);
    showToast('Données d’exemple synchronisées dans Firestore !');
  };

  const handleLogin = async () => {
    await signInWithGoogle();
  };

  const handleLogout = async () => {
    await logoutUser();
    clearSessionProfile();
    setUserSession(null);
    showToast('Vous avez été déconnecté(e) avec succès.');
  };

  const handleQuickModal = (type: 'establishment' | 'aesh' | 'student' | 'teacher' | 'assignment' | 'absence') => {
    switch (type) {
      case 'establishment':
        setActiveTab('establishments');
        break;
      case 'aesh':
        setActiveTab('aesh');
        break;
      case 'student':
        setActiveTab('students');
        break;
      case 'teacher':
        setActiveTab('teachers');
        break;
      case 'assignment':
        setActiveTab('assignments');
        break;
      case 'absence':
        setActiveTab('absences');
        break;
    }
  };

  // Main application view
  const renderAppContent = (inSimulator = false) => (
    <div className={`min-h-screen bg-slate-100/70 text-slate-900 font-sans antialiased flex flex-col ${inSimulator ? 'pb-20' : 'md:pl-72 pb-16 md:pb-0'} transition-all`}>
      {/* PWA Install Notification Banner for Mobile & Desktop */}
      <PWAInstallBanner />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-emerald-950 text-white shadow-2xl border border-emerald-500/40 text-xs font-semibold animate-in fade-in slide-in-from-top-4 no-print toast-container">
          <CloudCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Sidebar Navigation (hidden in simulator mode) */}
      {!inSimulator && (
        <Sidebar
          activeTab={activeTab}
          setActiveTab={handleTabChange}
          isOpen={sidebarOpen}
          setIsOpen={setSidebarOpen}
          user={user}
          userSession={userSession}
          onChangeAcademy={() => {
            clearSessionProfile();
            setUserSession(null);
          }}
          onOpenBatchImport={handleOpenBatchImport}
          onOpenResetModal={() => setIsResetModalOpen(true)}
          onOpenChangePassword={() => setIsChangePasswordOpen(true)}
          onLogin={handleLogin}
          onLogout={handleLogout}
          counts={{
            establishments: establishments.length,
            aesh: aeshList.length,
            students: students.length,
            teachers: teachers.length,
            assignments:
              userSession?.role === 'aesh'
                ? assignments.filter((a) => {
                    const matchAesh = aeshList.find(
                      (ae) =>
                        ae.id === userSession?.aeshId ||
                        ae.email?.toLowerCase() === userSession?.email?.toLowerCase() ||
                        `${ae.firstName} ${ae.lastName}`.toLowerCase() === (userSession?.name || '').toLowerCase()
                    );
                    return matchAesh ? a.aeshId === matchAesh.id : false;
                  }).length
                : assignments.length,
            absences:
              userSession?.role === 'aesh'
                ? absences.filter((ab) => {
                    const matchAesh = aeshList.find(
                      (ae) =>
                        ae.id === userSession?.aeshId ||
                        ae.email?.toLowerCase() === userSession?.email?.toLowerCase() ||
                        `${ae.firstName} ${ae.lastName}`.toLowerCase() === (userSession?.name || '').toLowerCase()
                    );
                    return (
                      ab.personType === 'aesh' &&
                      (matchAesh
                        ? ab.personId === matchAesh.id ||
                          ab.personName?.toLowerCase() === `${matchAesh.firstName} ${matchAesh.lastName}`.toLowerCase()
                        : false)
                    );
                  }).length
                : absences.length,
            events: events.length,
          }}
          onSeedDemo={handleManualSeed}
          isSeeding={isSeeding}
        />
      )}

      {/* Header Bar */}
      <Header
        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        onOpenQuickModal={handleQuickModal}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        activeTab={activeTab}
        onOpenSmartphoneModal={() => setIsSmartphoneModalOpen(true)}
        onOpenBatchImport={handleOpenBatchImport}
        onOpenResetModal={() => setIsResetModalOpen(true)}
        onOpenChangePassword={() => setIsChangePasswordOpen(true)}
        onLogout={handleLogout}
        userSession={userSession}
      />

      {/* Temporary Password Security Notice for AESH */}
      {userSession?.isTemporaryPassword && (
        <div className="bg-amber-500/10 border-b border-amber-500/30 px-4 py-2.5 flex items-center justify-between text-xs text-amber-950 no-print animate-in fade-in">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse shrink-0" />
            <span>
              <strong>Sécurité du compte AESH :</strong> Vous êtes connecté(e) avec votre mot de passe provisoire. Pour sécuriser votre accès personnel, pensez à définir votre mot de passe définitif.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsChangePasswordOpen(true)}
            className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold text-[11px] transition-all cursor-pointer shrink-0 ml-2 shadow-2xs"
          >
            Définir mon mot de passe
          </button>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 p-3.5 sm:p-5 md:p-8 max-w-7xl w-full mx-auto">
        {activeTab === 'dashboard' && (
          <Dashboard
            establishments={establishments}
            aeshList={aeshList}
            students={students}
            teachers={teachers}
            assignments={assignments}
            absences={absences}
            events={events}
            setActiveTab={handleTabChange}
            onOpenQuickModal={handleQuickModal}
            onOpenBatchImport={handleOpenBatchImport}
            userSession={userSession}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
          />
        )}

        {activeTab === 'schedule' && (
          <WeeklySchedule
            establishments={establishments}
            aeshList={aeshList}
            students={students}
            teachers={teachers}
            assignments={assignments}
            absences={absences}
            events={events}
            onNavigateToAbsences={() => setActiveTab('absences')}
            onNavigateToEvents={() => setActiveTab('events')}
            onOpenBatchImport={handleOpenBatchImport}
            userSession={userSession}
            onAddAssignment={async (asg) => {
              await saveAssignment({
                id: `asg_${Date.now()}`,
                studentId: asg.studentId || (students[0]?.id ?? ''),
                aeshId: asg.aeshId || (aeshList[0]?.id ?? ''),
                establishmentId: asg.establishmentId || (establishments[0]?.id ?? ''),
                teacherId: asg.teacherId || '',
                dayOfWeek: asg.dayOfWeek || 'lundi',
                weekType: asg.weekType || 'Toutes',
                startTime: asg.startTime || '08:30',
                endTime: asg.endTime || '10:30',
                room: asg.room || '',
                subject: asg.subject || '',
                notes: asg.notes || '',
                active: true,
              });
              showToast('Créneau enregistré dans Firestore !');
            }}
            onEditAssignment={async (asg) => {
              await saveAssignment(asg);
              showToast('Créneau modifié dans Firestore !');
            }}
            onDeleteAssignment={async (id) => {
              await deleteAssignment(id);
              showToast('Créneau supprimé de Firestore');
            }}
            searchQuery={searchQuery}
          />
        )}

        {activeTab === 'establishments' && (
          <EstablishmentsView
            establishments={establishments}
            aeshList={aeshList}
            students={students}
            onSaveEstablishment={async (est) => {
              await saveEstablishment(est);
              showToast('Établissement enregistré dans Firestore !');
            }}
            onDeleteEstablishment={async (id) => {
              await deleteEstablishment(id);
              showToast('Établissement supprimé');
            }}
            searchQuery={searchQuery}
            userSession={userSession}
          />
        )}

        {activeTab === 'aesh' && (
          <AeshView
            aeshList={aeshList}
            establishments={establishments}
            students={students}
            assignments={assignments}
            onSaveAesh={async (aesh) => {
              await saveAesh(aesh);
              showToast('Dossier AESH enregistré dans Firestore !');
            }}
            onDeleteAesh={async (id) => {
              await deleteAesh(id);
              showToast('AESH supprimé(e)');
            }}
            onOpenBatchImport={handleOpenBatchImport}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            userSession={userSession}
          />
        )}

        {activeTab === 'students' && (
          <StudentsView
            students={students}
            establishments={establishments}
            aeshList={aeshList}
            assignments={assignments}
            onSaveStudent={async (st) => {
              await saveStudent(st);
              showToast('Fiche élève enregistrée dans Firestore !');
            }}
            onDeleteStudent={async (id) => {
              await deleteStudent(id);
              showToast('Élève supprimé');
            }}
            onOpenBatchImport={handleOpenBatchImport}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            userSession={userSession}
          />
        )}

        {activeTab === 'teachers' && (
          <TeachersView
            teachers={teachers}
            establishments={establishments}
            assignments={assignments}
            onSaveTeacher={async (tea) => {
              await saveTeacher(tea);
              showToast('Professeur enregistré dans Firestore !');
            }}
            onDeleteTeacher={async (id) => {
              await deleteTeacher(id);
              showToast('Professeur supprimé');
            }}
            onOpenBatchImport={handleOpenBatchImport}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            userSession={userSession}
          />
        )}

        {activeTab === 'assignments' && (
          <AssignmentsView
            assignments={assignments}
            establishments={establishments}
            aeshList={aeshList}
            students={students}
            teachers={teachers}
            onSaveAssignment={async (asg) => {
              await saveAssignment(asg);
              showToast('Affectation enregistrée dans Firestore !');
            }}
            onDeleteAssignment={async (id) => {
              await deleteAssignment(id);
              showToast('Affectation supprimée');
            }}
            onOpenBatchImport={handleOpenBatchImport}
            searchQuery={searchQuery}
            userSession={userSession}
          />
        )}

        {activeTab === 'absences' && (
          <AbsencesView
            absences={absences}
            aeshList={aeshList}
            students={students}
            teachers={teachers}
            assignments={assignments}
            establishments={establishments}
            onSaveAbsence={async (abs) => {
              await saveAbsence(abs);
              showToast('Absence enregistrée dans Firestore !');
            }}
            onDeleteAbsence={async (id) => {
              await deleteAbsence(id);
              showToast('Absence supprimée');
            }}
            searchQuery={searchQuery}
            userSession={userSession}
          />
        )}

        {activeTab === 'events' && (
          <SchoolEventsView
            events={events}
            establishments={establishments}
            onSaveEvent={async (evt) => {
              await saveSchoolEvent(evt);
              showToast('Événement scolaire enregistré dans Firestore !');
            }}
            onBatchSaveEvents={async (evts) => {
              const count = await batchSaveSchoolEvents(evts);
              showToast(`${count} période(s) de vacances scolaires enregistrée(s) avec succès !`);
            }}
            onDeleteEvent={async (id) => {
              await deleteSchoolEvent(id);
              showToast('Événement supprimé');
            }}
            onNavigateToSchedule={() => setActiveTab('schedule')}
            userSession={userSession}
          />
        )}
      </main>

      {/* Mobile Android / Material 3 Navigation Bar */}
      <MobileBottomNav
        activeTab={activeTab}
        setActiveTab={handleTabChange}
        onOpenQuickAdd={() => handleQuickModal(userSession?.role === 'aesh' ? 'absence' : 'assignment')}
        userSession={userSession}
      />

      {/* Smartphone QR Modal */}
      <SmartphoneModal
        isOpen={isSmartphoneModalOpen}
        onClose={() => setIsSmartphoneModalOpen(false)}
        appUrl={PUBLIC_APP_URL}
        isSimulatorActive={isSimulatorActive}
        onToggleSimulator={() => setIsSimulatorActive(!isSimulatorActive)}
      />

      {/* School Year Reset Modal */}
      <SchoolYearResetModal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        establishments={establishments}
        aeshList={aeshList}
        students={students}
        teachers={teachers}
        assignments={assignments}
        absences={absences}
        onResetCompleted={(stats) => {
          showToast(
            `Rentrée scolaire préparée : ${stats.assignmentsDeleted} créneaux réinitialisés, ${stats.studentsPromoted} élèves promus !`
          );
        }}
      />

      {/* Change Password Modal */}
      {isChangePasswordOpen && userSession && (
        <ChangePasswordModal
          isOpen={isChangePasswordOpen}
          onClose={() => setIsChangePasswordOpen(false)}
          userSession={userSession}
          onPasswordChanged={(_newPwd) => {
            setUserSession({
              ...userSession,
              temporaryPassword: '',
              isTemporaryPassword: false,
            });
            showToast('Votre mot de passe a été mis à jour avec succès !');
          }}
        />
      )}

      {/* Batch Import Modal (Excel & PDF for EDT Classes, Students, Teachers, AESH) */}
      <BatchImportModal
        isOpen={isBatchImportModalOpen}
        initialType={batchImportInitialType}
        onClose={() => setIsBatchImportModalOpen(false)}
        establishments={establishments}
        aeshList={aeshList}
        students={students}
        teachers={teachers}
        assignments={assignments}
        userSession={userSession}
        onBatchSaveAssignments={async (asgs) => {
          const count = await batchSaveAssignments(asgs);
          showToast(`${count} créneau(x) d'EDT AESH généré(s) et enregistré(s) avec succès !`);
          return count;
        }}
        onBatchSaveStudents={async (stus) => {
          const count = await batchSaveStudents(stus);
          showToast(`${count} nouvel(les) élève(s) enregistré(s) !`);
          return count;
        }}
        onBatchSaveTeachers={async (teas) => {
          const count = await batchSaveTeachers(teas);
          showToast(`${count} nouveau(x) professeur(s) enregistré(s) !`);
          return count;
        }}
        onBatchSaveAesh={async (aes) => {
          const count = await batchSaveAesh(aes);
          showToast(`${count} nouveau(x) membre(s) AESH enregistré(s) !`);
          return count;
        }}
        onSuccessMessage={(msg) => showToast(msg)}
      />
    </div>
  );

  // If no PIAL session is established, display Login / Academy Onboarding Screen
  if (!userSession) {
    return (
      <LoginScreen
        onLoginSuccess={(profile) => {
          setUserSession(profile);
          showToast(`Bienvenue, ${profile.name} (${profile.pialName}) !`);
        }}
        onExploreDemo={handleManualSeed}
        aeshList={aeshList}
      />
    );
  }

  // If Android Simulator Mode is active on desktop screen
  if (isSimulatorActive) {
    return (
      <div className="min-h-screen bg-slate-900 py-6 px-4 flex flex-col items-center justify-center">
        {/* Simulator Top Controls */}
        <div className="mb-4 flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-900/60 border border-emerald-500/40 text-emerald-300 text-xs font-semibold">
            <Smartphone className="w-3.5 h-3.5" />
            <span>Mode Émulateur Smartphone Android (Google Pixel / Samsung)</span>
          </div>

          <button
            onClick={() => setIsSimulatorActive(false)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold border border-slate-700 transition-colors cursor-pointer"
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>Revenir au mode Bureau</span>
          </button>
        </div>

        {/* Smartphone Device Mockup Frame */}
        <div className="w-full max-w-[400px] h-[844px] bg-slate-950 rounded-[48px] p-3 shadow-2xl ring-12 ring-slate-800 border-4 border-slate-700 relative overflow-hidden flex flex-col">
          {/* Top Speaker & Camera Notch */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 h-6 w-36 bg-slate-950 rounded-b-2xl z-50 flex items-center justify-center gap-3">
            <div className="w-3 h-3 rounded-full bg-slate-900 border border-slate-800" />
            <div className="w-12 h-1 bg-slate-800 rounded-full" />
          </div>

          {/* Android Status Bar */}
          <div className="pt-2 px-6 pb-1 bg-emerald-950 text-white text-[11px] flex items-center justify-between z-40 select-none font-medium">
            <span>09:41</span>
            <div className="flex items-center gap-1.5">
              <Signal className="w-3 h-3" />
              <Wifi className="w-3 h-3" />
              <Battery className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Screen Content Scrollable */}
          <div className="flex-1 overflow-y-auto bg-slate-100/70 rounded-b-[38px] scrollbar-none relative">
            {renderAppContent(true)}
          </div>

          {/* Android Bottom Navigation Pill Bar */}
          <div className="absolute bottom-1 left-1/2 -translate-x-1/2 w-32 h-1 bg-slate-500 rounded-full pointer-events-none z-50" />
        </div>
      </div>
    );
  }

  return renderAppContent(false);
}
