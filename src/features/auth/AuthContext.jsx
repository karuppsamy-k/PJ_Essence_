import React, { createContext, useContext, useState } from 'react';
import { authService } from '../../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => authService.getCurrentUser());
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'signup'
  const [authContextMessage, setAuthContextMessage] = useState('');

  const login = async (email, password) => {
    const loggedIn = await authService.login(email, password);
    setUser(loggedIn);
    setIsAuthModalOpen(false);
    setAuthContextMessage('');
    return loggedIn;
  };

  const signup = async (name, email, password) => {
    const signedUp = await authService.signup(name, email, password);
    setUser(signedUp);
    setIsAuthModalOpen(false);
    setAuthContextMessage('');
    return signedUp;
  };

  const logout = async () => {
    await authService.logout();
    setUser(authService.getCurrentUser());
  };

  const openAuth = (mode = 'login', contextMessage = '') => {
    setAuthMode(mode);
    setAuthContextMessage(contextMessage || '');
    setIsAuthModalOpen(true);
  };

  const closeAuth = () => {
    setIsAuthModalOpen(false);
    setAuthContextMessage('');
  };

  const isAdmin = authService.isAdmin(user);
  const isAuthenticated = authService.isAuthenticated(user);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAdmin,
        isAuthenticated,
        login,
        signup,
        logout,
        openAuth,
        closeAuth,
        isAuthModalOpen,
        authMode,
        setAuthMode,
        authContextMessage,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
