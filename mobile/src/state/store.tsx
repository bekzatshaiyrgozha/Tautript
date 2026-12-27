import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type FavoriteKind = 'mountains' | 'routes' | 'tours';

type Profile = { avatarUri: string | null };
type Favorites = Record<FavoriteKind, string[]>;
type State = { profile: Profile; favorites: Favorites; favoriteCompanies: string[]; checked: string[] };

const STORAGE_KEY = 'tautrip:v1';
const INITIAL: State = {
  profile: { avatarUri: null },
  favorites: { mountains: [], routes: [], tours: [] },
  favoriteCompanies: [],
  checked: [],
};

type Store = State & {
  setAvatar: (uri: string | null) => void;
  toggleFavorite: (kind: FavoriteKind, id: string) => void;
  isFavorite: (kind: FavoriteKind, id: string) => boolean;
  /** Saved tour companies (CompanyId), shown on the Favorites "Companies" tab */
  favoriteCompanies: string[];
  toggleFavoriteCompany: (id: string) => void;
  isFavoriteCompany: (id: string) => boolean;
  /** Packing checklist ticks */
  checked: string[];
  toggleChecked: (id: string) => void;
  clearChecked: (ids: string[]) => void;
};

const StoreContext = createContext<Store | null>(null);

/** Profile photo and favorites, saved on the phone (AsyncStorage). */
export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(INITIAL);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = JSON.parse(raw) as Partial<State>;
        const profile = { ...INITIAL.profile, ...saved.profile };
        // Web blob: URLs die with the page, so an old one saved here would show a broken photo
        if (profile.avatarUri?.startsWith('blob:')) profile.avatarUri = null;
        setState({
          profile,
          favorites: { ...INITIAL.favorites, ...saved.favorites },
          favoriteCompanies: saved.favoriteCompanies ?? [],
          checked: saved.checked ?? [],
        });
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (loaded) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state, loaded]);

  const setAvatar = useCallback((avatarUri: string | null) => {
    setState((s) => ({ ...s, profile: { ...s.profile, avatarUri } }));
  }, []);

  const toggleFavorite = useCallback((kind: FavoriteKind, id: string) => {
    setState((s) => {
      const list = s.favorites[kind];
      const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
      return { ...s, favorites: { ...s.favorites, [kind]: next } };
    });
  }, []);

  const toggleFavoriteCompany = useCallback((id: string) => {
    setState((s) => {
      const list = s.favoriteCompanies;
      const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
      return { ...s, favoriteCompanies: next };
    });
  }, []);

  const toggleChecked = useCallback((id: string) => {
    setState((s) => ({ ...s, checked: s.checked.includes(id) ? s.checked.filter((x) => x !== id) : [...s.checked, id] }));
  }, []);

  const clearChecked = useCallback((ids: string[]) => {
    setState((s) => ({ ...s, checked: s.checked.filter((x) => !ids.includes(x)) }));
  }, []);

  const isFavorite = useCallback(
    (kind: FavoriteKind, id: string) => state.favorites[kind].includes(id),
    [state.favorites],
  );

  const isFavoriteCompany = useCallback((id: string) => state.favoriteCompanies.includes(id), [state.favoriteCompanies]);

  const value = useMemo(
    () => ({
      ...state,
      setAvatar,
      toggleFavorite,
      isFavorite,
      toggleFavoriteCompany,
      isFavoriteCompany,
      toggleChecked,
      clearChecked,
    }),
    [state, setAvatar, toggleFavorite, isFavorite, toggleFavoriteCompany, isFavoriteCompany, toggleChecked, clearChecked],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore must be used inside <StoreProvider>');
  return store;
}
