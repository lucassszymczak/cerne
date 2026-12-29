// Cores das áreas no Novo Cerne (CLAUDE.md, seção Novo Cerne). Sempre com o nome escrito.
import type { Area } from "../jogo";

export const COR_AREA: Record<Area, string> = {
  trabalho: "#3E86F5", conhecimento: "#8B6CF6", financas: "#2FB36B", corpo: "#F07A3C",
  marido: "#E4466C", pai: "#EFA62F", fe: "#C458E0", lazer: "#25B8BE",
};
export const SEM_AREA = "#9A93AB";
export const corDaArea = (a?: Area | null) => (a ? COR_AREA[a] : SEM_AREA);

import { IconBriefcase, IconCoins, IconDeviceGamepad2, IconFlame, IconHeart, IconHorseToy, IconNotebook, IconRun } from "@tabler/icons-react";
/** Ícone de cada área (Tabler, de contorno). Sempre ao lado do nome. */
export const ICONE_AREA = {
  trabalho: IconBriefcase, conhecimento: IconNotebook, financas: IconCoins, corpo: IconRun,
  marido: IconHeart, pai: IconHorseToy, fe: IconFlame, lazer: IconDeviceGamepad2,
} as const;
