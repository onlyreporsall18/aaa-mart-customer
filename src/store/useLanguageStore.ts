"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type AppLanguage = "en" | "te";

interface LanguageStoreState {
  language: AppLanguage;
  _hasHydrated: boolean;
  setHasHydrated: (hydrated: boolean) => void;
  setLanguage: (lang: AppLanguage) => void;
  toggleLanguage: () => void;
}

export const useLanguageStore = create<LanguageStoreState>()(
  persist(
    (set) => ({
      language: "en",
      _hasHydrated: false,
      setHasHydrated: (hydrated) => set({ _hasHydrated: hydrated }),
      setLanguage: (language) => set({ language }),
      toggleLanguage: () =>
        set((state) => ({
          language: state.language === "en" ? "te" : "en",
        })),
    }),
    {
      name: "aaa-mart-lang",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ language: state.language }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);

/**
 * Returns Telugu text when active and available, falling back cleanly to English.
 */
export function getLocalizedText(
  english: string,
  telugu: string | null | undefined,
  language: AppLanguage
): string {
  if (language === "te" && telugu && telugu.trim().length > 0) {
    return telugu;
  }
  return english;
}

export const UI_COPY = {
  en: {
    brandSubtitle: "15-min delivery",
    location: "Amalapuram · 533201",
    searchPlaceholder: "Search groceries, vegetables, milk...",
    searchLabel: "Search products",
    home: "Home",
    categories: "Categories",
    cart: "Cart",
    orders: "Orders",
    login: "Login",
    account: "Profile",
    noSearchResults: "No matching products found",
    viewAllResults: "See all results",
  },
  te: {
    brandSubtitle: "15 నిమిషాల్లో డెలివరీ",
    location: "అమలాపురం · 533201",
    searchPlaceholder: "కూరగాయలు, పాలు, కిరాణా వెతకండి...",
    searchLabel: "ఉత్పత్తులను వెతకండి",
    home: "హోమ్",
    categories: "వర్గాలు",
    cart: "కార్ట్",
    orders: "ఆర్డర్లు",
    login: "లాగిన్",
    account: "ప్రొఫైల్",
    noSearchResults: "సరిపోయే ఉత్పత్తులు లేవు",
    viewAllResults: "అన్నీ చూడండి",
  },
} as const;
