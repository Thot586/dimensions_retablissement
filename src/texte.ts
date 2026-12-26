export const dimensions = [
  {
    nom: 'Personnelle',
    numero: 'I',
    picto: 'soleil',
    resume: 'Mes choix, mes projets, mon identité',
    sens: 'Retrouver de l’espoir et décider de ce qui compte pour moi, au-delà de la maladie.',
    exemple: 'Je reprends la musique. C’est une part de moi que je veux retrouver.',
    cascade: 'Je doute de ma place dans le groupe. Je manque les répétitions et je vois moins mes amis.',
    soutien: 'Un ami me propose de venir écouter. Je garde le lien et je choisis quand rejouer.',
    question: 'Qu’est-ce qui me donne envie d’avancer ?',
  },
  {
    nom: 'Clinique',
    numero: 'II',
    picto: 'coeur',
    resume: 'Mes symptômes et les soins',
    sens: 'Réduire les symptômes et repérer les premiers signes d’une rechute.',
    exemple: 'Je dors mieux. Les voix que j’entends me gênent moins.',
    cascade: 'Les voix me fatiguent. Je sors moins et je finis par renoncer à un atelier qui me plaît.',
    soutien:
      'Je parle de mes difficultés à l’équipe de soins. Je garde une place à l’atelier, même si les voix persistent.',
    question: 'Qu’est-ce qui m’aide lorsque mes symptômes me gênent ?',
  },
  {
    nom: 'Fonctionnelle',
    numero: 'III',
    picto: 'main',
    resume: 'Mes activités du quotidien',
    sens: 'Faire ce dont j’ai besoin au quotidien, avec des aides si elles me sont utiles.',
    exemple: 'Pour aller au travail, je prépare mon trajet et je programme un rappel.',
    cascade: 'J’ai du mal à organiser mes trajets. Les retards se répètent et je perds confiance.',
    soutien:
      'Je prépare les trajets avec un collègue. J’arrive à l’heure, même si l’organisation reste difficile.',
    question: 'Quel petit changement faciliterait ma journée ?',
  },
  {
    nom: 'Sociale',
    numero: 'IV',
    picto: 'groupe',
    resume: 'Mes liens, mon logement, ma place',
    sens: 'Pouvoir me loger, avoir des ressources, garder des liens et participer à la vie collective.',
    exemple: 'Je retrouve un logement stable et je renoue avec des voisins.',
    cascade:
      'Après un déménagement, je vois moins mes proches. Je me sens seul et je délaisse mes projets.',
    soutien:
      'Une association m’accueille dans le quartier. Je poursuis mes projets le temps de créer de nouveaux liens.',
    question: 'Sur qui ou sur quoi puis-je compter autour de moi ?',
  },
] as const

export const limite =
  'Dans la vie, une difficulté ne fait pas forcément tout tomber. On peut avancer dans un domaine alors qu’un autre reste difficile.'

export const references = [
  {
    auteur: 'Franck, N., et Gilliot, E. (2017).',
    titre: 'Restaurer les capacités d’autodétermination pour favoriser le rétablissement.',
    revue: 'Perspectives Psy, 56(3), 203–210.',
    url: 'https://orspere-samdarra.com/wp-content/uploads/2022/07/restaurer-les-capacites-dautodetermination-pour-favoriser-le-retablissement.pdf#page=4',
    apport:
      'Figure 1 adaptée de van der Stel (2012). Le rétablissement personnel est au centre du schéma. Les autres dimensions ne couvrent pas forcément toute l’expérience.',
  },
  {
    auteur: 'Van der Stel, J. C. (2015).',
    titre: 'Functioneel herstel en zelfregulatie: Opgaven voor cliënten én psychiaters.',
    revue: 'Tijdschrift voor Psychiatrie, 57(11), 815–822.',
    url: 'https://www.tijdschriftvoorpsychiatrie.nl/media/4/57-2015-11-artikel-vanderstel.pdf#page=3',
    apport:
      'Article théorique. Distinguer les capacités du quotidien de l’évolution des symptômes permet de discuter des aides utiles.',
  },
  {
    auteur: 'Leamy, M., Bird, V., Le Boutillier, C., Williams, J., et Slade, M. (2011).',
    titre:
      'Conceptual framework for personal recovery in mental health: Systematic review and narrative synthesis.',
    revue: 'The British Journal of Psychiatry, 199(6), 445–452.',
    url: 'https://doi.org/10.1192/bjp.bp.110.083733',
    apport:
      'Synthèse de 97 publications. Les liens, l’espoir, l’identité, le sens et le pouvoir d’agir décrivent le vécu personnel. Ces thèmes ne constituent pas des étapes imposées.',
  },
  {
    auteur: 'Van Eck, R. M., Burger, T. J., Vellinga, A., Schirmbeck, F., et de Haan, L. (2018).',
    titre:
      'The relationship between clinical and personal recovery in patients with schizophrenia spectrum disorders: A systematic review and meta-analysis.',
    revue: 'Schizophrenia Bulletin, 44(3), 631–642.',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5890469/',
    apport:
      'Dans les troubles du spectre de la schizophrénie, la sévérité des symptômes est faiblement associée au rétablissement personnel (r = −0,21, intervalle de confiance à 95 % de −0,27 à −0,14). Les résultats varient selon les études.',
  },
  {
    auteur: 'Leendertse, J. C. P., et al. (2021).',
    titre:
      'Personal recovery in people with a psychotic disorder: A systematic review and meta-analysis of associated factors.',
    revue: 'Frontiers in Psychiatry, 12, 622628.',
    url: 'https://doi.org/10.3389/fpsyt.2021.622628',
    apport:
      'Synthèse de 46 études. Le lien du rétablissement personnel avec les symptômes varie selon leur nature. Les associations avec le soutien social ou le fonctionnement sont modestes. Les mesures employées diffèrent.',
  },
  {
    auteur:
      'Skar-Fröding, R., Clausen, H., Ruud, T., Benth, J. Š., Veland, M., et Heiervang, K. S. (2025).',
    titre:
      'The relationship between personal recovery, clinical symptoms, and psychosocial functioning over time among service users with psychosis.',
    revue: 'Psychiatric Rehabilitation Journal, 48(1), 23–31.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/39928442/',
    apport:
      'Suivi en Norvège à 18 mois, avec 318 personnes au départ. Les symptômes et le fonctionnement initial sont associés au rétablissement personnel ultérieur. Cette étude observationnelle ne démontre pas une chaîne de causes.',
  },
]

// Déjà cités par la première version de la page.
export const lectures = [
  {
    texte:
      'Franck, N. (dir.) (2026). Traité de réhabilitation psychosociale, 2e édition. Elsevier Masson.',
    url: 'https://www.elsevier-masson.fr/traite-de-rehabilitation-psychosociale-9782294787843.html',
  },
  {
    texte: 'Slade, M. (2009). Personal recovery and mental illness. Cambridge University Press.',
    url: 'https://doi.org/10.1017/CBO9780511581649',
  },
  {
    texte:
      'Van der Stel, J. C. (2013). Innovatie rond herstel: Vragen en opgaven. Verslaving, 9(4), 5–18.',
    url: 'https://doi.org/10.1007/s12501-013-0032-9',
  },
  {
    texte:
      'Anthony, W. A. (1993). Recovery from mental illness: The guiding vision of the mental health service system in the 1990s. Psychosocial Rehabilitation Journal, 16(4), 11–23.',
    url: 'https://doi.org/10.1037/h0095655',
  },
]
