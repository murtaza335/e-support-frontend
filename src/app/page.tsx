'use client';
import { useRouter } from 'next/navigation';
import Loader from '~/app/_components/Loader';
import { useUserStore } from '~/store/user-metadata-store';
import { api } from '~/trpc/react';


export default function Home() {
  const router = useRouter();
  const metadata = useUserStore((state) => state.metadata);

  console.log("metedata of the user in home page:", metadata);

// if (metadata?.accessToken === null) {
//   return (
//     <div className="main bg-white h-[calc(100vh-4rem)] flex items-center justify-center">
//       <Loader />
//     </div>
//   );
// }

if (metadata === null) {
  // Shows SignIn only if not signed in or loginCheck hasn't succeeded
  return (
    <div className="main bg-white h-[calc(100vh-4rem)] flex items-center justify-center">
      <div className="signInContainer m-auto">
        {/* <SignIn routing="hash" /> */}
        {/* <AuthModal open={true} onOpenChange={() => {}} /> */}
        {/* <CustomAuthForm /> */}
      </div>
    </div>
  );
}

return null;
}


