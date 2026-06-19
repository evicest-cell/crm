'use client'

import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { negocioSchema, type NegocioFormData } from '@/lib/validations'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from '@/components/ui/form'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import type { NegocioComCliente, Cliente } from '@/lib/types'

interface DealDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultEtapaId: string
  clientes: Pick<Cliente, 'id' | 'nome'>[]
  onSaved: (negocio: NegocioComCliente) => void
}

export function DealDialog({
  open,
  onOpenChange,
  defaultEtapaId,
  clientes,
  onSaved,
}: DealDialogProps) {
  const form = useForm<NegocioFormData>({
    resolver: zodResolver(negocioSchema),
    defaultValues: {
      titulo: '',
      valor: null,
      cliente_id: null,
      etapa_id: defaultEtapaId,
      notas: '',
    },
  })

  useEffect(() => {
    if (open) form.reset({ titulo: '', valor: null, cliente_id: null, etapa_id: defaultEtapaId, notas: '' })
  }, [open, defaultEtapaId, form])

  async function onSubmit(data: NegocioFormData) {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data: negocio, error } = await supabase
      .from('negocios')
      .insert({
        titulo: data.titulo,
        valor: data.valor ?? null,
        cliente_id: data.cliente_id || null,
        etapa_id: data.etapa_id,
        notas: data.notas || null,
        user_id: user.id,
      })
      .select('*, clientes(nome)')
      .single()

    if (error) { toast.error('Erro ao criar negócio.'); return }

    toast.success('Negócio criado.')
    onSaved(negocio as NegocioComCliente)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo Negócio</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField control={form.control} name="titulo" render={({ field }) => (
              <FormItem>
                <FormLabel>Título *</FormLabel>
                <FormControl><Input placeholder="Ex: Proposta ACME" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="valor" render={({ field }) => (
              <FormItem>
                <FormLabel>Valor (R$)</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0,00"
                    value={field.value ?? ''}
                    onChange={(e) =>
                      field.onChange(e.target.value !== '' ? Number(e.target.value) : null)
                    }
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="cliente_id" render={({ field }) => (
              <FormItem>
                <FormLabel>Cliente</FormLabel>
                <Select
                  onValueChange={(v) => field.onChange(v === '__none__' ? null : v)}
                  value={field.value ?? '__none__'}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione um cliente (opcional)" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="__none__">Nenhum</SelectItem>
                    {clientes.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="notas" render={({ field }) => (
              <FormItem>
                <FormLabel>Notas</FormLabel>
                <FormControl><Textarea rows={3} placeholder="Observações..." {...field} value={field.value ?? ''} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <div className="flex gap-2 pt-2">
              <Button type="submit" disabled={form.formState.isSubmitting} className="flex-1">
                {form.formState.isSubmitting ? 'Salvando...' : 'Criar Negócio'}
              </Button>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
