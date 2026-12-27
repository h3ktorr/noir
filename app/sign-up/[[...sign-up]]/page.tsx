'use client'

import { useSignUp } from '@clerk/nextjs'
import { Loader2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'



type ClerkErrorLike = {
  errors?: {
    code?: string;
    message?: string;
    longMessage?: string;
    long_message?: string;
    meta?: {
      paramName?: string;
      param_name?: string;
    };
  }[];
};

function getClerkErrorMessage(error: unknown): string {
  if (!error || typeof error !== 'object') {
    return 'Something went wrong. Please try again.';
  }

  const clerkError = error as ClerkErrorLike;

  const firstError = clerkError.errors?.[0];

  if (!firstError) {
    return 'Unable to complete your request. Please try again.';
  }

  const paramName =
    firstError.meta?.paramName ??
    firstError.meta?.param_name;

  switch (firstError.code) {
    case 'form_password_pwned':
      return 'This password has appeared in a data breach. Please choose a different, stronger password.';

    case 'form_identifier_exists':
      if (paramName === 'username') {
        return 'This username is already taken. Please choose another one.';
      }

      if (paramName === 'email_address') {
        return 'An account with this email address already exists. Please sign in instead.';
      }

      return 'This information is already associated with an account. Please check your details.';

    case 'email_address_exists':
      return 'An account with this email address already exists. Please sign in instead.';

    case 'username_exists':
      return 'This username is already taken. Please choose another one.';

    case 'form_password_length_too_short':
      return 'Your password is too short. Please choose a longer password.';

    case 'form_password_not_strong_enough':
      return 'Your password is not strong enough. Please choose a stronger password.';

    case 'form_username_invalid':
    case 'form_param_format_invalid':
      return firstError.longMessage ||
        firstError.long_message ||
        firstError.message ||
        'One or more fields contain invalid information. Please check your details.';

    case 'too_many_requests':
      return 'Too many attempts. Please wait a moment before trying again.';

    default:
      return firstError.longMessage ||
        firstError.long_message ||
        firstError.message ||
        'Unable to create your account. Please check your details.';
  }
}

export default function Page() {
  const { signUp, fetchStatus } = useSignUp()
  const router = useRouter()

  const [emailAddress, setEmailAddress] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [verifying, setVerifying] = useState(false)
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [username, setUsername] = useState('')
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)
  const [isEmailLoading, setIsEmailLoading] = useState(false)
  const [isVerifyingCode, setIsVerifyingCode] = useState(false)
  const [isResendingCode, setIsResendingCode] = useState(false)
  const [formError, setFormError] = useState('')
  const [formSuccessMessage, setFormSuccessMessage] = useState('')

  // STEP 1: create sign-up
  const signUpWithGoogle = async () => {
    setIsGoogleLoading(true)
    setFormError('')

    try {
      const { error } = await signUp.sso({
        strategy: 'oauth_google',
        redirectCallbackUrl: '/sso-callback',
        redirectUrl: '/',
      })

      if (error) {
        console.error('Google signup error:', JSON.stringify(error, null, 2))
        setFormError('Unable to continue with Google. Please try again.')
        return
      }
    } catch (err) {
      console.error('Google signup exception:', err)
      setFormError('Something went wrong while connecting to Google.')
    } finally {
      setIsGoogleLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    setIsEmailLoading(true)
    setFormError('')

    try {
      const { error } = await signUp.password({
        emailAddress,
        password,
        firstName,
        lastName,
        username,
      })

      if (error) {
        console.error('Signup error:', JSON.stringify(error, null, 2))
        setFormError(getClerkErrorMessage(error))
        return
      }

      const verificationResult = await signUp.verifications.sendEmailCode()

      if (verificationResult.error) {
        console.error(
          'Email verification sending error:',
          JSON.stringify(verificationResult.error, null, 2)
        )
        setFormError('Your account was created, but we could not send the verification code. Please try again.')
        return
      }

      setVerifying(true)
    } catch (err) {
      console.error('Signup exception:', err)
      setFormError('Something went wrong while creating your account.')
    } finally {
      setIsEmailLoading(false)
    }
  }

  // STEP 2: verify email code
  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()

    setIsVerifyingCode(true)
    setFormError('')
    setFormSuccessMessage('')

    try {
      const { error } = await signUp.verifications.verifyEmailCode({
        code,
      })

      if (error) {
        console.error('Verification error:', JSON.stringify(error, null, 2))
        setFormError('Invalid or expired verification code. Please try again.')
        return
      }

      if (signUp.status === 'complete') {
        await signUp.finalize({
          navigate: ({ decorateUrl }) => {
            const url = decorateUrl('/')

            if (url.startsWith('http')) {
              window.location.href = url
            } else {
              router.push(url)
            }
          },
        })
      } else if (signUp.status === 'missing_requirements') {
        router.push('/sign-in/continue')
      } else {
        console.error('Signup verification incomplete:', signUp.status)
        setFormError('Your email was verified, but additional account information is required.')
      }
    } catch (err) {
      console.error('Verification exception:', err)
      setFormError('Something went wrong while verifying your email.')
    } finally {
      setIsVerifyingCode(false)
    }
  }

  const handleResendCode = async () => {
    setIsResendingCode(true)
    setFormError('')
    setFormSuccessMessage('')

    try {
      const { error } = await signUp.verifications.sendEmailCode()

      if (error) {
        console.error('Resend code error:', JSON.stringify(error, null, 2))
        setFormError('Unable to resend the verification code. Please try again.')
        return
      }

      setFormSuccessMessage('A new verification code has been sent to your email.')
    } catch (err) {
      console.error('Resend code exception:', err)
      setFormError('Something went wrong while resending your code.')
    } finally {
      setIsResendingCode(false)
    }
  }

  // STEP 3: verification screen
  if (verifying) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-background p-3 sm:p-6">
        <div className="my-auto flex w-full max-w-xl flex-col items-center rounded-2xl bg-foreground px-4 py-8 text-background sm:px-8 md:px-12">
          <h3 className="text-2xl font-bold">Verify your email</h3>

          <form onSubmit={handleVerify} className="mt-6 flex w-full max-w-md flex-col gap-3">
            <label className="text-sm font-medium">Verification Code</label>

            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="p-2 rounded-lg text-background border border-background"
              placeholder="Enter code"
            />

            {formError && (
              <p className="text-sm text-red-500">{formError}</p>
            )}

            {formSuccessMessage && (
              <p className="text-sm text-green-500">{formSuccessMessage}</p>
            )}

            <button
              type="submit"
              disabled={isVerifyingCode || fetchStatus === 'fetching'}
              className="bg-background text-foreground px-4 py-2 rounded-lg mt-4"
            >
              {isVerifyingCode ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Verifying...
                </span>
              ) : (
                'Verify'
              )}
            </button>
          </form>

          <button
            type="button"
            onClick={handleResendCode}
            disabled={isResendingCode}
            className="mt-4 text-sm underline disabled:opacity-50"
          >
            {isResendingCode ? 'Sending...' : 'Resend code'}
          </button>
        </div>
      </div>
    )
  }

  // STEP 4: signup form (your original UI preserved)
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-background p-3 sm:p-6">
      <div className="my-auto flex w-full max-w-xl flex-col items-center rounded-2xl bg-foreground px-4 py-8 text-background sm:px-8 md:px-12">

        <h3 className="text-2xl font-bold">Sign Up for Noir</h3>
        <p className="mt-2">Welcome! Please enter your details.</p>

        <form onSubmit={handleSubmit} className="mt-6 flex w-full max-w-md flex-col gap-3">
          <label className="text-sm font-medium">First Name</label>
          <input
            type="text"
            placeholder="Enter your first name"
            className="w-full p-2 rounded-lg text-background border border-background"
            onChange={(e) => setFirstName(e.target.value)}
          />

          <label className="text-sm font-medium">Last Name</label>
          <input
            type="text"
            placeholder="Enter your last name"
            className="w-full p-2 rounded-lg text-background border border-background"
            onChange={(e) => setLastName(e.target.value)} 
          />

          {/* Username (store in metadata later if needed) */}
          <label className="text-sm font-medium">Username</label>
          <input
            type="text"
            placeholder="Choose a username"
            className="w-full p-2 rounded-lg text-background border border-background"
            onChange={(e) => setUsername(e.target.value)}
          />

          {/* Email */}
          <label className="text-sm font-medium">Email Address</label>
          <input
            type="email"
            placeholder="Enter your email"
            value={emailAddress}
            onChange={(e) => setEmailAddress(e.target.value)}
            className="w-full p-2 rounded-lg text-background border border-background"
          />

          {/* Password */}
          <label className="text-sm font-medium">Password</label>
          <input
            type="password"
            placeholder="Choose a password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full p-2 rounded-lg text-background border border-background"
          />

          {formError && (
            <p className="text-sm text-red-500">{formError}</p>
          )}

          <button
            type="submit"
            disabled={isEmailLoading || fetchStatus === 'fetching'}
            className="bg-background text-foreground px-4 py-2 rounded-lg hover:bg-primary/80 transition mt-4 cursor-pointer"
          >
            {isEmailLoading ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating account...
              </span>
            ) : (
              'Sign Up'
            )}
          </button>
        </form>

        {/* CAPTCHA */}
        <div className="mt-3 flex w-full justify-center">
          <div id="clerk-captcha" />
        </div>

        {/* Divider */}
        <div className="w-full flex items-center gap-4 my-4 px-8">
          <div className="h-px bg-gray-300 grow"></div>
          <span className="text-sm text-gray-400">or</span>
          <div className="h-px bg-gray-300 grow"></div>
        </div>

        {/* Google button */}
        <button
          type="button"
          onClick={signUpWithGoogle}
          disabled={isGoogleLoading}
          className="bg-white text-black w-[80%] max-w-75 flex items-center justify-center gap-2 py-2 rounded-lg font-medium hover:bg-gray-100 transition"
        >
          {isGoogleLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Redirecting...
            </>
          ) : (
            <>
            <svg viewBox="0 0 24 24" width={20} height={20}>
              <path
                d="M18.977 4.322L16 7.3c-1.023-.838-2.326-1.35-3.768-1.35-2.69 0-4.95 1.73-5.74 4.152l-3.44-2.635c1.656-3.387 5.134-5.705 9.18-5.705 2.605 0 4.93.977 6.745 2.56z"
                fill="#EA4335"
              />
              <path
                d="M6.186 12c0 .66.102 1.293.307 1.89L3.05 16.533C2.38 15.17 2 13.63 2 12s.38-3.173 1.05-4.533l3.443 2.635c-.204.595-.307 1.238-.307 1.898z"
                fill="#FBBC05"
              />
              <path
                d="M18.893 19.688c-1.786 1.667-4.168 2.55-6.66 2.55-4.048 0-7.526-2.317-9.18-5.705l3.44-2.635c.79 2.42 3.05 4.152 5.74 4.152 1.32 0 2.474-.308 3.395-.895l3.265 2.533z"
                fill="#34A853"
              />
              <path
                d="M22 12c0 3.34-1.22 5.948-3.107 7.688l-3.265-2.53c1.07-.67 1.814-1.713 2.093-3.063h-5.488V10.14h9.535c.14.603.233 1.255.233 1.86z"
                fill="#4285F4"
              />
            </svg>
            Continue with Google
            </>
          )}
        </button>
        {/* {formError && (
          <p className="text-sm text-red-500 mt-2">{formError}</p>
        )} */}

        <p className="text-sm mt-2">
          Already have an account?{" "}
          <Link href="/sign-in" className="text-purple-500 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}