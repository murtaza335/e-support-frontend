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
                <div
                    className={`mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full ${
                        success ? "bg-emerald-50" : "bg-red-50"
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

                {success && userData && (
                    <div className="mb-6 rounded-xl border border-gray-200 bg-gray-50 p-4">
                        <div className="space-y-2 text-sm">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-medium uppercase tracking-wide text-gray-400">Email</span>
                                <span className="font-mono text-gray-800">{userData.email}</span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-medium uppercase tracking-wide text-gray-400">Password</span>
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
                    className={`w-full rounded-xl py-2.5 text-sm font-medium text-white transition-colors ${
                        success ? "bg-emerald-500 hover:bg-emerald-600" : "bg-red-500 hover:bg-red-600"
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
                className={`w-full rounded-xl border px-4 py-2.5 text-sm text-gray-800 placeholder-gray-300 outline-none transition-all focus:ring-2 ${
                    error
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
                className={`w-full rounded-xl border px-4 py-2.5 text-sm text-gray-800 outline-none transition-all focus:ring-2 ${
                    !value ? "text-gray-300" : ""
                } ${
                    error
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

// ─── Main Component ───────────────────────────────────────────────────────────

interface AddUserModalProps {
    onClose: () => void;
}

export default function AddUserModal({ onClose }: AddUserModalProps) {
    const utils = api.useUtils();
    const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});

    const [form, setForm] = useState<FormData>({
        email: "",
        firstName: "",
        lastName: "",
        phone: "",
        role: "employee",
    });
    
    const [popup, setPopup] = useState<{ success: boolean; message: string; userData?: CreatedUserData } | null>(null);

    // Fetch layout options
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

    const patch = (p: Partial<FormData>) => {
        setForm((prev) => ({ ...prev, ...p }));
        // Clean single errors contextually when user fixes them
        if (Object.keys(errors).length > 0) {
            const fieldKey = Object.keys(p)[0] as keyof FormData;
            if (errors[fieldKey]) {
                setErrors((prev) => {
                    const clone = { ...prev };
                    delete clone[fieldKey];
                    return clone;
                });
            }
        }
    };

    const validate = (): boolean => {
        const e: Partial<Record<keyof FormData, string>> = {};
        
        if (!form.email.trim()) {
            e.email = "Email is required";
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
            e.email = "Enter a valid email address";
        }
        
        if (!form.firstName.trim()) e.firstName = "Required";
        if (!form.lastName.trim()) e.lastName = "Required";
        if (!form.phone.trim()) e.phone = "Required";
        if (form.role === "manager" && !form.teamId) e.teamId = "Team is required for managers";
        
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSubmit = () => {
        if (!validate()) return;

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
            <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm" onClick={onClose} />

            {/* Modal */}
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
                    {/* Close Header Button */}
                    <button
                        onClick={onClose}
                        className="absolute right-4 top-4 rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
                    >
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>

                    {/* Header */}
                    <div className="mb-5">
                        <h2 className="text-xl font-semibold text-gray-900">Add a new user</h2>
                        <p className="mt-1 text-sm text-gray-400">Provide account info and assign workspace details.</p>
                    </div>

                    {/* Main Form Fields Layout */}
                    <div className="space-y-4">
                        {/* Role toggle */}
                        <div>
                            <Label>Account Role</Label>
                            <div className="flex rounded-xl border border-gray-200 bg-gray-50 p-1">
                                {(["employee", "manager"] as Role[]).map((r) => (
                                    <button
                                        key={r}
                                        type="button"
                                        onClick={() => patch({ role: r, teamId: undefined, department: undefined, designation: undefined, locationId: undefined })}
                                        className={`flex-1 rounded-lg py-2 text-sm font-medium capitalize transition-all ${
                                            form.role === r
                                                ? "bg-white text-indigo-700 shadow-sm"
                                                : "text-gray-500 hover:text-gray-700"
                                        }`}
                                    >
                                        {r}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Email */}
                        <div>
                            <Label required>Work email</Label>
                            <Input
                                type="email"
                                value={form.email}
                                onChange={(v) => patch({ email: v })}
                                placeholder=""
                                error={errors.email}
                            />
                        </div>

                        {/* Name Matrix */}
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <Label required>First name</Label>
                                <Input
                                    value={form.firstName}
                                    onChange={(v) => patch({ firstName: v })}
                                    placeholder="e.g Ali"
                                    error={errors.firstName}
                                />
                            </div>
                            <div>
                                <Label required>Last name</Label>
                                <Input
                                    value={form.lastName}
                                    onChange={(v) => patch({ lastName: v })}
                                    placeholder="e.g Ahmed"
                                    error={errors.lastName}
                                />
                            </div>
                        </div>

                        {/* Phone */}
                        <div>
                            <Label required>Phone</Label>
                            <Input
                                value={form.phone}
                                onChange={(v) => patch({ phone: v })}
                                placeholder="e.g +92 300 1234567"
                                error={errors.phone}
                            />
                        </div>

                        {/* Dynamic Contextual Inputs */}
                        {form.role === "manager" ? (
                            <div>
                                <Label required>Assigned Team</Label>
                                <Select
                                    value={form.teamId ? String(form.teamId) : ""}
                                    onChange={(v) => patch({ teamId: v ? Number(v) : undefined })}
                                    options={teamOptions}
                                    placeholder="Select team"
                                    error={errors.teamId}
                                />
                            </div>
                        ) : (
                            <>
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="col-span-2">
                                        <Label>Location</Label>
                                        <Select
                                            value={form.locationId ? String(form.locationId) : ""}
                                            onChange={(v) => patch({ locationId: v ? Number(v) : undefined })}
                                            options={locationOptions}
                                            placeholder="Select location"
                                        />
                                    </div>
                                    <div>
                                        <Label>Department</Label>
                                        <Input
                                            value={form.department ?? ""}
                                            onChange={(v) => patch({ department: v })}
                                            placeholder="e.g HR"
                                        />
                                    </div>
                                    <div>
                                        <Label>Designation</Label>
                                        <Input
                                            value={form.designation ?? ""}
                                            onChange={(v) => patch({ designation: v })}
                                            placeholder="e.g Lead"
                                        />
                                    </div>
                                </div>
                            </>
                        )}

                        {/* Office Number (Shared Optional) */}
                        <div>
                            <Label>Office number (Optional)</Label>
                            <Input
                                value={form.officeNumber ?? ""}
                                onChange={(v) => patch({ officeNumber: v })}
                                placeholder="e.g 101A"
                            />
                        </div>

                        {/* Actions Submission */}
                        <div className="pt-2">
                            <button
                                onClick={handleSubmit}
                                disabled={addUser.isPending}
                                className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 active:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {addUser.isPending ? "Creating…" : `Create ${form.role}`}
                            </button>
                        </div>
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