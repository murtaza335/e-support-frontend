// here we make the signin page and import the authform 
'use client';
import CustomAuthForm from '../_components/auth/AuthModal';

export default function SignInPage() {


    return (
        <div className="main bg-white h-[calc(100vh-4rem)] flex items-center justify-center">
            <div className="signInContainer m-auto">
                {/* <SignIn routing="hash" /> */}
                {/* <AuthModal open={true} onOpenChange={() => {}} /> */}
                <CustomAuthForm />
            </div>
        </div>
    );

}