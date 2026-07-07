'use client';

/*


this component seves as the multi component and has multiple states:
sign-in, sign-up, verify-email, forgot-password, code-login, reset-password-email, reset-password-code, backup-codes

default rendering state : sign-in


*/

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '~/trpc/react';
import { Eye, EyeOff } from 'lucide-react';
import { useUserStore } from '~/store/user-metadata-store';
import type { getUesrMetadataResponse, getUserMetadata } from '~/types/responseTypes/userResponses/metadata';
import { useToast } from '../ToastProvider';

export default function CustomAuthForm() {

  const { addToast } = useToast();
  // current UI state of the component
  const [mode, setMode] = useState<'sign-in' | 'sign-up' | 'verify-email' | 'forgot-password' | 'code-login' | 'reset-password-email' | 'reset-password-code' | 'backup-codes'>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [code, setCode] = useState('');
  const [backupCode, setBackupCode] = useState('');

  // to display the error on the form
  const [error, setError] = useState('');
  // to display the successMsg like Logged in etc
  const [successMsg, setSuccessMsg] = useState('');
  // Controls the Loading state
  const [isLoading, setIsLoading] = useState(false);
  // toggle control state for the show password button
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [resetToken, setResetToken] = useState<string>("");
  const [isRedirecting, setIsRedirecting] = useState(false);
  // ---------------------------
  // Clerk hooks for the custom sign-in and sign-up flows
  // ---------------------------
  // const { signIn, isLoaded: signInLoaded, setActive: setSignInActive } = useSignIn();
  // const { signUp, isLoaded: signUpLoaded, setActive: setSignUpActive } = useSignUp();
  const router = useRouter();

  // ---------------------------
  // apis
  // ---------------------------

  // const { data, isLoading } = api.auth.loginCheck.useQuery(undefined, { enabled: isLoaded && isSignedIn });
  // const responseData = data?.data;

  // api for the login with codes
  const loginWithCode = api.auth.loginWithCode.useMutation({
  });
  // api for update password
  const updatePassword = api.auth.updatePassword.useMutation({});

  // signin 
  //   const signin = api.auth.login.useMutation({
  //   onSuccess: (result) => {
  //     setError('');
  //     // setSuccessMsg(result.message ?? 'Logged in successfully');
  //     setIsLoading(false);
  //     // first save the data into the store and then redirect to home page
  //     useUserStore.setState({ metadata: { user: result.data.user, accessToken: result.data.accessToken } });
  //     router.push('/');
  //   },
  //   onError: (err) => {
  //     setSuccessMsg('');
  //     setError(err.message || 'Login failed');
  //     setIsLoading(false);
  //   },
  // });
  // ---------------------------
  // apis end
  // ---------------------------

  // The clearState function resets all form fields and UI state to their initial values. It's used when switching between different authentication modes (sign-in, sign-up, forgot password, etc.) to ensure the form starts fresh without retaining values from the previous mode.

  const clearState = () => {
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setCode('');
    setBackupCode('');
    setError('');
    setSuccessMsg('');
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  // Clear only sensitive fields while preserving email for convenience
  const clearSensitiveFields = () => {
    setPassword('');
    setConfirmPassword('');
    setCode('');
    setBackupCode('');
    setError('');
    setSuccessMsg('');
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  // Domain verification function
  // to enforce the nust.edu.pk domain constraint this function will be used 
  const verifyDomain = (email: string): boolean => {
    if (!email?.includes('@')) {
      return false;
    }
    const domain = email.split('@')[1]?.toLowerCase();
    return domain === 'nust.edu.pk';
  };

  // Validate fields function 
  // to check whether the fields are empty or not and if passwords match
  // and also to check the domain using the verifyDomain function
  const validateFields = (email: string, password: string, confirmPassword?: string): string | null => {
    if (!email.trim()) {
      return 'Email is required';
    }
    if (!password.trim()) {
      return 'Password is required';
    }
    if (confirmPassword !== undefined && !confirmPassword.trim()) {
      return 'Confirm password is required';
    }
    if (confirmPassword !== undefined && password !== confirmPassword) {
      return 'Passwords do not match';
    }
    // if (!verifyDomain(email)) {
    //   return 'Please use your NUST email address (example@nust.edu.pk)';
    // }
    return null;
  };

  // signing in using the clerk 
  // but first validaing the input fields
  const handleSignIn = async () => {
    // 1. CLEAR previous errors and INSTANTLY trigger the loading state
    setError('');
    setIsLoading(true);

    try {
      // 2. Validate fields
      const validationError = validateFields(email, password);

      // If validation fails, stop loading and show error
      if (validationError) {
        setError(validationError);
        setIsLoading(false); // Turn off loading so user can try again
        return;
      }

      // using raw fetch just for this api 
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth/web/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include', // important to include cookies in the request
        body: JSON.stringify({ email, password })
      });

      const result = await res.json() as getUesrMetadataResponse;
      console.log("raw response of login request: ", result);

      // 4. Handle Redirection / Success
      if (res.ok && result.data) {

        // 2. Trigger the page change
        window.location.reload(); // This will reload the page and fetch the new user state
        const sessionId = result.data.sessionId;
        if (sessionId) {
          localStorage.setItem('clientSessionId', result?.data?.sessionId ?? "");
        }
      } else {
        setError(result.message ?? 'Login failed');
        setIsLoading(false);
      }

    } catch (err) {
      setError("A network error occurred. Please try again.");
      setIsLoading(false); // Turn off loading on crash
    }
  };



  // this function sends the password reset code to email (clerk flow)
  // first finds a supported first factor with reset_password_email_code strategy
  // then prepares that factor to send the code
  // switches the mode to code-login to show the code input UI
  const handleForgotPasswordRequest = async () => {
    if (!email) {
      setError('Please enter your email address');
      return;
    }
    setIsLoading(true);
    setError('');
    console.log("we are handling forgot password");
    // try {
    //   await signIn.create({ identifier: email });
    //   // Find the emailAddressId from supportedFirstFactors
    //   const emailFactor = signIn.supportedFirstFactors?.find(
    //     (factor) => factor.strategy === 'reset_password_email_code' && 'emailAddressId' in factor
    //   ) as { emailAddressId?: string } | undefined;
    //   const emailAddressId = emailFactor?.emailAddressId;
    //   if (!emailAddressId) {
    //     setError('Unable to find email address for password reset.');
    //     return;
    //   }
    //   await signIn.prepareFirstFactor({ strategy: 'reset_password_email_code', emailAddressId });
    //   setSuccessMsg('Reset code sent to your email.');
    //   setError(''); // Clear any previous errors

    //   // switching the mode to code-login to show the code input UI
    //   setMode('code-login');
    // } catch (err) {
    //   const msg = isClerkAPIResponseError(err) ? err.errors[0]?.message : 'Error';
    //   setError(msg ?? 'Unknown error');
    // } finally {
    //   setIsLoading(false);
    // }
  };

  // this function is just to switch the UI to the forgot password (send code on email) mode
  const handleForgotPassword = () => {
    setError('');
    setSuccessMsg('');
    setMode('backup-codes');
  };

  // this verifies the code sent to email for password reset (clerk flow) and shows the new password input UI
  const handleCodeLogin = async () => {
    console.log("handling code login");
    // if (!signInLoaded || isLoading) return;
    // setIsLoading(true);
    // setError('');

    // try block to handle the code verification process (sent through email) using clerk's predefined functions
    // try {
    //   const result = await signIn.attemptFirstFactor({ strategy: 'reset_password_email_code', code });
    //   if (result.status === 'needs_new_password') {
    //     setSuccessMsg('Code verified! Please enter your new password.');
    //     setError(''); // Clear any previous errors

    //     // setting the mode to reset-password-email to show the new password input UI
    //     setMode('reset-password-email');
    //   } else if (result.status === 'complete') {
    //     await setSignInActive({ session: result.createdSessionId });
    //     router.push('/');
    //   } else {
    //     setError('Invalid code. Please try again.');
    //   }
    // } catch (err) {
    //   const msg = isClerkAPIResponseError(err) ? err.errors[0]?.message : 'Invalid code';
    //   setError(msg ?? 'Invalid code');
    // } finally {
    //   setIsLoading(false);
    // }
  };

  // verifies whether the pregenerated backup code is valid or not by calling the backend api
  // if valid then shows the reset password code section which is the new password input UI
  const handleBackupCodeLogin = async () => {
    if (!email || !backupCode) {
      setError('Please enter both email and backup code');
      return;
    }

    // to prevent multiple calls to this function if the user somehow manages to click multiple times
    if (loginWithCode.isPending || isLoading) return;

    setError('');
    try {
      // -------------------------------------------------
      // here we will call the login with backup codes api
      // -------------------------------------------------
      const result = await loginWithCode.mutateAsync({
        email: email,
        code: backupCode
      });



      // if the result is not success then show the error
      if (!result.success) {
        setError('Invalid email or backup code. Please try again.');
        return;
      }
      const resetToken = result?.data?.resetToken ?? "";
      setResetToken(resetToken);
      // on success we will show the reset password code section
      setSuccessMsg('Backup code verified! Please enter the reset password code.');
      setError('');
      // set the mode to reset-password-code to show the new password input UI
      setMode('reset-password-code');
    } catch (err) {
      setError('Invalid email or backup code. Please try again.');
    }
  };

  // (clerk flow) first matches the password and confirm password fields 
  // then calls the clerk function to reset the password
  // on success redirects to home page
  const handleResetPasswordEmail = async () => {
    console.log("reset pass");
    // if (!signInLoaded || isLoading) return;
    // if (password !== confirmPassword) {
    //   setError('Passwords do not match');
    //   return;
    // }
    // setIsLoading(true);
    // setError('');
    // try {
    //   const result = await signIn.resetPassword({ password });
    //   if (result.status === 'complete') {
    //     await setSignInActive({ session: result.createdSessionId });
    //     setSuccessMsg('Password reset successfully!');
    //     router.push('/');
    //   }
    // } catch (err) {
    //   const msg = isClerkAPIResponseError(err) ? err.errors[0]?.message : 'Error';
    //   setError(msg ?? 'Unknown error');
    // } finally {
    //   setIsLoading(false);
    // }
  };

  // (custom backend flow) first matches the password and confirm password fields 
  // then calls the backend api to reset the password
  // on success redirects to home page
  const handleResetPasswordCode = async () => {
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (!password || !confirmPassword) {
      setError('Please fill in all password fields');
      return;
    }
    // prevents multiple calls to this function
    if (updatePassword.isPending || isLoading) return;

    setError('');
    try {
      const result = await updatePassword.mutateAsync({ email: email, newPassword: password, resetToken: resetToken });
      if (!result.success) {
        setError('Failed to reset password. Please try again.');
        setSuccessMsg('');
        return;
      }
      setSuccessMsg('Please Login with your new Password.')
      setError('');
      // here we will ask the user to login again after resetting the password
      setMode('sign-in');
    } catch (err) {
      setError('Failed to reset password. Please try again.');
    }
  };




  const renderInput = (type: string, placeholder: string, value: string, onChange: (e: React.ChangeEvent<HTMLInputElement>) => void, name?: string, autoComplete?: string) => (
    <input
      type={type}
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      name={name}
      autoComplete={autoComplete}
      disabled={isLoading || loginWithCode.isPending || updatePassword.isPending}
      className="w-full px-4 py-2 mb-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
    />
  );

  const renderPasswordInput = (placeholder: string, value: string, onChange: (e: React.ChangeEvent<HTMLInputElement>) => void, showPassword: boolean, toggleVisibility: () => void, name?: string, autoComplete?: string) => (
    <div className="relative mb-3">
      <input
        type={showPassword ? "text" : "password"}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        name={name}
        autoComplete={autoComplete}
        disabled={isLoading || loginWithCode.isPending || updatePassword.isPending}
        className="w-full px-4 py-2 pr-12 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
      />
      <button
        type="button"
        onClick={toggleVisibility}
        disabled={isLoading || loginWithCode.isPending || updatePassword.isPending}
        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700 disabled:text-gray-300 disabled:cursor-not-allowed"
      >
        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
      </button>
    </div>
  );

  // renders the form based on the current mode
  // each mode has its own specific inputs and buttons
  // also includes loading states and error handling
  const renderForm = () => {
    switch (mode) {
      // case 'sign-up':
      //   return (
      //     <form onSubmit={async (e) => {
      //       e.preventDefault(); // This is crucial to stop the page from refreshing
      //       await handleSignUp();
      //     }}>
      //       {renderInput('email', 'Email', email, (e) => setEmail(e.target.value))}
      //       {renderPasswordInput('Password', password, (e) => setPassword(e.target.value), showPassword, () => setShowPassword(!showPassword))}
      //       {renderPasswordInput('Confirm Password', confirmPassword, (e) => setConfirmPassword(e.target.value), showConfirmPassword, () => setShowConfirmPassword(!showConfirmPassword))}
      //       <button
      //         type="submit"
      //         className="w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center"
      //         disabled={isLoading || !signUpLoaded}
      //       >
      //         {isLoading ? (
      //           <>
      //             <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      //               <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
      //               <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      //             </svg>
      //             Creating Account...
      //           </>
      //         ) : 'Sign Up'}
      //       </button>
      //       <p className="text-sm text-center mt-4">
      //         Already have an account?{' '}
      //         <button type='button' onClick={() => { clearState(); setMode('sign-in'); }} className="text-blue-600 hover:underline" disabled={isLoading}>
      //           Sign In
      //         </button>
      //       </p>
      //     </form>
      //   );
      case 'sign-in':
        return (
          <form onSubmit={async (e) => {
            e.preventDefault(); // This is crucial to stop the page from refreshing
            await handleSignIn();
          }}>
            {renderInput('email', 'Email', email, (e) => setEmail(e.target.value), 'email', 'email')}
            {renderPasswordInput('Password', password, (e) => setPassword(e.target.value), showPassword, () => setShowPassword(!showPassword), 'password', 'current-password')}
            <button
              type='submit'
              className="w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Signing In...
                </>
              ) : 'Sign In'}
            </button>
            <p className="text-sm text-center mt-4">
              <button type='button' onClick={() => { clearSensitiveFields(); setMode('backup-codes'); }} className="text-blue-500 hover:underline" disabled={isLoading}>
                Forgot Password?
              </button>
            </p>
            {/* <p className="text-sm text-center mt-2">
              Don&apos;t have an account?{' '}
              <button type='button' onClick={() => { clearState(); setMode('sign-up'); }} className="text-blue-600 hover:underline" disabled={isLoading}>
                Sign Up
              </button>
            </p> */}
          </form>
        );
      // case 'verify-email':
      //   return (
      //     <form onSubmit={async (e) => {
      //       e.preventDefault(); // This is crucial to stop the page from refreshing
      //       await handleVerify();
      //     }}>
      //       <p className="mb-2 text-sm text-gray-700">Enter the verification code sent to your email.</p>
      //       {renderInput('text', 'Verification Code', code, (e) => setCode(e.target.value))}
      //       <button
      //         type='submit'
      //         className="w-full bg-green-600 text-white py-2 rounded-md hover:bg-green-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center"
      //         disabled={isLoading || !signUpLoaded}
      //       >
      //         {isLoading ? (
      //           <>
      //             <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      //               <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
      //               <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      //             </svg>
      //             Verifying...
      //           </>
      //         ) : 'Verify Email'}
      //       </button>
      //     </form>
      //   );
      // case 'code-login':
      //   return (
      //     <form onSubmit={async (e) => {
      //       e.preventDefault(); // This is crucial to stop the page from refreshing
      //       await handleCodeLogin();
      //     }}>
      //       <p className="text-sm text-gray-700 mb-2">Enter the security code sent to your email.</p>
      //       {renderInput('text', 'Security Code', code, (e) => setCode(e.target.value))}
      //       <button
      //         type='submit'
      //         className="w-full bg-purple-600 text-white py-2 rounded-md hover:bg-purple-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center"
      //         disabled={isLoading || !signInLoaded}
      //       >
      //         {isLoading ? (
      //           <>
      //             <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      //               <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
      //               <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      //             </svg>
      //             Verifying...
      //           </>
      //         ) : 'Verify Code'}
      //       </button>
      //       <p className="text-sm text-center mt-4">
      //         Didn&apos;t receive the code?{' '}
      //         <button type="button" onClick={() => { setError(''); setSuccessMsg(''); setMode('backup-codes'); }} className="text-blue-600 hover:underline" disabled={isLoading}>
      //           Use backup codes instead
      //         </button>
      //       </p>
      //       <p className="text-sm text-center mt-2">
      //         <button type="button" onClick={() => { clearState(); setMode('sign-in'); }} className="text-blue-600 hover:underline" disabled={isLoading}>
      //           Back to Sign In
      //         </button>
      //       </p>
      //     </form>
      //   );
      case 'backup-codes':
        return (
          <form onSubmit={async (e) => {
            e.preventDefault(); // This is crucial to stop the page from refreshing
            await handleBackupCodeLogin();
          }}>
            <p className="text-sm text-gray-700 mb-2">Enter your email and one of your backup codes to reset your password.</p>
            {renderInput('email', 'Email Address', email, (e) => setEmail(e.target.value), 'email', 'email')}
            {renderInput('text', 'Backup Code', backupCode, (e) => setBackupCode(e.target.value), 'backupCode', 'off')}
            <button
              className="w-full bg-orange-600 text-white py-2 rounded-md hover:bg-orange-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center"
              type="submit"
              disabled={loginWithCode.isPending}
            >
              {loginWithCode.isPending ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Verifying...
                </>
              ) : 'Verify Backup Code'}
            </button>
            <p className="text-sm text-center mt-4">
              {/* <button type="button" onClick={() => { setError(''); setSuccessMsg(''); setMode('code-login'); }} className="text-blue-600 hover:underline" disabled={loginWithCode.isPending}>
                Back to email code
              </button> */}
            </p>
            <p className="text-sm text-center mt-2">
              <button type="button" onClick={() => { clearSensitiveFields(); setMode('sign-in'); }} className="text-blue-600 hover:underline" disabled={loginWithCode.isPending}>
                Back to Sign In
              </button>
            </p>
          </form>
        );
      case 'reset-password-email':
        return (
          <form onSubmit={async (e) => {
            e.preventDefault(); // This is crucial to stop the page from refreshing
            await handleResetPasswordEmail();
          }}>
            <p className="text-sm text-gray-700 mb-2">Enter your new password.</p>
            {renderPasswordInput('New Password', password, (e) => setPassword(e.target.value), showPassword, () => setShowPassword(!showPassword), 'newPassword', 'new-password')}
            {renderPasswordInput('Confirm New Password', confirmPassword, (e) => setConfirmPassword(e.target.value), showConfirmPassword, () => setShowConfirmPassword(!showConfirmPassword), 'confirmPassword', 'new-password')}
            <button
              type="submit"
              className="w-full bg-green-600 text-white py-2 rounded-md hover:bg-green-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Resetting...
                </>
              ) : 'Reset Password'}
            </button>
          </form>
        );
      case 'reset-password-code':
        return (
          <form onSubmit={async (e) => {
            e.preventDefault();
            await handleResetPasswordCode();
          }}>
            <p className="text-sm text-gray-700 mb-2">Enter your new password.</p>
            {renderPasswordInput('New Password', password, (e) => setPassword(e.target.value), showPassword, () => setShowPassword(!showPassword), 'newPassword', 'new-password')}
            {renderPasswordInput('Confirm New Password', confirmPassword, (e) => setConfirmPassword(e.target.value), showConfirmPassword, () => setShowConfirmPassword(!showConfirmPassword), 'confirmPassword', 'new-password')}
            <button
              type="submit"
              className="w-full bg-green-600 text-white py-2 rounded-md hover:bg-green-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center"
              disabled={updatePassword.isPending}
            >
              {updatePassword.isPending ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Resetting...
                </>
              ) : 'Reset Password'}
            </button>
          </form>
        );
      case 'forgot-password':
        return (
          <form onSubmit={async (e) => {
            e.preventDefault();
            await handleForgotPasswordRequest();
          }}>
            <p className="text-sm text-gray-700 mb-2">Enter your email address to receive a password reset code.</p>
            {renderInput('email', 'Enter your email', email, (e) => setEmail(e.target.value), 'email', 'email')}
            <button
              type="submit"
              className="w-full bg-yellow-600 text-white py-2 rounded-md hover:bg-yellow-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Sending...
                </>
              ) : 'Send Reset Code'}
            </button>
            <p className="text-sm text-center mt-4">
              Have backup codes?{' '}
              <button onClick={() => { setError(''); setSuccessMsg(''); setMode('backup-codes'); }} className="text-blue-600 hover:underline" disabled={isLoading} type="button">
                Use backup codes instead
              </button>
            </p>
            <p className="text-sm text-center mt-2">
              Remembered your password?{' '}
              <button onClick={() => { clearSensitiveFields(); setMode('sign-in'); }} className="text-blue-600 hover:underline" disabled={isLoading} type="button">
                Back to Sign In
              </button>
            </p>
          </form>
        );

      default:
        return <p className="text-center text-red-500">Invalid mode</p>;
    }
  };

  return (
    <div className="w-90 mx-auto p-4 py-8 bg-white rounded-xl shadow-lg border border-gray-200 mt-0">
      <h2 className="text-2xl font-bold mb-4 text-center capitalize text-gray-800">
        {mode.replace('-', ' ')}
      </h2>

      {error && <p className="text-red-600 text-sm mb-4 text-center">{error}</p>}
      {successMsg && <p className="text-green-600 text-sm mb-4 text-center">{successMsg}</p>}

      {/* render the form with the current mode */}

      {renderForm()}
    </div>
  );
}
