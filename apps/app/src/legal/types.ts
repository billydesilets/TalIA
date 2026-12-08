export interface Section {
  titre: string;
  /** Chaque entrée est un paragraphe. Une entrée qui commence par « • » est affichée en puce. */
  texte: string[];
}

export interface TexteJuridique {
  titre: string;
  intro: string;
  sections: Section[];
}
