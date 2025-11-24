'use client'

import { ReactNode } from 'react'

export default function ResetPasswordLayout({
  children,
}: {
  children: ReactNode
}) {
  // Layout sin AuthStoreProvider para evitar redirecciones automáticas
  return <>{children}</>
}
