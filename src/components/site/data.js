import { PROJECT_CATALOG, STACK } from "@/data/portfolio";

import tenniskhelo_1 from "@/assets/tenniskhelo_1.png";
import tenniskhelo_2 from "@/assets/tenniskhelo_2.png";
import tenniskhelo_3 from "@/assets/tenniskhelo_3.png";
import tenniskhelo_4 from "@/assets/tenniskhelo_4.png";
import tenniskhelo_5 from "@/assets/tenniskhelo_5.png";
import tenniskhelo_6 from "@/assets/tenniskhelo_6.png";
import tenniskhelo_7 from "@/assets/tenniskhelo_7.png";
import tenniskhelo_8 from "@/assets/tenniskhelo_8.png";
import tenniskhelo_9 from "@/assets/tenniskhelo_9.png";
import tenniskhelo_10 from "@/assets/tenniskhelo_10.png";

import richestlife_1 from "@/assets/richestlife_1.png";
import richestlife_2 from "@/assets/richestlife_2.png";
import richestlife_3 from "@/assets/richestlife_3.png";
import richestlife_4 from "@/assets/richestlife_4.png";
import richestlife_5 from "@/assets/richestlife_5.png";
import richestlife_6 from "@/assets/richestlife_6.png";
import richestlife_7 from "@/assets/richestlife_7.png";
import richestlife_8 from "@/assets/richestlife_8.png";
import richestlife_9 from "@/assets/richestlife_9.png";
import richestlife_10 from "@/assets/richestlife_10.png";

import idmitra_1 from "@/assets/idmitra_1.png";
import idmitra_2 from "@/assets/idmitra_2.png";
import idmitra_3 from "@/assets/idmitra_3.png";
import idmitra_4 from "@/assets/idmitra_4.png";
import idmitra_5 from "@/assets/idmitra_5.png";
import idmitra_6 from "@/assets/idmitra_6.png";
import idmitra_7 from "@/assets/idmitra_7.png";
import idmitra_8 from "@/assets/idmitra_8.png";
import idmitra_9 from "@/assets/idmitra_9.png";
import idmitra_10 from "@/assets/idmitra_10.png";

import safegent_1 from "@/assets/safegent_1.png";
import safegent_2 from "@/assets/safegent_2.png";
import safegent_3 from "@/assets/safegent_3.png";
import safegent_4 from "@/assets/safegent_4.png";
import safegent_5 from "@/assets/safegent_5.png";
import safegent_6 from "@/assets/safegent_6.png";
import safegent_7 from "@/assets/safegent_7.png";
import safegent_8 from "@/assets/safegent_8.png";
import safegent_9 from "@/assets/safegent_9.png";
import safegent_10 from "@/assets/safegent_10.png";

import ghpjaipur_1 from "@/assets/ghpjaipur_1.png";
import ghpjaipur_2 from "@/assets/ghpjaipur_2.png";
import ghpjaipur_3 from "@/assets/ghpjaipur_3.png";
import ghpjaipur_4 from "@/assets/ghpjaipur_4.png";
import ghpjaipur_5 from "@/assets/ghpjaipur_5.png";
import ghpjaipur_6 from "@/assets/ghpjaipur_6.png";
import ghpjaipur_7 from "@/assets/ghpjaipur_7.png";
import ghpjaipur_8 from "@/assets/ghpjaipur_8.png";
import ghpjaipur_9 from "@/assets/ghpjaipur_9.png";
import ghpjaipur_10 from "@/assets/ghpjaipur_10.png";

const PROJECT_IMAGES = {
  tenniskhelo: [
    tenniskhelo_1,
    tenniskhelo_2,
    tenniskhelo_3,
    tenniskhelo_4,
    tenniskhelo_5,
    tenniskhelo_6,
    tenniskhelo_7,
    tenniskhelo_8,
    tenniskhelo_9,
    tenniskhelo_10,
  ],
  richestlife: [
    richestlife_1,
    richestlife_2,
    richestlife_3,
    richestlife_4,
    richestlife_5,
    richestlife_6,
    richestlife_7,
    richestlife_8,
    richestlife_9,
    richestlife_10,
  ],
  idmitra: [
    idmitra_1,
    idmitra_2,
    idmitra_3,
    idmitra_4,
    idmitra_5,
    idmitra_6,
    idmitra_7,
    idmitra_8,
    idmitra_9,
    idmitra_10,
  ],
  safegent: [
    safegent_1,
    safegent_2,
    safegent_3,
    safegent_4,
    safegent_5,
    safegent_6,
    safegent_7,
    safegent_8,
    safegent_9,
    safegent_10,
  ],
  ghpjaipur: [
    ghpjaipur_1,
    ghpjaipur_2,
    ghpjaipur_3,
    ghpjaipur_4,
    ghpjaipur_5,
    ghpjaipur_6,
    ghpjaipur_7,
    ghpjaipur_8,
    ghpjaipur_9,
    ghpjaipur_10,
  ],
};

/** Canonical project list hydrated with static Vite asset URLs. */
export const PROJECTS = PROJECT_CATALOG.map((project) => {
  const images = PROJECT_IMAGES[project.id] ?? [];
  return {
    ...project,
    image: images[0],
    images,
  };
});

export { STACK };
