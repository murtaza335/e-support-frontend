"use client";

import { useState } from "react";
import { api } from "~/trpc/react";

// ─── Types ───────────────────────────────────────────────────────────────────

type Role = "employee" | "manager";

interface FormData {
    email: string;
    firstName: string;
    lastName: string;
    phone: string;
    role: Role;
    locationId?: number;
    teamId?: number;
    department?: string;
    designation?: string;
    officeNumber?: string;
}

interface CreatedUserData {
    userId: string;
    email: string;
    temporaryPassword: string;
}

interface ResponsePopupProps {
    success: boolean;
    message: string;
    userData?: CreatedUserData;
    onClose: () => void;
}

// ─── Response Popup ───────────────────────────────────────────────────────────

function ResponsePopup({ success, message, userData, onClose }: ResponsePopupProps) {
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        if (!userData) return;
        const text = `Email: ${userData.email}\nPassword: ${userData.temporaryPassword}`;
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            setCopied(false);
        }
    };

    return (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/40 backdrop-blur-sm">
            <div className="relative w-full max-w-sm rounded-2xl bg-white p-8 shadow-2xl">
                {/* Icon */}
                <div
                    className={`mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full ${success ? "bg-emerald-50" : "bg-red-50"
                        }`}
                >
                    {success ? (
                        <svg className="h-8 w-8 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                    ) : (
                        <svg className="h-8 w-8 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    )}
                </div>

                <h3 className="mb-2 text-center text-lg font-semibold text-gray-900">
                    {success ? "User Created" : "Something went wrong"}
                </h3>
                <p className="mb-6 text-center text-sm text-gray-500">{message}</p>

                {/* Credentials block */}
                {success && userData && (
                    <div className="mb-6 rounded-xl border border-gray-200 bg-gray-50 p-4">
                        <div className="space-y-2 text-sm">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-medium uppercase tracking-wide text-gray-400">
                                    Email
                                </span>
                                <span className="font-mono text-gray-800">{userData.email}</span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-medium uppercase tracking-wide text-gray-400">
                                    Password
                                </span>
                                <span className="font-mono text-gray-800">{userData.temporaryPassword}</span>
                            </div>
                        </div>

                        <button
                            onClick={handleCopy}
                            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-white py-2 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-100"
                        >
                            {copied ? (
                                <>
                                    <svg className="h-3.5 w-3.5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                    </svg>
                                    Copied
                                </>
                            ) : (
                                <>
                                    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                    </svg>
                                    Copy credentials
                                </>
                            )}
                        </button>
                    </div>
                )}

                <button
                    onClick={onClose}
                    className={`w-full rounded-xl py-2.5 text-sm font-medium text-white transition-colors ${success
                        ? "bg-emerald-500 hover:bg-emerald-600"
                        : "bg-red-500 hover:bg-red-600"
                        }`}
                >
                    {success ? "Done" : "Try again"}
                </button>
            </div>
        </div>
    );
}

// ─── Field components ─────────────────────────────────────────────────────────

function Label({ children, required }: { children: React.ReactNode; required?: boolean }) {
    return (
        <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-gray-500">
            {children}
            {required && <span className="ml-0.5 text-red-400">*</span>}
        </label>
    );
}

function Input({
    value,
    onChange,
    placeholder,
    type = "text",
    error,
}: {
    value: string;
    onChange: (v: string) => void;
    placeholder?: string;
    type?: string;
    error?: string;
}) {
    return (
        <div>
            <input
                type={type}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className={`w-full rounded-xl border px-4 py-2.5 text-sm text-gray-800 placeholder-gray-300 outline-none transition-all focus:ring-2 ${error
                    ? "border-red-300 focus:border-red-400 focus:ring-red-100"
                    : "border-gray-200 focus:border-indigo-400 focus:ring-indigo-100"
                    }`}
            />
            {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
        </div>
    );
}

function Select({
    value,
    onChange,
    options,
    placeholder,
    error,
}: {
    value: string;
    onChange: (v: string) => void;
    options: { label: string; value: string }[];
    placeholder?: string;
    error?: string;
}) {
    return (
        <div>
            <select
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className={`w-full rounded-xl border px-4 py-2.5 text-sm text-gray-800 outline-none transition-all focus:ring-2 ${!value ? "text-gray-300" : ""
                    } ${error
                        ? "border-red-300 focus:border-red-400 focus:ring-red-100"
                        : "border-gray-200 focus:border-indigo-400 focus:ring-indigo-100"
                    }`}
            >
                {placeholder && (
                    <option value="" disabled>
                        {placeholder}
                    </option>
                )}
                {options.map((o) => (
                    <option key={o.value} value={o.value}>
                        {o.label}
                    </option>
                ))}
            </select>
            {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
        </div>
    );
}

// ─── Step 1 ───────────────────────────────────────────────────────────────────

function StepEmail({
    email,
    onChange,
    onNext,
}: {
    email: string;
    onChange: (v: string) => void;
    onNext: () => void;
}) {
    const [error, setError] = useState("");

    const handleNext = () => {
        if (!email) return setError("Email is required.");
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
            return setError("Enter a valid email address.");
        setError("");
        onNext();
    };

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-xl font-semibold text-gray-900">Add a new user</h2>
                <p className="mt-1 text-sm text-gray-400">
                    Start with the employee&apos;s email address.
                </p>
            </div>

            <div>
                <Label required>Work email</Label>
                <Input
                    type="email"
                    value={email}
                    onChange={(v) => {
                        onChange(v);
                        if (error) setError("");
                    }}
                    placeholder="jane.smith@company.com"
                    error={error}
                />
            </div>

            <button
                onClick={handleNext}
                className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 active:bg-indigo-800"
            >
                Next →
            </button>
        </div>
    );
}

// ─── Step 2 ───────────────────────────────────────────────────────────────────

function StepDetails({
    form,
    onChange,
    onBack,
    onSubmit,
    isLoading,
}: {
    form: FormData;
    onChange: (patch: Partial<FormData>) => void;
    onBack: () => void;
    onSubmit: () => void;
    isLoading: boolean;
}) {
    const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});

    // Fetch teams & locations
    const { data: teamsResponse } = api.teams.getTeams.useQuery();
    const { data: locationsResponse } = api.locations.getLocations.useQuery();
    const teamsData = teamsResponse?.data;
    const locationsData = locationsResponse?.data;

    const teamOptions =
        teamsData?.teams?.map((t: { id: number; name: string }) => ({
            label: t.name,
            value: String(t.id),
        })) ?? [];

    const locationOptions =
        locationsData?.map((l: { id: number; name: string }) => ({
            label: l.name,
            value: String(l.id),
        })) ?? [];

    const validate = (): boolean => {
        const e: Partial<Record<keyof FormData, string>> = {};
        if (!form.firstName.trim()) e.firstName = "Required";
        if (!form.lastName.trim()) e.lastName = "Required";
        if (!form.phone.trim()) e.phone = "Required";
        if (form.role === "manager" && !form.teamId) e.teamId = "Team is required for managers";
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSubmit = () => {
        if (validate()) onSubmit();
    };


    return (
        <div className="space-y-5">
            {/* Header */}
            <div>
                <button
                    onClick={onBack}
                    className="mb-3 flex items-center gap-1.5 text-xs font-medium text-gray-400 hover:text-gray-600"
                >
                    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                    </svg>
                    Back
                </button>
                <h2 className="text-xl font-semibold text-gray-900">User details</h2>
                <p className="mt-1 text-sm text-gray-400">
                    Adding <span className="font-medium text-indigo-600">{form.email}</span>
                </p>
            </div>

            {/* Role toggle */}
            <div className="flex rounded-xl border border-gray-200 bg-gray-50 p-1">
                {(["employee", "manager"] as Role[]).map((r) => (
                    <button
                        key={r}
                        onClick={() => onChange({ role: r, teamId: undefined, department: undefined, designation: undefined })}
                        className={`flex-1 rounded-lg py-2 text-sm font-medium capitalize transition-all ${form.role === r
                            ? "bg-white text-indigo-700 shadow-sm"
                            : "text-gray-500 hover:text-gray-700"
                            }`}
                    >
                        {r}
                    </button>
                ))}
            </div>

            {/* Common fields */}
            <div className="grid grid-cols-2 gap-3">
                <div>
                    <Label required>First name</Label>
                    <Input
                        value={form.firstName}
                        onChange={(v) => onChange({ firstName: v })}
                        placeholder="Jane"
                        error={errors.firstName}
                    />
                </div>
                <div>
                    <Label required>Last name</Label>
                    <Input
                        value={form.lastName}
                        onChange={(v) => onChange({ lastName: v })}
                        placeholder="Smith"
                        error={errors.lastName}
                    />
                </div>
            </div>

            <div>
                <Label required>Phone</Label>
                <Input
                    value={form.phone}
                    onChange={(v) => onChange({ phone: v })}
                    placeholder="+92 300 1234567"
                    error={errors.phone}
                />
            </div>

            {/* Manager-only fields */}
            {form.role === "manager" && (
                <div>
                    <Label required>Team</Label>
                    <Select
                        value={form.teamId ? String(form.teamId) : ""}
                        onChange={(v) => onChange({ teamId: v ? Number(v) : undefined })}
                        options={teamOptions}
                        placeholder="Select team"
                        error={errors.teamId}
                    />
                </div>
            )}

            {/* Employee-only fields */}
            {form.role === "employee" && (
                <>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <Label>Location</Label>
                            <Select
                                value={form.locationId ? String(form.locationId) : ""}
                                onChange={(v) => onChange({ locationId: v ? Number(v) : undefined })}
                                options={locationOptions}
                                placeholder="Select location"
                            />
                        </div>
                        <div>
                            <Label>Department</Label>
                            <Input
                                value={form.department ?? ""}
                                onChange={(v) => onChange({ department: v })}
                                placeholder="HR"
                            />
                        </div>
                        <div>
                            <Label>Designation</Label>
                            <Input
                                value={form.designation ?? ""}
                                onChange={(v) => onChange({ designation: v })}
                                placeholder="Lead"
                            />
                        </div>
                    </div>
                </>
            )}

            {/* Shared optional */}
            <div>
                <Label>Office number</Label>
                <Input
                    value={form.officeNumber ?? ""}
                    onChange={(v) => onChange({ officeNumber: v })}
                    placeholder="101A"
                />
            </div>

            {/* Submit */}
            <button
                onClick={handleSubmit}
                disabled={isLoading}
                className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 active:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
                {isLoading
                    ? "Creating…"
                    : `Create ${form.role === "manager" ? "manager" : "employee"}`}
            </button>
        </div>
    );
}

// ─── Main Component ───────────────────────────────────────────────────────────

interface AddUserModalProps {
    onClose: () => void;
}

export default function AddUserModal({ onClose }: AddUserModalProps) {
    const utils = api.useUtils();
    const [step, setStep] = useState<1 | 2>(1);

    const [form, setForm] = useState<FormData>({
        email: "",
        firstName: "",
        lastName: "",
        phone: "",
        role: "employee",
    });
    const [popup, setPopup] = useState<{ success: boolean; message: string; userData?: CreatedUserData } | null>(null);

    const addUser = api.adminDash.addUser.useMutation({
        onSuccess: async (res) => {
            setPopup({
                success: true,
                message: "The user has been created and will receive an invitation email.",
                userData: res.data,
            });
            await utils.adminDash.getAllUsers.invalidate();
        },
        onError: (err) => {
            setPopup({ success: false, message: err.message ?? "Failed to create user. Please try again." });
        },
    });

    const patch = (p: Partial<FormData>) => setForm((prev) => ({ ...prev, ...p }));

    const handleSubmit = () => {
        addUser.mutate({
            email: form.email,
            firstName: form.firstName,
            lastName: form.lastName,
            phone: form.phone,
            role: form.role,
            locationId: form.role === "employee" ? form.locationId : undefined,
            teamId: form.teamId,
            department: form.role === "employee" ? form.department : undefined,
            designation: form.role === "employee" ? form.designation : undefined,
            officeNumber: form.officeNumber,
        });
    };

    const handlePopupClose = () => {
        setPopup(null);
        if (addUser.isSuccess) onClose();
    };

    return (
        <>
            {/* Backdrop */}
            <div
                className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm"
                onClick={onClose}
            />

            {/* Modal */}
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div className="relative w-full max-w-md rounded-2xl bg-white shadow-2xl">
                    {/* Progress bar */}
                    <div className="h-1 w-full rounded-t-2xl bg-gray-100">
                        <div
                            className="h-full rounded-t-2xl bg-indigo-500 transition-all duration-500"
                            style={{ width: step === 1 ? "50%" : "100%" }}
                        />
                    </div>

                    {/* Step indicator */}
                    <div className="flex items-center gap-2 px-6 pt-4 text-xs text-gray-400">
                        <span className={step === 1 ? "font-semibold text-indigo-600" : ""}>
                            Step 1
                        </span>
                        <span>›</span>
                        <span className={step === 2 ? "font-semibold text-indigo-600" : ""}>
                            Step 2
                        </span>
                    </div>

                    {/* Close */}
                    <button
                        onClick={onClose}
                        className="absolute right-4 top-4 rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
                    >
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>

                    {/* Content */}
                    <div className="p-6">
                        {step === 1 ? (
                            <StepEmail
                                email={form.email}
                                onChange={(v) => patch({ email: v })}
                                onNext={() => setStep(2)}
                            />
                        ) : (
                            <StepDetails
                                form={form}
                                onChange={patch}
                                onBack={() => setStep(1)}
                                onSubmit={handleSubmit}
                                isLoading={addUser.isPending}
                            />
                        )}
                    </div>
                </div>
            </div>

            {/* Response popup */}
            {popup && (
                <ResponsePopup
                    success={popup.success}
                    message={popup.message}
                    userData={popup.userData}
                    onClose={handlePopupClose}
                />
            )}
        </>
    );
}