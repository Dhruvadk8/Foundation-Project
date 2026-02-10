"use client"

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { collection, query, orderBy, doc, getDoc } from 'firebase/firestore'
import { useFirestore, useCollection, useMemoFirebase, useUser, useAuth } from '@/firebase'
import { Order, Table as RestaurantTable } from '@/lib/types'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { LayoutDashboard, ShoppingBag, Utensils, Settings, Search, Filter, TrendingUp, Users, DollarSign, Loader2, QrCode, Download, Printer } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { format } from 'date-fns'
import { MOCK_TABLES } from '@/lib/mock-data'
import { QRCodeSVG } from 'qrcode.react'
import { signOut } from 'firebase/auth'

export default function AdminDashboard() {
  const db = useFirestore()
  const auth = useAuth()
  const router = useRouter()
  const { user, isUserLoading } = useUser()
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null)

  useEffect(() => {
    const checkAdmin = async () => {
      if (!isUserLoading) {
        if (!user) {
          router.push('/login')
          return
        }
        
        try {
          const adminDoc = await getDoc(doc(db, 'roles_admin', user.uid))
          if (adminDoc.exists()) {
            setIsAdmin(true)
          } else {
            setIsAdmin(false)
            await signOut(auth)
            router.push('/login')
          }
        } catch (error) {
          console.error("Admin check failed", error)
          setIsAdmin(false)
        }
      }
    }
    checkAdmin()
  }, [user, isUserLoading, router, db, auth])

  const ordersQuery = useMemoFirebase(() => {
    if (!db || !user || isAdmin === false) return null
    return query(collection(db, 'orders'), orderBy('timestamp', 'desc'))
  }, [db, user, isAdmin])
  
  const { data: ordersData, isLoading: ordersLoading } = useCollection<Order>(ordersQuery)
  const orders = ordersData || []

  if (isUserLoading || isAdmin === null) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!user || !isAdmin) return null

  const totalRevenue = orders.reduce((sum, order) => sum + (order.totalPrice || 0), 0)
  const pendingOrders = orders.filter(o => o.status === 'Pending').length
  const completedToday = orders.filter(o => o.status === 'Served').length

  const getBaseUrl = () => {
    if (typeof window !== 'undefined') {
      return `${window.location.protocol}//${window.location.host}`
    }
    return ''
  }

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r flex flex-col hidden lg:flex">
        <div className="p-6 border-b">
          <h2 className="text-2xl font-headline text-primary">QR Bistro Admin</h2>
        </div>
        <nav className="flex-1 p-4 space-y-2">
          <Button variant="ghost" className="w-full justify-start text-primary bg-primary/5">
            <LayoutDashboard className="w-4 h-4 mr-2" /> Dashboard
          </Button>
          <Button variant="ghost" className="w-full justify-start">
            <ShoppingBag className="w-4 h-4 mr-2" /> Orders
          </Button>
          <Button variant="ghost" className="w-full justify-start">
            <Utensils className="w-4 h-4 mr-2" /> Menu Items
          </Button>
          <Button variant="ghost" className="w-full justify-start">
            <Users className="w-4 h-4 mr-2" /> Tables
          </Button>
          <div className="pt-4 mt-4 border-t">
            <Button variant="ghost" className="w-full justify-start" onClick={() => signOut(auth)}>
              <Settings className="w-4 h-4 mr-2" /> Log Out
            </Button>
          </div>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto flex flex-col">
        <header className="h-16 bg-white border-b px-8 flex items-center justify-between sticky top-0 z-10">
          <h1 className="text-xl font-headline">Overview</h1>
          <div className="flex items-center space-x-4">
            <Badge className="bg-green-100 text-green-700 border-green-200">Owner Active</Badge>
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white text-xs font-bold">
              {user.email?.substring(0, 2).toUpperCase()}
            </div>
          </div>
        </header>

        <div className="p-8 space-y-8">
          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="border-none shadow-md">
              <CardContent className="p-6 flex items-center space-x-4">
                <div className="p-3 bg-primary/10 rounded-xl">
                  <DollarSign className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Revenue</p>
                  <p className="text-2xl font-bold">${totalRevenue.toFixed(2)}</p>
                </div>
              </CardContent>
            </Card>
            <Card className="border-none shadow-md">
              <CardContent className="p-6 flex items-center space-x-4">
                <div className="p-3 bg-orange-100 rounded-xl">
                  <ShoppingBag className="w-6 h-6 text-orange-600" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">New Orders</p>
                  <p className="text-2xl font-bold">{pendingOrders}</p>
                </div>
              </CardContent>
            </Card>
            <Card className="border-none shadow-md">
              <CardContent className="p-6 flex items-center space-x-4">
                <div className="p-3 bg-green-100 rounded-xl">
                  <TrendingUp className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Completed</p>
                  <p className="text-2xl font-bold">{completedToday}</p>
                </div>
              </CardContent>
            </Card>
            <Card className="border-none shadow-md">
              <CardContent className="p-6 flex items-center space-x-4">
                <div className="p-3 bg-blue-100 rounded-xl">
                  <Users className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Tables</p>
                  <p className="text-2xl font-bold">{MOCK_TABLES.length}</p>
                </div>
              </CardContent>
            </Card>
          </div>

          <Tabs defaultValue="orders" className="space-y-6">
            <div className="flex items-center justify-between">
              <TabsList className="bg-white p-1 border">
                <TabsTrigger value="orders">All Orders</TabsTrigger>
                <TabsTrigger value="qr">QR Generation</TabsTrigger>
                <TabsTrigger value="menu">Menu Management</TabsTrigger>
              </TabsList>
              <div className="flex items-center space-x-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input placeholder="Search ID..." className="pl-10 h-9 w-64 bg-white" />
                </div>
                <Button variant="outline" size="sm">
                  <Filter className="w-4 h-4 mr-2" /> Filter
                </Button>
              </div>
            </div>

            <TabsContent value="orders">
              <Card className="border-none shadow-md bg-white">
                {ordersLoading ? (
                  <div className="p-12 flex justify-center">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead>Order ID</TableHead>
                        <TableHead>Table</TableHead>
                        <TableHead>Items</TableHead>
                        <TableHead>Total</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Time</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {orders.map((order) => (
                        <TableRow key={order.id}>
                          <TableCell className="font-mono text-xs text-muted-foreground">#{order.id.substring(0, 8)}</TableCell>
                          <TableCell className="font-bold">Table {order.tableId}</TableCell>
                          <TableCell>
                            <span className="text-sm">
                              {order.items.map(i => `${i.quantity}x ${i.name}`).join(', ')}
                            </span>
                          </TableCell>
                          <TableCell className="font-bold text-primary">${order.totalPrice.toFixed(2)}</TableCell>
                          <TableCell>
                            <Badge className={`
                              ${order.status === 'Pending' ? 'bg-orange-100 text-orange-700 border-orange-200' : ''}
                              ${order.status === 'Preparing' ? 'bg-red-100 text-red-700 border-red-200' : ''}
                              ${order.status === 'Ready' ? 'bg-green-100 text-green-700 border-green-200' : ''}
                              ${order.status === 'Served' ? 'bg-slate-100 text-slate-700 border-slate-200' : ''}
                            `}>
                              {order.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {order.timestamp?.toDate ? format(order.timestamp.toDate(), 'HH:mm') : 'Now'}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button variant="ghost" size="sm" className="text-primary font-bold">View</Button>
                          </TableCell>
                        </TableRow>
                      ))}
                      {orders.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={7} className="text-center py-10 text-muted-foreground">
                            No orders recorded yet.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                )}
              </Card>
            </TabsContent>

            <TabsContent value="qr">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {MOCK_TABLES.map((table) => (
                  <Card key={table.id} className="border-none shadow-md bg-white text-center">
                    <CardHeader>
                      <CardTitle className="font-headline">{table.name}</CardTitle>
                      <CardDescription>Unique ordering link for this table</CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col items-center space-y-4">
                      <div className="bg-white p-4 rounded-xl border-2 border-primary/10">
                        <QRCodeSVG 
                          value={`${getBaseUrl()}/table/${table.id}`} 
                          size={180}
                          level="H"
                          includeMargin={true}
                        />
                      </div>
                      <p className="text-xs font-mono text-muted-foreground break-all px-4">
                        {getBaseUrl()}/table/{table.id}
                      </p>
                    </CardContent>
                    <CardFooter className="flex justify-center gap-2 border-t pt-4">
                      <Button variant="outline" size="sm" className="gap-2">
                        <Download className="w-4 h-4" /> Download
                      </Button>
                      <Button variant="outline" size="sm" className="gap-2">
                        <Printer className="w-4 h-4" /> Print
                      </Button>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="menu">
              <Card className="p-12 text-center border-dashed border-2 bg-white">
                <Utensils className="w-16 h-16 mx-auto text-muted-foreground opacity-20 mb-4" />
                <h3 className="text-lg font-headline">Menu Management Module</h3>
                <p className="text-muted-foreground mb-6">Manage categories and food items across all branches.</p>
                <Button className="bg-primary hover:bg-primary/90">Add New Item</Button>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  )
}
