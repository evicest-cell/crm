export type Cliente = {
  id: string
  user_id: string
  nome: string
  email: string | null
  telefone: string | null
  empresa: string | null
  notas: string | null
  criado_em: string
}

export type EtapaPipeline = {
  id: string
  user_id: string
  nome: string
  ordem: number
  cor: string
}

export type Negocio = {
  id: string
  user_id: string
  titulo: string
  valor: number | null
  cliente_id: string | null
  etapa_id: string | null
  notas: string | null
  criado_em: string
}

export type NegocioComCliente = Negocio & {
  clientes: { nome: string } | null
}
