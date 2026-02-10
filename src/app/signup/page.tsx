"use client"

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { doc, setDoc } from 'firebase/firestore'
import { useAuth, useUser, useFirestore, initiateEmailSignUp } from '@/firebase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { ShieldCheck, Loader2 } from 'lucide-react'
import { toast } from '@/hooks/use-toast'

export default function SignupPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const { user, isUserLoading } = useUser()
  const auth = useAuth()
  const db = useFirestore()
  const router = useRouter()

  useEffect(() => {
    if (user && !isUserLoading && !user.isAnonymous && !isLoading) {
      router.push('/admin')
    }
  }, [user, isUserLoading, router, isLoading])

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password || !confirmPassword) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please fill in all fields.",
      })
      return
    }

    if (password !== confirmPassword) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Passwords do not match.",
      })
      return
    }

    setIsLoading(true)
    
    // We call the non-blocking function and handle the error via .catch
    initiateEmailSignUp(auth, email, password)
      .catch((error: any) => {
        setIsLoading(false)
        let message = "An error occurred during sign up."
        
        if (error.code === 'auth/email-already-in-use') {
          message = "This email is already registered. Please sign in instead."
        } else if (error.code === 'auth/weak-password') {
          message = "Password is too weak. Please use at least 6 characters."
        } else if (error.code === 'auth/invalid-email') {
          message = "Please enter a valid email address."
        }

        toast({
          variant: "destructive",
          title: "Signup Failed",
          description: message,
        })
      })
  }

  // Effect to handle the admin record creation after successful signup
  useEffect(() => {
    if (user && !user.isAnonymous && isLoading) {
      const createAdminRecord = async () => {
        try {
          // Create the admin role record
          await setDoc(doc(db, 'roles_admin', user.uid), {
            email: user.email,
            createdAt: new Date(),
            role: 'owner'
          })
          
          // Create the user profile
          await setDoc(doc(db, 'users', user.uid), {
            id: user.uid,
            email: user.email,
            displayName: email.split('@')[0],
            role: 'admin'
          })

          toast({
            title: "Admin Registered",
            description: "Your account has been created with administrative privileges.",
          })
          router.push('/admin')
        } catch (e) {
          console.error("Failed to create admin record", e)
          toast({
            variant: "destructive",
            title: "Database Error",
            description: "Could not create admin profile. Please contact support.",
          })
        } finally {
          setIsLoading(false)
        }
      }
      createAdminRecord()
    }
  }, [user, isLoading, db, router, email])

  if (isUserLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-background p-4">
      <Card className="w-full max-w-md border-none shadow-xl bg-white/80 backdrop-blur">
        <CardHeader className="text-center space-y-1">
          <div className="flex justify-center mb-4">
            <div className="p-3 bg-primary/10 rounded-full">
              <ShieldCheck className="w-8 h-8 text-primary" />
            </div>
          </div>
          <CardTitle className="text-2xl font-headline text-primary">Admin Registration</CardTitle>
          <CardDescription>Create your restaurant owner account</CardDescription>
        </CardHeader>
        <form onSubmit={handleSignup}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input 
                id="email" 
                type="email" 
                placeholder="chef@qrbistro.com" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input 
                id="password" 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirm Password</Label>
              <Input 
                id="confirm-password" 
                type="password" 
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={isLoading}
                required
              />
            </div>
          </CardContent>
          <CardFooter className="flex flex-col space-y-4">
            <Button type="submit" className="w-full h-11 bg-primary hover:bg-primary/90" disabled={isLoading}>
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Sign Up as Owner"}
            </Button>
            <div className="text-sm text-center text-muted-foreground">
              Already have an account?{' '}
              <Link href="/login" className="text-primary hover:underline font-bold">
                Sign In
              </Link>
            </div>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
