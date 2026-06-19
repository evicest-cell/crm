import { createClient } from '@/lib/supabase/server'
import { ClientTable } from '@/components/clientes/client-table'
import type { Cliente } from '@/lib/types'

export default async function ClientesPage() {
  const supabase = await createClient()
  const { data: clientes } = await supabase
    .from('clientes')
    .select('*')
    .order('nome')

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Clientes</h1>
      <ClientTable initialClientes={(clientes as Cliente[]) ?? []} />
    </div>
  )
}
