const { initializeApp } = require("firebase/app");
const { getFirestore, collection, getDocs, doc, setDoc } = require("firebase/firestore");
const config = require("../firebase-applet-config.json");

const app = initializeApp(config);
const db = getFirestore(app, config.firestoreDatabaseId);

const ESTABLISHMENT_ID = "est_1790497118549"; // Collège Henri Guillaumet de Blagnac

function formatEmail(firstName, lastName) {
  const clean = (str) =>
    str
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") // strip accents
      .replace(/[^a-zA-Z]/g, "") // strip spaces / hyphens
      .toLowerCase();

  const capitalize = (str) => {
    const c = clean(str);
    return c ? c.charAt(0).toUpperCase() + c.slice(1) : "";
  };

  return `${capitalize(firstName)}.${capitalize(lastName)}@ac-toulouse.fr`;
}

const teachersData = [
  // CDI / Documentation
  { firstName: "Edmée", lastName: "MEIS", subject: "Documentation / CDI" },
  { firstName: "Mary", lastName: "ROSSIGNOL", subject: "Documentation / CDI" },

  // Français
  { firstName: "Farid", lastName: "BENARIOUMLIL", subject: "Français" },
  { firstName: "Véronique", lastName: "CISSÉ", subject: "Français" },
  { firstName: "Sarah", lastName: "MONTAGNÉ", subject: "Français" },
  { firstName: "Cécile", lastName: "LEPRETRE", subject: "Français" },
  { firstName: "Charlotte", lastName: "GACHON", subject: "Français" },
  { firstName: "Eva", lastName: "LOEB", subject: "Français" },

  // Histoire Géographie Educ. Morale & Civique
  { firstName: "Célia", lastName: "ARINA", subject: "Histoire-Géographie" },
  { firstName: "Mehdi", lastName: "BOUSMID", subject: "Histoire-Géographie" },
  { firstName: "Romane", lastName: "CASAGRANDE", subject: "Histoire-Géographie" },
  { firstName: "Julien", lastName: "POLLET", subject: "Histoire-Géographie" },

  // Langues vivantes : Allemand
  { firstName: "Petra", lastName: "CAYROL", subject: "Allemand" },

  // Langues vivantes : Anglais
  { firstName: "Aurélie", lastName: "CAILLÉ", subject: "Anglais" },
  { firstName: "Marielle", lastName: "GLISE", subject: "Anglais" },
  { firstName: "Marc", lastName: "SABLÉ", subject: "Anglais" },
  { firstName: "Armelle", lastName: "VERNEREY", subject: "Anglais" },

  // Langues vivantes : Espagnol
  { firstName: "Giulia", lastName: "CIPANI", subject: "Espagnol" },
  { firstName: "Sylvie", lastName: "PERDRIAU", subject: "Espagnol" },

  // Mathématiques
  { firstName: "Nathalie", lastName: "DEBRAS", subject: "Mathématiques" },
  { firstName: "Francis", lastName: "PÉLISSIER", subject: "Mathématiques" },
  { firstName: "Idriss", lastName: "RIAD", subject: "Mathématiques" },
  { firstName: "Cédric", lastName: "VIRIOT", subject: "Mathématiques" },

  // Sciences de la Vie et de la Terre (SVT)
  { firstName: "Céline", lastName: "COUSY", subject: "Sciences de la Vie et de la Terre" },
  { firstName: "Graziella", lastName: "REBOLLAL", subject: "Sciences de la Vie et de la Terre" },
  { firstName: "Sarah", lastName: "FILIPE", subject: "Sciences de la Vie et de la Terre" },

  // Sciences Physiques
  { firstName: "Carine", lastName: "CHANTEPERDRIX", subject: "Physique-Chimie" },
  { firstName: "Johanne", lastName: "DOSSMANN", subject: "Physique-Chimie" },

  // Technologie
  { firstName: "Christian", lastName: "DA CHAO", subject: "Technologie" },

  // Education Artistique : Arts Plastiques
  { firstName: "Stéphane", lastName: "MORPELLI", subject: "Arts Plastiques" },

  // Education Artistique : Education Musicale
  { firstName: "Nicolas", lastName: "ANDLAUER", subject: "Éducation Musicale" },
  { firstName: "Céline", lastName: "PONS", subject: "Éducation Musicale" },

  // Education Physique et Sportive (EPS)
  { firstName: "Joffrey", lastName: "BERNARDO", subject: "Éducation Physique et Sportive" },
  { firstName: "Cécile", lastName: "GONCALVES", subject: "Éducation Physique et Sportive" },
  { firstName: "Marie", lastName: "SIMON", subject: "Éducation Physique et Sportive" },
  { firstName: "Karine", lastName: "VERDOUX", subject: "Éducation Physique et Sportive" },

  // Dispositif ULIS
  { firstName: "Sophie", lastName: "PLISSON", subject: "Dispositif ULIS" },

  // Médico-Social & Orientation
  { firstName: "Isabelle", lastName: "BRUGEAU", subject: "Infirmière scolaire" },
  { firstName: "Léa", lastName: "SAINT-AUBIN", subject: "Assistante Sociale" },
  { firstName: "Jennifer", lastName: "MIEZE", subject: "Psychologue EN (Psy EN)" }
];

async function run() {
  console.log("Fetching existing teachers...");
  const snap = await getDocs(collection(db, "teachers"));
  const existingTeachers = [];
  snap.forEach((d) => existingTeachers.push({ id: d.id, ...d.data() }));

  console.log(`Found ${existingTeachers.length} existing teachers.`);

  let createdCount = 0;
  let updatedCount = 0;

  for (const t of teachersData) {
    const email = formatEmail(t.firstName, t.lastName);

    // Check if teacher already exists by matching normalized lastName or email prefix
    const cleanLast = t.lastName.toLowerCase().replace(/[^a-z]/g, "");
    const match = existingTeachers.find((ex) => {
      const exLast = (ex.lastName || "").toLowerCase().replace(/[^a-z]/g, "");
      const cleanFirst = t.firstName.toLowerCase().replace(/[^a-z]/g, "");
      const exFirst = (ex.firstName || "").toLowerCase().replace(/[^a-z]/g, "");
      return exLast === cleanLast || (cleanLast.length > 3 && exLast.includes(cleanLast)) || (exFirst === cleanFirst && exLast === cleanLast);
    });

    const teacherId = match ? match.id : `tea_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const docData = {
      id: teacherId,
      firstName: t.firstName,
      lastName: t.lastName,
      subject: t.subject,
      establishmentId: match?.establishmentId || ESTABLISHMENT_ID,
      email: email,
      phone: match?.phone || "",
      updatedAt: new Date().toISOString(),
      createdAt: match?.createdAt || new Date().toISOString()
    };

    await setDoc(doc(db, "teachers", teacherId), docData);

    if (match) {
      console.log(`Updated: ${t.firstName} ${t.lastName} (${email}) [ID: ${teacherId}]`);
      updatedCount++;
    } else {
      console.log(`Created: ${t.firstName} ${t.lastName} (${email}) [ID: ${teacherId}]`);
      createdCount++;
    }
  }

  console.log(`\nImport complete! Created: ${createdCount}, Updated: ${updatedCount}, Total: ${teachersData.length}`);
  process.exit(0);
}

run().catch((err) => {
  console.error("Error during import:", err);
  process.exit(1);
});
