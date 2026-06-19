import { describe, it, expect } from 'vitest'
import { clienteSchema, negocioSchema, etapaSchema } from '@/lib/validations'

describe('clienteSchema', () => {
  it('rejects empty nome', () => {
    const result = clienteSchema.safeParse({ nome: '' })
    expect(result.success).toBe(false)
  })

  it('accepts valid client with all fields', () => {
    const result = clienteSchema.safeParse({
      nome: 'João Silva',
      email: 'joao@email.com',
      telefone: '11999999999',
      empresa: 'ACME',
      notas: 'Cliente VIP',
    })
    expect(result.success).toBe(true)
  })

  it('accepts client with only nome', () => {
    const result = clienteSchema.safeParse({ nome: 'Maria' })
    expect(result.success).toBe(true)
  })

  it('rejects invalid email format', () => {
    const result = clienteSchema.safeParse({ nome: 'João', email: 'not-an-email' })
    expect(result.success).toBe(false)
  })

  it('accepts empty email string (optional)', () => {
    const result = clienteSchema.safeParse({ nome: 'João', email: '' })
    expect(result.success).toBe(true)
  })
})

describe('negocioSchema', () => {
  it('rejects empty titulo', () => {
    const result = negocioSchema.safeParse({ titulo: '', etapa_id: 'some-uuid' })
    expect(result.success).toBe(false)
  })

  it('rejects missing etapa_id', () => {
    const result = negocioSchema.safeParse({ titulo: 'Proposta', etapa_id: '' })
    expect(result.success).toBe(false)
  })

  it('rejects negative valor', () => {
    const result = negocioSchema.safeParse({ titulo: 'Deal', valor: -100, etapa_id: 'uuid' })
    expect(result.success).toBe(false)
  })

  it('accepts valid deal', () => {
    const result = negocioSchema.safeParse({
      titulo: 'Proposta ACME',
      valor: 5000,
      cliente_id: null,
      etapa_id: '550e8400-e29b-41d4-a716-446655440000',
      notas: '',
    })
    expect(result.success).toBe(true)
  })
})

describe('etapaSchema', () => {
  it('accepts valid stage', () => {
    const result = etapaSchema.safeParse({ nome: 'Prospecção', cor: '#6366f1' })
    expect(result.success).toBe(true)
  })

  it('rejects empty nome', () => {
    const result = etapaSchema.safeParse({ nome: '', cor: '#6366f1' })
    expect(result.success).toBe(false)
  })

  it('rejects invalid hex color without hash', () => {
    const result = etapaSchema.safeParse({ nome: 'Etapa', cor: 'purple' })
    expect(result.success).toBe(false)
  })

  it('rejects short hex color', () => {
    const result = etapaSchema.safeParse({ nome: 'Etapa', cor: '#abc' })
    expect(result.success).toBe(false)
  })
})
