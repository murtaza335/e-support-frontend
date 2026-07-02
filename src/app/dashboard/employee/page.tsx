'use client'

import { useSecurityCodes } from "~/hooks/securityCodes";
import { useEffect, useState } from "react"; // Added useState
import { useRouter } from "next/navigation";
import React from "react";
import '~/styles/globals.css';
import Loader from '~/app/_components/Loader';
import { api } from '~/trpc/react';
import SecurityCodeHandler from "~/app/_components/securityCodes/SecurityCodesPopupHandler";
import TicketsOnDash from "~/app/_components/tickets/TicketsOnDash";
import Unauthorized from "~/app/_components/unauthorized/unauthorized";
import ErrorLoading from "~/app/_components/unauthorized/errorLoading";
import { useUserStore } from "~/store/user-metadata-store";

export default function EmployeePage() {
  const { showModal, setShowModal, isError, codes, retry } = useSecurityCodes();
  const router = useRouter();

  // 1. Pagination State
  const [page, setPage] = useState<number>(1);
  const [limit] = useState<number>(30);

  const metadata = useUserStore((state) => state.metadata);
  const user = metadata?.user;
  const isLoaded = useUserStore((state) => state.isLoaded);
  const isSignedIn = useUserStore((state) => state.isSignedIn());
  const isEmployee = useUserStore((state) => state.isEmployee());

  // 2. Pass down pagination states into the query call
  const { data: response, isLoading: ticketsLoading, error: ticketsError } = api.dash.getComplainsEmp.useQuery(
    { 
      page, 
      limit 
    },
    {
      enabled: isLoaded && isSignedIn && isEmployee,
    }
  );

  // Safe destructuring of structured paginated response
  const complaints = response?.data?.complaints ?? [];
  const pagination = response?.data?.pagination;

  // useeffect to redirect if not signed in: will run once the clerk is loaded completely
  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.push('/')
    }
  }, [isLoaded, isSignedIn, router])

  // add the check for the user loading from clerk
  if (!isLoaded) {
    return <div className="flex min-h-screen items-center justify-center">
      <Loader />
      <p className="text-gray-500 pl-5">Please wait, while we authorize you...</p>
    </div>;
  }
  if (!isSignedIn) {
    return null
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader />
      </div>
    )
  }

  if (isEmployee === false) {
    return <Unauthorized />
  }

  if (ticketsError) {
    return <ErrorLoading />;
  }

  return (
    <div className="flex min-h-screen overflow-x-hidden">
      <SecurityCodeHandler
        showModal={showModal}
        setShowModal={setShowModal}
        codes={codes}
        isError={isError}
        retry={retry}
      />

      <main className="flex-1 bg-white overflow-y-hidden mr-auto ml-auto">
        {/* Pass pagination configuration details to child UI layer */}
        <TicketsOnDash 
          tickets={complaints} 
          isLoading={ticketsLoading} 
          pagination={pagination}
          onPageChange={setPage}
        />
      </main>
    </div>
  );
};