import { createClient } from '@/lib/supabase/server'
import { StagesManager } from '@/components/configuracoes/stages-manager'
import type { EtapaPipeline } from '@/lib/types'

export default async function ConfiguracoesPage() {
  const supabase = await createClient()
  const { data: etapas } = await supabase
    .from('etapas_pipeline')
    .select('*')
    .order('ordem')

  return (
    <div className="space-y-6 max-w-lg">
      <h1 className="text-2xl font-bold text-gray-900">Configurações</h1>
      <div>
        <h2 className="text-lg font-semibold text-gray-700 mb-1">Etapas do Pipeline</h2>
        <p className="text-sm text-gray-500 mb-4">
          Arraste para reordenar. Clique no nome para renomear. Escolha uma cor com o seletor.
        </p>
        <StagesManager initialEtapas={(etapas as EtapaPipeline[]) ?? []} />
      </div>
    </div>
  )
}
