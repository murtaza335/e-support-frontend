"use client";

import { useState, useRef } from "react";
import { api } from "~/trpc/react";
import { useToast } from "~/app/_components/ToastProvider";

// ─── Types & Interfaces ──────────────────────────────────────────────────────

interface WorkerFormData {
    email: string;
    firstName: string;
    lastName: string;
    phone: string;
    picUrl?: string;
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

interface TeamAssignment {
    teamId: number;
    teamName: string;
    status: string;
}

// Exactly mirrors your provided JSON structure
interface FetchedWorker {
    id: string;
    workerName: string;
    picUrl: string | null;
    status: "active" | "inactive";
    teams: TeamAssignment[];
}

interface APIWorkersResponse {
    status: number;
    success: boolean;
    message: string;
    data: {
        workers: FetchedWorker[];
    };
}

// ─── Validation Rules ─────────────────────────────────────────────────────────

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NAME_REGEX = /^[\p{L}\p{M}' \-.]{1,50}$/u;
const NAME_CHAR_REGEX = /^[\p{L}\p{M}' \-.]*$/u;
const PHONE_CHAR_REGEX = /^\+?[0-9 ().-]*$/;
const PHONE_DIGITS_REGEX = /^[0-9]{7,15}$/;

const digitsOnly = (v: string) => v.replace(/[^0-9]/g, "");

// ─── Response Popup Reused ───────────────────────────────────────────────────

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
                <div className={`mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full ${success ? "bg-emerald-50" : "bg-red-50"}`}>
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
                    {success ? "Worker Registered" : "Registration Failed"}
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
                            type="button"
                            onClick={handleCopy}
                            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-white py-2 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-100"
                        >
                            {copied ? "Copied!" : "Copy credentials"}
                        </button>
                    </div>
                )}

                <button
                    type="button"
                    onClick={onClose}
                    className={`w-full rounded-xl py-2.5 text-sm font-medium text-white transition-colors ${success ? "bg-emerald-500 hover:bg-emerald-600" : "bg-red-500 hover:bg-red-600"}`}
                >
                    {success ? "Done" : "Try again"}
                </button>
            </div>
        </div>
    );
}

// ─── Field Core Form Atoms ────────────────────────────────────────────────────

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
    maxLength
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
                className={`w-full rounded-xl border px-4 py-2.5 text-sm text-gray-800 placeholder-gray-300 outline-none transition-all focus:ring-2 ${
                    error ? "border-red-300 focus:border-red-400 focus:ring-red-100" : "border-gray-200 focus:border-indigo-400 focus:ring-indigo-100"
                }`}
            />
            {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
        </div>
    );
}

// ─── Main Worker Assignment & Creation Component ─────────────────────────────

interface AddWorkerModalProps {
    teamId: number; 
    onClose: () => void;
}

type ModalMode = "assignExisting" | "createNew";

export default function AddWorkerModal({ teamId, onClose }: AddWorkerModalProps) {
    const utils = api.useUtils();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { addToast } = useToast();

    // UI & Error States
    const [activeMode, setActiveMode] = useState<ModalMode>("assignExisting");
    const [selectedWorkerId, setSelectedWorkerId] = useState<string>("");
    const [errors, setErrors] = useState<Partial<Record<keyof WorkerFormData | "workerId", string>>>({});
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [popup, setPopup] = useState<{ success: boolean; message: string; userData?: CreatedUserData } | null>(null);

    // Form Initialization State
    const [form, setForm] = useState<WorkerFormData>({
        email: "",
        firstName: "",
        lastName: "",
        phone: "",
        picUrl: "",
    });

    // ─── Queries & Mutations Hook Layer ──────────────────────────────────────

    // Fetch existing workers list
    const { data: workersResponse, isLoading: loadingWorkers } = api.teams.getAllWorkers.useQuery(undefined, {
        enabled: activeMode === "assignExisting",
    });

    // Safely parse out worker tracking down the deep "data.workers" tree path
    const typedResponse = workersResponse as unknown as APIWorkersResponse | undefined;
    const fetchedWorkersList = typedResponse?.data?.workers ?? [];

    // Find currently selected worker meta to compute active dynamic properties
    const selectedWorkerMeta = fetchedWorkersList.find((w) => w.id === selectedWorkerId);

    // Compute active teams where the status is not 'inactive'
    const activeTeamsForSelectedWorker = selectedWorkerMeta?.teams.filter(
        (t) => t.status.toLowerCase() !== "inactive"
    ) ?? [];

    // Mutation: Assign existing profile to a team
    const addWorkerToTeamMutation = api.teams.addWorkerToTeam.useMutation({
        onSuccess: async () => {
            addToast("Worker linked to team successfully!", "success");
            await utils.teams.myTeam.invalidate();
            onClose();
        },
        onError: (err) => {
            addToast(err.message ?? "Failed to assign worker. Please try again.", "error");
        },
    });

    // Mutation: Instantiate brand new worker profile
    const createWorkerMutation = api.teams.createWorker.useMutation({
        onSuccess: async (res) => {
            addToast("Worker profile created successfully!", "success");
            await utils.teams.myTeam.invalidate();
            
            const responseData = res as unknown as { data?: { userId: string; email: string; temporaryPassword?: string } };
            if (responseData?.data?.temporaryPassword) {
                setPopup({
                    success: true,
                    message: "The new worker credentials have been built.",
                    userData: {
                        userId: responseData.data.userId,
                        email: responseData.data.email,
                        temporaryPassword: responseData.data.temporaryPassword,
                    }
                });
            } else {
                onClose();
            }
        },
        onError: (err) => {
            addToast(err.message ?? "Failed to create worker profile. Please try again.", "error");
        },
    });

    // ─── Utility Operations & Sanitizers ───────────────────────────────────────

    const patch = (p: Partial<WorkerFormData>) => {
        setForm((prev) => ({ ...prev, ...p }));
        if (Object.keys(errors).length > 0) {
            const fieldKey = Object.keys(p)[0] as keyof WorkerFormData;
            if (errors[fieldKey]) {
                setErrors((prev) => {
                    const clone = { ...prev };
                    delete clone[fieldKey];
                    return clone;
                });
            }
        }
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onloadend = () => {
            const base64String = reader.result as string;
            setImagePreview(base64String);
            patch({ picUrl: base64String });
        };
        reader.readAsDataURL(file);
    };

    const handleNameChange = (field: "firstName" | "lastName") => (v: string) => {
        if (!NAME_CHAR_REGEX.test(v)) return; 
        patch({ [field]: v });
    };

    const handleEmailChange = (v: string) => {
        const sanitizedEmail = v.replace(/\s/g, "");
        patch({ email: sanitizedEmail });
    };

    const handlePhoneChange = (v: string) => {
        if (v === "") {
            patch({ phone: v });
            return;
        }
        if (!PHONE_CHAR_REGEX.test(v)) return;
        if (/[-. ]{2,}/.test(v)) return;
        if (/^[-. ]/.test(v)) return;
        patch({ phone: v });
    };

    const validateForm = (): boolean => {
        const e: Partial<Record<keyof WorkerFormData | "workerId", string>> = {};

        if (activeMode === "assignExisting") {
            if (!selectedWorkerId) {
                e.workerId = "Please select a worker to continue";
            }
        } else {
            // Email Validation
            const email = form.email.trim();
            if (!email) {
                e.email = "Email is required";
            } else if (!EMAIL_REGEX.test(email)) {
                e.email = "Enter a valid email address (e.g., name@domain.com)";
            }

            // First Name Validation
            const firstName = form.firstName.trim();
            if (!firstName) {
                e.firstName = "Required";
            } else if (!NAME_REGEX.test(firstName)) {
                e.firstName = "Invalid characters or length (1-50 chars)";
            }

            // Last Name Validation
            const lastName = form.lastName.trim();
            if (!lastName) {
                e.lastName = "Required";
            } else if (!NAME_REGEX.test(lastName)) {
                e.lastName = "Invalid characters or length (1-50 chars)";
            }

            // Phone Validation
            const phoneRaw = form.phone.trim();
            const phoneDigits = digitsOnly(form.phone);
            if (!phoneRaw) {
                e.phone = "Required";
            } else if (!PHONE_DIGITS_REGEX.test(phoneDigits)) {
                e.phone = "Enter a valid phone number (7-15 digits)";
            }
        }

        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSubmit = () => {
        if (!validateForm()) return;

        if (activeMode === "assignExisting") {
            addWorkerToTeamMutation.mutate({
                teamId,
                workerId: selectedWorkerId,
            });
        } else {
            createWorkerMutation.mutate({
                email: form.email.trim().toLowerCase(),
                firstName: form.firstName.trim(),
                lastName: form.lastName.trim(),
                phone: digitsOnly(form.phone),
                teamId,
            });
        }
    };

    const handlePopupClose = () => {
        setPopup(null);
        onClose();
    };

    const isPending = addWorkerToTeamMutation.isPending || createWorkerMutation.isPending;

    return (
        <>
            {/* Overlay Backdrop */}
            <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm" onClick={onClose} />

            {/* Container Framework */}
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
                    
                    {/* Close Trigger */}
                    <button
                        type="button"
                        onClick={onClose}
                        className="absolute right-4 top-4 rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
                    >
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>

                    {/* Header */}
                    <div className="mb-5">
                        <h2 className="text-xl font-semibold text-gray-900">Manage Team Workers</h2>
                        <p className="mt-1 text-sm text-gray-400">Assign an existing internal worker or create a new profile from scratch.</p>
                    </div>

                    {/* Mode Toggle Tabs Framework */}
                    <div className="mb-6 flex rounded-xl bg-gray-100 p-1">
                        <button
                            type="button"
                            onClick={() => { setActiveMode("assignExisting"); setErrors({}); }}
                            className={`flex-1 rounded-lg py-2 text-center text-xs font-medium transition-all ${
                                activeMode === "assignExisting" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-900"
                            }`}
                        >
                            Existing Worker
                        </button>
                        <button
                            type="button"
                            onClick={() => { setActiveMode("createNew"); setErrors({}); }}
                            className={`flex-1 rounded-lg py-2 text-center text-xs font-medium transition-all ${
                                activeMode === "createNew" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-900"
                            }`}
                        >
                            Create Profile
                        </button>
                    </div>

                    {/* Dynamic Form Content Wrapper */}
                    <div className="space-y-4">
                        
                        {activeMode === "assignExisting" ? (
                            /* MODE 1: ASSIGN EXISTING WORKER */
                            <div className="space-y-4">
                                <div>
                                    <Label required>Select Worker</Label>
                                    {loadingWorkers ? (
                                        <div className="flex h-11 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 text-xs text-gray-400">
                                            Loading internal worker registries...
                                        </div>
                                    ) : (
                                        <select
                                            value={selectedWorkerId}
                                            onChange={(e) => {
                                                setSelectedWorkerId(e.target.value);
                                                setErrors((prev) => ({ ...prev, workerId: undefined }));
                                            }}
                                            className={`w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-gray-800 outline-none transition-all focus:ring-2 ${
                                                errors.workerId ? "border-red-300 focus:border-red-400 focus:ring-red-100" : "border-gray-200 focus:border-indigo-400 focus:ring-indigo-100"
                                            }`}
                                        >
                                            <option value="">-- Choose a worker profile --</option>
                                            {fetchedWorkersList.map((worker) => {
                                                const liveCount = worker.teams?.filter(
                                                    (t) => t.status.toLowerCase() !== "inactive"
                                                ).length ?? 0;

                                                const alreadyInCurrentTeam = worker.teams?.some(
                                                    (t) => t.teamId === teamId && t.status.toLowerCase() !== "inactive"
                                                ) ?? false;

                                                return (
                                                    <option 
                                                        key={worker.id} 
                                                        value={worker.id}
                                                        disabled={alreadyInCurrentTeam} 
                                                    >
                                                        {worker.workerName} ({liveCount === 1 ? "active in 1 team" : `active in ${liveCount} teams`}) {alreadyInCurrentTeam ? "— Already Member" : ""}
                                                    </option>
                                                );
                                            })}
                                        </select>
                                    )}
                                    {errors.workerId && <p className="mt-1 text-xs text-red-500">{errors.workerId}</p>}
                                </div>

                                {selectedWorkerId && selectedWorkerMeta && (
                                    <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50/50 p-3.5 transition-all animate-fadeIn">
                                        <span className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-2">
                                            Current Active Operational Deployments
                                        </span>
                                        {activeTeamsForSelectedWorker.length > 0 ? (
                                            <div className="flex flex-wrap gap-1.5">
                                                {activeTeamsForSelectedWorker.map((t) => (
                                                    <span 
                                                        key={t.teamId} 
                                                        className="inline-flex items-center gap-1 rounded-md bg-indigo-50 border border-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-700"
                                                    >
                                                        <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-pulse" />
                                                        {t.teamName}
                                                    </span>
                                                ))}
                                            </div>
                                        ) : (
                                            <p className="text-xs italic text-gray-400">
                                                This worker is currently not allocated to any active teams.
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>
                        ) : (
                            /* MODE 2: CREATE NEW WORKER */
                            <div className="space-y-4">
                                {/* <div className="flex flex-col items-center justify-center gap-2 pb-2">
                                    <input 
                                        type="file" 
                                        ref={fileInputRef} 
                                        className="hidden" 
                                        accept="image/*" 
                                        onChange={handleImageChange} 
                                    />
                                    <div 
                                        onClick={() => fileInputRef.current?.click()}
                                        onKeyDown={(e) => e.key === 'Enter' && fileInputRef.current?.click()}
                                        role="button"
                                        tabIndex={0}
                                        className="relative flex h-20 w-20 cursor-pointer items-center justify-center rounded-full border border-dashed border-gray-300 bg-gray-50 text-gray-400 transition-all hover:border-indigo-400 hover:bg-indigo-50/30 overflow-hidden"
                                    >
                                        {imagePreview ? (
                                            <img src={imagePreview} alt="Preview" className="h-full w-full object-cover" />
                                        ) : (
                                            <div className="text-center flex flex-col items-center">
                                                <svg className="h-5 w-5 mb-0.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                                </svg>
                                                <span className="text-[10px] font-medium uppercase tracking-wide">Upload</span>
                                            </div>
                                        )}
                                    </div>
                                    <Label>Profile Picture (Optional)</Label>
                                </div> */}

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <Label required>First name</Label>
                                        <Input
                                            value={form.firstName}
                                            onChange={handleNameChange("firstName")}
                                            placeholder="Jane"
                                            error={errors.firstName}
                                            maxLength={50}
                                        />
                                    </div>
                                    <div>
                                        <Label required>Last name</Label>
                                        <Input
                                            value={form.lastName}
                                            onChange={handleNameChange("lastName")}
                                            placeholder="Smith"
                                            error={errors.lastName}
                                            maxLength={50}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <Label required>Email address</Label>
                                    <Input
                                        type="email"
                                        value={form.email}
                                        onChange={handleEmailChange}
                                        placeholder="worker.jane@company.com"
                                        error={errors.email}
                                        maxLength={100}
                                    />
                                </div>

                                <div>
                                    <Label required>Phone Number</Label>
                                    <Input
                                        type="tel"
                                        value={form.phone}
                                        onChange={handlePhoneChange}
                                        placeholder="+92 300 1234567"
                                        error={errors.phone}
                                        maxLength={25}
                                    />
                                </div>
                            </div>
                        )}

                        {/* Action Control Button Submit Layer */}
                        <div className="pt-2">
                            <button
                                type="button"
                                onClick={handleSubmit}
                                disabled={isPending || (activeMode === "assignExisting" && loadingWorkers)}
                                className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white transition-all hover:bg-indigo-700 active:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {isPending ? (
                                    "Processing..."
                                ) : activeMode === "assignExisting" ? (
                                    "Assign Worker to Team"
                                ) : (
                                    "Register & Deploy Worker"
                                )}
                            </button>
                        </div>

                    </div>
                </div>
            </div>

            {/* Verification Credential View Layer */}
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