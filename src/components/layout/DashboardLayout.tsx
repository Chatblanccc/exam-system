'use client'

import { ReactNode } from 'react'
import { Sidebar } from './Sidebar'

interface NavItem {
  name: string
  href: string
  icon: React.ReactNode
}

interface DashboardLayoutProps {
  children: ReactNode
  navItems: NavItem[]
  userName: string
  userRole: string
  title?: string
}

export const DashboardLayout = ({
  children,
  navItems,
  userName,
  userRole,
  title,
}: DashboardLayoutProps) => {
  return (
    <div className="min-h-screen bg-slate-100">
      <Sidebar navItems={navItems} userName={userName} userRole={userRole} />
      <main className="ml-64 p-8">
        {title && (
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
          </div>
        )}
        {children}
      </main>
    </div>
  )
}
