import { Suspense } from "react";

import { V2Providers } from "~/components/Providers";
import { SignInScreen } from "~/features/auth/SignInScreen";

export default function SignInPage() {
  return (
    <V2Providers>
      <Suspense>
        <SignInScreen />
      </Suspense>
    </V2Providers>
  );
}
