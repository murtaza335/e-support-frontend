// // in this page we will provide a form to the admin to add a new user to the system
// 'use client';

// import { useRouter } from 'next/navigation';
// import { useState } from 'react';
// import { api } from '~/trpc/react';
// import { useUserStore } from '~/store/user-metadata-store';

// export default function AddUserPage() {
//     const router = useRouter();
//     const metadata = useUserStore((state) => state.metadata);
//     const isLoaded = useUserStore((state) => state.isLoaded);
//     const isSignedIn = useUserStore((state) => state.isSignedIn());
//     const isAdmin = useUserStore((state) => state.isAdmin());

//     const [email, setEmail] = useState('');
//     const [role, setRole] = useState('employee');
//     const [error, setError] = useState<string | null>(null);
//     const [success, setSuccess] = useState(false);

//     const addUserMutation = api.adminDash.addUser.useMutation({
//         onSuccess: () => {
//             setSuccess(true);
//             setError(null);
//             setEmail('');
//             setRole('employee');
//         },
//         onError: (err) => {
//             setError(err.message || 'An error occurred while adding the user.');
//             setSuccess(false);
//         },
//     });
//     const handleSubmit = (e: React.FormEvent) => {
//         e.preventDefault();
//         addUserMutation.mutate({ email, role });
//     };

//     if (!metadata) {
//         return <div>Loading...</div>;
//     };

    

//     return (
//         <></>
//     )
// }
