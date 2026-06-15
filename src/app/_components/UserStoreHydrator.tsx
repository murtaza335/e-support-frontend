'use client';

import { useRef } from 'react';
import { useUserStore, type userMetadata } from '~/store/user-metadata-store';

export function UserStoreHydrator({
  metadata,
  children
}: {
  metadata: userMetadata | null;
  children: React.ReactNode
}) {
  const initialized = useRef(false);

  if (!initialized.current) {
    // Synchronously write server data into the store instance before rendering
    console.log("UserStoreHydrator received:", metadata);
    useUserStore.setState({
      metadata,
      isLoaded: true,
    });
    initialized.current = true;
  }

  return <>{children}</>;
}
