import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

export const configurado = Boolean(url && key)
export const DOMINIO = 'nave.org.br'

export const emailValido = (email) =>
  typeof email === 'string' && email.toLowerCase().endsWith('@' + DOMINIO)

// Login por link: o Supabase volta ao site com a sessão na URL (fluxo implícito, funciona em qualquer navegador)
export const supabase = createClient(url || 'http://localhost', key || 'sem-chave', {
  auth: {
    flowType: 'implicit',
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})
