import { Activity, BookOpen, Bug, KeyRound, Network, Scale } from "lucide-react";
import type { LucideIcon } from "lucide-react";

/** Topic icon for each exam domain, shared by the Manual cards and the PBQ matching cards. */
export const DOMAIN_ICON: Record<number, LucideIcon> = { 1: KeyRound, 2: Bug, 3: Network, 4: Activity, 5: Scale };
export const domainIcon = (domain: number): LucideIcon => DOMAIN_ICON[domain] ?? BookOpen;
