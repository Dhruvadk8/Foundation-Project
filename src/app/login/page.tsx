"use client"

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { doc, getDoc } from 'firebase/firestore'
import { useAuth, useUser, useFirestore, initiateEmailSignIn } from '@/firebase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { ShieldCheck, Loader2 } from 'lucide-react'
import { toast } from '@/hooks/use-toast'
import { signOut } from 'firebase/auth'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const { user, isUserLoading } = useUser()
  const auth = useAuth()
  const db = useFirestore()
  const router = useRouter()

  useEffect(() => {
    const checkAdmin = async () => {
      // If we have a user who is not anonymous and we are in a loading state (from a login attempt)
      if (user && !isUserLoading && !user.isAnonymous) {
        setIsLoading(true)
        try {
          const adminDoc = await getDoc(doc(db, 'roles_admin', user.uid))
          if (adminDoc.exists()) {
            router.push('/admin')
          } else {
            await signOut(auth)
            toast({
              variant: "destructive",
              title: "Access Denied",
              description: "This portal is for authorized administrators only.",
            })
          }
        } catch (error) {
          console.error("Admin check error", error)
        } finally {
          setIsLoading(false)
        }
      }
    }
    checkAdmin()
  }, [user, isUserLoading, router, db, auth])

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please fill in all fields.",
      })
      return
    }

    setIsLoading(true)
    
    initiateEmailSignIn(auth, email, password)
      .catch((error: any) => {
        setIsLoading(false)
        let message = "Invalid email or password."
        
        if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
          message = "Invalid email or password."
        } else if (error.code === 'auth/too-many-requests') {
          message = "Too many failed attempts. Please try again later."
        }

        toast({
          variant: "destructive",
          title: "Login Failed",
          description: message,
        })
      })
  }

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
          <CardTitle className="text-2xl font-headline text-primary">Admin Access Only</CardTitle>
          <CardDescription>Enter your owner credentials to manage QR Bistro</CardDescription>
        </CardHeader>
        <form onSubmit={handleLogin}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Admin Email</Label>
              <Input 
                id="email" 
                type="email" 
                placeholder="owner@qrbistro.com" 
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
          </CardContent>
          <CardFooter className="flex flex-col space-y-4">
            <Button type="submit" className="w-full h-11 bg-primary hover:bg-primary/90" disabled={isLoading}>
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Secure Login"}
            </Button>
            <div className="text-sm text-center text-muted-foreground">
              New owner?{' '}
              <Link href="/signup" className="text-primary hover:underline font-bold">
                Create Admin Account
              </Link>
            </div>
            <div className="text-xs text-center text-muted-foreground">
              Unauthorized access is strictly prohibited and monitored.
            </div>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
