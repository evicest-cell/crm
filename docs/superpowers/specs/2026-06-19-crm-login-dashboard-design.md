# CRM Login + Dashboard — Design Spec

**Data:** 2026-06-19  
**Status:** Aprovado

---

## Visão Geral

Sistema web de uso pessoal para gerenciamento de clientes e pipeline de vendas. Acessado via login com email e senha. Construído com Next.js 14, Supabase e Tailwind CSS, com deploy no EasyPanel via Docker.

---

## Stack

| Camada | Tecnologia |
|---|---|
| Framework | Next.js 14 (App Router) |
| Banco de dados | Supabase (PostgreSQL) |
| Autenticação | Supabase Auth |
| Estilo | Tailwind CSS + shadcn/ui |
| Deploy | EasyPanel (Docker) |

---

## Rotas

| Rota | Descrição | Acesso |
|---|---|---|
| `/login` | Tela de login | Público |
| `/dashboard` | Visão geral com métricas | Autenticado |
| `/clientes` | Lista de clientes | Autenticado |
| `/clientes/[id]` | Perfil de um cliente | Autenticado |
| `/pipeline` | Kanban de vendas | Autenticado |
| `/configuracoes` | Gerenciar etapas do pipeline | Autenticado |

Rotas autenticadas redirecionam para `/login` se não houver sessão ativa.

---

## Banco de Dados

### `clientes`
```
id            uuid (PK)
nome          text (obrigatório)
email         text
telefone      text
empresa       text
notas         text
criado_em     timestamp
```

### `etapas_pipeline`
```
id            uuid (PK)
nome          text (obrigatório)
ordem         integer
cor           text (hex)
```

### `negocios`
```
id            uuid (PK)
titulo        text (obrigatório)
valor         numeric
cliente_id    uuid (FK → clientes.id)
etapa_id      uuid (FK → etapas_pipeline.id)
notas         text
criado_em     timestamp
```

**Segurança:** Row Level Security (RLS) habilitado no Supabase. Dados acessíveis apenas com sessão autenticada.

---

## Funcionalidades por Tela

### Login (`/login`)
- Formulário com email e senha
- Validação dos campos antes de enviar
- Mensagem de erro clara em caso de credenciais inválidas
- Sessão persistente no browser

### Dashboard (`/dashboard`)
- Cards de métricas: total de clientes, negócios em aberto, valor total no pipeline
- Lista dos negócios mais recentes

### Clientes (`/clientes`)
- Tabela com todos os clientes
- Campo de busca por nome, empresa ou email
- Botão "Novo Cliente" abre formulário lateral (drawer) sem sair da página
- Clicar em um cliente abre o perfil completo

### Perfil do Cliente (`/clientes/[id]`)
- Dados do cliente com opção de editar
- Lista de negócios vinculados a esse cliente

### Pipeline (`/pipeline`)
- Kanban com colunas correspondentes às etapas configuradas
- Card de negócio exibe: título, nome do cliente, valor
- Arrastar card entre colunas atualiza a etapa no banco em tempo real
- Botão "Novo Negócio" disponível em cada coluna

### Configurações (`/configuracoes`)
- Adicionar nova etapa (nome + cor)
- Renomear etapas existentes
- Reordenar etapas via drag-and-drop
- Remover etapa (apenas se não houver negócios vinculados)

---

## Autenticação

- Supabase Auth com email + senha
- Conta criada manualmente no painel do Supabase (sem cadastro público)
- Sessão salva no browser via cookie seguro
- Botão "Sair" no menu principal encerra a sessão

---

## Tratamento de Erros

- Campos obrigatórios vazios: validação no frontend antes de enviar
- Erro de autenticação: mensagem na tela de login
- Erros de rede ou banco: toast de aviso no canto da tela
- Ações bem-sucedidas (salvar, mover card): toast de confirmação verde e discreto

---

## Deploy

- Código versionado no GitHub
- App containerizada com `Dockerfile` (Node 20 Alpine, build de produção do Next.js)
- EasyPanel conecta ao repositório GitHub e faz build + deploy automático a cada push na branch `main`
- Variáveis de ambiente (URL e chave do Supabase) configuradas no painel do EasyPanel
- Next.js configurado com `output: "standalone"` para reduzir tamanho da imagem Docker
- Plano gratuito do Supabase cobre o uso pessoal (500MB de banco)
