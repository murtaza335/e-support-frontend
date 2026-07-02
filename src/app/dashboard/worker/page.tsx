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

export default function WorkerPage() {
  const router = useRouter();
  const { showModal, setShowModal, isError, codes, retry } = useSecurityCodes();

  // 1. Pagination State
  const [page, setPage] = useState<number>(1);
  const [limit] = useState<number>(30);

  // Fetch user metadata and helper functions from your store
  const metadata = useUserStore((state) => state.metadata);
  const user = metadata?.user;
  const isLoaded = useUserStore((state) => state.isLoaded);
  const isSignedIn = useUserStore((state) => state.isSignedIn());
  const isWorker = useUserStore((state) => state.isWorker());

  // Check if the worker has at least one team
  const hasTeams = user?.teams && user.teams.length > 0;

  // Parse the cookie safely
  const teamId = typeof document !== 'undefined' ? document.cookie.split('; ').find(row => row.startsWith('selected_team_id='))?.split('=')[1] : null;

  // Reset page to 1 if teamId changes (Requirement #5 from report)
  useEffect(() => {
    setPage(1);
  }, [teamId]);

  // 2. Updated API query to pass pagination arguments
  const { data: response, isLoading: ticketsLoading, error: ticketsError } = api.workerDash.getWorkerTickets.useQuery(
    { 
      teamId,
      page,
      limit 
    },
    {
      enabled: isLoaded && isSignedIn && isWorker && !!hasTeams,
    }
  );

  // Destructure nested data safely from new payload structure
  const complaints = response?.data?.complaints ?? [];
  const pagination = response?.data?.pagination;

  // Redirect if not signed in once Clerk/Store is loaded
  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.push('/');
    }
  }, [isLoaded, isSignedIn, router]);

  // Loading State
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

  // User Hydration State
  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader />
      </div>
    );
  }

  // Role Gate: Must be a worker
  if (isWorker === false) {
    return <Unauthorized />;
  }

  // Team Gate: Must have at least 1 team assigned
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

  // API Error State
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
        {/* Pass downstream arrays, metrics, and state adjustments cleanly */}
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