'use client';

import { useEffect, useRef, useState } from 'react';
import { useUserStore } from '~/store/user-metadata-store';
import { api } from '~/trpc/react';

export function useSecurityCodes() {
  const metadata = useUserStore((state) => state.metadata);
  const user = metadata?.user;
  const userLoaded = useUserStore((state) => state.isLoaded);
  
  const [codes, setCodes] = useState<string[]>([]);
  const [showModal, setShowModal] = useState(false);
  const hasFetchedRef = useRef(false);

  const codesMetadata = Number(user?.isCodeGenerated ?? -1);
  const shouldTrigger = userLoaded && !!user && codesMetadata === 0;

  const {
    mutate: generateCodes,
    isError,
    reset,
  } = api.auth.generateCodes.useMutation({
    onSuccess: (res) => {
      const newCodes = res.data?.codes ?? [];
      setCodes(newCodes);
    },
    onError: (err) => {
      console.error('❌ Failed to generate codes:', err);
    },
  });

  useEffect(() => {
    if (shouldTrigger && !hasFetchedRef.current) {
      hasFetchedRef.current = true;
      setShowModal(true);
      generateCodes();
    }
  }, [shouldTrigger, generateCodes]);

  const retry = () => {
    hasFetchedRef.current = false;
    reset();
  };

  return {
    showModal,
    setShowModal,
    isError,
    codes,
    retry,
    userLoaded,
  };
}
