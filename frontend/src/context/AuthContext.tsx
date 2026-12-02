import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  ReactNode,
} from 'react';
import { AuthResponse, UserDto, LoginRequest, RegisterJobSeekerRequest, RegisterCompanyRequest } from '../types';
import axiosInstance, { extractData } from '../api/axiosInstance';

interface AuthContextType {
  user: UserDto | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: LoginRequest) => Promise<void>;
  registerJobSeeker: (data: RegisterJobSeekerRequest) => Promise<void>;
  registerCompany: (data: RegisterCompanyRequest) => Promise<void>;
  logout: () => void;
  updateUser: (user: UserDto) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserDto | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize from localStorage
  useEffect(() => {
    const storedAccessToken = localStorage.getItem('accessToken');
    const storedRefreshToken = localStorage.getItem('refreshToken');
    const storedUser = localStorage.getItem('user');

    if (storedAccessToken && storedUser) {
      setAccessToken(storedAccessToken);
      setRefreshToken(storedRefreshToken);
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        clearAuth();
      }
    }
    setIsLoading(false);
  }, []);

  const storeAuth = (authResponse: AuthResponse) => {
    const { accessToken: at, refreshToken: rt, user: u } = authResponse;
    localStorage.setItem('accessToken', at);
    localStorage.setItem('refreshToken', rt ?? '');
    localStorage.setItem('user', JSON.stringify(u));
    setAccessToken(at);
    setRefreshToken(rt);
    setUser(u);
  };

  const clearAuth = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    setAccessToken(null);
    setRefreshToken(null);
    setUser(null);
  };

  const login = useCallback(async (credentials: LoginRequest) => {
    const response = await axiosInstance.post('/auth/login', credentials);
    const authData = extractData<AuthResponse>(response);
    storeAuth(authData);
  }, []);

  const registerJobSeeker = useCallback(async (data: RegisterJobSeekerRequest) => {
    const response = await axiosInstance.post('/auth/register/job-seeker', data);
    const authData = extractData<AuthResponse>(response);
    storeAuth(authData);
  }, []);

  const registerCompany = useCallback(async (data: RegisterCompanyRequest) => {
    const response = await axiosInstance.post('/auth/register/company', data);
    const authData = extractData<AuthResponse>(response);
    storeAuth(authData);
  }, []);

  const logout = useCallback(() => {
    clearAuth();
    window.location.href = '/login';
  }, []);

  const updateUser = useCallback((updatedUser: UserDto) => {
    setUser(updatedUser);
    localStorage.setItem('user', JSON.stringify(updatedUser));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        refreshToken,
        isAuthenticated: !!user && !!accessToken,
        isLoading,
        login,
        registerJobSeeker,
        registerCompany,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
