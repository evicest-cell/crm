import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Users, TrendingUp, DollarSign } from 'lucide-react'
import type { NegocioComCliente } from '@/lib/types'

export default async function DashboardPage() {
  const supabase = await createClient()

  const [
    { count: totalClientes },
    { count: totalNegocios },
    { data: valores },
    { data: recentes },
  ] = await Promise.all([
    supabase.from('clientes').select('*', { count: 'exact', head: true }),
    supabase.from('negocios').select('*', { count: 'exact', head: true }),
    supabase.from('negocios').select('valor').range(0, 9999),
    supabase
      .from('negocios')
      .select('*, clientes(nome)')
      .order('criado_em', { ascending: false })
      .limit(5),
  ])

  const valorTotal = valores?.reduce((sum, n) => sum + (Number(n.valor) || 0), 0) ?? 0
  const negociosRecentes = (recentes as NegocioComCliente[] | null) ?? []

  const brl = (value: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Total de Clientes</CardTitle>
            <Users className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{totalClientes ?? 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Negócios no Pipeline</CardTitle>
            <TrendingUp className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{totalNegocios ?? 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Valor Total no Pipeline</CardTitle>
            <DollarSign className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{brl(valorTotal)}</div>
          </CardContent>
        </Card>
      </div>

      <div>
        <h2 className="text-lg font-semibold text-gray-700 mb-4">Negócios Recentes</h2>
        <div className="space-y-2">
          {negociosRecentes.map((negocio) => (
            <div
              key={negocio.id}
              className="flex items-center justify-between p-4 bg-white rounded-lg border"
            >
              <div>
                <p className="font-medium text-gray-900">{negocio.titulo}</p>
                <p className="text-sm text-gray-500">{negocio.clientes?.nome ?? '—'}</p>
              </div>
              {negocio.valor != null && (
                <span className="text-sm font-semibold text-green-600">{brl(negocio.valor)}</span>
              )}
            </div>
          ))}
          {negociosRecentes.length === 0 && (
            <p className="text-gray-400 text-sm">Nenhum negócio cadastrado ainda.</p>
          )}
        </div>
      </div>
    </div>
  )
}
