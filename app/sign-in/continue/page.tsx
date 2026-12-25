'use client'

import { useSignUp, useSignIn } from '@clerk/nextjs'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react' 

export default function Page() {
  const router = useRouter()
  // Use `useSignUp()` hook to access the `SignUp` object
  // `missing_requirements` and `missingFields` are only available on the `SignUp` object
  const { signUp, errors, fetchStatus } = useSignUp()
  const { signIn } = useSignIn()

  const [isLoading, setIsLoading] = useState(false)
  const [formError, setFormError] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')

  const handleSubmit = async (formData: FormData) => {
    setFormError('')

    const missingFields = signUp.missingFields

    const firstNameValue = String(formData.get('firstName') || '').trim()
    const lastNameValue = String(formData.get('lastName') || '').trim()
    const usernameValue = String(formData.get('username') || '')
      .trim()
      .toLowerCase()
    const passwordValue = String(formData.get('password') || '')

    if (missingFields.includes('first_name') && !firstNameValue) {
      setFormError('Please enter your first name.')
      return
    }

    if (missingFields.includes('last_name') && !lastNameValue) {
      setFormError('Please enter your last name.')
      return
    }

    if (missingFields.includes('username') && !usernameValue) {
      setFormError('Please choose a username.')
      return
    }

    if (missingFields.includes('password') && !passwordValue) {
      setFormError('Please enter a password.')
      return
    }

    try {
      setIsLoading(true)

      const updateData = {
        ...(missingFields.includes('first_name') && {
          firstName: firstNameValue,
        }),
        ...(missingFields.includes('last_name') && {
          lastName: lastNameValue,
        }),
        ...(missingFields.includes('username') && {
          username: usernameValue,
        }),
        ...(missingFields.includes('password') && {
          password: passwordValue,
        }),
      }

      const { error } = await signUp.update(updateData)

      if (error) {
        console.error('Signup update error:', error)
        setFormError(
          error.longMessage ||
          error.message ||
          'Unable to update your account. Please try again.'
        )
        return
      }

      if (signUp.status === 'complete') {
        await signUp.finalize({
          navigate: async ({ session, decorateUrl }) => {
            if (session?.currentTask) {
              console.log('Session task required:', session.currentTask)
              setFormError('Your account needs one more step before you can continue.')
              return
            }

            const url = decorateUrl('/')

            if (url.startsWith('http')) {
              window.location.href = url
            } else {
              router.push(url)
            }
          },
        })

        return
      }

      if (signUp.status === 'missing_requirements') {
        setFormError(
          `Your account still requires: ${signUp.missingFields.join(', ')}.`
        )
        console.error('Remaining missing fields:', signUp.missingFields)
        return
      }

      setFormError('Your signup could not be completed. Please try again.')
    } catch (error) {
      console.error('Continue signup error:', error)
      setFormError('Something went wrong. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  // If the sign-up is complete, the user shouldn't be on this page
  useEffect(() => {
    if (fetchStatus === 'fetching') return

    if (signUp.status === 'complete' || signIn.status === 'complete') {
      router.replace('/')
      return
    }

    if (signUp.status !== 'missing_requirements') {
      router.replace('/sign-in')
    }
  }, [fetchStatus, signUp.status, signIn.status, router])

  useEffect(() => {
    console.log('SIGN UP STATUS:', signUp.status)
    console.log('REQUIRED FIELDS:', signUp.requiredFields)
    console.log('MISSING FIELDS:', signUp.missingFields)
    console.log('UNVERIFIED FIELDS:', signUp.unverifiedFields)
    console.log('SIGN UP ID:', signUp.id)
  }, [signUp])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-background p-3 sm:p-6">
      <div className="my-auto flex w-full max-w-xl flex-col items-center rounded-2xl bg-foreground px-4 py-8 text-background sm:px-8 md:px-12">
        <h1 className="text-center text-xl font-bold sm:text-2xl">
          Complete your account
        </h1>
        <p className="mt-2 max-w-md text-center text-sm leading-relaxed text-background/70 sm:text-base">
          Complete the remaining details to finish creating your account.
        </p>
        <form action={handleSubmit} className="mt-6 flex w-full max-w-md flex-col gap-4">
          {signUp.missingFields.includes('first_name') && (
            <div>
              <label htmlFor="firstName" className="text-sm font-medium">
                First name
              </label>
              <input
                id="firstName"
                name="firstName"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-background/30 bg-transparent px-3 py-2.5 text-background outline-none transition focus:border-primary"
              />
              {errors.fields.firstName && (
                <p className="text-sm text-red-500">
                  {errors.fields.firstName.message}
                </p>
              )}
            </div>
          )}

          {signUp.missingFields.includes('last_name') && (
            <div>
              <label htmlFor="lastName" className="text-sm font-medium">
                Last name
              </label>
              <input
                id="lastName"
                name="lastName"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-background/30 bg-transparent px-3 py-2.5 text-background outline-none transition focus:border-primary"
              />
              {errors.fields.lastName && (
                <p className="text-sm text-red-500">
                  {errors.fields.lastName.message}
                </p>
              )}
            </div>
          )}

          {signUp.missingFields.includes('username') && (
            <div>
              <label htmlFor="username" className="text-sm font-medium">
                Username
              </label>
              <input
                id="username"
                name="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-background/30 bg-transparent px-3 py-2.5 text-background outline-none transition focus:border-primary"
              />
              {errors.fields.username && (
                <p className="text-sm text-red-500">
                  {errors.fields.username.message}
                </p>
              )}
            </div>
          )}

          {signUp.missingFields.includes('password') && (
            <div>
              <label htmlFor="password" className="text-sm font-medium">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-background/30 bg-transparent px-3 py-2.5 text-background outline-none transition focus:border-primary"
              />
              {errors.fields.password && (
                <p className="text-sm text-red-500">
                  {errors.fields.password.message}
                </p>
              )}
            </div>
          )}

          {formError && (
            <p className="text-sm text-red-500" role="alert">
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={isLoading || fetchStatus === 'fetching'}
            className="mt-2 w-full rounded-lg bg-background px-4 py-3 font-semibold text-foreground transition hover:bg-primary/80 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading || fetchStatus === 'fetching'
              ? 'Completing signup...'
              : 'Continue'}
          </button>
        </form>
        <div className="mt-3 flex w-full justify-center">
          <div id="clerk-captcha" />
        </div>
      </div>
    </div>
  )
}