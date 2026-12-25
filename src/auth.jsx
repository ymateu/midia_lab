import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase, configurado, emailValido, DOMINIO } from './lib/supabase.js'

const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }) {
  const [sessao, setSessao] = useState(undefined) // undefined = carregando
  const [admin, setAdmin] = useState(null) // null = verificando
  const [erro, setErro] = useState(null)

  useEffect(() => {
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
      sair,
      carregando: sessao === undefined,
    }
  }, [sessao, admin, erro, sair])

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>
}
