'use client'

import { useSecurityCodes } from "~/hooks/securityCodes";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import '~/styles/globals.css';
import Loader from '~/app/_components/Loader';
import { api } from '~/trpc/react';
import SecurityCodeHandler from "~/app/_components/securityCodes/SecurityCodesPopupHandler";
import TicketsOnDash from "~/app/_components/tickets/TicketsOnDash";
import Unauthorized from "~/app/_components/unauthorized/unauthorized";
import ErrorLoading from "~/app/_components/unauthorized/errorLoading";
import { useUserStore } from "~/store/user-metadata-store";

export default function ManagerPage() {
  const router = useRouter();
  const { showModal, setShowModal, isError, codes, retry } = useSecurityCodes();

  // Pagination State tracking
  const [page, setPage] = useState<number>(1);
  const [limit] = useState<number>(30);

  const metadata = useUserStore((state) => state.metadata);
  const user = metadata?.user;
  const isLoaded = useUserStore((state) => state.isLoaded);
  const isSignedIn = useUserStore((state) => state.isSignedIn());
  const isManager = useUserStore((state) => state.isManager());

  const hasTeams = user?.teams && user.teams.length > 0;

  const teamId = typeof document !== 'undefined' ? document.cookie.split('; ').find(row => row.startsWith('selected_team_id='))?.split('=')[1] : null;
  
  // Mandatory Action Item #5: Reset page configuration if context teamId drops/changes
  useEffect(() => {
    setPage(1);
  }, [teamId]);

  const { data: response, isLoading: ticketsLoading, error: ticketsError } = api.managerDash.getTeamComplaints.useQuery(
    { 
      teamId,
      page,
      limit
    },
    {
      enabled: isLoaded && isSignedIn && isManager && !!hasTeams,
    }
  );

  // Safe destructuring of structured paginated response
  const complaints = response?.data?.complaints ?? [];
  const pagination = response?.data?.pagination;

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.push('/');
    }
  }, [isLoaded, isSignedIn, router]);

  if (!isLoaded) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader />
        <p className="text-gray-500 pl-5">Please wait, while we authorize you...</p>
      </div>
    );
  }

  if (!isSignedIn) {
    return null;
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader />
      </div>
    );
  }

  if (isManager === false) {
    return <Unauthorized />;
  }

  if (!hasTeams) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 p-4 text-center">
        <div className="max-w-md rounded-lg bg-white p-6 shadow-md">
          <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <h2 className="text-xl font-semibold text-gray-800 mb-2">No Teams Assigned</h2>
          <p className="text-gray-600">You do not have any operational teams assigned to your account yet. Please contact administration.</p>
        </div>
      </div>
    );
  }

  if (ticketsError) {
    return <ErrorLoading />;
  }

  return (
    <div className="flex h-[100%] w-[100%] overflow-x-hidden">
      <SecurityCodeHandler
        showModal={showModal}
        setShowModal={setShowModal}
        codes={codes}
        isError={isError}
        retry={retry}
      />

      <main className="flex-1 bg-white overflow-y-hidden mr-auto ml-auto pb-20">
        <TicketsOnDash 
          tickets={complaints} 
          isLoading={ticketsLoading} 
          pagination={pagination}
          onPageChange={setPage}
        />
      </main>
    </div>
  );
}