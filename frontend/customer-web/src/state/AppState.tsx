import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, type CartData, type SiteSettings } from '../lib/api';

export type Lang = 'en' | 'bn';

interface AppStateContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (en: string, bn?: string | null) => string;
  cart: CartData | null;
  cartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  menuOpen: boolean;
  openMenu: () => void;
  closeMenu: () => void;
  refreshCart: () => Promise<void>;
  addToCart: (variantId: string, quantity?: number) => Promise<void>;
  updateCartItem: (itemId: string, quantity: number) => Promise<void>;
  removeCartItem: (itemId: string) => Promise<void>;
  settings: SiteSettings | null;
  setSettings: (s: SiteSettings) => void;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem('lang') as Lang) || 'en');
  const [cart, setCart] = useState<CartData | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [settings, setSettings] = useState<SiteSettings | null>(null);

  useEffect(() => {
    document.body.setAttribute('data-lang', lang);
    localStorage.setItem('lang', lang);
  }, [lang]);

  const setLang = useCallback((l: Lang) => setLangState(l), []);
  const t = useCallback(
    (en: string, bn?: string | null) => (lang === 'bn' && bn ? bn : en),
    [lang]
  );

  const refreshCart = useCallback(async () => {
    try {
      const data = await api.getCart();
      setCart(data);
    } catch (e) {
      console.error(e);
    }
  }, []);

  const addToCart = useCallback(async (variantId: string, quantity = 1) => {
    const data = await api.addToCart(variantId, quantity);
    setCart(data);
    setCartOpen(true);
  }, []);

  const updateCartItem = useCallback(async (itemId: string, quantity: number) => {
    const data = await api.updateCartItem(itemId, quantity);
    setCart(data);
  }, []);

  const removeCartItem = useCallback(async (itemId: string) => {
    const data = await api.removeCartItem(itemId);
    setCart(data);
  }, []);

  useEffect(() => {
    void refreshCart();
  }, [refreshCart]);

  const value: AppStateContextValue = useMemo(
    () => ({
      lang, setLang, t,
      cart, cartOpen,
      openCart: () => setCartOpen(true),
      closeCart: () => setCartOpen(false),
      menuOpen,
      openMenu: () => setMenuOpen(true),
      closeMenu: () => setMenuOpen(false),
      refreshCart, addToCart, updateCartItem, removeCartItem,
      settings, setSettings,
    }),
    [lang, setLang, t, cart, cartOpen, menuOpen, refreshCart, addToCart, updateCartItem, removeCartItem, settings]
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used within AppStateProvider');
  return ctx;
}
