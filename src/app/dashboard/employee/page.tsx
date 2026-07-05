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

// Explicit type interface matching the newly scaled backend parameters
interface FilterState {
  priority: string;
  status: string;
  date: string;
  search: string;
  categoryId?: number;
  subCategoryId?: number;
  sortBy?: 'createdAt' | 'status' | 'priority';
  sortOrder?: 'asc' | 'desc';
}

export default function EmployeePage() {
  const router = useRouter();
  const { showModal, setShowModal, isError, codes, retry } = useSecurityCodes();

  // Pagination State tracking
  const [page, setPage] = useState<number>(1);
  const [limit] = useState<number>(30);
  
  // Updated Initial State to hold advanced backend fields cleanly
  const [filters, setFilters] = useState<FilterState>({
    priority: '',
    status: '',
    date: '', 
    search: '',
    categoryId: undefined,
    subCategoryId: undefined,
    sortBy: 'createdAt',
    sortOrder: 'desc'
  });

  const metadata = useUserStore((state) => state.metadata);
  const user = metadata?.user;
  const isLoaded = useUserStore((state) => state.isLoaded);
  const isSignedIn = useUserStore((state) => state.isSignedIn());
  const isEmployee = useUserStore((state) => state.isEmployee());

  // Hook completely mapped to your updated backend interface metrics
  const { 
    data: response, 
    isLoading: ticketsLoading, 
    isFetching: ticketsFetching, 
    error: ticketsError 
  } = api.dash.getComplainsEmp.useQuery(
    {
      page,
      limit,
      search: filters.search || undefined,
      status: filters.status ? [filters.status] : undefined, 
      priority: filters.priority ? [filters.priority] : undefined,
      date: filters.date || undefined,
      categoryId: filters.categoryId,
      subCategoryId: filters.subCategoryId,
      sortBy: filters.sortBy,
      sortOrder: filters.sortOrder,
    },
    {
      enabled: isLoaded && isSignedIn && isEmployee,
      placeholderData: (previousData) => previousData, 
    }
  );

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

  if (isEmployee === false) {
    return <Unauthorized />;
  }

  if (ticketsError) {
    return <ErrorLoading />;
  }

  const handleFilterChange = (newFilters: FilterState) => {
    setFilters(newFilters);
    setPage(1); 
  };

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
          isLoading={ticketsLoading || ticketsFetching}
          pagination={pagination}
          onPageChange={setPage}
          filters={filters}
          onFiltersChange={handleFilterChange}
        />
      </main>
    </div>
  );
}