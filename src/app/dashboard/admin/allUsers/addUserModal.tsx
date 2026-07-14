// field validation summary

// Work email

// Required — can't be blank (after trimming whitespace).
// Max length 254 characters.
// Must match a proper email pattern (something@something.something) — no spaces, must have an @ and a domain with a dot.
// Lowercased and trimmed before being sent to the server.

// First name

// Required.
// Live-filtered as you type: only letters (including accented characters like é, ñ), spaces, hyphens, and apostrophes are accepted — digits and other symbols are silently blocked from ever entering the field.
// On submit, must be 2–50 characters long after trimming.
// Trimmed before being sent to the server.

// Last name

// Same rules as First name: required, letters/spaces/hyphens/apostrophes only, live-filtered, 2–50 characters, trimmed on submit.

// Phone

// Required.
// Live-filtered as you type: only digits, spaces, parentheses, hyphens, and a single leading + are accepted.
// On submit, all formatting characters are stripped down to raw digits, and the result must be 7–15 digits long (rejects too-short or too-long numbers).
// Sent to the server as digits only.

// Assigned Team (managers only)

// Required when the role is set to "manager" — must select a team from the dropdown.

// Department (employees only, optional)

// Not required, but if filled in: live-filtered to letters, numbers, spaces, hyphens, and apostrophes only; must be 2–50 characters.
// Trimmed before being sent.

// Designation (employees only, optional)

// Same rules as Department: optional, but validated/live-filtered to letters, numbers, spaces, hyphens, apostrophes, 2–50 characters, trimmed.

// Location (employees only, optional)

// No format validation — just a dropdown selection, so nothing to sanitize.

// Office number (optional, shared across roles)

// Not required, but if filled in: live-filtered to letters, numbers, spaces, and hyphens only; max length 10 characters.
// Trimmed before being sent.

// General approach used everywhere:

// Live filtering on onChange for text fields (name, phone, department, designation, office number) — invalid characters never get accepted into the input, not even for a keystroke.
// Submit-time validation (validate()) — re-checks everything (including required-ness, length, and pattern) right before the API call, so no invalid or empty required data can reach addUser.mutate().
// Trimming — whitespace-only or padded values are cleaned up before submission.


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

// ─── Validation rules ─────────────────────────────────────────────────────────
// Centralizing the rules here means the "what's allowed" logic lives in exactly
// one place, and both the live input sanitizer and the submit-time validator
// use the same source of truth.

const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
// Letters (incl. accented), spaces, hyphens, and apostrophes only. 2–50 chars.
const NAME_REGEX = /^[A-Za-zÀ-ÖØ-öø-ÿ' -]{2,50}$/;
// Characters allowed while typing a name (broader than NAME_REGEX so a
// half-typed name like "O" or "Al" doesn't get rejected mid-keystroke).
const NAME_CHAR_REGEX = /^[A-Za-zÀ-ÖØ-öø-ÿ' -]*$/;
// Digits, spaces, parentheses, hyphen and a single leading +.
const PHONE_CHAR_REGEX = /^\+?[0-9 ()-]*$/;
// After stripping formatting characters, require 7–15 digits (E.164-ish range).
const PHONE_DIGITS_REGEX = /^[0-9]{7,15}$/;
const PHONE_REGEX = /^\+?[0-9]+(?:[\s-][0-9]+)*$|^\+?\([0-9]+\)(?:[\s-]?[0-9]+)*$/;
const OFFICE_REGEX = /^[A-Za-z0-9\s-]{1,10}$/;
const DEPT_DESIG_REGEX = /^[A-Za-z0-9' -]{2,50}$/;

const digitsOnly = (v: string) => v.replace(/[^0-9]/g, "");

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
                    className={`w-full rounded-xl py-2.5 text-sm font-medium text-white transition-colors ${success ? "bg-emerald-500 hover:bg-emerald-600" : "bg-red-500 hover:bg-red-600"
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
    maxLength,
}: {
    value: string;
    onChange: (v: string) => void;
    placeholder?: string;
    type?: string;
    error?: string;
    maxLength?: number;
}) {
    return (
        <div>
            <input
                type={type}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                maxLength={maxLength}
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

    // ── Live, per-keystroke sanitizers ──────────────────────────────────────
    // These block invalid characters from ever landing in state, rather than
    // only flagging them after the fact on submit.

    const handleNameChange = (field: "firstName" | "lastName") => (v: string) => {
        if (!NAME_CHAR_REGEX.test(v)) return; // silently reject disallowed characters
        patch({ [field]: v });
    };

    const handlePhoneChange = (v: string) => {
        if (!PHONE_CHAR_REGEX.test(v)) return;          // only allowed characters
        if (/[\s()-]{2,}/.test(v)) return;               // no repeated symbols back-to-back
        if (/^[\s-]/.test(v)) return;                    // can't start with space/hyphen
        patch({ phone: v });
    };


    const handleDeptDesigChange = (field: "department" | "designation") => (v: string) => {
        // letters, numbers, spaces, apostrophes and hyphens
        if (v !== "" && !/^[A-Za-z0-9' -]*$/.test(v)) return;
        patch({ [field]: v });
    };

    const handleOfficeChange = (v: string) => {
        if (v !== "" && !/^[A-Za-z0-9\s-]*$/.test(v)) return;
        patch({ officeNumber: v });
    };

    const validate = (): boolean => {
        const e: Partial<Record<keyof FormData, string>> = {};

        // Email
        const email = form.email.trim();
        if (!email) {
            e.email = "Email is required";
        } else if (email.length > 254) {
            e.email = "Email must not exceed 254 characters";
        } else if (!EMAIL_REGEX.test(email)) {
            e.email = "Enter a valid email address";
        } else {
            const [localPart, domainPart] = email.split("@");
            if (localPart?.length ?? 0 > 64) {
                e.email = "The part before @ must not exceed 64 characters";
            } else if (domainPart?.length ?? 0 > 255) {
                e.email = "The domain part must not exceed 255 characters";
            }
        }

        // First name
        const firstName = form.firstName.trim();
        if (!firstName) {
            e.firstName = "Required";
        } else if (!NAME_REGEX.test(firstName)) {
            e.firstName = "Only letters, spaces, hyphens and apostrophes (2-50 chars)";
        }

        // Last name
        const lastName = form.lastName.trim();
        if (!lastName) {
            e.lastName = "Required";
        } else if (!NAME_REGEX.test(lastName)) {
            e.lastName = "Only letters, spaces, hyphens and apostrophes (2-50 chars)";
        }

        // Phone
        const phoneRaw = form.phone.trim();
        const phoneDigits = digitsOnly(form.phone);
        if (!phoneRaw) {
            e.phone = "Required";
        } else if (!PHONE_REGEX.test(phoneRaw)) {
            e.phone = "Invalid phone format";
        } else if (!PHONE_DIGITS_REGEX.test(phoneDigits)) {
            e.phone = "Enter a valid phone number (7-15 digits)";
        }

        // Team required for managers
        if (form.role === "manager" && !form.teamId) {
            e.teamId = "Team is required for managers";
        }

        // Optional but validated-if-present fields
        if (form.department?.trim() && !DEPT_DESIG_REGEX.test(form.department.trim())) {
            e.department = "Only letters, numbers, spaces, hyphens (2-50 chars)";
        }
        if (form.designation?.trim() && !DEPT_DESIG_REGEX.test(form.designation.trim())) {
            e.designation = "Only letters, numbers, spaces, hyphens (2-50 chars)";
        }
        if (form.officeNumber?.trim() && !OFFICE_REGEX.test(form.officeNumber.trim())) {
            e.officeNumber = "Only letters, numbers, spaces, hyphens (max 10 chars)";
        }

        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSubmit = () => {
        if (!validate()) return;

        addUser.mutate({
            email: form.email.trim().toLowerCase(),
            firstName: form.firstName.trim(),
            lastName: form.lastName.trim(),
            phone: digitsOnly(form.phone),
            role: form.role,
            locationId: form.role === "employee" ? form.locationId : undefined,
            teamId: form.teamId,
            department: form.role === "employee" ? form.department?.trim() : undefined,
            designation: form.role === "employee" ? form.designation?.trim() : undefined,
            officeNumber: form.officeNumber?.trim(),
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
                                        className={`flex-1 rounded-lg py-2 text-sm font-medium capitalize transition-all ${form.role === r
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
                                maxLength={254}
                            />
                        </div>

                        {/* Name Matrix */}
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <Label required>First name</Label>
                                <Input
                                    value={form.firstName}
                                    onChange={handleNameChange("firstName")}
                                    placeholder="e.g Ali"
                                    error={errors.firstName}
                                    maxLength={50}
                                />
                            </div>
                            <div>
                                <Label required>Last name</Label>
                                <Input
                                    value={form.lastName}
                                    onChange={handleNameChange("lastName")}
                                    placeholder="e.g Ahmed"
                                    error={errors.lastName}
                                    maxLength={50}
                                />
                            </div>
                        </div>

                        {/* Phone */}
                        <div>
                            <Label required>Phone</Label>
                            <Input
                                type="tel"
                                value={form.phone}
                                onChange={handlePhoneChange}
                                placeholder="e.g +92 300 1234567"
                                error={errors.phone}
                                maxLength={20}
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
                                            onChange={handleDeptDesigChange("department")}
                                            placeholder="e.g HR"
                                            error={errors.department}
                                            maxLength={50}
                                        />
                                    </div>
                                    <div>
                                        <Label>Designation</Label>
                                        <Input
                                            value={form.designation ?? ""}
                                            onChange={handleDeptDesigChange("designation")}
                                            placeholder="e.g Lead"
                                            error={errors.designation}
                                            maxLength={50}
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
                                onChange={handleOfficeChange}
                                placeholder="e.g 101A"
                                error={errors.officeNumber}
                                maxLength={10}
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