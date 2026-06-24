'use client'

import { useSecurityCodes } from "~/hooks/securityCodes";
import { useEffect } from "react";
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
  const { showModal, setShowModal, isError, codes, retry,
  } = useSecurityCodes();
  const router = useRouter();


  // here we will make an api call to get the complaints created by the employee
  const { data: tickets, isLoading: ticketsLoading, error: ticketsError } = api.dash.getComplainsEmp.useQuery();

  const metadata = useUserStore((state) => state.metadata);
  const user = metadata?.user;
  const isLoaded = useUserStore((state) => state.isLoaded);
  const isSignedIn = useUserStore((state) => state.isSignedIn());
  const isEmployee = useUserStore((state) => state.isEmployee());
  


  // useeffect to redirect if not signed in: will run once the clerk is loaded completely
  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.push('/')
    }
  }, [isLoaded, isSignedIn, router])

  // add the check for the user loading from clerk
  // below 4 if's are used to handle the loading state, unauthorized access, and user role verification
  // and the same is being used in all the dashboard pages
  if (!isLoaded) {
    return <div className="flex min-h-screen items-center justify-center">
      <Loader />
      <p className="text-gray-500 pl-5">Please wait, while we authorize you...</p>
    </div>;
  }
  if (!isSignedIn) {
    // Redirect handled in useEffect
    return null
  }

  if (!user) {
    // Clerk user still hydrating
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
      {/* <Sidebar /> */}
      <SecurityCodeHandler
        showModal={showModal}
        setShowModal={setShowModal}
        codes={codes}
        isError={isError}
        retry={retry}
      />

      <main className="flex-1 bg-white overflow-y-hidden mr-auto ml-auto">

        {/* this is where the tickets will be displayed, this component has the tabs and the ticket cards */}
        <TicketsOnDash tickets={tickets?.data} isLoading={ticketsLoading} />

      </main>
    </div>
  );
};
