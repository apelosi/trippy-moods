import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "./queryClient";

interface User {
  id: string;
  email: string;
  name: string | null;
  emailConfirmed: boolean;
  colorPreference: string | null;
  dateRegistered: string;
}

interface AuthContextType {
  user: User | null;
  greeting: string;
  isLoading: boolean;
  isAuthenticated: boolean;
  needsEmailConfirmation: boolean;
  needsName: boolean;
  login: (email: string, password: string, rememberMe: boolean) => Promise<void>;
  signup: (email: string, password: string) => Promise<{ emailSent: boolean }>;
  logout: () => Promise<void>;
  resendConfirmation: () => Promise<void>;
  confirmEmail: (token: string) => Promise<void>;
  setName: (name: string) => Promise<void>;
  updateColorPreference: (color: string) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string, confirmPassword: string) => Promise<void>;
  deleteAccount: (password: string) => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  resetPassword: (token: string, newPassword: string, confirmPassword: string) => Promise<void>;
  refetch: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  
  const { data, isLoading, refetch } = useQuery<{ user: User; greeting: string }>({
    queryKey: ["/api/auth/me"],
    retry: false,
  });

  const user = data?.user ?? null;
  const greeting = data?.greeting ?? "";
  const isAuthenticated = !!user;
  const needsEmailConfirmation = isAuthenticated && !user.emailConfirmed;
  const needsName = isAuthenticated && user.emailConfirmed && !user.name;

  const loginMutation = useMutation({
    mutationFn: async ({ email, password, rememberMe }: { email: string; password: string; rememberMe: boolean }) => {
      return apiRequest("/api/auth/login", "POST", { email, password, rememberMe });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
    },
  });

  const signupMutation = useMutation({
    mutationFn: async ({ email, password }: { email: string; password: string }) => {
      const response = await apiRequest("/api/auth/signup", "POST", { email, password });
      return response.json() as Promise<{ user: User; emailSent: boolean }>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("/api/auth/logout", "POST");
    },
    onSuccess: () => {
      queryClient.setQueryData(["/api/auth/me"], null);
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
    },
  });

  const resendConfirmationMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("/api/auth/resend-confirmation", "POST");
    },
  });

  const confirmEmailMutation = useMutation({
    mutationFn: async (token: string) => {
      return apiRequest("/api/auth/confirm-email", "POST", { token });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
    },
  });

  const setNameMutation = useMutation({
    mutationFn: async (name: string) => {
      return apiRequest("/api/auth/set-name", "POST", { name });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
    },
  });

  const updateColorMutation = useMutation({
    mutationFn: async (colorPreference: string) => {
      return apiRequest("/api/auth/color-preference", "PATCH", { colorPreference });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: async ({ currentPassword, newPassword, confirmPassword }: { currentPassword: string; newPassword: string; confirmPassword: string }) => {
      return apiRequest("/api/auth/change-password", "POST", { currentPassword, newPassword, confirmPassword });
    },
  });

  const deleteAccountMutation = useMutation({
    mutationFn: async (password: string) => {
      return apiRequest("/api/auth/delete-account", "DELETE", { password });
    },
    onSuccess: () => {
      queryClient.setQueryData(["/api/auth/me"], null);
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
    },
  });

  const forgotPasswordMutation = useMutation({
    mutationFn: async (email: string) => {
      return apiRequest("/api/auth/forgot-password", "POST", { email });
    },
  });

  const resetPasswordMutation = useMutation({
    mutationFn: async ({ token, newPassword, confirmPassword }: { token: string; newPassword: string; confirmPassword: string }) => {
      return apiRequest("/api/auth/reset-password", "POST", { token, newPassword, confirmPassword });
    },
  });

  const value: AuthContextType = {
    user,
    greeting,
    isLoading,
    isAuthenticated,
    needsEmailConfirmation,
    needsName,
    login: async (email, password, rememberMe) => {
      await loginMutation.mutateAsync({ email, password, rememberMe });
    },
    signup: async (email, password) => {
      const result = await signupMutation.mutateAsync({ email, password });
      return { emailSent: result.emailSent };
    },
    logout: async () => {
      await logoutMutation.mutateAsync();
    },
    resendConfirmation: async () => {
      await resendConfirmationMutation.mutateAsync();
    },
    confirmEmail: async (token) => {
      await confirmEmailMutation.mutateAsync(token);
    },
    setName: async (name) => {
      await setNameMutation.mutateAsync(name);
    },
    updateColorPreference: async (color) => {
      await updateColorMutation.mutateAsync(color);
    },
    changePassword: async (currentPassword, newPassword, confirmPassword) => {
      await changePasswordMutation.mutateAsync({ currentPassword, newPassword, confirmPassword });
    },
    deleteAccount: async (password) => {
      await deleteAccountMutation.mutateAsync(password);
    },
    forgotPassword: async (email) => {
      await forgotPasswordMutation.mutateAsync(email);
    },
    resetPassword: async (token, newPassword, confirmPassword) => {
      await resetPasswordMutation.mutateAsync({ token, newPassword, confirmPassword });
    },
    refetch,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
