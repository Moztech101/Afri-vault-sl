'use client';
import React, { createContext, useContext, useState, useEffect } from 'react';

interface FarmerContextType {
  farmer: any;
  loading: boolean;
  logout: () => void;
}

const FarmerContext = createContext<FarmerContextType>({
  farmer: null,
  loading: true,
  logout: () => {}
});

export function FarmerAuthProvider({ children }: { children: React.ReactNode }) {
  const [farmer, setFarmer] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('farmer_token') : null;
    if (token) {
      fetch('https://agrivault-api-486y.onrender.com/farmers/me', {
        headers: { Authorization: 'Bearer ' + token }
      }).then(r => r.json()).then(setFarmer).catch(() => localStorage.removeItem('farmer_token')).finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  return (
    <FarmerContext.Provider value={{ farmer, loading, logout: () => { localStorage.removeItem('farmer_token'); setFarmer(null); } }}>
      {children}
    </FarmerContext.Provider>
  );
}

export function useFarmerAuth() {
  return useContext(FarmerContext);
}
