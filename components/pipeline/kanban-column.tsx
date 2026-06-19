'use client'

import { useState } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DealCard } from './deal-card'
import { DealDialog } from './deal-dialog'
import type { EtapaPipeline, NegocioComCliente, Cliente } from '@/lib/types'

interface KanbanColumnProps {
  etapa: EtapaPipeline
  negocios: NegocioComCliente[]
  clientes: Pick<Cliente, 'id' | 'nome'>[]
  onNegocioAdded: (negocio: NegocioComCliente) => void
}

export function KanbanColumn({ etapa, negocios, clientes, onNegocioAdded }: KanbanColumnProps) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const { setNodeRef, isOver } = useDroppable({ id: etapa.id })

  return (
    <div className="flex-shrink-0 w-72">
      <div className="flex items-center gap-2 mb-3">
        <span
          className="w-3 h-3 rounded-full flex-shrink-0"
          style={{ backgroundColor: etapa.cor }}
        />
        <h3 className="font-semibold text-sm text-gray-700 truncate">{etapa.nome}</h3>
        <span className="ml-auto text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full flex-shrink-0">
          {negocios.length}
        </span>
      </div>

      <div
        ref={setNodeRef}
        className={`min-h-24 space-y-2 rounded-lg p-2 transition-colors ${
          isOver
            ? 'bg-blue-50 border-2 border-blue-300 border-dashed'
            : 'bg-gray-100 border-2 border-transparent'
        }`}
      >
        <SortableContext
          id={etapa.id}
          items={negocios.map((n) => n.id)}
          strategy={verticalListSortingStrategy}
        >
          {negocios.map((negocio) => (
            <DealCard key={negocio.id} negocio={negocio} />
          ))}
        </SortableContext>
      </div>

      <Button
        variant="ghost"
        size="sm"
        className="w-full mt-2 text-gray-500 hover:text-gray-700 justify-start"
        onClick={() => setDialogOpen(true)}
      >
        <Plus className="h-4 w-4 mr-1" />
        Novo Negócio
      </Button>

      <DealDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        defaultEtapaId={etapa.id}
        clientes={clientes}
        onSaved={onNegocioAdded}
      />
    </div>
  )
}
