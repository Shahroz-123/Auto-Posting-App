"use client";

import { createContext, useContext, ReactNode } from "react";
import { useAuth } from "@/components/AuthContext";

export type RoleType = "ADMIN" | "USER";

interface UserRoleContextType {
  role: RoleType;
  isAdmin: boolean;
  isUser: boolean;
}

const UserRoleContext = createContext<UserRoleContextType>({
  role: "USER",
  isAdmin: false,
  isUser: true,
});

export function UserRoleProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();

  const role: RoleType =
    user?.role === "ADMIN" ? "ADMIN" : "USER";

  return (
    <UserRoleContext.Provider
      value={{ role, isAdmin: role === "ADMIN", isUser: role === "USER" }}
    >
      {children}
    </UserRoleContext.Provider>
  );
}

export function useUserRole() {
  return useContext(UserRoleContext);
}
