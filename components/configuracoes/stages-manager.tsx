'use client'

import { useState } from 'react'
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { GripVertical, Trash2, Plus } from 'lucide-react'
import type { EtapaPipeline } from '@/lib/types'

const DEFAULT_COLOR = '#6366f1'

function SortableStage({
  etapa,
  onDelete,
  onRename,
  onRecolor,
}: {
  etapa: EtapaPipeline
  onDelete: (id: string) => void
  onRename: (id: string, nome: string) => void
  onRecolor: (id: string, cor: string) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: etapa.id,
  })
  const style = { transform: CSS.Transform.toString(transform), transition }
  const [originalNome, setOriginalNome] = useState(etapa.nome)

  async function saveRename() {
    if (!etapa.nome.trim()) {
      toast.error('O nome não pode ser vazio.')
      onRename(etapa.id, originalNome)
      return
    }
    const trimmed = etapa.nome.trim()
    if (trimmed === originalNome) return
    const supabase = createClient()
    const { error } = await supabase
      .from('etapas_pipeline')
      .update({ nome: trimmed })
      .eq('id', etapa.id)
    if (error) {
      toast.error('Erro ao renomear etapa.')
      onRename(etapa.id, originalNome)
    } else {
      toast.success('Etapa renomeada.')
      onRename(etapa.id, trimmed)
      setOriginalNome(trimmed)
    }
  }

  async function saveRecolor(cor: string) {
    const supabase = createClient()
    const { error } = await supabase
      .from('etapas_pipeline')
      .update({ cor })
      .eq('id', etapa.id)
    if (error) {
      toast.error('Erro ao alterar cor.')
      onRecolor(etapa.id, etapa.cor)
    }
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-2 bg-white border rounded-md p-3 shadow-sm"
    >
      <button
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing text-gray-400 hover:text-gray-600"
      >
        <GripVertical className="h-4 w-4" />
      </button>
      <input
        type="color"
        value={etapa.cor}
        onChange={(e) => onRecolor(etapa.id, e.target.value)}
        onBlur={(e) => saveRecolor(e.target.value)}
        title="Alterar cor"
        className="w-5 h-5 rounded-full flex-shrink-0 cursor-pointer border-0 p-0 bg-transparent"
      />
      <Input
        value={etapa.nome}
        onChange={(e) => onRename(etapa.id, e.target.value)}
        onFocus={() => setOriginalNome(etapa.nome)}
        onBlur={saveRename}
        className="flex-1 h-8 border-0 p-0 focus-visible:ring-0 text-sm font-medium"
      />
      <button
        onClick={() => onDelete(etapa.id)}
        className="text-gray-400 hover:text-red-500 transition-colors flex-shrink-0"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  )
}

interface StagesManagerProps {
  initialEtapas: EtapaPipeline[]
}

export function StagesManager({ initialEtapas }: StagesManagerProps) {
  const [etapas, setEtapas] = useState<EtapaPipeline[]>(initialEtapas)
  const [newName, setNewName] = useState('')
  const [newColor, setNewColor] = useState(DEFAULT_COLOR)
  const [adding, setAdding] = useState(false)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  )

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const oldIndex = etapas.findIndex((e) => e.id === active.id)
    const newIndex = etapas.findIndex((e) => e.id === over.id)
    const originalOrder = etapas
    const reordered = arrayMove(etapas, oldIndex, newIndex).map((e, i) => ({
      ...e,
      ordem: i,
    }))
    setEtapas(reordered)

    const supabase = createClient()
    const changed = reordered.filter((_, i) => reordered[i].id !== originalOrder[i].id)
    const results = await Promise.all(
      changed.map((e) =>
        supabase.from('etapas_pipeline').update({ ordem: e.ordem }).eq('id', e.id)
      )
    )

    const hasError = results.some((r) => r.error)
    if (hasError) {
      toast.error('Erro ao reordenar etapas.')
      setEtapas((prev) => {
        const restored = originalOrder.map((orig) => {
          const current = prev.find((e) => e.id === orig.id)
          return current ? { ...current, ordem: orig.ordem } : orig
        })
        const restoredIds = new Set(originalOrder.map((e) => e.id))
        const added = prev.filter((e) => !restoredIds.has(e.id))
        return [...restored, ...added]
      })
    }
  }

  async function handleAdd() {
    if (!newName.trim()) return
    setAdding(true)
    const supabase = createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      setAdding(false)
      return
    }

    const { data, error } = await supabase
      .from('etapas_pipeline')
      .insert({
        nome: newName.trim(),
        cor: newColor,
        ordem: etapas.length,
        user_id: user.id,
      })
      .select()
      .single()

    setAdding(false)
    if (error) {
      toast.error('Erro ao criar etapa.')
      return
    }

    setEtapas((prev) => [...prev, data as EtapaPipeline])
    setNewName('')
    setNewColor(DEFAULT_COLOR)
    toast.success('Etapa criada.')
  }

  async function handleDelete(id: string) {
    const supabase = createClient()
    const { count, error: countError } = await supabase
      .from('negocios')
      .select('*', { count: 'exact', head: true })
      .eq('etapa_id', id)

    if (countError || count === null) {
      toast.error('Não foi possível verificar os negócios vinculados.')
      return
    }

    if (count > 0) {
      toast.error(`Esta etapa tem ${count} negócio(s). Mova-os antes de deletar.`)
      return
    }

    const { error } = await supabase.from('etapas_pipeline').delete().eq('id', id)
    if (error) {
      toast.error('Erro ao remover etapa.')
      return
    }

    setEtapas((prev) => prev.filter((e) => e.id !== id))
    toast.success('Etapa removida.')
  }

  function handleRename(id: string, nome: string) {
    setEtapas((prev) => prev.map((e) => (e.id === id ? { ...e, nome } : e)))
  }

  function handleRecolor(id: string, cor: string) {
    setEtapas((prev) => prev.map((e) => (e.id === id ? { ...e, cor } : e)))
  }

  return (
    <div className="space-y-4">
      {etapas.length === 0 && (
        <p className="text-sm text-gray-400">
          Nenhuma etapa criada ainda. Adicione a primeira abaixo.
        </p>
      )}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={etapas.map((e) => e.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-2">
            {etapas.map((etapa) => (
              <SortableStage
                key={etapa.id}
                etapa={etapa}
                onDelete={handleDelete}
                onRename={handleRename}
                onRecolor={handleRecolor}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      <div className="flex gap-2 pt-2 border-t">
        <Input
          placeholder="Nome da nova etapa"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
          className="flex-1"
        />
        <input
          type="color"
          value={newColor}
          onChange={(e) => setNewColor(e.target.value)}
          title="Escolher cor"
          className="w-10 h-10 rounded border cursor-pointer p-0.5"
        />
        <Button onClick={handleAdd} disabled={adding || !newName.trim()}>
          <Plus className="h-4 w-4 mr-1" />
          Adicionar
        </Button>
      </div>
    </div>
  )
}
