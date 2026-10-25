const { initializeApp } = require("firebase/app");
const { getFirestore, collection, getDocs, doc, setDoc } = require("firebase/firestore");
const config = require("../firebase-applet-config.json");

const app = initializeApp(config);
const db = getFirestore(app, config.firestoreDatabaseId);

const ESTABLISHMENT_ID = "est_1790497118549"; // Collège Henri Guillaumet de Blagnac

const aeshDataset = [
  { firstName: "Omar", lastName: "CHAFAI", email: "Omar.Chafai@ac-toulouse.fr", color: "#0891b2", phone: "", hours: 24 },
  { firstName: "Mirta", lastName: "AMARILLA", email: "Mirta.Amarilla@ac-toulouse.fr", color: "#059669", phone: "", hours: 24 },
  { firstName: "Malika", lastName: "BENBRAHIM", email: "Malika.Benbrahim@ac-toulouse.fr", color: "#2563eb", phone: "", hours: 24 },
  { firstName: "Pauline", lastName: "BATTAGLIA", email: "Pauline.Battaglia@ac-toulouse.fr", color: "#7c3aed", phone: "", hours: 24 },
  { firstName: "Cécile", lastName: "CHATELET", email: "Cecile.Chatelet@ac-toulouse.fr", color: "#db2777", phone: "", hours: 24 },
  { firstName: "Mina", lastName: "CHRISTIAN", email: "Mina.Christian@ac-toulouse.fr", color: "#d97706", phone: "", hours: 24 },
  { firstName: "Géraldine", lastName: "DEVAUX", email: "Geraldine.Devaux@ac-toulouse.fr", color: "#ea580c", phone: "", hours: 24 },
  { firstName: "Magali", lastName: "DE VIVO", email: "Magali.Devivo@ac-toulouse.fr", color: "#4f46e5", phone: "", hours: 24 },
  { firstName: "Marina", lastName: "FORITE", email: "Marina.Forite@ac-toulouse.fr", color: "#16a34a", phone: "", hours: 24 },
  { firstName: "Alexandra", lastName: "GAYRAUD", email: "Alexandra.Gayraud@ac-toulouse.fr", color: "#9333ea", phone: "", hours: 24 },
  { firstName: "Fedoua", lastName: "LAMTAHRI", email: "Fedoua.Lamthari@ac-toulouse.fr", color: "#0284c7", phone: "", hours: 24 },
  { firstName: "Annabelle", lastName: "SWEIKER", email: "Annabelle.Sweiker@ac-toulouse.fr", color: "#e11d48", phone: "", hours: 24 },
  { firstName: "Mme", lastName: "HATCHI", email: "Hatchi@ac-toulouse.fr", color: "#ca8a04", phone: "", hours: 24 },
  { firstName: "Mme", lastName: "KHIATI", email: "Khiati@ac-toulouse.fr", color: "#0d9488", phone: "", hours: 24 },
];

const studentsDataset = [
  // 301
  {
    classLevel: "3°1",
    lastName: "BAKALI MOUSSAID",
    firstName: "Mahel",
    notificationDeadline: "31/08/2026 (en cours de renouvellement)",
    notificationType: "ULIS / AESH-I",
    primaryAeshName: "Mme Battaglia / Mme Chatelet / Mme Gayraud",
    otherAeshName: "",
    remarks: "",
    active: true,
  },
  {
    classLevel: "3°1",
    lastName: "BERKANE",
    firstName: "Hakim",
    notificationDeadline: "31/08/2027",
    notificationType: "ULIS / AESH-M",
    primaryAeshName: "Mme Battaglia / Mme Chatelet / Mme Gayraud",
    otherAeshName: "",
    remarks: "",
    active: true,
  },
  {
    classLevel: "3°1",
    lastName: "SAMAZAN",
    firstName: "Sophie",
    notificationDeadline: "31/07/2027",
    notificationType: "AESH-M Ordinateur",
    primaryAeshName: "Mme Battaglia / Mme Chatelet / Mme Gayraud",
    otherAeshName: "",
    remarks: "",
    active: true,
  },

  // 302
  {
    classLevel: "3°2",
    lastName: "CESSES",
    firstName: "Thomas",
    notificationDeadline: "31/12/2026 (AESH-I) / 31/08/31 (ITEP)",
    notificationType: "AESH-I + Ordinateur",
    primaryAeshName: "Mme Battaglia / Mme Gayraud",
    otherAeshName: "",
    remarks: "",
    active: true,
  },
  {
    classLevel: "3°2",
    lastName: "ROUDANI",
    firstName: "Youssef",
    notificationDeadline: "31/08/2027",
    notificationType: "ULIS / AESH-M",
    primaryAeshName: "Mme Battaglia / Mme Gayraud",
    otherAeshName: "",
    remarks: "",
    active: true,
  },

  // 303
  {
    classLevel: "3°3",
    lastName: "FOIMAPAFISI",
    firstName: "Lolé",
    notificationDeadline: "31/08/2025 ESS Effectuée",
    notificationType: "AESH-M",
    primaryAeshName: "Mme Chatelet",
    otherAeshName: "",
    remarks: "En cours de renouvellement",
    active: true,
  },
  {
    classLevel: "3°3",
    lastName: "GAUDIN DE VILLAINE",
    firstName: "Léon",
    notificationDeadline: "31/08/2027",
    notificationType: "AESH-I",
    primaryAeshName: "Mme Chatelet",
    otherAeshName: "",
    remarks: "",
    active: true,
  },
  {
    classLevel: "3°3",
    lastName: "TAZIM",
    firstName: "Tofa",
    notificationDeadline: "31/08/2029 (AESH-M) / 28/02/2031 (IES)",
    notificationType: "AESH-M",
    primaryAeshName: "Mme Chatelet",
    otherAeshName: "",
    remarks: "",
    active: true,
  },

  // 304
  {
    classLevel: "3°4",
    lastName: "CATHELINEAU",
    firstName: "Sefina",
    notificationDeadline: "31/03/2028",
    notificationType: "AESH-M",
    primaryAeshName: "Mme Lamthari",
    otherAeshName: "",
    remarks: "",
    active: true,
  },
  {
    classLevel: "3°4",
    lastName: "CHARTON",
    firstName: "William",
    notificationDeadline: "31/08/2027",
    notificationType: "AESH-M",
    primaryAeshName: "Mme Lamthari",
    otherAeshName: "",
    remarks: "",
    active: true,
  },
  {
    classLevel: "3°4",
    lastName: "TINEL",
    firstName: "Enzo",
    notificationDeadline: "31/08/2028",
    notificationType: "AESH-M",
    primaryAeshName: "Mme Lamthari",
    otherAeshName: "",
    remarks: "Arrive au 30/03 après exclusion définitive de Cadours",
    active: true,
  },

  // 305
  {
    classLevel: "3°5",
    lastName: "CHEKLAM",
    firstName: "Mohamed",
    notificationDeadline: "Non notifié - dossier incomplet",
    notificationType: "Non notifié",
    primaryAeshName: "",
    otherAeshName: "",
    remarks: "Dossier incomplet",
    active: true,
  },
  {
    classLevel: "3°5",
    lastName: "WOJTOWICZ",
    firstName: "Mattéo",
    notificationDeadline: "31/08/2026",
    notificationType: "AESH-I",
    primaryAeshName: "Mme Sweiker",
    otherAeshName: "",
    remarks: "",
    active: true,
  },

  // 306
  {
    classLevel: "3°6",
    lastName: "MARIVIER",
    firstName: "Eve",
    notificationDeadline: "31/07/2025",
    notificationType: "Matériel Informatique",
    primaryAeshName: "",
    otherAeshName: "",
    remarks: "Pas d'AESH - Matériel uniquement",
    active: true,
  },

  // 401
  {
    classLevel: "4°1",
    lastName: "ALTASSERRE",
    firstName: "Alexandre",
    notificationDeadline: "31/08/2028",
    notificationType: "AESH-M",
    primaryAeshName: "Mme Forite",
    otherAeshName: "Mme Hatchi",
    remarks: "",
    active: true,
  },
  {
    classLevel: "4°1",
    lastName: "TOUHAMI",
    firstName: "Yanis",
    notificationDeadline: "31/07/2026 (Point en fin d'année)",
    notificationType: "AESH-M",
    primaryAeshName: "",
    otherAeshName: "",
    remarks: "Pas d'accompagnement (Point en fin d'année)",
    active: false,
  },

  // 402
  {
    classLevel: "4°2",
    lastName: "ALARY",
    firstName: "Timéo",
    notificationDeadline: "30/11/2025 (en cours de renouvellement)",
    notificationType: "AESH-M",
    primaryAeshName: "Mme Forite",
    otherAeshName: "",
    remarks: "En cours de renouvellement",
    active: true,
  },
  {
    classLevel: "4°2",
    lastName: "FERAL",
    firstName: "Nahil",
    notificationDeadline: "31/08/2028",
    notificationType: "ULIS / AESH-M",
    primaryAeshName: "Mme Christian",
    otherAeshName: "",
    remarks: "",
    active: true,
  },
  {
    classLevel: "4°2",
    lastName: "IBRAHIM MOHAMOUD",
    firstName: "Chouaib",
    notificationDeadline: "31/08/2028",
    notificationType: "ULIS + IME + AESH-M",
    primaryAeshName: "Mme Forite",
    otherAeshName: "",
    remarks: "ULIS + IME + AESH",
    active: true,
  },
  {
    classLevel: "4°2",
    lastName: "MOCKTHAR",
    firstName: "Iness",
    notificationDeadline: "30/04/2028",
    notificationType: "ULIS / AESH-M",
    primaryAeshName: "Mme Christian",
    otherAeshName: "",
    remarks: "",
    active: true,
  },

  // 403
  {
    classLevel: "4°3",
    lastName: "ADLI",
    firstName: "Wassila",
    notificationDeadline: "30/06/2026 (en cours de renouvellement)",
    notificationType: "AESH-M",
    primaryAeshName: "M. Chafai",
    otherAeshName: "",
    remarks: "En cours de renouvellement",
    active: true,
  },
  {
    classLevel: "4°3",
    lastName: "FERAL",
    firstName: "Noham",
    notificationDeadline: "30/06/2029",
    notificationType: "AESH-M",
    primaryAeshName: "M. Chafai",
    otherAeshName: "",
    remarks: "",
    active: true,
  },

  // 404
  {
    classLevel: "4°4",
    lastName: "BELLOCQ BEAUCLAIR",
    firstName: "Axel",
    notificationDeadline: "31/01/2026 (en cours de renouvellement)",
    notificationType: "AESH-M",
    primaryAeshName: "Mme Battaglia / Mme Amarilla / Mme De Vivo",
    otherAeshName: "",
    remarks: "En cours de renouvellement",
    active: true,
  },
  {
    classLevel: "4°4",
    lastName: "COTTIN",
    firstName: "Gaspard",
    notificationDeadline: "31/10/2025 (en renouvellement)",
    notificationType: "AESH-M",
    primaryAeshName: "Mme Battaglia / Mme Amarilla / Mme De Vivo",
    otherAeshName: "Mme Hatchi",
    remarks: "En renouvellement",
    active: true,
  },
  {
    classLevel: "4°4",
    lastName: "DOU",
    firstName: "William",
    notificationDeadline: "31/07/2027",
    notificationType: "AESH-I",
    primaryAeshName: "Mme Battaglia / Mme Amarilla / Mme De Vivo",
    otherAeshName: "",
    remarks: "",
    active: true,
  },
  {
    classLevel: "4°4",
    lastName: "KIVIG",
    firstName: "Lorenza",
    notificationDeadline: "31/08/2028",
    notificationType: "ULIS (Pas d'AESH)",
    primaryAeshName: "Mme Battaglia / Mme Amarilla / Mme De Vivo",
    otherAeshName: "",
    remarks: "ULIS Pas d'AESH",
    active: true,
  },
  {
    classLevel: "4°4",
    lastName: "SALANGO",
    firstName: "Chadrack",
    notificationDeadline: "En cours",
    notificationType: "ULIS + ITEP + AESH",
    primaryAeshName: "Mme Battaglia / Mme Amarilla / Mme De Vivo",
    otherAeshName: "",
    remarks: "ULIS + ITEP + AESH",
    active: true,
  },

  // 405
  {
    classLevel: "4°5",
    lastName: "RAINA",
    firstName: "Vedant",
    notificationDeadline: "31/10/2026 (en cours de renouvellement)",
    notificationType: "AESH-M",
    primaryAeshName: "Mme Devaux",
    otherAeshName: "",
    remarks: "En cours de renouvellement",
    active: true,
  },
  {
    classLevel: "4°5",
    lastName: "RICHARD",
    firstName: "Laila",
    notificationDeadline: "31/08/2028",
    notificationType: "ULIS / AESH-I",
    primaryAeshName: "Mme Devaux",
    otherAeshName: "",
    remarks: "",
    active: true,
  },
  {
    classLevel: "4°5",
    lastName: "ZEROUAL",
    firstName: "Rayan",
    notificationDeadline: "31/08/2028",
    notificationType: "ULIS / AESH-M",
    primaryAeshName: "Mme Benbrahim",
    otherAeshName: "Mme Khiati",
    remarks: "",
    active: true,
  },

  // 501
  {
    classLevel: "5°1",
    lastName: "RITMI-CARROT",
    firstName: "Léana",
    notificationDeadline: "Non notifié - dossier incomplet",
    notificationType: "Non notifié",
    primaryAeshName: "",
    otherAeshName: "",
    remarks: "Dossier incomplet",
    active: true,
  },

  // 502
  {
    classLevel: "5°2",
    lastName: "OUESLATI",
    firstName: "Adam",
    notificationDeadline: "31/03/2026",
    notificationType: "AESH-M",
    primaryAeshName: "Mme Gayraud",
    otherAeshName: "Mme Battaglia",
    remarks: "",
    active: true,
  },
  {
    classLevel: "5°2",
    lastName: "POURQUIER",
    firstName: "Simon",
    notificationDeadline: "30/06/2026 (en cours de renouvellement)",
    notificationType: "AESH-M",
    primaryAeshName: "Mme Gayraud",
    otherAeshName: "Mme Battaglia",
    remarks: "En cours de renouvellement",
    active: true,
  },
  {
    classLevel: "5°2",
    lastName: "TOUAOULA",
    firstName: "Ayoub",
    notificationDeadline: "30/06/2027",
    notificationType: "AESH-M",
    primaryAeshName: "Mme Gayraud",
    otherAeshName: "Mme Battaglia",
    remarks: "",
    active: true,
  },

  // 503
  {
    classLevel: "5°3",
    lastName: "GEBLE",
    firstName: "Graham",
    notificationDeadline: "31/08/2029",
    notificationType: "Ordinateur + logiciels spécifiques",
    primaryAeshName: "",
    otherAeshName: "",
    remarks: "Pas d'accompagnement - Ordinateur & logiciels spécifiques",
    active: false,
  },

  // 505
  {
    classLevel: "5°5",
    lastName: "DEVAUX",
    firstName: "Corentin",
    notificationDeadline: "31/10/2025 (en renouvellement)",
    notificationType: "AESH-M",
    primaryAeshName: "Mme Lamthari",
    otherAeshName: "Mme Khiati",
    remarks: "En renouvellement",
    active: true,
  },
  {
    classLevel: "5°5",
    lastName: "LOMBARD",
    firstName: "Isaï",
    notificationDeadline: "31/07/2026",
    notificationType: "ULIS + AESH-M + SESSAD polyvalent + SESSAD TSA",
    primaryAeshName: "Mme Lamthari",
    otherAeshName: "Mme Khiati",
    remarks: "SESSAD polyvalent + TSA",
    active: true,
  },

  // 601
  {
    classLevel: "6°1",
    lastName: "DARNIS",
    firstName: "Mahé",
    notificationDeadline: "31/08/2026",
    notificationType: "AESH-M",
    primaryAeshName: "Mme Khiati",
    otherAeshName: "Mme De Vivo",
    remarks: "",
    active: true,
  },
  {
    classLevel: "6°1",
    lastName: "DESBROSSES",
    firstName: "Bastien",
    notificationDeadline: "",
    notificationType: "Tablette",
    primaryAeshName: "",
    otherAeshName: "",
    remarks: "Tablette",
    active: true,
  },
  {
    classLevel: "6°1",
    lastName: "KHUNKAROV",
    firstName: "Aysha",
    notificationDeadline: "31/08/2028",
    notificationType: "ULIS / AESH-M",
    primaryAeshName: "Mme Khiati",
    otherAeshName: "Mme De Vivo",
    remarks: "",
    active: true,
  },
  {
    classLevel: "6°1",
    lastName: "MICHELAT",
    firstName: "Manon",
    notificationDeadline: "31/08/2027",
    notificationType: "AESH-M",
    primaryAeshName: "Mme Khiati",
    otherAeshName: "Mme De Vivo",
    remarks: "",
    active: true,
  },

  // 602
  {
    classLevel: "6°2",
    lastName: "DITNAN BIRY",
    firstName: "Floryan",
    notificationDeadline: "GEVASCO 1ère demande réalisé",
    notificationType: "En attente notification",
    primaryAeshName: "Mme Hatchi",
    otherAeshName: "",
    remarks: "GEVASCO 1ère demande réalisé",
    active: true,
  },
  {
    classLevel: "6°2",
    lastName: "ENOMA",
    firstName: "Wendy",
    notificationDeadline: "",
    notificationType: "ULIS / AESH-M",
    primaryAeshName: "Mme Christian",
    otherAeshName: "Mme Chatelet",
    remarks: "",
    active: true,
  },
  {
    classLevel: "6°2",
    lastName: "GOUGOUGNAN ZADIGUE JIMENEZ",
    firstName: "James",
    notificationDeadline: "31/08/2027",
    notificationType: "ULIS / AESH-I",
    primaryAeshName: "Mme Christian",
    otherAeshName: "Mme Chatelet",
    remarks: "",
    active: true,
  },
  {
    classLevel: "6°2",
    lastName: "KANTE",
    firstName: "Moussa",
    notificationDeadline: "31/08/2028",
    notificationType: "ULIS / AESH-M",
    primaryAeshName: "Mme Hatchi",
    otherAeshName: "",
    remarks: "",
    active: true,
  },

  // 603
  {
    classLevel: "6°3",
    lastName: "AMRI",
    firstName: "Myriam",
    notificationDeadline: "31/03/2026 (Gevasco réexamen réalisé)",
    notificationType: "AESH-M",
    primaryAeshName: "M. Chafai",
    otherAeshName: "Mme Sweiker",
    remarks: "Ne veut pas d'AESH (à vérifier)",
    active: true,
  },
  {
    classLevel: "6°3",
    lastName: "IVANOV",
    firstName: "Christian",
    notificationDeadline: "25/03/2025 (GEVASCO 1ère demande)",
    notificationType: "AESH-M",
    primaryAeshName: "M. Chafai",
    otherAeshName: "Mme Sweiker",
    remarks: "",
    active: true,
  },

  // 604
  {
    classLevel: "6°4",
    lastName: "BALADIMBI RAMBI",
    firstName: "Gaell",
    notificationDeadline: "31/08/2026",
    notificationType: "AESH-M",
    primaryAeshName: "Mme De Vivo",
    otherAeshName: "Mme Benbrahim",
    remarks: "",
    active: true,
  },
  {
    classLevel: "6°4",
    lastName: "BEN MIMOUNE",
    firstName: "Rayan",
    notificationDeadline: "31/08/2027",
    notificationType: "AESH-I / SESSAD",
    primaryAeshName: "Mme De Vivo",
    otherAeshName: "Mme Benbrahim",
    remarks: "SESSAD",
    active: true,
  },
  {
    classLevel: "6°4",
    lastName: "LOMBARD",
    firstName: "Keissy",
    notificationDeadline: "31/07/2026",
    notificationType: "ULIS",
    primaryAeshName: "Mme De Vivo",
    otherAeshName: "Mme Benbrahim",
    remarks: "",
    active: true,
  },
  {
    classLevel: "6°4",
    lastName: "HANNANE",
    firstName: "Zaid",
    notificationDeadline: "",
    notificationType: "AESH-M",
    primaryAeshName: "Mme De Vivo",
    otherAeshName: "Mme Benbrahim",
    remarks: "",
    active: true,
  },
  {
    classLevel: "6°4",
    lastName: "OURNID",
    firstName: "Retadj",
    notificationDeadline: "31/08/2027",
    notificationType: "ULIS / AESH-M",
    primaryAeshName: "Mme De Vivo",
    otherAeshName: "Mme Benbrahim",
    remarks: "",
    active: true,
  },

  // 605
  {
    classLevel: "6°5",
    lastName: "BARRACK",
    firstName: "Ines",
    notificationDeadline: "Un gevasco a-t-il été réalisé ?",
    notificationType: "En attente notification",
    primaryAeshName: "Mme Christian / Mme Forite / Mme Hatchi",
    otherAeshName: "",
    remarks: "GEVASCO à vérifier",
    active: true,
  },
  {
    classLevel: "6°5",
    lastName: "CHOUAF",
    firstName: "Mohamed",
    notificationDeadline: "31/08/2026",
    notificationType: "ULIS / AESH-M / SESSAD",
    primaryAeshName: "Mme Christian / Mme Forite / Mme Hatchi",
    otherAeshName: "",
    remarks: "SESSAD",
    active: true,
  },
  {
    classLevel: "6°5",
    lastName: "KHALAF HASSAN",
    firstName: "Zina",
    notificationDeadline: "31/08/2028",
    notificationType: "AESH-I / SESSAD",
    primaryAeshName: "Mme Christian / Mme Forite / Mme Hatchi",
    otherAeshName: "",
    remarks: "SESSAD",
    active: true,
  },
  {
    classLevel: "6°5",
    lastName: "MOKHTAR",
    firstName: "Abdelmelik",
    notificationDeadline: "31/08/2027",
    notificationType: "ULIS / AESH-M",
    primaryAeshName: "Mme Christian / Mme Forite / Mme Hatchi",
    otherAeshName: "",
    remarks: "",
    active: true,
  },
  {
    classLevel: "6°5",
    lastName: "ZEMNI",
    firstName: "Malek",
    notificationDeadline: "Confirmé 21/09/26",
    notificationType: "ULIS (confirmé 21/09/26)",
    primaryAeshName: "Mme Christian / Mme Forite / Mme Hatchi",
    otherAeshName: "",
    remarks: "Confirmé le 21/09/26",
    active: true,
  },

  // ULIS / 3e
  {
    classLevel: "3e ULIS",
    lastName: "SANTIAGO",
    firstName: "Kenina",
    notificationDeadline: "30/04/2027 (Plus d'AESH I)",
    notificationType: "ULIS / AESH-M",
    primaryAeshName: "",
    otherAeshName: "",
    remarks: "Demande de maintien en 3e ULIS en 26-27",
    active: true,
  },
];

async function run() {
  console.log("=== 1. IMPORTING AESH MEMBERS ===");
  const aeshSnap = await getDocs(collection(db, "aesh_members"));
  const existingAesh = [];
  aeshSnap.forEach((d) => existingAesh.push({ id: d.id, ...d.data() }));

  const aeshMap = new Map(); // LastName -> Id

  for (const a of aeshDataset) {
    const cleanLast = a.lastName.toLowerCase().replace(/[^a-z]/g, "");
    const match = existingAesh.find((ex) => {
      const exLast = (ex.lastName || "").toLowerCase().replace(/[^a-z]/g, "");
      return exLast === cleanLast;
    });

    const aeshId = match ? match.id : `aesh_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const docData = {
      id: aeshId,
      firstName: a.firstName,
      lastName: a.lastName,
      email: a.email,
      phone: match?.phone || a.phone,
      contractHours: match?.contractHours || a.hours,
      status: match?.status || "actif",
      establishmentIds: match?.establishmentIds || [ESTABLISHMENT_ID],
      color: match?.color || a.color,
      notes: match?.notes || `AESH référent(e) Collège Henri Guillaumet.`,
      updatedAt: new Date().toISOString(),
      createdAt: match?.createdAt || new Date().toISOString(),
    };

    await setDoc(doc(db, "aesh_members", aeshId), docData);
    aeshMap.set(a.lastName.toUpperCase(), aeshId);
    console.log(`[AESH] ${match ? "Updated" : "Created"}: ${a.firstName} ${a.lastName} -> ${aeshId}`);
  }

  console.log(`\n=== 2. IMPORTING STUDENTS (${studentsDataset.length}) ===`);
  const stuSnap = await getDocs(collection(db, "students"));
  const existingStudents = [];
  stuSnap.forEach((d) => existingStudents.push({ id: d.id, ...d.data() }));

  let createdStu = 0;
  let updatedStu = 0;

  for (const s of studentsDataset) {
    const cleanLast = s.lastName.toLowerCase().replace(/[^a-z]/g, "");
    const cleanFirst = s.firstName.toLowerCase().replace(/[^a-z]/g, "");

    const match = existingStudents.find((ex) => {
      const exLast = (ex.lastName || "").toLowerCase().replace(/[^a-z]/g, "");
      const exFirst = (ex.firstName || "").toLowerCase().replace(/[^a-z]/g, "");
      return exLast === cleanLast || (exLast.includes(cleanLast) && cleanLast.length > 4) || (exFirst === cleanFirst && exLast === cleanLast);
    });

    const studentId = match ? match.id : `stu_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    // Resolve assigned AESH ID from name if possible
    let assignedId = match?.assignedAeshId || "";
    if (!assignedId && s.primaryAeshName) {
      if (s.primaryAeshName.includes("Chafai")) assignedId = aeshMap.get("CHAFAI");
      else if (s.primaryAeshName.includes("Battaglia")) assignedId = aeshMap.get("BATTAGLIA");
      else if (s.primaryAeshName.includes("Chatelet")) assignedId = aeshMap.get("CHATELET");
      else if (s.primaryAeshName.includes("Lamthari") || s.primaryAeshName.includes("Lamtahri")) assignedId = aeshMap.get("LAMTAHRI");
      else if (s.primaryAeshName.includes("Forite")) assignedId = aeshMap.get("FORITE");
      else if (s.primaryAeshName.includes("Christian")) assignedId = aeshMap.get("CHRISTIAN");
      else if (s.primaryAeshName.includes("Devaux")) assignedId = aeshMap.get("DEVAUX");
      else if (s.primaryAeshName.includes("Gayraud")) assignedId = aeshMap.get("GAYRAUD");
      else if (s.primaryAeshName.includes("Sweiker")) assignedId = aeshMap.get("SWEIKER");
      else if (s.primaryAeshName.includes("Benbrahim")) assignedId = aeshMap.get("BENBRAHIM");
      else if (s.primaryAeshName.includes("De Vivo")) assignedId = aeshMap.get("DE VIVO");
      else if (s.primaryAeshName.includes("Hatchi")) assignedId = aeshMap.get("HATCHI");
      else if (s.primaryAeshName.includes("Khiati")) assignedId = aeshMap.get("KHIATI");
      else if (s.primaryAeshName.includes("Amarilla")) assignedId = aeshMap.get("AMARILLA");
    }

    // Compose special needs / accompanying details
    const specialNeedsDetails = [
      s.notificationType ? `Notification: ${s.notificationType}` : "",
      s.notificationDeadline ? `Échéance: ${s.notificationDeadline}` : "",
      s.primaryAeshName ? `AESH: ${s.primaryAeshName}` : "",
      s.otherAeshName ? `Autre AESH: ${s.otherAeshName}` : "",
      s.remarks ? `Remarques: ${s.remarks}` : "",
    ].filter(Boolean).join(" • ");

    const docData = {
      id: studentId,
      firstName: s.firstName,
      lastName: s.lastName,
      classLevel: s.classLevel,
      establishmentId: ESTABLISHMENT_ID,
      assignedAeshId: assignedId || "",
      mdphHours: s.notificationType?.includes("I") ? 18 : 12,
      specialNeeds: specialNeedsDetails || match?.specialNeeds || "",
      active: s.active !== false,
      updatedAt: new Date().toISOString(),
      createdAt: match?.createdAt || new Date().toISOString(),
    };

    await setDoc(doc(db, "students", studentId), docData);

    if (match) {
      updatedStu++;
      console.log(`[Student] Updated: ${s.firstName} ${s.lastName} (${s.classLevel}) [ID: ${studentId}]`);
    } else {
      createdStu++;
      console.log(`[Student] Created: ${s.firstName} ${s.lastName} (${s.classLevel}) [ID: ${studentId}]`);
    }
  }

  console.log(`\nImport complete! Students Created: ${createdStu}, Updated: ${updatedStu}, Total: ${studentsDataset.length}`);
  process.exit(0);
}

run().catch((err) => {
  console.error("Error during import:", err);
  process.exit(1);
});
