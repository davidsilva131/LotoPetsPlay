import { ReactNode } from 'react'

export const metadata = {
  robots: { index: false, follow: false },
}

export default function ResetPasswordLayout({
  children,
}: {
  children: ReactNode
}) {
  // Layout sin AuthStoreProvider para evitar redirecciones automáticas
  return <>{children}</>
}
