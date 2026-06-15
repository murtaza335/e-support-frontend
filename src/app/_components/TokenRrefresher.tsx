'use client';

import { useRouter } from 'next/navigation';
import { api } from '~/trpc/react';
import { useUserStore } from '~/store/user-metadata-store';

export async function TokenRefresher() {
    const router = useRouter();
    const setMetadata = useUserStore((state) => state.setMetadata);

    const { refetch: fetchMetadata } = api.users.getUserMetadata.useQuery(undefined, {
        enabled: false, // don't auto-run
        retry: false,
    });

    // const refresh = api.auth.refresh.useMutation({
    //     onSuccess: async () => {
    //         console.log("=== REFRESH SUCCESS, fetching metadata ===");
    //         try {
    //             const result = await fetchMetadata();
    //             console.log("fetchMetadata result:", result);
    //             console.log("fetchMetadata data:", result.data);
    //             if (result.data?.data?.user) {
    //                 setMetadata({ user: result.data.data.user });
    //                 console.log("=== METADATA SET ===");
    //             } else {
    //                 console.log("=== NO USER IN RESULT ===", result);
    //             }
    //         } catch (err) {
    //             console.error("=== FETCH METADATA FAILED ===", err);
    //         }
    //         router.refresh();
    //     },
    //     onError: (err) => {
    //         console.error("=== REFRESH FAILED ===", err);
    //         router.push('/signin');
    //     },
    // });

    // await refresh.mutate();

    return null;
}