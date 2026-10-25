export interface Academy {
  id: string;
  name: string;
  domain: string; // e.g. "ac-lyon.fr"
  region: string;
  defaultPials: string[];
}

export const ACADEMIES: Academy[] = [
  {
    id: 'lyon',
    name: 'Académie de Lyon',
    domain: 'ac-lyon.fr',
    region: 'Auvergne-Rhône-Alpes',
    defaultPials: [
      'PIAL Lyon Gerland - Métropole',
      'PIAL Lyon Guillotière - 7ème',
      'PIAL Lyon Presqu’île - 1er/2ème',
      'PIAL Villeurbanne Nord',
      'PIAL Villeurbanne Sud',
      'PIAL Vénissieux - Saint-Fons',
      'PIAL Saint-Étienne Centre',
      'PIAL Roanne Agglomération',
      'PIAL Bourg-en-Bresse Revermont',
    ],
  },
  {
    id: 'paris',
    name: 'Académie de Paris',
    domain: 'ac-paris.fr',
    region: 'Île-de-France',
    defaultPials: [
      'PIAL Paris 5ème / 6ème - Quartier Latin',
      'PIAL Paris 11ème - Voltaire / Bastille',
      'PIAL Paris 12ème - Daumesnil / Reuilly',
      'PIAL Paris 13ème - Olympiades / Gobelins',
      'PIAL Paris 14ème - Montparnasse / Alésia',
      'PIAL Paris 15ème - Vaugirard / Grenelle',
      'PIAL Paris 18ème - Montmartre / Barbès',
      'PIAL Paris 19ème - Villette / Buttes-Chaumont',
      'PIAL Paris 20ème - Gambetta / Belleville',
    ],
  },
  {
    id: 'versailles',
    name: 'Académie de Versailles',
    domain: 'ac-versailles.fr',
    region: 'Île-de-France',
    defaultPials: [
      'PIAL Versailles Grand Siècle',
      'PIAL Nanterre Université',
      'PIAL Boulogne-Billancourt',
      'PIAL Saint-Germain-en-Laye',
      'PIAL Évry Courcouronnes',
      'PIAL Cergy-Pontoise Centre',
      'PIAL Argenteuil Val d’Oise',
      'PIAL Massy - Palaiseau',
    ],
  },
  {
    id: 'creteil',
    name: 'Académie de Créteil',
    domain: 'ac-creteil.fr',
    region: 'Île-de-France',
    defaultPials: [
      'PIAL Créteil Centre',
      'PIAL Saint-Denis Grand Stade',
      'PIAL Montreuil - Vincennes',
      'PIAL Meaux Agglomération',
      'PIAL Melun Val de Seine',
      'PIAL Chelles - Marne et Chantereine',
      'PIAL Champigny-sur-Marne',
      'PIAL Aubervilliers Pantin',
    ],
  },
  {
    id: 'aix-marseille',
    name: 'Académie d’Aix-Marseille',
    domain: 'ac-aix-marseille.fr',
    region: 'Provence-Alpes-Côte d’Azur',
    defaultPials: [
      'PIAL Marseille Vieux-Port - Centre',
      'PIAL Marseille Nord - Estaque',
      'PIAL Marseille Sud - Prado',
      'PIAL Aix-en-Provence Centre',
      'PIAL Avignon Grand Delta',
      'PIAL Arles Camargue',
      'PIAL Digne-les-Bains Haute Provence',
    ],
  },
  {
    id: 'bordeaux',
    name: 'Académie de Bordeaux',
    domain: 'ac-bordeaux.fr',
    region: 'Nouvelle-Aquitaine',
    defaultPials: [
      'PIAL Bordeaux Centre - Victoire',
      'PIAL Bordeaux Rive Droite - Bastide',
      'PIAL Mérignac - Pessac',
      'PIAL Pau Béarn Pyrénées',
      'PIAL Bayonne Côte Basque',
      'PIAL Périgueux Vallée Isle',
      'PIAL Agen Val de Garonne',
    ],
  },
  {
    id: 'toulouse',
    name: 'Académie de Toulouse (Haute-Garonne 31)',
    domain: 'ac-toulouse.fr',
    region: 'Occitanie',
    defaultPials: [
      'PIAL 01 - BAGNERES DE LUCHON JEAN MONNET',
      'PIAL 02 - SALIES DU SALAT DES 3 VALLEES',
      'PIAL 03 - TOULOUSE BELLEVUE',
      'PIAL 04 - ST GAUDENS DIDIER DAURAT',
      'PIAL 05 - AURIGNAC EMILE PAUL VAYSSIE',
      'PIAL 06 - CAZERES DU PLANTAUREL',
      'PIAL 07 - CARBONNE ANDRE ABBAL',
      'PIAL 08 - AUTERIVE ANTONIN PERBOSC',
      'PIAL 09 - MURET PAULIN',
      'PIAL 10 - LHERM FLORA TRISTAN',
      'PIAL 11 - FONSORBES CANTELAUZE',
      'PIAL 12 - VILLEFRANCHE DE LAURAGAIS JULES FERRY',
      'PIAL 13 - AYGUEVIVES JEAN PAUL LAURENS',
      'PIAL 14 - CARAMAN FRANCOIS MITTERRAND',
      'PIAL 15 - ST PIERRE DE LAGES LES ROUSSILLOUS',
      'PIAL 16 - VILLEMUR SUR TARN ALBERT CAMUS',
      'PIAL 17 - FENOUILLET FRANCOIS MITTERRAND',
      'PIAL 18 - CADOURS JOSEPH REY',
      'PIAL 19 - LEGUEVIN FORAIN FRANCOIS VERDIER',
      'PIAL 20 - COLOMIERS JEAN JAURES',
      'PIAL 21 - AUSSONNE GERMAINE TILLION',
      'PIAL 22 - BLAGNAC JEAN MERMOZ',
      'PIAL 23 - TOURNEFEUILLE LEONARD DE VINCI',
      'PIAL 24 - FROUZINS PABLO PICASSO',
      'PIAL 25 - CUGNAUX MONTESQUIEU',
      'PIAL 26 - VILLENEUVE TOLOSANE VINCENT AURIOL',
      'PIAL 27 - RAMONVILLE ST AGNE ANDRE MALRAUX',
      'PIAL 28 - SAINT ORENS DE GAMEVILLE JACQUES PREVERT',
      'PIAL 29 - BALMA JEAN ROSTAND',
      'PIAL 30 - SAINT JEAN ROMAIN ROLLAND',
      'PIAL 31 - LAUNAGUET CLAUDEL',
      'PIAL 32 - GRATENTOUR CLAUDE CORNAC',
      'PIAL 33 - TOULOUSE LAUTREC',
      'PIAL 34 - TOULOUSE ROSA PARKS',
      'PIAL 35 - TOULOUSE MICHELET',
      'PIAL 36 - TOULOUSE JEAN PIERRE VERNANT',
      'PIAL 37 - TOULOUSE STENDHAL',
      'PIAL 38 - TOULOUSE EMILE ZOLA',
      'PIAL 39 - TOULOUSE LES CHALETS',
      'PIAL 40 - TOULOUSE ALPHONSE DE LAMARTINE',
      'PIAL 41 - TOULOUSE CLEMENCE ISAURE',
      'PIAL 42 - TOULOUSE NICOLAS VAUQUELIN',
      'PIAL 43 - TOULOUSE JOLIMONT',
      'PIAL 44 - TOULOUSE HUBERTINE AUCLERT',
    ],
  },
  {
    id: 'lille',
    name: 'Académie de Lille',
    domain: 'ac-lille.fr',
    region: 'Hauts-de-France',
    defaultPials: [
      'PIAL Lille Grand Palais',
      'PIAL Roubaix - Tourcoing',
      'PIAL Villeneuve d’Ascq Métropole',
      'PIAL Valenciennes Grand Hainaut',
      'PIAL Dunkerque Flandre Maritime',
      'PIAL Arras Artois',
      'PIAL Lens - Liévin',
    ],
  },
  {
    id: 'nantes',
    name: 'Académie de Nantes',
    domain: 'ac-nantes.fr',
    region: 'Pays de la Loire',
    defaultPials: [
      'PIAL Nantes Métropole Centre',
      'PIAL Nantes Nord - Erdre',
      'PIAL Saint-Nazaire Estuaire',
      'PIAL Angers Val de Loire',
      'PIAL Le Mans Sarthe Métropole',
      'PIAL La Roche-sur-Yon Vendée',
      'PIAL Laval Mayenne',
    ],
  },
  {
    id: 'rennes',
    name: 'Académie de Rennes',
    domain: 'ac-rennes.fr',
    region: 'Bretagne',
    defaultPials: [
      'PIAL Rennes Centre Armorique',
      'PIAL Brest Métropole Océane',
      'PIAL Lorient Golfe Morbihan',
      'PIAL Vannes Golfe du Morbihan',
      'PIAL Saint-Malo Côte d’Émeraude',
      'PIAL Quimper Cornouaille',
      'PIAL Saint-Brieuc Baie',
    ],
  },
  {
    id: 'strasbourg',
    name: 'Académie de Strasbourg',
    domain: 'ac-strasbourg.fr',
    region: 'Grand Est',
    defaultPials: [
      'PIAL Strasbourg Eurométropole',
      'PIAL Mulhouse Alsace Sud',
      'PIAL Colmar Centre Alsace',
      'PIAL Haguenau Alsace du Nord',
      'PIAL Sélestat Ried',
    ],
  },
  {
    id: 'montpellier',
    name: 'Académie de Montpellier',
    domain: 'ac-montpellier.fr',
    region: 'Occitanie',
    defaultPials: [
      'PIAL Montpellier Écusson / Comédie',
      'PIAL Montpellier Antigone / Mosson',
      'PIAL Nîmes Romaine',
      'PIAL Perpignan Roussillon',
      'PIAL Béziers Méditerranée',
      'PIAL Narbonne Corbières',
    ],
  },
  {
    id: 'grenoble',
    name: 'Académie de Grenoble',
    domain: 'ac-grenoble.fr',
    region: 'Auvergne-Rhône-Alpes',
    defaultPials: [
      'PIAL Grenoble Alpes Métropole',
      'PIAL Annecy Haute-Savoie',
      'PIAL Chambéry Savoie',
      'PIAL Valence Vallée du Rhône',
      'PIAL Montélimar Drôme',
    ],
  },
  {
    id: 'normandie',
    name: 'Académie de Normandie',
    domain: 'ac-normandie.fr',
    region: 'Normandie',
    defaultPials: [
      'PIAL Rouen Normandie Métropole',
      'PIAL Caen la Mer',
      'PIAL Le Havre Estuaire',
      'PIAL Évreux Portes de Normandie',
      'PIAL Cherbourg Cotentin',
    ],
  },
  {
    id: 'orleans-tours',
    name: 'Académie d’Orléans-Tours',
    domain: 'ac-orleans-tours.fr',
    region: 'Centre-Val de Loire',
    defaultPials: [
      'PIAL Orléans Métropole',
      'PIAL Tours Val de Loire',
      'PIAL Bourges Berry',
      'PIAL Blois Loir-et-Cher',
      'PIAL Chartres Beauce',
    ],
  },
  {
    id: 'nancy-metz',
    name: 'Académie de Nancy-Metz',
    domain: 'ac-nancy-metz.fr',
    region: 'Grand Est',
    defaultPials: [
      'PIAL Nancy Grand Couronné',
      'PIAL Metz Métropole Moselle',
      'PIAL Thionville Fensch',
      'PIAL Épinal Vosges',
    ],
  },
  {
    id: 'clermont-ferrand',
    name: 'Académie de Clermont-Ferrand',
    domain: 'ac-clermont.fr',
    region: 'Auvergne-Rhône-Alpes',
    defaultPials: [
      'PIAL Clermont Auvergne Métropole',
      'PIAL Vichy Val d’Allier',
      'PIAL Montluçon Bourbonnais',
      'PIAL Aurillac Cantal',
      'PIAL Le Puy-en-Velay',
    ],
  },
  {
    id: 'dijon',
    name: 'Académie de Dijon',
    domain: 'ac-dijon.fr',
    region: 'Bourgogne-Franche-Comté',
    defaultPials: [
      'PIAL Dijon Bourgogne Métropole',
      'PIAL Chalon-sur-Saône',
      'PIAL Mâcon Val de Saône',
      'PIAL Auxerrois Morvan',
      'PIAL Nevers Val de Loire',
    ],
  },
  {
    id: 'besancon',
    name: 'Académie de Besançon',
    domain: 'ac-besancon.fr',
    region: 'Bourgogne-Franche-Comté',
    defaultPials: [
      'PIAL Besançon Grand Est',
      'PIAL Belfort Montbéliard',
      'PIAL Dole Jura',
      'PIAL Vesoul Haute-Saône',
    ],
  },
  {
    id: 'nice',
    name: 'Académie de Nice',
    domain: 'ac-nice.fr',
    region: 'Provence-Alpes-Côte d’Azur',
    defaultPials: [
      'PIAL Nice Baie des Anges',
      'PIAL Cannes - Grasse',
      'PIAL Antibes Juan-les-Pins',
      'PIAL Toulon Provence Méditerranée',
      'PIAL Draguignan Var',
    ],
  },
  {
    id: 'reims',
    name: 'Académie de Reims',
    domain: 'ac-reims.fr',
    region: 'Grand Est',
    defaultPials: [
      'PIAL Reims Champagne',
      'PIAL Troyes Champagne Métropole',
      'PIAL Châlons-en-Champagne',
      'PIAL Charleville-Mézières Ardennes',
    ],
  },
  {
    id: 'amiens',
    name: 'Académie d’Amiens',
    domain: 'ac-amiens.fr',
    region: 'Hauts-de-France',
    defaultPials: [
      'PIAL Amiens Métropole',
      'PIAL Beauvaisis Oise',
      'PIAL Compiègne Vallée Oise',
      'PIAL Saint-Quentin Vermandois',
    ],
  },
  {
    id: 'poitiers',
    name: 'Académie de Poitiers',
    domain: 'ac-poitiers.fr',
    region: 'Nouvelle-Aquitaine',
    defaultPials: [
      'PIAL Poitiers Grand Poitiers',
      'PIAL La Rochelle Aunis',
      'PIAL Angoulême Grand Angoulême',
      'PIAL Niort Deux-Sèvres',
    ],
  },
  {
    id: 'limoges',
    name: 'Académie de Limoges',
    domain: 'ac-limoges.fr',
    region: 'Nouvelle-Aquitaine',
    defaultPials: [
      'PIAL Limoges Métropole',
      'PIAL Brive-la-Gaillarde',
      'PIAL Tulle Corrèze',
      'PIAL Guéret Creuse',
    ],
  },
];

export interface UserSessionProfile {
  name: string;
  email: string;
  role: 'coordonnateur' | 'pilote' | 'aesh' | 'directeur';
  aeshId?: string; // Linked AESH document ID if role === 'aesh'
  temporaryPassword?: string;
  isTemporaryPassword?: boolean;
  academyId: string;
  academyName: string;
  academyDomain: string;
  domain?: string;
  pialName: string;
}

export interface AeshAccount {
  id: string;
  aeshId: string;
  fullName: string;
  email: string;
  temporaryPassword?: string;
  password?: string;
  passwordChanged: boolean;
  createdAt: string;
  pialName: string;
  academyName: string;
}

const STORAGE_KEY = 'aesh_manager_session_profile';

export function getStoredSessionProfile(): UserSessionProfile | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveSessionProfile(profile: UserSessionProfile): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch (err) {
    console.error('Failed to store session profile:', err);
  }
}

export function clearSessionProfile(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (err) {
    console.error('Failed to clear session profile:', err);
  }
}

/**
 * Format first & last name to official academic email syntax with capitalized initials:
 * Prenom.Nom@ac-[academy].fr (e.g. Sophie.Bernard@ac-lyon.fr, Jean-Luc.Dupont@ac-paris.fr)
 */
export function formatAcademicEmail(firstName: string, lastName: string, domain?: string): string {
  const profile = getStoredSessionProfile();
  const defaultDomain = domain || profile?.academyDomain || profile?.domain || 'ac-toulouse.fr';
  const cleanSegment = (str: string) => {
    // Normalize and remove accents (e.g., é -> e, Ç -> C)
    const normalized = str
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    // Split words by space, hyphens, periods, or underscores
    const parts = normalized
      .trim()
      .split(/[\s\-_\.]+/)
      .filter(Boolean);

    if (parts.length === 0) return '';

    // Capitalize first letter of each part, lowercase the rest, join with '-'
    return parts
      .map((part) => {
        const lettersOnly = part.replace(/[^a-zA-Z0-9]/g, '');
        if (!lettersOnly) return '';
        return lettersOnly.charAt(0).toUpperCase() + lettersOnly.slice(1).toLowerCase();
      })
      .filter(Boolean)
      .join('-');
  };

  const cleanFirst = cleanSegment(firstName);
  const cleanLast = cleanSegment(lastName);
  const cleanDomain = defaultDomain.replace(/^@/, '').toLowerCase().trim();

  if (!cleanFirst && !cleanLast) return '';
  if (!cleanFirst) return `${cleanLast}@${cleanDomain}`;
  if (!cleanLast) return `${cleanFirst}@${cleanDomain}`;

  return `${cleanFirst}.${cleanLast}@${cleanDomain}`;
}

/**
 * Capitalize first letters of an existing academic email:
 * sophie.martin@ac-lyon.fr -> Sophie.Martin@ac-lyon.fr
 */
export function capitalizeAcademicEmail(email: string): string {
  if (!email || !email.includes('@')) return email;
  const [localPart, domainPart] = email.split('@');
  if (!localPart || !domainPart) return email;

  // Split local part by '.'
  const segments = localPart.split('.').map((seg) => {
    // If segment has hyphens, e.g. "jean-luc"
    return seg
      .split('-')
      .map((w) => {
        if (!w) return '';
        return w.charAt(0).toUpperCase() + w.slice(1);
      })
      .join('-');
  });

  return `${segments.join('.')}@${domainPart.toLowerCase().trim()}`;
}
