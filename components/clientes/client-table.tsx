'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Plus, Pencil, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ClientDrawer } from './client-drawer'
import type { Cliente } from '@/lib/types'

interface ClientTableProps {
  initialClientes: Cliente[]
}

export function ClientTable({ initialClientes }: ClientTableProps) {
  const [clientes, setClientes] = useState<Cliente[]>(initialClientes)
  const [search, setSearch] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingCliente, setEditingCliente] = useState<Cliente | null>(null)

  const filtered = useMemo(
    () =>
      clientes.filter((c) =>
        [c.nome, c.empresa, c.email].some((field) =>
          field?.toLowerCase().includes(search.toLowerCase())
        )
      ),
    [clientes, search]
  )

  function handleSaved(saved: Cliente) {
    setClientes((prev) => {
      const exists = prev.find((c) => c.id === saved.id)
      if (exists) return prev.map((c) => (c.id === saved.id ? saved : c))
      return [saved, ...prev]
    })
  }

  function openNewDrawer() {
    setEditingCliente(null)
    setDrawerOpen(true)
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Buscar por nome, empresa ou email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button onClick={openNewDrawer}>
          <Plus className="h-4 w-4 mr-2" />
          Novo Cliente
        </Button>
      </div>

      <div className="bg-white rounded-lg border overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="text-left px-4 py-3 font-medium text-gray-600">Nome</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Empresa</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Email</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Telefone</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {filtered.map((cliente) => (
              <tr key={cliente.id} className="border-b last:border-0 hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3">
                  <Link
                    href={`/clientes/${cliente.id}`}
                    className="font-medium text-blue-600 hover:underline"
                  >
                    {cliente.nome}
                  </Link>
                </td>
                <td className="px-4 py-3 text-gray-600">{cliente.empresa ?? '—'}</td>
                <td className="px-4 py-3 text-gray-600">{cliente.email ?? '—'}</td>
                <td className="px-4 py-3 text-gray-600">{cliente.telefone ?? '—'}</td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => { setEditingCliente(cliente); setDrawerOpen(true) }}
                    className="text-gray-400 hover:text-gray-700 transition-colors"
                    title="Editar cliente"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-gray-400">
                  {search ? 'Nenhum cliente encontrado para essa busca.' : 'Nenhum cliente cadastrado ainda.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <ClientDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        cliente={editingCliente}
        onSaved={handleSaved}
      />
    </div>
  )
}
