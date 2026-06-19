'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Pencil } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ClientDrawer } from './client-drawer'
import type { Cliente } from '@/lib/types'

export function EditClienteButton({ cliente }: { cliente: Cliente }) {
  const [open, setOpen] = useState(false)
  const router = useRouter()

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Pencil className="h-4 w-4 mr-1" />
        Editar
      </Button>
      <ClientDrawer
        open={open}
        onOpenChange={setOpen}
        cliente={cliente}
        onSaved={() => router.refresh()}
      />
    </>
  )
}
