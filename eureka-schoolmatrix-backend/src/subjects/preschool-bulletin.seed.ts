/** Compétences du bulletin préscolaire Eureka — UUIDs fixes pour le sync. */
export type PreschoolBulletinSeed = {
  id: string;
  /** Élément évalué, ou la compétence elle-même s'il n'y a pas de sous-élément. */
  name: string;
  /** Grand bloc du carnet. */
  section: string;
  /** Compétence intermédiaire, quand on choisit ensuite un élément (une forme, une couleur…). */
  preschool_group: string | null;
  preschool_eval: 'LEVEL' | 'FREQUENCY';
};

function id(n: number): string {
  return `b0a1e001-0000-4000-8000-${String(n).padStart(12, '0')}`;
}

type Entry = string | { group: string; items: string[] };

function block(
  section: string,
  evalMode: 'LEVEL' | 'FREQUENCY',
  entries: Entry[],
  cursor: { n: number },
): PreschoolBulletinSeed[] {
  const out: PreschoolBulletinSeed[] = [];
  for (const entry of entries) {
    if (typeof entry === 'string') {
      out.push({
        id: id(cursor.n++),
        name: entry,
        section,
        preschool_group: null,
        preschool_eval: evalMode,
      });
      continue;
    }
    for (const item of entry.items) {
      out.push({
        id: id(cursor.n++),
        name: item,
        section,
        preschool_group: entry.group,
        preschool_eval: evalMode,
      });
    }
  }
  return out;
}

const cursor = { n: 1 };

/** Ordre du carnet. LEVEL = EX / TB / B / AB. FREQUENCY = TJ / SO / PF / JA. */
export const PRESCHOOL_BULLETIN_SUBJECTS: PreschoolBulletinSeed[] = [
  ...block('Mathématique et prérequis', 'LEVEL', [
    {
      group: 'Reconnaît les formes géométriques',
      items: ['rond', 'carré', 'triangle', 'ovale', 'rectangle', 'losange', 'trapèze'],
    },
    {
      group: 'Identifie et nomme les couleurs',
      items: ['rouge', 'bleu', 'jaune', 'vert', 'rose', 'blanc', 'mauve', 'marron', 'noir', 'violet'],
    },
    'Reconnaît les chiffres',
    'Associe les chiffres à une quantité',
    'Reconnaît les nuances claires et foncées',
    'Arrive à ranger, classer, trier sur un critère donné',
    'Identifie les lettres',
    'Identifie le son initial dans un mot',
    {
      group: 'Maîtrise la notion',
      items: [
        'Grand – petit',
        'Long – court',
        'Pareil – différent',
        'Peu – beaucoup',
        'Plus que – moins que',
        'Plus grand – plus petit',
        'Autant',
        'Vide – plein',
        'Gros – petit',
        'Épais – mince',
        'Rugueux – lisse',
        'Entre',
        'Avant – après',
        'Loin – près',
        'Autour',
      ],
    },
    'Identifie et nomme les différentes parties de son corps',
  ], cursor),
  ...block('English', 'LEVEL', [
    'Can speak clearly and correctly',
    'Remember and repeat stories, Bible verses and songs',
    'Know his/her birthday',
    'Know first and last name',
    'Can button',
    'Can zip',
    'Can tie a bow',
    'Listen when others talk',
    'Follow directions',
    'Enjoy art activities',
    'Can write his/her name',
    'Can count objects',
    'Can recognize numbers',
    'Can write numbers',
    'Can recognize the letters of the alphabet',
    'Can recognize basic shapes and lines',
    'Can draw basic shapes and lines',
    'Can recognize basic colors',
    'Know the parts of the body',
    'Can identify the fruits and vegetables',
    'Can identify animals',
    'Can identify familiar objects',
  ], cursor),
  ...block('Développement du langage', 'FREQUENCY', [
    'Communique ses besoins',
    'Comprend et exécute les consignes',
    'S\'exprime en français',
    'Prononce de façon claire',
    'Utilise un vocabulaire approprié',
    'Arrive à identifier des images',
    'Prend la parole devant un groupe',
    'Fait une phrase complète',
    'Éprouve des difficultés de langage',
  ], cursor),
  ...block('Participation en classe', 'FREQUENCY', [
    'S\'intéresse aux travaux manuels',
    'Participe au chant',
    'Mémorise comptines et poésies',
    'Participe au sport',
    'Suit le rythme',
    'Participe aux leçons d\'observation',
    'Suit et comprend une histoire',
    'S\'intéresse aux livres d\'images',
    'Participe aux jeux collectifs',
    'Préfère jouer seul(e)',
  ], cursor),
  ...block('Socialisation', 'FREQUENCY', [
    'Dit Bonjour',
    'Dit S\'il vous plaît',
    'Dit Merci',
    'Dit Au revoir',
    'Partage avec les autres',
    'Est sympathique',
    'Attend son tour',
    'Participe aux activités individuelles',
    'Participe aux activités collectives',
    'Est serviable',
    'Apprend à écouter les autres',
    'Termine ses activités',
    'Apprend à jouer',
    'Sait organiser ses activités',
  ], cursor),
  ...block('Orientation spatiale', 'LEVEL', [
    'En haut – en bas',
    'Sur – sous',
    'Devant – derrière',
    'Intérieure – extérieur',
    'Gauche – droite',
    'Entièrement à gauche – entièrement à droite',
    'Dedans – dehors',
    'Dans – hors',
    'Milieu',
  ], cursor),
  ...block('Motricité globale', 'LEVEL', [
    'Court',
    'Court en changeant de direction',
    'Saute à pieds joints',
    'Marche sur la pointe des pieds',
    'Marche sur les talons',
    'Augmente sa vitesse de marche',
    'Se tient sur un pied',
    'Marche sur une ligne avec équilibre',
    'Peut lancer un ballon',
    'Peut attraper une balle',
    'Arrive à sauter sur un pied',
  ], cursor),
  ...block('Habiletés de la Grande section', 'LEVEL', [
    'Lecture',
    'Écriture',
    'Calcul',
    'Dictée',
    'Copie',
    'Dessin',
  ], cursor),
  ...block('Motricité fine', 'LEVEL', [
    'Contourne une forme',
    'Suit une ligne pointillée',
    'Maîtrise la tenue d\'un crayon, un pinceau',
    'Attache les boutons',
    'Met les souliers',
    'Reconnaît l\'endroit, l\'envers d\'un vêtement',
    'Colorie l\'intérieur d\'une forme',
    'Découpage',
    'Enfilage',
    'Modelage',
    'Piquage, déchiquetage',
    'Gribouillage, pochage',
    'Laçage',
    'Boutonnage, déboutonnage',
    'Fait un nœud simple',
    'Burinage',
    {
      group: 'Reconnaît les lignes',
      items: ['droite verticale', 'droite horizontale', 'courbe', 'brisée', 'oblique'],
    },
  ], cursor),
  ...block('Art', 'LEVEL', [
    'Rythmique',
    'Poésie',
    'Chant',
    'Dessin libre',
    'Peinture',
    'Danse',
  ], cursor),
];
