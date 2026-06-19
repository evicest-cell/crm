'use client'

import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { clienteSchema, type ClienteFormData } from '@/lib/validations'
import {
  Sheet, SheetContent, SheetHeader, SheetTitle,
} from '@/components/ui/sheet'
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import type { Cliente } from '@/lib/types'

interface ClientDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  cliente: Cliente | null
  onSaved: (cliente: Cliente) => void
}

export function ClientDrawer({ open, onOpenChange, cliente, onSaved }: ClientDrawerProps) {
  const form = useForm<ClienteFormData>({
    resolver: zodResolver(clienteSchema),
    defaultValues: { nome: '', email: '', telefone: '', empresa: '', notas: '' },
  })

  useEffect(() => {
    if (open) {
      form.reset(
        cliente
          ? {
              nome: cliente.nome,
              email: cliente.email ?? '',
              telefone: cliente.telefone ?? '',
              empresa: cliente.empresa ?? '',
              notas: cliente.notas ?? '',
            }
          : { nome: '', email: '', telefone: '', empresa: '', notas: '' }
      )
    }
  }, [open, cliente, form])

  async function onSubmit(data: ClienteFormData) {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      toast.error('Sessão expirada. Faça login novamente.')
      return
    }

    const payload = {
      nome: data.nome,
      email: data.email || null,
      telefone: data.telefone || null,
      empresa: data.empresa || null,
      notas: data.notas || null,
      user_id: user.id,
    }

    const result = cliente
      ? await supabase.from('clientes').update(payload).eq('id', cliente.id).select().single()
      : await supabase.from('clientes').insert(payload).select().single()

    if (result.error || !result.data) {
      toast.error('Erro ao salvar cliente.')
      return
    }

    toast.success(cliente ? 'Cliente atualizado.' : 'Cliente criado.')
    onSaved(result.data as Cliente)
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{cliente ? 'Editar Cliente' : 'Novo Cliente'}</SheetTitle>
        </SheetHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-6 px-4">
            <FormField control={form.control} name="nome" render={({ field }) => (
              <FormItem>
                <FormLabel>Nome *</FormLabel>
                <FormControl><Input placeholder="Nome completo" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="empresa" render={({ field }) => (
              <FormItem>
                <FormLabel>Empresa</FormLabel>
                <FormControl><Input placeholder="Nome da empresa" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="email" render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl><Input type="email" placeholder="email@exemplo.com" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="telefone" render={({ field }) => (
              <FormItem>
                <FormLabel>Telefone</FormLabel>
                <FormControl><Input placeholder="(11) 99999-9999" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="notas" render={({ field }) => (
              <FormItem>
                <FormLabel>Notas</FormLabel>
                <FormControl><Textarea rows={4} placeholder="Observações sobre o cliente..." {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <div className="flex gap-2 pt-2">
              <Button type="submit" disabled={form.formState.isSubmitting} className="flex-1">
                {form.formState.isSubmitting ? 'Salvando...' : 'Salvar'}
              </Button>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
            </div>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  )
}
