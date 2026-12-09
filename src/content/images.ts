import type { StaticImageData } from "next/image";
import salleGala from "../../public/images/hero/salle-gala.webp";
import adolescentsSourire from "../../public/images/gala/adolescents-sourire.webp";
import amisEglise from "../../public/images/gala/amis-eglise.webp";
import groupeJoie from "../../public/images/gala/groupe-joie.webp";
import jeuneTenue from "../../public/images/gala/jeune-tenue.webp";
import defileLigne from "../../public/images/fashion/defile-ligne.webp";
import tapisRougeJeune from "../../public/images/fashion/tapis-rouge-jeune.webp";
import tapisRougeTenue from "../../public/images/fashion/tapis-rouge-tenue.webp";
import robeSoiree from "../../public/images/fashion/robe-soiree.webp";
import tapisRougeHonneur from "../../public/images/podium/tapis-rouge-honneur.webp";
import podiumDefile from "../../public/images/podium/podium-defile.webp";
import tableGala from "../../public/images/decoration/table-gala.webp";
import archeEntree from "../../public/images/decoration/arche-entree.webp";
import soireeMasques from "../../public/images/gallery/soiree-masques.webp";
import pisteDanse from "../../public/images/gallery/piste-danse.webp";

export type Photo = { src: StaticImageData; alt: string };

export const images = {
  hero: { src: salleGala, alt: "Salle de gala décorée de roses saumon et ivoire, tables dressées et lustres allumés" },
  adolescents: { src: adolescentsSourire, alt: "Deux adolescents qui éclatent de rire, côte à côte" },
  amis: { src: amisEglise, alt: "Trois jeunes amis souriants devant une église en briques" },
  groupe: { src: groupeJoie, alt: "Groupe de jeunes en t-shirts blancs qui dansent et chantent ensemble" },
  jeune: { src: jeuneTenue, alt: "Adolescent en tenue traditionnelle verte et toque brodée, souriant" },
  defile: { src: defileLigne, alt: "Mannequins en tenues colorées alignés au bord d'un podium éclairé" },
  tapisJeune: { src: tapisRougeJeune, alt: "Jeune fille en pagne doré qui défile sur un tapis rouge" },
  tapisTenue: { src: tapisRougeTenue, alt: "Jeune homme en tenue imprimée qui défile sur un tapis rouge, canne à la main" },
  robe: { src: robeSoiree, alt: "Jeune femme en robe de soirée verte brodée, éventail à la main" },
  honneur: { src: tapisRougeHonneur, alt: "Lauréat en toge bleue debout sur un tapis rouge" },
  podium: { src: podiumDefile, alt: "Podium de défilé ivoire bordé de fleurs saumon, face à un rideau éclairé" },
  table: { src: tableGala, alt: "Table de gala : roses saumon et ivoire, serviette nouée d'un ruban mocha, bougies" },
  arche: { src: archeEntree, alt: "Arche de roses et de plumes à l'entrée de la salle, lanternes allumées" },
  masques: { src: soireeMasques, alt: "Jeune femme en robe bleue qui rit, masque vert, guirlandes lumineuses" },
  piste: { src: pisteDanse, alt: "Foule qui danse sous les lumières d'une soirée" },
} satisfies Record<string, Photo>;
