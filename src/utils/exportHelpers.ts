/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Assignment, Student, Teacher, Establishment, Aesh, DayOfWeek } from '../types';
import { calculateSlotHours } from './hoursCalculator';

/**
 * Downloads raw text/blob as a file in the browser
 */
export function downloadFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/**
 * Exports data to CSV with UTF-8 BOM and French Excel semicolon delimiter
 */
export function exportToCSV(filename: string, headers: string[], rows: (string | number | boolean | null | undefined)[][]) {
  const sanitize = (val: unknown): string => {
    if (val === null || val === undefined) return '';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const headerLine = headers.map(sanitize).join(';');
  const rowLines = rows.map((r) => r.map(sanitize).join(';'));
  const csvContent = '\uFEFF' + [headerLine, ...rowLines].join('\r\n');

  downloadFile(filename.endsWith('.csv') ? filename : `${filename}.csv`, csvContent, 'text/csv;charset=utf-8;');
}

/**
 * Generates an Excel-compatible XML spreadsheet (.xls) with formatted styles
 */
export function exportToExcelXLS(
  filename: string,
  sheetTitle: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
) {
  const escapeXml = (str: unknown): string => {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  };

  const headerCells = headers
    .map(
      (h) =>
        `<th style="background-color:#065f46;color:#ffffff;font-weight:bold;padding:10px 12px;border:1px solid #047857;text-align:left;">${escapeXml(h)}</th>`
    )
    .join('');

  const bodyRows = rows
    .map((row, idx) => {
      const bg = idx % 2 === 0 ? '#ffffff' : '#f0fdf4';
      const cells = row
        .map(
          (c) =>
            `<td style="padding:8px 10px;border:1px solid #cbd5e1;background-color:${bg};vertical-align:middle;">${escapeXml(c)}</td>`
        )
        .join('');
      return `<tr>${cells}</tr>`;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; }
  table { border-collapse: collapse; width: 100%; font-size: 12px; }
  .title-block { font-size: 16px; font-weight: bold; color: #064e3b; margin-bottom: 12px; }
</style>
</head>
<body>
  <div class="title-block">${escapeXml(sheetTitle)}</div>
  <table>
    <thead><tr>${headerCells}</tr></thead>
    <tbody>${bodyRows}</tbody>
  </table>
</body>
</html>`;

  downloadFile(
    filename.endsWith('.xls') ? filename : `${filename}.xls`,
    html,
    'application/vnd.ms-excel;charset=utf-8'
  );
}

/**
 * Opens a standalone printable window with print styling (allows saving as PDF)
 */
export function openPrintableDocument(title: string, htmlBody: string) {
  const fullHtml = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <title>${title}</title>
  <style>
    @page {
      size: A4 landscape;
      margin: 8mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      margin: 0;
      padding: 12px;
      color: #0f172a;
      background: #ffffff;
      font-size: 11px;
    }
    .no-print {
      display: flex;
      gap: 8px;
      padding: 12px;
      margin-bottom: 16px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
    }
    .print-btn {
      background: #047857;
      color: white;
      font-weight: bold;
      border: none;
      padding: 8px 16px;
      border-radius: 8px;
      cursor: pointer;
      font-size: 12px;
    }
    .print-btn:hover { background: #065f46; }
    .close-btn {
      background: #e2e8f0;
      color: #334155;
      font-weight: bold;
      border: none;
      padding: 8px 14px;
      border-radius: 8px;
      cursor: pointer;
      font-size: 12px;
    }
    @media print {
      .no-print { display: none !important; }
      body { padding: 0 !important; }
    }
  </style>
</head>
<body>
  <div class="no-print">
    <button class="print-btn" onclick="window.print()">🖨️ Imprimer ou Enregistrer en PDF</button>
    <button class="close-btn" onclick="window.close()">Fermer la fenêtre</button>
    <span style="align-self:center;font-size:11px;color:#64748b;margin-left:8px;">
      💡 Choisissez "Enregistrer au format PDF" dans les options d'impression pour obtenir le fichier PDF.
    </span>
  </div>
  ${htmlBody}
</body>
</html>`;

  const blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const win = window.open(url, '_blank');
  if (!win) {
    // If popups blocked, download as HTML file directly
    downloadFile(`${title.replace(/[^a-zA-Z0-9_-]/g, '_')}.html`, fullHtml, 'text/html;charset=utf-8');
  }
}

/* =========================================================================
   1. EMPLOIS DU TEMPS DE TOUTES LES CLASSES (POUR GÉNÉRER LES EDT DES AESH)
   ========================================================================= */

export interface ClassScheduleRow {
  classLevel: string;
  establishmentName: string;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  durationHours: number;
  subject: string;
  teacherName: string;
  room: string;
  accompaniedStudentName: string;
  assignedAeshName: string;
  weekType: string;
  notes: string;
}

/**
 * Extracts and compiles all class schedule entries from current assignments & students
 */
export function compileAllClassesSchedule(
  assignments: Assignment[],
  students: Student[],
  teachers: Teacher[],
  establishments: Establishment[],
  aeshList: Aesh[]
): ClassScheduleRow[] {
  const rows: ClassScheduleRow[] = [];

  const dayOrder: Record<DayOfWeek, number> = {
    lundi: 1,
    mardi: 2,
    mercredi: 3,
    jeudi: 4,
    vendredi: 5,
    samedi: 6,
  };

  // Group by student class
  assignments.forEach((asg) => {
    const student = students.find((s) => s.id === asg.studentId);
    const teacher = teachers.find((t) => t.id === asg.teacherId);
    const est = establishments.find((e) => e.id === asg.establishmentId);
    const aesh = aeshList.find((a) => a.id === asg.aeshId);

    const classLevel = student?.classLevel || 'Classe non renseignée';
    const estName = est?.name || 'Établissement';
    const dur = calculateSlotHours(asg.startTime, asg.endTime);
    const teacherName = teacher ? `${teacher.firstName} ${teacher.lastName}` : '';
    const studentName = student ? `${student.firstName} ${student.lastName}` : '';
    const aeshName = aesh ? `${aesh.firstName} ${aesh.lastName}` : 'Non assigné(e)';

    rows.push({
      classLevel,
      establishmentName: estName,
      dayOfWeek: asg.dayOfWeek,
      startTime: asg.startTime,
      endTime: asg.endTime,
      durationHours: dur,
      subject: asg.subject || 'Cours',
      teacherName,
      room: asg.room || '',
      accompaniedStudentName: studentName,
      assignedAeshName: aeshName,
      weekType: asg.weekType || 'Toutes',
      notes: asg.notes || '',
    });
  });

  // Sort by Class name, then by Day, then by start time
  return rows.sort((a, b) => {
    if (a.classLevel !== b.classLevel) return a.classLevel.localeCompare(b.classLevel);
    const dOrder = (dayOrder[a.dayOfWeek] || 99) - (dayOrder[b.dayOfWeek] || 99);
    if (dOrder !== 0) return dOrder;
    return a.startTime.localeCompare(b.startTime);
  });
}

/**
 * Downloads Excel (.xls) or CSV of all class timetables
 */
export function downloadAllClassesScheduleExcel(
  assignments: Assignment[],
  students: Student[],
  teachers: Teacher[],
  establishments: Establishment[],
  aeshList: Aesh[],
  format: 'xls' | 'csv' = 'xls'
) {
  const rows = compileAllClassesSchedule(assignments, students, teachers, establishments, aeshList);

  const headers = [
    'Classe / Niveau',
    'Établissement',
    'Jour',
    'Heure Début',
    'Heure Fin',
    'Durée (h)',
    'Matière / Discipline',
    'Professeur',
    'Salle',
    'Élève Accompagné',
    'AESH Assigné(e)',
    'Périodicité Semaine',
    'Remarques',
  ];

  const dataRows = rows.map((r) => [
    r.classLevel,
    r.establishmentName,
    r.dayOfWeek.toUpperCase(),
    r.startTime,
    r.endTime,
    r.durationHours,
    r.subject,
    r.teacherName,
    r.room,
    r.accompaniedStudentName,
    r.assignedAeshName,
    r.weekType,
    r.notes,
  ]);

  const dateStr = new Date().toISOString().split('T')[0];
  const filename = `Emplois_du_temps_Toutes_Classes_${dateStr}`;

  if (format === 'csv') {
    exportToCSV(filename, headers, dataRows);
  } else {
    exportToExcelXLS(
      filename,
      `Emplois du Temps de Toutes les Classes — Synthèse PIAL (${rows.length} cours répertoriés)`,
      headers,
      dataRows
    );
  }
}

/**
 * Downloads a ready-to-fill Excel / CSV template for importing/setting up class timetables
 */
export function downloadClassScheduleTemplate(format: 'xls' | 'csv' = 'xls') {
  const headers = [
    'Classe (ex: 6ème A, 3ème B, CM2...)',
    'Établissement (ex: Collège Jean Moulin)',
    'Jour (lundi, mardi, mercredi, jeudi, vendredi)',
    'Heure Début (ex: 08:30)',
    'Heure Fin (ex: 10:30)',
    'Matière (ex: Mathématiques, Français, Histoire...)',
    'Professeur (Nom Prénom)',
    'Salle (ex: Salle 104, Labo SVT)',
    'Semaine (Toutes, Semaine A, Semaine B)',
    'Élève concerné avec besoin AESH (Optionnel)',
    'Remarques pédagogiques',
  ];

  const sampleRows = [
    ['6ème A', 'Collège Jean Moulin', 'lundi', '08:30', '10:30', 'Français', 'Mme DUPONT Valérie', 'S.102', 'Toutes', 'Lucas MOREAU', 'Aide à la prise de notes'],
    ['6ème A', 'Collège Jean Moulin', 'lundi', '10:30', '12:30', 'Mathématiques', 'M. MARTIN Pierre', 'S.204', 'Toutes', 'Lucas MOREAU', 'Reformulation consignes'],
    ['6ème A', 'Collège Jean Moulin', 'mardi', '14:00', '16:00', 'Histoire-Géo', 'M. LECLERC François', 'S.108', 'Toutes', 'Lucas MOREAU', 'Support visuel'],
    ['3ème B', 'Collège Jean Moulin', 'mardi', '08:00', '10:00', 'SVT', 'Mme BERNARD Chantal', 'Labo 1', 'Semaine A', 'Emma PETIT', 'Manipulation matériel'],
    ['3ème B', 'Collège Jean Moulin', 'jeudi', '10:00', '12:00', 'Anglais', 'Mme SMITH Sarah', 'S.105', 'Toutes', 'Emma PETIT', 'Concentration'],
    ['CM2', 'École Élémentaire Victor Hugo', 'jeudi', '08:30', '11:30', 'Français & Lecture', 'M. ROUSSEL Marc', 'Classe 4', 'Toutes', 'Thomas BLANC', 'Guidance écriture'],
  ];

  const filename = `Modele_Import_Emplois_du_Temps_Classes`;
  if (format === 'csv') {
    exportToCSV(filename, headers, sampleRows);
  } else {
    exportToExcelXLS(
      filename,
      'Modèle d’Emploi du Temps des Classes pour Génération des EDT AESH',
      headers,
      sampleRows
    );
  }
}

/**
 * Opens printable PDF document of all classes schedule
 */
export function openAllClassesSchedulePDF(
  assignments: Assignment[],
  students: Student[],
  teachers: Teacher[],
  establishments: Establishment[],
  aeshList: Aesh[],
  pialName: string = 'PIAL Coordinateur'
) {
  const compiled = compileAllClassesSchedule(assignments, students, teachers, establishments, aeshList);

  // Group by class
  const classGroups: Record<string, ClassScheduleRow[]> = {};
  compiled.forEach((row) => {
    if (!classGroups[row.classLevel]) {
      classGroups[row.classLevel] = [];
    }
    classGroups[row.classLevel].push(row);
  });

  const classNames = Object.keys(classGroups).sort();
  const dateStr = new Date().toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const days: DayOfWeek[] = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi'];

  let htmlBody = `
    <header style="border-bottom: 2px solid #065f46; padding-bottom: 8px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: flex-end;">
      <div>
        <div style="font-size: 10px; font-weight: bold; color: #047857; text-transform: uppercase; letter-spacing: 0.5px;">RÉPUBLIQUE FRANÇAISE • MINISTÈRE DE L'ÉDUCATION NATIONALE</div>
        <h1 style="font-size: 18px; margin: 2px 0 0 0; color: #064e3b; font-weight: 800;">Recueil des Emplois du Temps de Toutes les Classes</h1>
        <div style="font-size: 11px; color: #475569;">Génération des plannings d'accompagnement AESH • ${pialName}</div>
      </div>
      <div style="text-align: right; font-size: 10px; color: #64748b;">
        <div>Édité le ${dateStr}</div>
        <div style="font-weight: bold; color: #0f172a;">${classNames.length} classe(s) • ${compiled.length} cours répertoriés</div>
      </div>
    </header>
  `;

  classNames.forEach((className, idx) => {
    const classRows = classGroups[className];
    const estName = classRows[0]?.establishmentName || '';

    htmlBody += `
      <div style="page-break-inside: avoid; margin-bottom: 24px; border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden;">
        <div style="background-color: #f1f5f9; padding: 8px 12px; border-bottom: 1px solid #cbd5e1; display: flex; justify-content: space-between; align-items: center;">
          <span style="font-size: 13px; font-weight: 800; color: #0f172a;">Classe : ${className}</span>
          <span style="font-size: 11px; color: #475569; font-weight: 600;">${estName} (${classRows.length} créneaux)</span>
        </div>
        <table style="width: 100%; border-collapse: collapse; font-size: 10.5px;">
          <thead>
            <tr style="background-color: #065f46; color: white;">
              <th style="padding: 6px; border: 1px solid #047857; text-align: left; width: 10%;">Jour</th>
              <th style="padding: 6px; border: 1px solid #047857; text-align: center; width: 12%;">Horaires</th>
              <th style="padding: 6px; border: 1px solid #047857; text-align: left; width: 22%;">Matière / Cours</th>
              <th style="padding: 6px; border: 1px solid #047857; text-align: left; width: 18%;">Professeur</th>
              <th style="padding: 6px; border: 1px solid #047857; text-align: center; width: 8%;">Salle</th>
              <th style="padding: 6px; border: 1px solid #047857; text-align: left; width: 15%;">Élève accompagné</th>
              <th style="padding: 6px; border: 1px solid #047857; text-align: left; width: 15%;">AESH assigné(e)</th>
            </tr>
          </thead>
          <tbody>
    `;

    classRows.forEach((r, rowIdx) => {
      const bg = rowIdx % 2 === 0 ? '#ffffff' : '#f8fafc';
      htmlBody += `
        <tr style="background-color: ${bg};">
          <td style="padding: 5px 6px; border: 1px solid #e2e8f0; font-weight: bold; text-transform: capitalize;">${r.dayOfWeek}</td>
          <td style="padding: 5px 6px; border: 1px solid #e2e8f0; text-align: center; font-family: monospace;">${r.startTime} - ${r.endTime}</td>
          <td style="padding: 5px 6px; border: 1px solid #e2e8f0; font-weight: bold; color: #1e3a8a;">${r.subject}</td>
          <td style="padding: 5px 6px; border: 1px solid #e2e8f0;">${r.teacherName || '<span style="color:#94a3b8;">Non spécifié</span>'}</td>
          <td style="padding: 5px 6px; border: 1px solid #e2e8f0; text-align: center;">${r.room || '-'}</td>
          <td style="padding: 5px 6px; border: 1px solid #e2e8f0; font-weight: 600; color: #047857;">${r.accompaniedStudentName || '-'}</td>
          <td style="padding: 5px 6px; border: 1px solid #e2e8f0; font-weight: 600;">${r.assignedAeshName || '<span style="color:#e11d48;">Non pourvu</span>'}</td>
        </tr>
      `;
    });

    htmlBody += `
          </tbody>
        </table>
      </div>
    `;
  });

  openPrintableDocument('Recueil_Emplois_du_Temps_Toutes_Classes', htmlBody);
}

/* =========================================================================
   2. TÉLÉCHARGEMENT ÉLÈVES & MODÈLE NOUVEAUX ÉLÈVES
   ========================================================================= */

/**
 * Downloads current students list as Excel (.xls) or CSV
 */
export function downloadStudentsListExcel(
  students: Student[],
  establishments: Establishment[],
  assignments: Assignment[],
  aeshList: Aesh[],
  format: 'xls' | 'csv' = 'xls'
) {
  const headers = [
    'Nom',
    'Prénom',
    'Date de Naissance',
    'Classe / Niveau',
    'Établissement',
    'Heures Notifiées MDPH (h)',
    'Heures Accompagnées Planifiées (h)',
    'Écart / Reste à couvrir (h)',
    'AESH Référent(e)(s)',
    'Besoins Particuliers / Notations',
    'Statut',
  ];

  const dataRows = students.map((st) => {
    const est = establishments.find((e) => e.id === st.establishmentId);
    const stAssignments = assignments.filter((a) => a.studentId === st.id && a.active);
    const plannedHours = stAssignments.reduce(
      (sum, a) => sum + calculateSlotHours(a.startTime, a.endTime),
      0
    );
    const diff = plannedHours - st.mdphHours;

    const assignedAeshNames = Array.from(
      new Set(
        stAssignments
          .map((a) => {
            const aesh = aeshList.find((x) => x.id === a.aeshId);
            return aesh ? `${aesh.firstName} ${aesh.lastName}` : null;
          })
          .filter(Boolean)
      )
    ).join(', ');

    return [
      st.lastName.toUpperCase(),
      st.firstName,
      st.birthDate || '',
      st.classLevel,
      est?.name || 'Établissement non assigné',
      st.mdphHours,
      plannedHours,
      diff === 0 ? 'Conforme' : diff > 0 ? `+${diff}h (Dépassement)` : `${diff}h (Manquantes)`,
      assignedAeshNames || 'Aucun AESH assigné',
      st.specialNeeds || '',
      st.active ? 'Actif' : 'Inactif',
    ];
  });

  const dateStr = new Date().toISOString().split('T')[0];
  const filename = `Liste_Eleves_Besoins_AESH_${dateStr}`;

  if (format === 'csv') {
    exportToCSV(filename, headers, dataRows);
  } else {
    exportToExcelXLS(
      filename,
      `Répertoire des Élèves & Besoins d'Accompagnement AESH (${students.length} élèves)`,
      headers,
      dataRows
    );
  }
}

/**
 * Downloads a ready-to-fill template for enrolling new students
 */
export function downloadNewStudentsTemplate(format: 'xls' | 'csv' = 'xls') {
  const headers = [
    'Nom (Obligatoire)',
    'Prénom (Obligatoire)',
    'Date de Naissance (ex: 15/04/2012)',
    'Classe / Niveau (ex: 6ème A, 3ème B, CM2...)',
    'Établissement (Nom exact de l’école/collège)',
    'Heures Notifiées MDPH (ex: 12, 18, 20)',
    'Besoins Particuliers (ex: TDAH, TSA, motricité, dyslexie...)',
    'Notes / Informations de rentrée',
  ];

  const sampleRows = [
    ['DUBOIS', 'Camille', '14/06/2013', '6ème A', 'Collège Jean Moulin', 12, 'Dyslexie sévère, aide à la prise de notes et reformulation', 'Notification MDPH du 12/03/2024'],
    ['BENALI', 'Sofiane', '22/09/2012', '5ème B', 'Collège Jean Moulin', 18, 'Trouble du spectre autistique (TSA), canalisation de l’attention', 'Accompagnement renforcé'],
    ['LEFEBVRE', 'Sarah', '05/01/2015', 'CM2', 'École Élémentaire Victor Hugo', 15, 'Troubles moteurs, aide aux gestes de la vie quotidienne', 'Projet PAI en cours'],
    ['GARCIA', 'Matéo', '18/11/2010', '3ème C', 'Collège Jean Moulin', 9, 'TDAH, besoin de cadrage et retour au calme', 'Préparation brevet des collèges'],
  ];

  const filename = `Modele_Nouveaux_Eleves_AESH`;
  if (format === 'csv') {
    exportToCSV(filename, headers, sampleRows);
  } else {
    exportToExcelXLS(
      filename,
      'Modèle d’Import / Fiche Nouveaux Élèves pour Attribution AESH',
      headers,
      sampleRows
    );
  }
}

/* =========================================================================
   3. TÉLÉCHARGEMENT PROFESSEURS & MODÈLE NOUVEAUX PROFESSEURS
   ========================================================================= */

/**
 * Downloads current teachers list as Excel (.xls) or CSV
 */
export function downloadTeachersListExcel(
  teachers: Teacher[],
  establishments: Establishment[],
  assignments: Assignment[],
  format: 'xls' | 'csv' = 'xls'
) {
  const headers = [
    'Nom',
    'Prénom',
    'Email Académique',
    'Téléphone',
    'Établissement Principal',
    'Matière / Discipline',
    'Classes Prises en Charge',
    'Nombre de Créneaux AESH en Classe',
    'Statut',
  ];

  const dataRows = teachers.map((t) => {
    const est = establishments.find((e) => e.id === t.establishmentId);
    const tAssignments = assignments.filter((a) => a.teacherId === t.id && a.active);

    return [
      t.lastName.toUpperCase(),
      t.firstName,
      t.email || '',
      t.phone || '',
      est?.name || 'Non spécifié',
      t.subject || 'Enseignement général',
      t.classes ? t.classes.join(', ') : '',
      tAssignments.length,
      t.active ? 'Actif' : 'Inactif',
    ];
  });

  const dateStr = new Date().toISOString().split('T')[0];
  const filename = `Liste_Professeurs_PIAL_${dateStr}`;

  if (format === 'csv') {
    exportToCSV(filename, headers, dataRows);
  } else {
    exportToExcelXLS(
      filename,
      `Répertoire des Professeurs & Enseignants du PIAL (${teachers.length} professeurs)`,
      headers,
      dataRows
    );
  }
}

/**
 * Downloads a ready-to-fill template for enrolling new teachers
 */
export function downloadNewTeachersTemplate(format: 'xls' | 'csv' = 'xls') {
  const headers = [
    'Nom (Obligatoire)',
    'Prénom (Obligatoire)',
    'Email Académique (ex: prenom.nom@ac-paris.fr)',
    'Téléphone (Optionnel)',
    'Établissement (Nom exact de l’établissement)',
    'Matière / Discipline (ex: Mathématiques, Français, Histoire...)',
    'Classes (ex: 6ème A, 6ème B, 3ème...)',
    'Notes / Informations',
  ];

  const sampleRows = [
    ['BERNARD', 'Chantal', 'chantal.bernard@ac-paris.fr', '06 12 34 56 78', 'Collège Jean Moulin', 'SVT', '6ème A, 5ème B, 3ème C', 'Professeur principal 6ème A'],
    ['MARTIN', 'Pierre', 'pierre.martin@ac-paris.fr', '06 98 76 54 32', 'Collège Jean Moulin', 'Mathématiques', '6ème A, 4ème D', 'Coordonnateur mathématiques'],
    ['DUPONT', 'Valérie', 'valerie.dupont@ac-paris.fr', '', 'Collège Jean Moulin', 'Français', '6ème A, 3ème B', ''],
    ['ROUSSEL', 'Marc', 'marc.roussel@ac-paris.fr', '', 'École Élémentaire Victor Hugo', 'Professeur des écoles', 'CM2', 'Directeur d’école'],
  ];

  const filename = `Modele_Nouveaux_Professeurs_PIAL`;
  if (format === 'csv') {
    exportToCSV(filename, headers, sampleRows);
  } else {
    exportToExcelXLS(
      filename,
      'Modèle d’Import / Fiche Nouveaux Professeurs pour Suivi AESH',
      headers,
      sampleRows
    );
  }
}

/* =========================================================================
   4. MODÈLE NOUVEAUX AESH
   ========================================================================= */

/**
 * Downloads a ready-to-fill template for importing/enrolling new AESH members
 */
export function downloadNewAeshTemplate(format: 'xls' | 'csv' = 'xls') {
  const headers = [
    'Nom (Obligatoire)',
    'Prénom (Obligatoire)',
    'Heures de Contrat (ex: 24, 30, 20)',
    'Email Académique (ex: prenom.nom@ac-paris.fr)',
    'Téléphone (ex: 06 12 34 56 78)',
    'Établissement (Nom exact de rattachement)',
    'Statut (actif ou conge)',
  ];

  const sampleRows = [
    ['DUBOIS', 'Camille', 24, 'camille.dubois@ac-paris.fr', '06 11 22 33 44', 'Collège Jean Moulin', 'actif'],
    ['MOREL', 'Alexandre', 30, 'alexandre.morel@ac-paris.fr', '06 55 66 77 88', 'École Élémentaire Victor Hugo', 'actif'],
    ['LECLERC', 'Sonia', 20, 'sonia.leclerc@ac-paris.fr', '07 88 99 00 11', 'Collège Jean Moulin', 'actif'],
  ];

  const filename = `Modele_Nouveaux_AESH_PIAL`;
  if (format === 'csv') {
    exportToCSV(filename, headers, sampleRows);
  } else {
    exportToExcelXLS(
      filename,
      'Modèle d’Import / Fiche Nouvelles AESH pour Gestion PIAL',
      headers,
      sampleRows
    );
  }
}

