import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiGet } from '../utils/api';

const MeContext = createContext({ me: null, refreshMe: () => Promise.resolve(), updateMe: () => {} });

export function MeProvider({ children }) {
  const [me, setMe] = useState(null);

  const refreshMe = useCallback(async () => {
    try {
      const data = await apiGet('/api/accounts/users/me/');
      if (data) setMe(data);
    } catch (_) {}
  }, []);

  /* Mise à jour optimiste immédiate — sans appel API */
  const updateMe = useCallback((patch) => {
    setMe((prev) => prev ? { ...prev, ...patch } : patch);
  }, []);

  useEffect(() => { refreshMe(); }, [refreshMe]);

  return (
    <MeContext.Provider value={{ me, refreshMe, updateMe }}>
      {children}
    </MeContext.Provider>
  );
}

export function useMe() {
  return useContext(MeContext);
}
