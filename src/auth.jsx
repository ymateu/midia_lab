import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase, configurado, emailValido, DOMINIO } from './lib/supabase.js'

const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

// Quando o Google/Supabase recusa o login, o motivo volta na URL
function lerErroDaUrl() {
  const hash = window.location.hash
  const fontes = [
    window.location.search,
    hash.includes('?') ? hash.split('?')[1] : '',
    hash.replace(/^#/, ''),
  ]
  for (const f of fontes) {
    const desc = new URLSearchParams(f).get('error_description')
    if (desc) return desc
  }
  return null
}

export function AuthProvider({ children }) {
  const [sessao, setSessao] = useState(undefined) // undefined = carregando
  const [admin, setAdmin] = useState(null) // null = verificando
  const [erro, setErro] = useState(null)

  useEffect(() => {
    if (lerErroDaUrl()) {
      setErro(`Não foi possível entrar. Use sua conta @${DOMINIO}.`)
      window.history.replaceState({}, '', window.location.pathname + '#/')
    }
    if (!configurado) {
      setSessao(null)
      return
    }

    const aplicar = (s) => {
      if (s && !emailValido(s.user?.email)) {
        setErro(`Somente contas @${DOMINIO} podem entrar.`)
        supabase.auth.signOut()
        setSessao(null)
        return
      }
      setSessao(s)
    }

    supabase.auth.getSession().then(({ data }) => aplicar(data.session))
    const { data } = supabase.auth.onAuthStateChange((_evento, s) => {
      // adiado para não chamar o Supabase de dentro do próprio callback
      setTimeout(() => aplicar(s), 0)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!sessao) {
      setAdmin(null)
      return
    }
    let vivo = true
    setAdmin(null)
    supabase.rpc('is_admin').then(({ data, error }) => {
      if (vivo) setAdmin(!error && data === true)
    })
    return () => {
      vivo = false
    }
  }, [sessao?.user?.id])

  const entrar = useCallback(async () => {
    setErro(null)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin + window.location.pathname,
        // "hd" faz o Google mostrar só contas da instituição (a trava real está no banco)
        queryParams: { hd: DOMINIO, prompt: 'select_account' },
      },
    })
    if (error) setErro(error.message)
  }, [])

  const sair = useCallback(() => supabase.auth.signOut(), [])

  const valor = useMemo(() => {
    const usuario = sessao?.user ?? null
    const nome = usuario?.user_metadata?.full_name || usuario?.email || ''
    return {
      sessao,
      usuario,
      nome,
      admin,
      erro,
      setErro,
      entrar,
      sair,
      carregando: sessao === undefined,
    }
  }, [sessao, admin, erro, entrar, sair])

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>
}
