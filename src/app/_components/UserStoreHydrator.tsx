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
    useUserStore.setState({
      metadata,
      isLoaded: true,
    });
    initialized.current = true;
  }

  return <>{children}</>;
}
