import {
  Coffee,
  Croissant,
  CupSoda,
  Droplets,
  IceCreamBowl,
  Leaf,
  Sandwich,
  Sparkles,
  Utensils,
} from 'lucide-react';
import type React from 'react';

export interface CategoryVisual {
  bg: string;
  accent: string;
  badgeBg: string;
  badgeText: string;
  icon: React.ComponentType<{ className?: string }>;
}

const VISUAL_MAP: Record<string, CategoryVisual> = {
  Coffee: {
    bg: 'from-[#F6EFE6] via-[#EFE2D1] to-[#E5D1B8]',
    accent: 'text-[#6B3E21]',
    badgeBg: 'bg-[#F5E9DA]',
    badgeText: 'text-[#6B3E21]',
    icon: Coffee,
  },
  'Non Coffee': {
    bg: 'from-[#EAF5EE] via-[#D8EDE0] to-[#C5E2D0]',
    accent: 'text-[#14654A]',
    badgeBg: 'bg-[#E3F3EA]',
    badgeText: 'text-[#14654A]',
    icon: CupSoda,
  },
  Tea: {
    bg: 'from-[#FEF6E4] via-[#FDE9C4] to-[#FBDAA0]',
    accent: 'text-[#9A5B06]',
    badgeBg: 'bg-[#FEF1D4]',
    badgeText: 'text-[#9A5B06]',
    icon: Leaf,
  },
  Pastry: {
    bg: 'from-[#FDF2E3] via-[#FAE1C3] to-[#F5CFA2]',
    accent: 'text-[#9C4A1A]',
    badgeBg: 'bg-[#FCEAD3]',
    badgeText: 'text-[#9C4A1A]',
    icon: Croissant,
  },
  Bread: {
    bg: 'from-[#FAF1E4] via-[#F2E0C8] to-[#E8CCA8]',
    accent: 'text-[#7C461B]',
    badgeBg: 'bg-[#F6E8D6]',
    badgeText: 'text-[#7C461B]',
    icon: Sandwich,
  },
  Waffle: {
    bg: 'from-[#FFF1E6] via-[#FDE0C8] to-[#FACDA8]',
    accent: 'text-[#A8431B]',
    badgeBg: 'bg-[#FCE6D4]',
    badgeText: 'text-[#A8431B]',
    icon: Sparkles,
  },
  Pudding: {
    bg: 'from-[#F6EEFA] via-[#EADAF4] to-[#DEC5EC]',
    accent: 'text-[#6B3587]',
    badgeBg: 'bg-[#F1E4F8]',
    badgeText: 'text-[#6B3587]',
    icon: IceCreamBowl,
  },
  Bottle: {
    bg: 'from-[#E9F5FC] via-[#D5ECFA] to-[#BFE1F6]',
    accent: 'text-[#155E8A]',
    badgeBg: 'bg-[#E1F2FC]',
    badgeText: 'text-[#155E8A]',
    icon: Droplets,
  },
};

export function getCategoryVisual(category: string): CategoryVisual {
  return (
    VISUAL_MAP[category] ?? {
      bg: 'from-[#EDF4F0] via-[#DFECE5] to-[#CFE2D8]',
      accent: 'text-[#0F6B54]',
      badgeBg: 'bg-[#E6F3EC]',
      badgeText: 'text-[#0F6B54]',
      icon: Utensils,
    }
  );
}
