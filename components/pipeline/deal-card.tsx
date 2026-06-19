'use client'

import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { NegocioComCliente } from '@/lib/types'

interface DealCardProps {
  negocio: NegocioComCliente
  isDragging?: boolean
}

export function DealCard({ negocio, isDragging }: DealCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: negocio.id,
  })
  const style = { transform: CSS.Transform.toString(transform), transition }
  const brl = (v: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v)

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`bg-white rounded-md border p-3 cursor-grab active:cursor-grabbing select-none ${
        isDragging ? 'opacity-40 shadow-xl ring-2 ring-blue-400' : 'hover:shadow-sm'
      }`}
    >
      <p className="font-medium text-sm text-gray-800 leading-tight">{negocio.titulo}</p>
      {negocio.clientes?.nome && (
        <p className="text-xs text-gray-500 mt-1">{negocio.clientes.nome}</p>
      )}
      {negocio.valor != null && (
        <p className="text-xs font-semibold text-green-600 mt-2">{brl(negocio.valor)}</p>
      )}
    </div>
  )
}
