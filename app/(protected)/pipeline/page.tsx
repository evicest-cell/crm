import { createClient } from '@/lib/supabase/server'
import { KanbanBoard } from '@/components/pipeline/kanban-board'
import type { EtapaPipeline, NegocioComCliente, Cliente } from '@/lib/types'

export default async function PipelinePage() {
  const supabase = await createClient()

  const [{ data: etapas }, { data: negocios }, { data: clientes }] = await Promise.all([
    supabase.from('etapas_pipeline').select('*').order('ordem'),
    supabase.from('negocios').select('*, clientes(nome)').order('criado_em'),
    supabase.from('clientes').select('id, nome').order('nome'),
  ])

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Pipeline</h1>
      <KanbanBoard
        initialEtapas={(etapas as EtapaPipeline[]) ?? []}
        initialNegocios={(negocios as NegocioComCliente[]) ?? []}
        clientes={(clientes as Pick<Cliente, 'id' | 'nome'>[]) ?? []}
      />
    </div>
  )
}
