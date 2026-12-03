"use client";

import { useState } from "react";

import { Button, ErrorState, Skeleton } from "~/components/ui";
import { useMetadata } from "~/features/permissions/hooks";

import { BackupCodesDialog } from "./BackupCodes";
import { ChangePasswordForm } from "./ChangePasswordForm";

const Row = ({ label, value }: { label: string; value: string | null | undefined }) => (
  <div className="py-2 sm:grid sm:grid-cols-3 sm:gap-4">
    <dt className="text-sm text-gray-500">{label}</dt>
    <dd className="text-sm text-gray-900 sm:col-span-2">{(value ?? "") === "" ? "—" : value}</dd>
  </div>
);

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="rounded-lg border border-gray-200 bg-white p-4 sm:p-5">
    <h2 className="mb-3 text-base font-semibold text-gray-900">{title}</h2>
    {children}
  </section>
);

export function ProfileScreen() {
  const metadata = useMetadata();
  const [codesOpen, setCodesOpen] = useState(false);

  if (metadata.isPending) return <Skeleton className="h-64 w-full max-w-3xl" />;
  // A failed background refresh keeps the data we have: the dialog may be showing one-time codes.
  if (!metadata.data) return <ErrorState onRetry={() => void metadata.refetch()} />;
  const { user, isCodeGenerated } = metadata.data;

  return (
    <div className="max-w-3xl space-y-5">
      <h1 className="text-xl font-semibold text-gray-900">My profile</h1>

      <Section title="Your details">
        <dl className="divide-y divide-gray-100">
          <Row label="Name" value={`${user.firstName} ${user.lastName}`.trim()} />
          <Row label="Email" value={user.email} />
          <Row label="Phone" value={user.phone} />
          <Row label="Directorate" value={user.directorate} />
          <Row label="Designation" value={user.designation} />
          <Row label="Office" value={user.officeNumber} />
          <Row label="Location" value={user.location?.name} />
        </dl>
        <p className="mt-2 text-xs text-gray-500">To change these details, contact the administrator.</p>
      </Section>

      <Section title="Password">
        <ChangePasswordForm />
      </Section>

      <Section title="Backup security codes">
        <p className="mb-3 text-sm text-gray-600">
          {isCodeGenerated ? "You have backup codes. Creating new ones replaces the old ones." : "You have not created backup codes yet."}
        </p>
        <Button variant="secondary" onClick={() => setCodesOpen(true)}>
          {isCodeGenerated ? "Create new codes" : "Create codes"}
        </Button>
        <BackupCodesDialog open={codesOpen} hadCodes={isCodeGenerated} onClose={() => setCodesOpen(false)} />
      </Section>
    </div>
  );
}
