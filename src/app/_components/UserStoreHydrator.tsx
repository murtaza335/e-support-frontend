'use client';

import { useRef } from 'react';
import { useUserStore } from '~/store/user-metadata-store';
import type { getUserMetadata } from '~/types/responseTypes/userResponses/metadata';

export function UserStoreHydrator({
  metadata,
  children
}: {
  metadata: getUserMetadata | null;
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
