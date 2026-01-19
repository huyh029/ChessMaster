import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { playerApi, Player } from '../utils/api';

interface UserContextType {
  user: Player | null;
  loading: boolean;
  error: string | null;
  refreshUser: () => Promise<void>;
  updateUser: (updatedUser: Partial<Player>) => void;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export const useUser = () => {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};

interface UserProviderProps {
  children: ReactNode;
}

export const UserProvider: React.FC<UserProviderProps> = ({ children }) => {
  const [user, setUser] = useState<Player | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadUser = async () => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      setError(null);
      const response = await playerApi.me(token);
      setUser(response.player);
    } catch (err: any) {
      setError(err?.message || "Failed to load user profile");
      console.error("Failed to load user profile:", err);
    } finally {
      setLoading(false);
    }
  };

  const refreshUser = async () => {
    setLoading(true);
    await loadUser();
  };

  const updateUser = (updatedUser: Partial<Player>) => {
    if (user) {
      setUser({ ...user, ...updatedUser });
    }
  };

  useEffect(() => {
    loadUser();
  }, []);

  const value: UserContextType = {
    user,
    loading,
    error,
    refreshUser,
    updateUser,
  };

  return (
    <UserContext.Provider value={value}>
      {children}
    </UserContext.Provider>
  );
};