'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { KanbanColumn } from './kanban-column'
import { DealCard } from './deal-card'
import type { EtapaPipeline, NegocioComCliente, Cliente } from '@/lib/types'

interface KanbanBoardProps {
  initialEtapas: EtapaPipeline[]
  initialNegocios: NegocioComCliente[]
  clientes: Pick<Cliente, 'id' | 'nome'>[]
}

export function KanbanBoard({ initialEtapas, initialNegocios, clientes }: KanbanBoardProps) {
  const [negocios, setNegocios] = useState<NegocioComCliente[]>(initialNegocios)
  const [etapas] = useState<EtapaPipeline[]>(initialEtapas)
  const [activeId, setActiveId] = useState<string | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  )

  function handleDragStart(event: DragStartEvent) {
    setActiveId(event.active.id as string)
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    setActiveId(null)
    if (!over) return

    const negocioId = active.id as string

    // Resolve target etapa: dropping on column background gives etapa.id,
    // dropping on a card gives the card's id — fall back to containerId
    const isEtapaId = etapas.some((e) => e.id === (over.id as string))
    const targetEtapaId = isEtapaId
      ? (over.id as string)
      : (over.data.current?.sortable?.containerId as string | undefined)

    if (!targetEtapaId) return

    const negocio = negocios.find((n) => n.id === negocioId)
    if (!negocio || negocio.etapa_id === targetEtapaId) return

    const prevEtapaId = negocio.etapa_id
    setNegocios((prev) =>
      prev.map((n) => (n.id === negocioId ? { ...n, etapa_id: targetEtapaId } : n))
    )

    const supabase = createClient()
    const { error } = await supabase
      .from('negocios')
      .update({ etapa_id: targetEtapaId })
      .eq('id', negocioId)

    if (error) {
      toast.error('Erro ao mover negócio.')
      setNegocios((prev) =>
        prev.map((n) =>
          n.id === negocioId && n.etapa_id === targetEtapaId
            ? { ...n, etapa_id: prevEtapaId }
            : n
        )
      )
    } else {
      toast.success('Negócio movido.')
    }
  }

  function handleNegocioAdded(negocio: NegocioComCliente) {
    setNegocios((prev) => [negocio, ...prev])
  }

  const activeNegocio = activeId ? negocios.find((n) => n.id === activeId) : null

  if (etapas.length === 0) {
    return (
      <div className="text-center py-16 text-gray-400">
        <p>Nenhuma etapa configurada.</p>
        <p className="text-sm mt-1">
          Vá em{' '}
          <Link href="/configuracoes" className="text-blue-500 hover:underline">
            Configurações
          </Link>{' '}
          para criar suas etapas.
        </p>
      </div>
    )
  }

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 overflow-x-auto pb-4 items-start">
        {etapas.map((etapa) => (
          <KanbanColumn
            key={etapa.id}
            etapa={etapa}
            negocios={negocios.filter((n) => n.etapa_id === etapa.id)}
            clientes={clientes}
            onNegocioAdded={handleNegocioAdded}
          />
        ))}
      </div>
      <DragOverlay>
        {activeNegocio ? <DealCard negocio={activeNegocio} isDragging /> : null}
      </DragOverlay>
    </DndContext>
  )
}
