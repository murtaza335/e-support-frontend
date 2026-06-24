import {create} from "zustand";
import type { getUserMetadata} from "~/types/responseTypes/userResponses/metadata";

interface UserState {
    metadata: getUserMetadata | null;
    isLoaded: boolean;
    setMetadata: (metadata: getUserMetadata) => void;
    hydrateMetadata: (metadata: getUserMetadata | null) => void;
    clearMetadata: () => void;
    setIsLoaded: (isLoaded: boolean) => void;
    updateSecurityCodesStatus: (status: number) => void;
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
    updateSecurityCodesStatus: (status: number) => set((state) => {
    // If metadata doesn't exist, return an empty object (Zustand Partial state)
    if (!state.metadata) return {}; 
    
    return {
        metadata: {
            ...state.metadata,
            user: {
                ...state.metadata.user,
                // Match your exact type definition property name here:
                isCodeGenerated: status 
            }
        }
    };
}),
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