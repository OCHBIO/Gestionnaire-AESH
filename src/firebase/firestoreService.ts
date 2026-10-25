import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  getDocs,
  writeBatch,
} from 'firebase/firestore';
import { db } from './config';
import { handleFirestoreError, OperationType } from './errors';
import {
  Establishment,
  Aesh,
  Student,
  Teacher,
  Assignment,
  Absence,
  SchoolEvent,
} from '../types';
import { AeshAccount, capitalizeAcademicEmail } from '../data/academies';

export const COLLECTIONS = {
  ESTABLISHMENTS: 'establishments',
  AESH_MEMBERS: 'aesh_members',
  STUDENTS: 'students',
  TEACHERS: 'teachers',
  ASSIGNMENTS: 'assignments',
  ABSENCES: 'absences',
  AESH_ACCOUNTS: 'aesh_accounts',
  SCHOOL_YEAR_ARCHIVES: 'school_year_archives',
  SCHOOL_EVENTS: 'school_events',
} as const;

// --- Subscriptions ---

export function subscribeToEstablishments(callback: (data: Establishment[]) => void) {
  const path = COLLECTIONS.ESTABLISHMENTS;
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const list: Establishment[] = [];
      snapshot.forEach((d) => {
        list.push({ id: d.id, ...d.data() } as Establishment);
      });
      callback(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeToAeshMembers(callback: (data: Aesh[]) => void) {
  const path = COLLECTIONS.AESH_MEMBERS;
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const list: Aesh[] = [];
      snapshot.forEach((d) => {
        const item = d.data() as Aesh;
        const normalizedEmail = item.email ? capitalizeAcademicEmail(item.email) : '';
        if (item.email && item.email !== normalizedEmail) {
          // Sync capitalized email to Firestore document
          setDoc(doc(db, path, d.id), { email: normalizedEmail }, { merge: true }).catch(() => {});
        }
        list.push({ ...item, id: d.id, email: normalizedEmail } as Aesh);
      });
      callback(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeToStudents(callback: (data: Student[]) => void) {
  const path = COLLECTIONS.STUDENTS;
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const list: Student[] = [];
      snapshot.forEach((d) => {
        list.push({ id: d.id, ...d.data() } as Student);
      });
      callback(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeToTeachers(callback: (data: Teacher[]) => void) {
  const path = COLLECTIONS.TEACHERS;
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const list: Teacher[] = [];
      snapshot.forEach((d) => {
        const item = d.data() as Teacher;
        const normalizedEmail = item.email ? capitalizeAcademicEmail(item.email) : '';
        if (item.email && item.email !== normalizedEmail) {
          setDoc(doc(db, path, d.id), { email: normalizedEmail }, { merge: true }).catch(() => {});
        }
        list.push({ ...item, id: d.id, email: normalizedEmail } as Teacher);
      });
      callback(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeToAssignments(callback: (data: Assignment[]) => void) {
  const path = COLLECTIONS.ASSIGNMENTS;
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const list: Assignment[] = [];
      snapshot.forEach((d) => {
        list.push({ id: d.id, ...d.data() } as Assignment);
      });
      callback(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeToAbsences(callback: (data: Absence[]) => void) {
  const path = COLLECTIONS.ABSENCES;
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const list: Absence[] = [];
      snapshot.forEach((d) => {
        list.push({ id: d.id, ...d.data() } as Absence);
      });
      callback(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeToSchoolEvents(callback: (data: SchoolEvent[]) => void) {
  const path = COLLECTIONS.SCHOOL_EVENTS;
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const list: SchoolEvent[] = [];
      snapshot.forEach((d) => {
        list.push({ ...d.data(), id: d.id } as SchoolEvent);
      });
      callback(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

// --- Mutations ---

export async function saveEstablishment(establishment: Establishment) {
  const id = establishment.id || `est_${Date.now()}`;
  const data = {
    ...establishment,
    id,
    updatedAt: new Date().toISOString(),
    createdAt: establishment.createdAt || new Date().toISOString(),
  };
  try {
    await setDoc(doc(db, COLLECTIONS.ESTABLISHMENTS, id), data);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${COLLECTIONS.ESTABLISHMENTS}/${id}`);
  }
}

export async function deleteEstablishment(id: string) {
  try {
    await deleteDoc(doc(db, COLLECTIONS.ESTABLISHMENTS, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${COLLECTIONS.ESTABLISHMENTS}/${id}`);
  }
}

export async function saveAesh(aesh: Aesh) {
  const id = aesh.id || `aesh_${Date.now()}`;
  const data = {
    ...aesh,
    email: aesh.email ? capitalizeAcademicEmail(aesh.email) : '',
    id,
    updatedAt: new Date().toISOString(),
    createdAt: aesh.createdAt || new Date().toISOString(),
  };
  try {
    await setDoc(doc(db, COLLECTIONS.AESH_MEMBERS, id), data);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${COLLECTIONS.AESH_MEMBERS}/${id}`);
  }
}

export async function deleteAesh(id: string) {
  try {
    await deleteDoc(doc(db, COLLECTIONS.AESH_MEMBERS, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${COLLECTIONS.AESH_MEMBERS}/${id}`);
  }
}

export async function saveStudent(student: Student) {
  const id = student.id || `stu_${Date.now()}`;
  const data = {
    ...student,
    id,
    updatedAt: new Date().toISOString(),
    createdAt: student.createdAt || new Date().toISOString(),
  };
  try {
    await setDoc(doc(db, COLLECTIONS.STUDENTS, id), data);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${COLLECTIONS.STUDENTS}/${id}`);
  }
}

export async function deleteStudent(id: string) {
  try {
    await deleteDoc(doc(db, COLLECTIONS.STUDENTS, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${COLLECTIONS.STUDENTS}/${id}`);
  }
}

export async function saveTeacher(teacher: Teacher) {
  const id = teacher.id || `tea_${Date.now()}`;
  const data = {
    ...teacher,
    email: teacher.email ? capitalizeAcademicEmail(teacher.email) : '',
    id,
    updatedAt: new Date().toISOString(),
    createdAt: teacher.createdAt || new Date().toISOString(),
  };
  try {
    await setDoc(doc(db, COLLECTIONS.TEACHERS, id), data);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${COLLECTIONS.TEACHERS}/${id}`);
  }
}

export async function deleteTeacher(id: string) {
  try {
    await deleteDoc(doc(db, COLLECTIONS.TEACHERS, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${COLLECTIONS.TEACHERS}/${id}`);
  }
}

export async function saveAssignment(assignment: Assignment) {
  const id = assignment.id || `asg_${Date.now()}`;
  const data = {
    ...assignment,
    id,
    updatedAt: new Date().toISOString(),
    createdAt: assignment.createdAt || new Date().toISOString(),
  };
  try {
    await setDoc(doc(db, COLLECTIONS.ASSIGNMENTS, id), data);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${COLLECTIONS.ASSIGNMENTS}/${id}`);
  }
}

export async function deleteAssignment(id: string) {
  try {
    await deleteDoc(doc(db, COLLECTIONS.ASSIGNMENTS, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${COLLECTIONS.ASSIGNMENTS}/${id}`);
  }
}

export async function saveAbsence(absence: Absence) {
  const id = absence.id || `abs_${Date.now()}`;
  const data = {
    ...absence,
    id,
    updatedAt: new Date().toISOString(),
    createdAt: absence.createdAt || new Date().toISOString(),
  };
  try {
    await setDoc(doc(db, COLLECTIONS.ABSENCES, id), data);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${COLLECTIONS.ABSENCES}/${id}`);
  }
}

export async function deleteAbsence(id: string) {
  try {
    await deleteDoc(doc(db, COLLECTIONS.ABSENCES, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${COLLECTIONS.ABSENCES}/${id}`);
  }
}

export async function batchSaveStudents(students: Student[]): Promise<number> {
  if (students.length === 0) return 0;
  const batch = writeBatch(db);
  const now = new Date().toISOString();
  students.forEach((s) => {
    const id = s.id || `stu_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    const ref = doc(db, COLLECTIONS.STUDENTS, id);
    batch.set(ref, {
      ...s,
      id,
      updatedAt: now,
      createdAt: s.createdAt || now,
    });
  });
  try {
    await batch.commit();
    return students.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, COLLECTIONS.STUDENTS);
    return 0;
  }
}

export async function batchSaveTeachers(teachers: Teacher[]): Promise<number> {
  if (teachers.length === 0) return 0;
  const batch = writeBatch(db);
  const now = new Date().toISOString();
  teachers.forEach((t) => {
    const id = t.id || `tea_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    const ref = doc(db, COLLECTIONS.TEACHERS, id);
    batch.set(ref, {
      ...t,
      email: t.email ? capitalizeAcademicEmail(t.email) : '',
      id,
      updatedAt: now,
      createdAt: t.createdAt || now,
    });
  });
  try {
    await batch.commit();
    return teachers.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, COLLECTIONS.TEACHERS);
    return 0;
  }
}

export async function batchSaveAesh(aeshList: Aesh[]): Promise<number> {
  if (aeshList.length === 0) return 0;
  const batch = writeBatch(db);
  const now = new Date().toISOString();
  aeshList.forEach((a) => {
    const id = a.id || `aesh_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    const ref = doc(db, COLLECTIONS.AESH_MEMBERS, id);
    batch.set(ref, {
      ...a,
      email: a.email ? capitalizeAcademicEmail(a.email) : '',
      id,
      updatedAt: now,
      createdAt: a.createdAt || now,
    });
  });
  try {
    await batch.commit();
    return aeshList.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, COLLECTIONS.AESH_MEMBERS);
    return 0;
  }
}

export async function batchSaveAssignments(assignments: Assignment[]): Promise<number> {
  if (assignments.length === 0) return 0;
  const batch = writeBatch(db);
  const now = new Date().toISOString();
  assignments.forEach((asg) => {
    const id = asg.id || `asg_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    const ref = doc(db, COLLECTIONS.ASSIGNMENTS, id);
    batch.set(ref, {
      ...asg,
      id,
      updatedAt: now,
      createdAt: asg.createdAt || now,
    });
  });
  try {
    await batch.commit();
    return assignments.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, COLLECTIONS.ASSIGNMENTS);
    return 0;
  }
}

export async function saveSchoolEvent(event: SchoolEvent) {
  const id = event.id || `event_${Date.now()}`;
  const data = {
    ...event,
    id,
    updatedAt: new Date().toISOString(),
    createdAt: event.createdAt || new Date().toISOString(),
  };
  try {
    await setDoc(doc(db, COLLECTIONS.SCHOOL_EVENTS, id), data);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${COLLECTIONS.SCHOOL_EVENTS}/${id}`);
  }
}

export async function deleteSchoolEvent(id: string) {
  try {
    await deleteDoc(doc(db, COLLECTIONS.SCHOOL_EVENTS, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${COLLECTIONS.SCHOOL_EVENTS}/${id}`);
  }
}

export async function batchSaveSchoolEvents(events: SchoolEvent[]): Promise<number> {
  if (events.length === 0) return 0;
  const batch = writeBatch(db);
  const now = new Date().toISOString();
  events.forEach((evt) => {
    const id = evt.id || `event_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    const ref = doc(db, COLLECTIONS.SCHOOL_EVENTS, id);
    batch.set(ref, {
      ...evt,
      id,
      updatedAt: now,
      createdAt: evt.createdAt || now,
    });
  });
  try {
    await batch.commit();
    return events.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, COLLECTIONS.SCHOOL_EVENTS);
    return 0;
  }
}

// --- AESH User Accounts & Credentials ---
export function subscribeToAeshAccounts(callback: (data: AeshAccount[]) => void) {
  const path = COLLECTIONS.AESH_ACCOUNTS;
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const list: AeshAccount[] = [];
      snapshot.forEach((d) => {
        list.push({ id: d.id, ...d.data() } as AeshAccount);
      });
      callback(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function getAeshAccounts(): Promise<AeshAccount[]> {
  const path = COLLECTIONS.AESH_ACCOUNTS;
  try {
    const snap = await getDocs(collection(db, path));
    const list: AeshAccount[] = [];
    snap.forEach((d) => {
      list.push({ id: d.id, ...d.data() } as AeshAccount);
    });
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function saveAeshAccount(account: AeshAccount): Promise<string> {
  const id = account.id || `acc_${Date.now()}`;
  const data = {
    ...account,
    email: account.email ? capitalizeAcademicEmail(account.email) : '',
    id,
    updatedAt: new Date().toISOString(),
    createdAt: account.createdAt || new Date().toISOString(),
  };
  try {
    await setDoc(doc(db, COLLECTIONS.AESH_ACCOUNTS, id), data);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${COLLECTIONS.AESH_ACCOUNTS}/${id}`);
    return id;
  }
}

export async function updateAeshAccountPassword(
  emailOrAeshId: string,
  newPassword: string
): Promise<boolean> {
  const path = COLLECTIONS.AESH_ACCOUNTS;
  try {
    const snap = await getDocs(collection(db, path));
    const cleanTarget = emailOrAeshId.trim().toLowerCase();
    for (const d of snap.docs) {
      const data = d.data() as AeshAccount;
      if (
        (data.email && data.email.toLowerCase() === cleanTarget) ||
        data.aeshId === emailOrAeshId ||
        data.id === emailOrAeshId
      ) {
        await setDoc(
          doc(db, path, d.id),
          {
            ...data,
            password: newPassword,
            temporaryPassword: '',
            passwordChanged: true,
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );
        return true;
      }
    }
    return false;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    return false;
  }
}

export async function verifyAeshCredentials(
  email: string,
  passwordAttempt: string
): Promise<{ success: boolean; account?: AeshAccount; message?: string }> {
  try {
    const accounts = await getAeshAccounts();
    const cleanEmail = email.trim().toLowerCase();
    const account = accounts.find((a) => a.email && a.email.toLowerCase() === cleanEmail);

    if (!account) {
      return {
        success: false,
        message: 'Aucun compte AESH trouvé avec cette adresse email. Veuillez créer votre compte dans l’onglet "Inscription AESH".',
      };
    }

    const trimmedAttempt = passwordAttempt.trim();
    const matchesTemp = account.temporaryPassword && account.temporaryPassword.trim() === trimmedAttempt;
    const matchesPwd = account.password && account.password.trim() === trimmedAttempt;

    if (matchesTemp || matchesPwd) {
      return {
        success: true,
        account,
      };
    }

    return {
      success: false,
      account,
      message: 'Mot de passe incorrect. Vérifiez le mot de passe provisoire reçu ou réinitialisez votre accès.',
    };
  } catch (error) {
    console.error('Error verifying AESH credentials:', error);
    return {
      success: false,
      message: 'Erreur lors de la vérification des identifiants.',
    };
  }
}

// --- School Year Reset Options & Operation ---
export interface SchoolYearResetOptions {
  resetAssignments: boolean;
  resetAbsences: boolean;
  promoteStudents: boolean;
  backupNote?: string;
}

export async function performSchoolYearReset(options: SchoolYearResetOptions): Promise<{
  assignmentsDeleted: number;
  absencesDeleted: number;
  studentsPromoted: number;
}> {
  let assignmentsDeleted = 0;
  let absencesDeleted = 0;
  let studentsPromoted = 0;

  // 1. Reset Assignments
  if (options.resetAssignments) {
    try {
      const snap = await getDocs(collection(db, COLLECTIONS.ASSIGNMENTS));
      for (const d of snap.docs) {
        await deleteDoc(doc(db, COLLECTIONS.ASSIGNMENTS, d.id));
        assignmentsDeleted++;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, COLLECTIONS.ASSIGNMENTS);
    }
  }

  // 2. Reset Absences
  if (options.resetAbsences) {
    try {
      const snap = await getDocs(collection(db, COLLECTIONS.ABSENCES));
      for (const d of snap.docs) {
        await deleteDoc(doc(db, COLLECTIONS.ABSENCES, d.id));
        absencesDeleted++;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, COLLECTIONS.ABSENCES);
    }
  }

  // 3. Promote Students (+1 year)
  if (options.promoteStudents) {
    try {
      const snap = await getDocs(collection(db, COLLECTIONS.STUDENTS));
      for (const d of snap.docs) {
        const data = d.data() as Student;
        const currentLevel = (data.classLevel || '').trim();
        let nextLevel = currentLevel;

        if (currentLevel.includes('6')) {
          nextLevel = currentLevel.replace(/6[èe°]?me?/i, '5ème').replace(/6°/i, '5°');
        } else if (currentLevel.includes('5')) {
          nextLevel = currentLevel.replace(/5[èe°]?me?/i, '4ème').replace(/5°/i, '4°');
        } else if (currentLevel.includes('4')) {
          nextLevel = currentLevel.replace(/4[èe°]?me?/i, '3ème').replace(/4°/i, '3°');
        } else if (currentLevel.includes('3')) {
          nextLevel = 'Sortant (Lycée)';
        } else if (/cm2/i.test(currentLevel)) {
          nextLevel = '6ème';
        } else if (/cm1/i.test(currentLevel)) {
          nextLevel = 'CM2';
        } else if (/ce2/i.test(currentLevel)) {
          nextLevel = 'CM1';
        } else if (/ce1/i.test(currentLevel)) {
          nextLevel = 'CE2';
        } else if (/cp/i.test(currentLevel)) {
          nextLevel = 'CE1';
        } else if (/gs/i.test(currentLevel)) {
          nextLevel = 'CP';
        }

        if (nextLevel !== currentLevel) {
          await setDoc(doc(db, COLLECTIONS.STUDENTS, d.id), {
            ...data,
            classLevel: nextLevel,
            active: nextLevel !== 'Sortant (Lycée)',
            updatedAt: new Date().toISOString(),
          });
          studentsPromoted++;
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, COLLECTIONS.STUDENTS);
    }
  }

  // Record an audit archive
  try {
    const archiveId = `archive_rentree_${Date.now()}`;
    await setDoc(doc(db, COLLECTIONS.SCHOOL_YEAR_ARCHIVES, archiveId), {
      id: archiveId,
      date: new Date().toISOString(),
      options,
      assignmentsDeleted,
      absencesDeleted,
      studentsPromoted,
      note: options.backupNote || 'Réinitialisation de rentrée scolaire effectuée avec succès',
    });
  } catch (error) {
    console.warn('Could not record archive doc:', error);
  }

  return {
    assignmentsDeleted,
    absencesDeleted,
    studentsPromoted,
  };
}

// --- Seed Realistic Initial Data ---
export async function seedDemoData(): Promise<void> {
  const defaultEstablishments: Establishment[] = [
    {
      id: 'est_1',
      name: 'Collège Jean Moulin',
      type: 'college',
      address: '14 Rue des Alouettes',
      city: 'Lyon',
      postalCode: '69007',
      phone: '04 78 52 14 00',
      email: 'ce.0691234a@ac-lyon.fr',
      directorName: 'M. Gérard Valette (Principal)',
      pialName: 'PIAL Lyon Gerland',
      openingTime: '08:00',
      closingTime: '17:00',
      wednesdayIsOpen: true,
      wednesdayClosingTime: '12:30',
    },
    {
      id: 'est_2',
      name: 'École Élémentaire Marie Curie',
      type: 'ecole_elementaire',
      address: '8 Boulevard des Sciences',
      city: 'Lyon',
      postalCode: '69007',
      phone: '04 78 52 14 12',
      email: 'ecole.mariecurie@ac-lyon.fr',
      directorName: 'Mme Claire Dupuis',
      pialName: 'PIAL Lyon Gerland',
      openingTime: '08:30',
      closingTime: '16:30',
      wednesdayIsOpen: false,
      wednesdayClosingTime: '11:30',
    },
    {
      id: 'est_3',
      name: 'Lycée Polyvalent Condorcet',
      type: 'lycee',
      address: '25 Avenue Jean Jaurès',
      city: 'Lyon',
      postalCode: '69007',
      phone: '04 78 69 88 00',
      email: 'ce.0695678b@ac-lyon.fr',
      directorName: 'Mme Nathalie Roux (Proviseur)',
      pialName: 'PIAL Lyon Gerland',
      openingTime: '08:00',
      closingTime: '18:00',
      wednesdayIsOpen: true,
      wednesdayClosingTime: '13:00',
    },
    {
      id: 'est_4',
      name: 'École Maternelle Victor Hugo',
      type: 'ecole_maternelle',
      address: '3 Place Victor Hugo',
      city: 'Lyon',
      postalCode: '69007',
      phone: '04 78 52 14 30',
      email: 'maternelle.victorhugo@ac-lyon.fr',
      directorName: 'M. Julien Morin',
      pialName: 'PIAL Lyon Gerland',
      openingTime: '08:30',
      closingTime: '16:30',
      wednesdayIsOpen: false,
      wednesdayClosingTime: '11:30',
    },
  ];

  const defaultAesh: Aesh[] = [
    {
      id: 'aesh_1',
      firstName: 'Sophie',
      lastName: 'Martin',
      email: 'Sophie.Martin@ac-lyon.fr',
      phone: '06 12 34 56 78',
      contractHours: 24,
      status: 'actif',
      establishmentIds: ['est_1', 'est_2'],
      color: '#059669', // Emerald
      notes: 'Expérimentée en accompagnement TSA et TDAH. Très bon contact.',
    },
    {
      id: 'aesh_2',
      firstName: 'Thomas',
      lastName: 'Bernard',
      email: 'Thomas.Bernard@ac-lyon.fr',
      phone: '06 98 76 54 32',
      contractHours: 30,
      status: 'actif',
      establishmentIds: ['est_1'],
      color: '#2563eb', // Blue
      notes: 'Spécialisé niveau collège, soutien méthodologique et adaptation cours.',
    },
    {
      id: 'aesh_3',
      firstName: 'Céline',
      lastName: 'Dubois',
      email: 'Celine.Dubois@ac-lyon.fr',
      phone: '06 45 67 89 01',
      contractHours: 24,
      status: 'actif',
      establishmentIds: ['est_2', 'est_4'],
      color: '#d97706', // Amber
      notes: 'Spécialiste maternelle et élémentaire, soutien communication & motricité.',
    },
    {
      id: 'aesh_4',
      firstName: 'Karim',
      lastName: 'Benali',
      email: 'Karim.Benali@ac-lyon.fr',
      phone: '06 33 22 11 00',
      contractHours: 24,
      status: 'actif',
      establishmentIds: ['est_3'],
      color: '#7c3aed', // Purple
      notes: 'Accompagnement en filière générale et technologique lycée.',
    },
    {
      id: 'aesh_5',
      firstName: 'Audrey',
      lastName: 'Moreau',
      email: 'Audrey.Moreau@ac-lyon.fr',
      phone: '06 77 88 99 11',
      contractHours: 20,
      status: 'formation',
      establishmentIds: ['est_1'],
      color: '#db2777', // Pink
      notes: 'En formation CAPPEI module AESH jusqu’à fin de semaine.',
    },
    {
      id: 'aesh_1791102087529',
      firstName: 'Nadia',
      lastName: 'CHAFAI',
      email: 'Nadia.Chafai@ac-toulouse.fr',
      phone: '07 67 09 91 23',
      contractHours: 32,
      status: 'actif',
      establishmentIds: ['est_3'],
      pialName: 'PIAL 22 Blagnac (Mermoz)',
      academyId: 'toulouse',
      color: '#0891b2', // Cyan
      notes: 'Accompagnement de Marwa ABDELHAMID (Seconde 2, Lycée Saint-Exupéry) - 12h d’accompagnement hebdomadaire MDPH.',
    },
  ];

  const defaultStudents: Student[] = [
    {
      id: 'stu_1',
      firstName: 'Lucas',
      lastName: 'Petit',
      birthDate: '2012-04-12',
      classLevel: '6ème B',
      establishmentId: 'est_1',
      mdphHours: 12,
      specialNeeds: 'Troubles du Spectre Autistique (TSA) - besoin repères temporels',
      active: true,
    },
    {
      id: 'stu_2',
      firstName: 'Emma',
      lastName: 'Garnier',
      birthDate: '2011-09-20',
      classLevel: '5ème A',
      establishmentId: 'est_1',
      mdphHours: 14,
      specialNeeds: 'Dyspraxie visuo-spatiale avec fatigue cognitive',
      active: true,
    },
    {
      id: 'stu_3',
      firstName: 'Maxime',
      lastName: 'Lefebvre',
      birthDate: '2015-06-15',
      classLevel: 'CM1',
      establishmentId: 'est_2',
      mdphHours: 10,
      specialNeeds: 'Trouble Déficitaire de l’Attention avec Hyperactivité (TDAH)',
      active: true,
    },
    {
      id: 'stu_4',
      firstName: 'Chloé',
      lastName: 'Lambert',
      birthDate: '2019-11-03',
      classLevel: 'Grande Section',
      establishmentId: 'est_4',
      mdphHours: 8,
      specialNeeds: 'Trouble développemental de la coordination motrice',
      active: true,
    },
    {
      id: 'stu_5',
      firstName: 'Yanis',
      lastName: 'Dumont',
      birthDate: '2008-01-28',
      classLevel: 'Seconde 3',
      establishmentId: 'est_3',
      mdphHours: 12,
      specialNeeds: 'Déficience visuelle modérée - besoin agrandissement supports',
      active: true,
    },
    {
      id: 'stu_1791110672928',
      firstName: 'Marwa',
      lastName: 'ABDELHAMID',
      classLevel: 'Seconde 2',
      establishmentId: 'est_3',
      assignedAeshId: 'aesh_1791102087529',
      mdphHours: 12,
      specialNeeds: 'Accompagnement pédagogique Seconde : autonomie, repères méthodologiques, adaptation des supports & prises de notes.',
      active: true,
    },
  ];

  const defaultTeachers: Teacher[] = [
    { id: 'tea_1', firstName: 'Nathalie', lastName: 'DEBRAS', subject: 'Mathématiques', establishmentId: 'est_1', email: 'Nathalie.Debras@ac-toulouse.fr' },
    { id: 'tea_1790531562421', firstName: 'Farid', lastName: 'BENARIOUMLIL', subject: 'Français', establishmentId: 'est_1', email: 'Farid.Benarioumlil@ac-toulouse.fr' },
    { id: 'tea_1790573433602', firstName: 'Célia', lastName: 'ARINA', subject: 'Histoire-Géographie', establishmentId: 'est_1', email: 'Celia.Arina@ac-toulouse.fr' },
    { id: 'tea_1790580016763', firstName: 'Marie', lastName: 'SIMON', subject: 'Éducation Physique et Sportive', establishmentId: 'est_1', email: 'Marie.Simon@ac-toulouse.fr' },
    { id: 'tea_1790579805686', firstName: 'Cédric', lastName: 'VIRIOT', subject: 'Mathématiques', establishmentId: 'est_1', email: 'Cedric.Viriot@ac-toulouse.fr' },
    { id: 'tea_1790579940174', firstName: 'Sarah', lastName: 'FILIPE', subject: 'Sciences de la Vie et de la Terre', establishmentId: 'est_1', email: 'Sarah.Filipe@ac-toulouse.fr' },
    { id: 'tea_1790580083526', firstName: 'Carine', lastName: 'CHANTEPERDRIX', subject: 'Physique-Chimie', establishmentId: 'est_1', email: 'Carine.Chanteperdrix@ac-toulouse.fr' },
    { id: 'tea_1790580142677', firstName: 'Aurélie', lastName: 'CAILLÉ', subject: 'Anglais', establishmentId: 'est_1', email: 'Aurelie.Caille@ac-toulouse.fr' },
    { id: 'tea_1790531634337', firstName: 'Marielle', lastName: 'GLISE', subject: 'Anglais', establishmentId: 'est_1', email: 'Marielle.Glise@ac-toulouse.fr' },
    { id: 'tea_1790580231249', firstName: 'Idriss', lastName: 'RIAD', subject: 'Mathématiques', establishmentId: 'est_1', email: 'Idriss.Riad@ac-toulouse.fr' },
    { id: 'tea_dossmann', firstName: 'Johanne', lastName: 'DOSSMANN', subject: 'Physique-Chimie', establishmentId: 'est_1', email: 'Johanne.Dossmann@ac-toulouse.fr' },
    { id: 'tea_dachao', firstName: 'Christian', lastName: 'DA CHAO', subject: 'Technologie', establishmentId: 'est_1', email: 'Christian.Dachao@ac-toulouse.fr' },
    { id: 'tea_morpelli', firstName: 'Stéphane', lastName: 'MORPELLI', subject: 'Arts Plastiques', establishmentId: 'est_1', email: 'Stephane.Morpelli@ac-toulouse.fr' },
    { id: 'tea_andlauer', firstName: 'Nicolas', lastName: 'ANDLAUER', subject: 'Éducation Musicale', establishmentId: 'est_1', email: 'Nicolas.Andlauer@ac-toulouse.fr' },
    { id: 'tea_pons', firstName: 'Céline', lastName: 'PONS', subject: 'Éducation Musicale', establishmentId: 'est_1', email: 'Celine.Pons@ac-toulouse.fr' },
    { id: 'tea_bernardo', firstName: 'Joffrey', lastName: 'BERNARDO', subject: 'Éducation Physique et Sportive', establishmentId: 'est_1', email: 'Joffrey.Bernardo@ac-toulouse.fr' },
    { id: 'tea_goncalves', firstName: 'Cécile', lastName: 'GONCALVES', subject: 'Éducation Physique et Sportive', establishmentId: 'est_1', email: 'Cecile.Goncalves@ac-toulouse.fr' },
    { id: 'tea_verdoux', firstName: 'Karine', lastName: 'VERDOUX', subject: 'Éducation Physique et Sportive', establishmentId: 'est_1', email: 'Karine.Verdoux@ac-toulouse.fr' },
    { id: 'tea_plisson', firstName: 'Sophie', lastName: 'PLISSON', subject: 'Dispositif ULIS', establishmentId: 'est_1', email: 'Sophie.Plisson@ac-toulouse.fr' },
  ];

  const defaultAssignments: Assignment[] = [
    // Sophie Martin (aesh_1) - Lucas Petit (stu_1) & Maxime (stu_3)
    {
      id: 'asg_1',
      studentId: 'stu_1',
      aeshId: 'aesh_1',
      establishmentId: 'est_1',
      teacherId: 'tea_1',
      dayOfWeek: 'lundi',
      weekType: 'Toutes',
      startTime: '08:30',
      endTime: '10:30',
      room: 'Salle 204',
      subject: 'Mathématiques',
      active: true,
      color: '#059669',
      notes: 'Aide à la transcription et manipulation du matériel géométrique',
    },
    {
      id: 'asg_2',
      studentId: 'stu_1',
      aeshId: 'aesh_1',
      establishmentId: 'est_1',
      teacherId: 'tea_2',
      dayOfWeek: 'lundi',
      weekType: 'Toutes',
      startTime: '10:30',
      endTime: '12:30',
      room: 'Salle 102',
      subject: 'Français',
      active: true,
      color: '#059669',
      notes: 'Soutien lecture et structuration du classeur',
    },
    {
      id: 'asg_3',
      studentId: 'stu_3',
      aeshId: 'aesh_1',
      establishmentId: 'est_2',
      teacherId: 'tea_3',
      dayOfWeek: 'mardi',
      weekType: 'Toutes',
      startTime: '08:30',
      endTime: '11:30',
      room: 'Classe CM1',
      subject: 'Activités fondamentales',
      active: true,
      color: '#059669',
    },
    {
      id: 'asg_4',
      studentId: 'stu_1',
      aeshId: 'aesh_1',
      establishmentId: 'est_1',
      teacherId: 'tea_1',
      dayOfWeek: 'jeudi',
      weekType: 'Q1', // Quinzaine 1 (compte pour 1h au lieu de 2h)
      startTime: '13:30',
      endTime: '15:30',
      room: 'Salle 204',
      subject: 'Mathématiques (Atelier Q1)',
      active: true,
      color: '#059669',
    },
    // Thomas Bernard (aesh_2) - Emma Garnier (stu_2)
    {
      id: 'asg_5',
      studentId: 'stu_2',
      aeshId: 'aesh_2',
      establishmentId: 'est_1',
      teacherId: 'tea_2',
      dayOfWeek: 'lundi',
      weekType: 'Toutes',
      startTime: '14:00',
      endTime: '16:00',
      room: 'Salle 102',
      subject: 'Français',
      active: true,
      color: '#2563eb',
      notes: 'Prise de notes sur ordinateur adapté',
    },
    {
      id: 'asg_6',
      studentId: 'stu_2',
      aeshId: 'aesh_2',
      establishmentId: 'est_1',
      teacherId: 'tea_1',
      dayOfWeek: 'mardi',
      weekType: 'Toutes',
      startTime: '10:30',
      endTime: '12:30',
      room: 'Salle 204',
      subject: 'Mathématiques',
      active: true,
      color: '#2563eb',
    },
    {
      id: 'asg_7',
      studentId: 'stu_2',
      aeshId: 'aesh_2',
      establishmentId: 'est_1',
      dayOfWeek: 'jeudi',
      weekType: 'Toutes',
      startTime: '08:30',
      endTime: '11:30',
      room: 'Salle 108',
      subject: 'Sciences & Vie de la Terre',
      active: true,
      color: '#2563eb',
    },
    {
      id: 'asg_8',
      studentId: 'stu_2',
      aeshId: 'aesh_2',
      establishmentId: 'est_1',
      dayOfWeek: 'vendredi',
      weekType: 'Q2', // Quinzaine 2 (compte pour 1.5h au lieu de 3h)
      startTime: '14:00',
      endTime: '17:00',
      room: 'Salle 302',
      subject: 'Histoire-Géo & Anglais (Atelier Q2)',
      active: true,
      color: '#2563eb',
    },
    // Céline Dubois (aesh_3) - Chloé Lambert (stu_4) & Maxime (stu_3)
    {
      id: 'asg_9',
      studentId: 'stu_4',
      aeshId: 'aesh_3',
      establishmentId: 'est_4',
      dayOfWeek: 'lundi',
      startTime: '08:45',
      endTime: '11:45',
      room: 'Salle GS',
      subject: 'Graphisme & Motricité',
      active: true,
      color: '#d97706',
    },
    {
      id: 'asg_10',
      studentId: 'stu_4',
      aeshId: 'aesh_3',
      establishmentId: 'est_4',
      dayOfWeek: 'jeudi',
      startTime: '08:45',
      endTime: '11:45',
      room: 'Salle GS',
      subject: 'Ateliers langage',
      active: true,
      color: '#d97706',
    },
    {
      id: 'asg_11',
      studentId: 'stu_3',
      aeshId: 'aesh_3',
      establishmentId: 'est_2',
      teacherId: 'tea_3',
      dayOfWeek: 'vendredi',
      startTime: '08:30',
      endTime: '11:30',
      room: 'Classe CM1',
      subject: 'Français & Calcul',
      active: true,
      color: '#d97706',
    },
    // Karim Benali (aesh_4) - Yanis Dumont (stu_5)
    {
      id: 'asg_12',
      studentId: 'stu_5',
      aeshId: 'aesh_4',
      establishmentId: 'est_3',
      teacherId: 'tea_4',
      dayOfWeek: 'mardi',
      startTime: '13:30',
      endTime: '16:30',
      room: 'Salle B12',
      subject: 'Histoire-Géographie',
      active: true,
      color: '#7c3aed',
      notes: 'Adaptation contrastes visuels sur tablette',
    },
    {
      id: 'asg_13',
      studentId: 'stu_5',
      aeshId: 'aesh_4',
      establishmentId: 'est_3',
      dayOfWeek: 'mercredi',
      startTime: '08:30',
      endTime: '11:30',
      room: 'Labo Physique',
      subject: 'Physique-Chimie',
      active: true,
      color: '#7c3aed',
    },
    {
      id: 'asg_14',
      studentId: 'stu_5',
      aeshId: 'aesh_4',
      establishmentId: 'est_3',
      dayOfWeek: 'vendredi',
      startTime: '09:30',
      endTime: '12:30',
      room: 'Salle A04',
      subject: 'Français',
      active: true,
      color: '#7c3aed',
    },
    // Nadia CHAFAI (aesh_1791102087529) - Marwa ABDELHAMID (stu_1791110672928, Seconde 2, Lycée Saint-Exupéry) - 12h effectives
    {
      id: 'asg_nadia_marwa_1',
      studentId: 'stu_1791110672928',
      aeshId: 'aesh_1791102087529',
      establishmentId: 'est_3',
      dayOfWeek: 'lundi',
      weekType: 'Toutes',
      startTime: '08:00',
      endTime: '10:00',
      room: 'Salle 104',
      subject: 'Mathématiques',
      notes: 'Soutien aux tracés géométriques, manipulation de la calculatrice graphique et méthodologie de résolution.',
      color: '#0891b2',
      active: true,
    },
    {
      id: 'asg_nadia_marwa_2',
      studentId: 'stu_1791110672928',
      aeshId: 'aesh_1791102087529',
      establishmentId: 'est_3',
      dayOfWeek: 'lundi',
      weekType: 'Toutes',
      startTime: '10:00',
      endTime: '11:00',
      room: 'Salle 208',
      subject: 'Français',
      notes: 'Prise de notes, reformulation des consignes et structuration du classeur de français.',
      color: '#0891b2',
      active: true,
    },
    {
      id: 'asg_nadia_marwa_3',
      studentId: 'stu_1791110672928',
      aeshId: 'aesh_1791102087529',
      establishmentId: 'est_3',
      dayOfWeek: 'mardi',
      weekType: 'Toutes',
      startTime: '09:00',
      endTime: '11:00',
      room: 'Salle 214',
      subject: 'Histoire-Géographie',
      notes: 'Aide à la lecture et à l\'analyse documentaire, repérage spatio-temporel et cartes.',
      color: '#0891b2',
      active: true,
    },
    {
      id: 'asg_nadia_marwa_4',
      studentId: 'stu_1791110672928',
      aeshId: 'aesh_1791102087529',
      establishmentId: 'est_3',
      dayOfWeek: 'mardi',
      weekType: 'Toutes',
      startTime: '14:00',
      endTime: '15:00',
      room: 'Salle TP 02',
      subject: 'Physique-Chimie',
      notes: 'Accompagnement en travaux pratiques : manipulation de la verrerie, consignes de sécurité et relecture des comptes-rendus.',
      color: '#0891b2',
      active: true,
    },
    {
      id: 'asg_nadia_marwa_5',
      studentId: 'stu_1791110672928',
      aeshId: 'aesh_1791102087529',
      establishmentId: 'est_3',
      dayOfWeek: 'jeudi',
      weekType: 'Toutes',
      startTime: '08:00',
      endTime: '10:00',
      room: 'Labo SVT',
      subject: 'Sciences de la Vie et de la Terre',
      notes: 'Aide aux schémas légendés, observations au microscope et structuration de la démarche scientifique.',
      color: '#0891b2',
      active: true,
    },
    {
      id: 'asg_nadia_marwa_6',
      studentId: 'stu_1791110672928',
      aeshId: 'aesh_1791102087529',
      establishmentId: 'est_3',
      dayOfWeek: 'jeudi',
      weekType: 'Toutes',
      startTime: '10:00',
      endTime: '11:00',
      room: 'Salle 208',
      subject: 'Français',
      notes: 'Étude linéaire de textes littéraires, repérage des figures de style et rédaction guidée.',
      color: '#0891b2',
      active: true,
    },
    {
      id: 'asg_nadia_marwa_7',
      studentId: 'stu_1791110672928',
      aeshId: 'aesh_1791102087529',
      establishmentId: 'est_3',
      dayOfWeek: 'vendredi',
      weekType: 'Toutes',
      startTime: '09:00',
      endTime: '11:00',
      room: 'Salle 305',
      subject: 'Anglais LV1',
      notes: 'Compréhension orale, enrichissement lexical et accompagnement à la prise de parole en classe.',
      color: '#0891b2',
      active: true,
    },
    {
      id: 'asg_nadia_marwa_8',
      studentId: 'stu_1791110672928',
      aeshId: 'aesh_1791102087529',
      establishmentId: 'est_3',
      dayOfWeek: 'vendredi',
      weekType: 'Toutes',
      startTime: '14:00',
      endTime: '15:00',
      room: 'Salle 104',
      subject: 'Mathématiques',
      notes: 'Consolidation des acquis de la semaine, exercices d\'application et préparation aux devoirs surveillés.',
      color: '#0891b2',
      active: true,
    },
  ];

  const defaultAbsences: Absence[] = [
    {
      id: 'abs_1',
      personType: 'aesh',
      personId: 'aesh_5',
      personName: 'Audrey Moreau',
      startDate: '2026-09-28',
      endDate: '2026-10-02',
      reason: 'Formation obligatoire d’adaptation à l’emploi (FOH AESH)',
      status: 'justifiee',
      notes: 'Planning de formation transmis au coordonnateur PIAL',
    },
    {
      id: 'abs_2',
      personType: 'student',
      personId: 'stu_2',
      personName: 'Emma Garnier',
      startDate: '2026-09-29',
      endDate: '2026-09-29',
      reason: 'Séance hebdomadaire ergothérapie SESSAD',
      status: 'declaree',
      notes: 'Absence mardi matin de 09h00 à 10h30',
    },
  ];

  const defaultSchoolEvents: SchoolEvent[] = [
    {
      id: 'event_brevet_blanc',
      title: 'Brevet blanc (Épreuves écrites)',
      eventType: 'brevet_blanc',
      establishmentId: 'est_1', // Collège Jean Moulin
      startDate: '2026-10-15',
      endDate: '2026-10-16',
      period: 'all_day',
      targetClassLevels: ['3ème', '3ème A', '3ème B'],
      description: 'Épreuves du Brevet blanc. Journées banalisées pour les classes de 3ème — tous les cours ordinaires sont annulés.',
      active: true,
      createdAt: '2026-09-01T08:00:00.000Z',
      updatedAt: '2026-09-01T08:00:00.000Z',
    },
    {
      id: 'event_pedago',
      title: 'Journée Pédagogique PIAL',
      eventType: 'pedagogique',
      establishmentId: 'all', // Tous les établissements
      startDate: '2026-11-06',
      endDate: '2026-11-06',
      period: 'all_day',
      targetClassLevels: [],
      description: 'Concertation pédagogique et formation. Établissements fermés aux élèves, cours annulés.',
      active: true,
      createdAt: '2026-09-01T08:00:00.000Z',
      updatedAt: '2026-09-01T08:00:00.000Z',
    },
  ];

  try {
    for (const item of defaultEstablishments) {
      await setDoc(doc(db, COLLECTIONS.ESTABLISHMENTS, item.id), item);
    }
    for (const item of defaultAesh) {
      await setDoc(doc(db, COLLECTIONS.AESH_MEMBERS, item.id), item);
    }
    for (const item of defaultStudents) {
      await setDoc(doc(db, COLLECTIONS.STUDENTS, item.id), item);
    }
    for (const item of defaultTeachers) {
      await setDoc(doc(db, COLLECTIONS.TEACHERS, item.id), item);
    }
    for (const item of defaultAssignments) {
      await setDoc(doc(db, COLLECTIONS.ASSIGNMENTS, item.id), item);
    }
    for (const item of defaultAbsences) {
      await setDoc(doc(db, COLLECTIONS.ABSENCES, item.id), item);
    }
    for (const item of defaultSchoolEvents) {
      await setDoc(doc(db, COLLECTIONS.SCHOOL_EVENTS, item.id), item);
    }
  } catch (error) {
    console.error('Error during seedDemoData:', error);
  }
}

export async function checkAndSeedIfEmpty(): Promise<boolean> {
  try {
    const snap = await getDocs(collection(db, COLLECTIONS.ESTABLISHMENTS));
    if (snap.empty) {
      await seedDemoData();
      return true;
    }
    return false;
  } catch (err) {
    console.warn('Unable to check empty state, might be offline or initializing:', err);
    return false;
  }
}
