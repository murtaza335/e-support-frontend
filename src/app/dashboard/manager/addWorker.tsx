"use client";

import { useState, useRef } from "react";
import { api } from "~/trpc/react";

// ─── Types ───────────────────────────────────────────────────────────────────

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
                            onClick={handleCopy}
                            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-white py-2 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-100"
                        >
                            {copied ? "Copied!" : "Copy credentials"}
                        </button>
                    </div>
                )}

                <button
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

function Input({ value, onChange, placeholder, type = "text", error }: { value: string; onChange: (v: string) => void; placeholder?: string; type?: string; error?: string }) {
    return (
        <div>
            <input
                type={type}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className={`w-full rounded-xl border px-4 py-2.5 text-sm text-gray-800 placeholder-gray-300 outline-none transition-all focus:ring-2 ${
                    error ? "border-red-300 focus:border-red-400 focus:ring-red-100" : "border-gray-200 focus:border-indigo-400 focus:ring-indigo-100"
                }`}
            />
            {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
        </div>
    );
}

// ─── Main Worker Creation Sheet Component ─────────────────────────────────────

interface AddWorkerModalProps {
    teamId?: number; // Optional reference context to attach immediately to a team environment
    onClose: () => void;
}

export default function AddWorkerModal({ teamId, onClose }: AddWorkerModalProps) {
    const utils = api.useUtils();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [errors, setErrors] = useState<Partial<Record<keyof WorkerFormData, string>>>({});
    const [imagePreview, setImagePreview] = useState<string | null>(null);

    const [form, setForm] = useState<WorkerFormData>({
        email: "",
        firstName: "",
        lastName: "",
        phone: "",
        picUrl: "",
    });

    const [popup, setPopup] = useState<{ success: boolean; message: string; userData?: CreatedUserData } | null>(null);

    // Call your target functional mutation setup mapping
    const addWorker = api.teams.addWorkerToTeam.useMutation({
        onSuccess: async (res) => {
            setPopup({
                success: true,
                message: "The worker profile has been successfully generated inside your node.",
                userData: res.data, // Expects matching API object payload context
            });
            await utils.teams.myTeam.invalidate();
        },
        onError: (err) => {
            setPopup({ success: false, message: err.message ?? "Could not add worker profile. Try again." });
        },
    });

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

    // Base64 file conversion for simple multi-part handling inside direct string hooks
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

    const validate = (): boolean => {
        const e: Partial<Record<keyof WorkerFormData, string>> = {};

        if (!form.email.trim()) {
            e.email = "Email is required";
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
            e.email = "Enter a valid email address";
        }

        if (!form.firstName.trim()) e.firstName = "Required";
        if (!form.lastName.trim()) e.lastName = "Required";
        if (!form.phone.trim()) e.phone = "Required";

        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSubmit = () => {
        if (!validate()) return;

        addWorker.mutate({
            email: form.email,
            firstName: form.firstName,
            lastName: form.lastName,
            phone: form.phone,
            picUrl: form.picUrl || undefined,
            teamId: teamId, // Attaches context wrapper automatically if open from team interface
        });
    };

    const handlePopupClose = () => {
        setPopup(null);
        if (addWorker.isSuccess) onClose();
    };

    return (
        <>
            {/* Overlay Backdrop Viewport lock */}
            <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm" onClick={onClose} />

            {/* Container Portal Framework */}
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
                    
                    {/* Close Action Toggle */}
                    <button
                        onClick={onClose}
                        className="absolute right-4 top-4 rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
                    >
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>

                    {/* Meta Title block */}
                    <div className="mb-5">
                        <h2 className="text-xl font-semibold text-gray-900">Create Team Worker</h2>
                        <p className="mt-1 text-sm text-gray-400">Register and deploy a new worker node profile within operations.</p>
                    </div>

                    <div className="space-y-4">
                        
                        {/* Avatar Picker Control Frame (Optional) */}
                        <div className="flex flex-col items-center justify-center gap-2 pb-2">
                            <input 
                                type="file" 
                                ref={fileInputRef} 
                                className="hidden" 
                                accept="image/*" 
                                onChange={handleImageChange} 
                            />
                            <div 
                                onClick={() => fileInputRef.current?.click()}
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
                        </div>

                        {/* First & Last Name row segment */}
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <Label required>First name</Label>
                                <Input
                                    value={form.firstName}
                                    onChange={(v) => patch({ firstName: v })}
                                    placeholder="Jane"
                                    error={errors.firstName}
                                />
                            </div>
                            <div>
                                <Label required>Last name</Label>
                                <Input
                                    value={form.lastName}
                                    onChange={(v) => patch({ lastName: v })}
                                    placeholder="Smith"
                                    error={errors.lastName}
                                />
                            </div>
                        </div>

                        {/* Email Field Node */}
                        <div>
                            <Label required>Email address</Label>
                            <Input
                                type="email"
                                value={form.email}
                                onChange={(v) => patch({ email: v })}
                                placeholder="worker.jane@company.com"
                                error={errors.email}
                            />
                        </div>

                        {/* Phone Field Node */}
                        <div>
                            <Label required>Phone Number</Label>
                            <Input
                                value={form.phone}
                                onChange={(v) => patch({ phone: v })}
                                placeholder="+92 300 1234567"
                                error={errors.phone}
                            />
                        </div>

                        {/* Execution Controls Grid */}
                        <div className="pt-2">
                            <button
                                onClick={handleSubmit}
                                disabled={addWorker.isPending}
                                className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 active:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {addWorker.isPending ? "Deploying Node..." : "Register Worker Profile"}
                            </button>
                        </div>

                    </div>
                </div>
            </div>

            {/* Managed Process Feedback Layer */}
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