import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { EditClienteButton } from '@/components/clientes/edit-cliente-button'
import type { Cliente, Negocio } from '@/lib/types'

interface Props {
  params: { id: string }
}

export default async function ClienteProfilePage({ params }: Props) {
  const supabase = await createClient()

  const [{ data: cliente }, { data: negocios }] = await Promise.all([
    supabase.from('clientes').select('*').eq('id', params.id).single(),
    supabase
      .from('negocios')
      .select('*')
      .eq('cliente_id', params.id)
      .order('criado_em', { ascending: false }),
  ])

  if (!cliente) notFound()

  const c = cliente as Cliente
  const brl = (v: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v)

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <Link
          href="/clientes"
          className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para Clientes
        </Link>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{c.nome}</h1>
            {c.empresa && <p className="text-gray-500">{c.empresa}</p>}
          </div>
          <EditClienteButton cliente={c} />
        </div>
      </div>

      <div className="bg-white rounded-lg border p-6 space-y-4">
        <h2 className="font-semibold text-gray-700">Informações</h2>
        <dl className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-gray-500">Email</dt>
            <dd className="mt-1 font-medium">{c.email ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Telefone</dt>
            <dd className="mt-1 font-medium">{c.telefone ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Empresa</dt>
            <dd className="mt-1 font-medium">{c.empresa ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Cadastrado em</dt>
            <dd className="mt-1 font-medium">
              {new Date(c.criado_em).toLocaleDateString('pt-BR')}
            </dd>
          </div>
        </dl>
        {c.notas && (
          <dl>
            <div>
              <dt className="text-gray-500 text-sm">Notas</dt>
              <dd className="mt-1 text-sm whitespace-pre-wrap text-gray-800">{c.notas}</dd>
            </div>
          </dl>
        )}
      </div>

      <div>
        <h2 className="font-semibold text-gray-700 mb-4">Negócios</h2>
        <div className="space-y-2">
          {(negocios as Negocio[])?.map((negocio) => (
            <div
              key={negocio.id}
              className="flex items-center justify-between p-4 bg-white rounded-lg border"
            >
              <p className="font-medium text-gray-900">{negocio.titulo}</p>
              {negocio.valor != null && (
                <span className="text-sm font-semibold text-green-600">{brl(negocio.valor)}</span>
              )}
            </div>
          ))}
          {(!negocios || negocios.length === 0) && (
            <p className="text-gray-400 text-sm">Nenhum negócio vinculado a este cliente.</p>
          )}
        </div>
      </div>
    </div>
  )
}
