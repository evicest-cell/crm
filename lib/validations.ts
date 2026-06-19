import { z } from 'zod'

export const clienteSchema = z.object({
  nome: z.string().min(1, 'Nome é obrigatório'),
  email: z.string().email('Email inválido').optional().or(z.literal('')),
  telefone: z.string().optional(),
  empresa: z.string().optional(),
  notas: z.string().optional(),
})

export const negocioSchema = z.object({
  titulo: z.string().min(1, 'Título é obrigatório'),
  valor: z.number().min(0, 'Valor deve ser positivo').nullable().optional(),
  cliente_id: z.string().nullable().optional(),
  etapa_id: z.string().min(1, 'Etapa é obrigatória'),
  notas: z.string().optional(),
})

export const etapaSchema = z.object({
  nome: z.string().min(1, 'Nome é obrigatório'),
  cor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Cor inválida — use formato #rrggbb'),
  ordem: z.number().int().min(0).optional(),
})

export type ClienteFormData = z.infer<typeof clienteSchema>
export type NegocioFormData = z.infer<typeof negocioSchema>
export type EtapaFormData = z.infer<typeof etapaSchema>
