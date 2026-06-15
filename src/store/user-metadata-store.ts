import {create} from "zustand";

// {
//   "exist": true,
//   "isCodeGenerated": 0,    // 0 = Needs to generate codes (Onboarding), 1 = Codes already generated
//   "id": "123e4567-e89b-12d3-a456-426614174000",
//   "firstName": "Jane",
//   "lastName": "Doe",
//   "email": "jane.doe@example.com",
//   "phone": "+923001234567",
//   "role": "manager",       // "admin" | "manager" | "worker" | "employee"
//   "department": "ICT-Support",
//   "designation": "5",      // Represents Team ID for Managers/Workers
//   "locationId": 81
// }

export type userMetadata = {
    user : {
    isCodeGenerated: number;
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    role: string;
    department: string;
    designation: string;
    locationId: number;
    teamId: number | null;
    teamName: string | null;
    }
}

interface UserState {
    metadata: userMetadata | null;
    isLoaded: boolean;
    setMetadata: (metadata: userMetadata) => void;
    hydrateMetadata: (metadata: userMetadata | null) => void;
    clearMetadata: () => void;
    setIsLoaded: (isLoaded: boolean) => void;
    getUserRole: () => string | null;
    isSignedIn: () => boolean;
    isAdmin: () => boolean;
    isManager: () => boolean;
    isEmployee: () => boolean;
    isWorker: () => boolean;
    hasRole: (role: string) => boolean;
}

export const useUserStore = create<UserState>((set, get) => ({
    metadata: null,
    isLoaded: false,
    setMetadata: (metadata) => set({ metadata, isLoaded: true }),
    hydrateMetadata: (metadata) => set({ metadata, isLoaded: true }),
    clearMetadata: () => set({ metadata: null, isLoaded: true }), // ← add isLoaded: true
    setIsLoaded: (isLoaded) => set({ isLoaded }),
    getUserRole: () => {
        return get().metadata?.user?.role ?? null;
    },
    isSignedIn: () => {
        return get().metadata !== null;
    },
    isAdmin: () => {
        return get().metadata?.user?.role === 'admin';
    },
    isManager: () => {
        return get().metadata?.user?.role === 'manager';
    },
    isEmployee: () => {
        return get().metadata?.user?.role === 'employee';
    },
    isWorker: () => {
        return get().metadata?.user?.role === 'worker';
    },
    hasRole: (role: string) => {
        return get().metadata?.user?.role === role;
    }
}));

// Custom hooks for components
export const useIsSignedIn = () => useUserStore((state) => state.metadata !== null);
export const useIsAdmin = () => useUserStore((state) => state.metadata?.user?.role === 'admin');
export const useIsManager = () => useUserStore((state) => state.metadata?.user?.role === 'manager');
export const useIsEmployee = () => useUserStore((state) => state.metadata?.user?.role === 'employee');
export const useIsWorker = () => useUserStore((state) => state.metadata?.user?.role === 'worker');
export const useUserRole = () => useUserStore((state) => state.metadata?.user?.role ?? null);
export const useUserMetadata = () => useUserStore((state) => state.metadata);
export const useHasRole = (role: string) => useUserStore((state) => state.metadata?.user?.role === role);