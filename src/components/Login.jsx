import { useEffect, useState } from 'react'
import { useAuth } from '../auth.jsx'
import { DOMINIO, emailValido, supabase } from '../lib/supabase.js'
import Logo from './Logo.jsx'

const ESPERA = 60 // o Supabase aceita um novo envio por minuto para o mesmo e-mail

function traduzir(error) {
  const m = (error?.message || '').toLowerCase()
  if (error?.status === 429 || m.includes('rate limit') || m.includes('security purposes')) {
    return 'Muitas tentativas. Espere um minuto e tente de novo.'
  }
  if (m.includes('database error') || m.includes('nave.org.br')) {
    return `Somente contas @${DOMINIO} podem entrar.`
  }
  if (m.includes('expired') || m.includes('invalid')) {
    return 'Código inválido ou expirado. Confira os números ou peça um novo código.'
  }
  if (m.includes('error sending') || m.includes('smtp')) {
    return 'Não foi possível enviar o e-mail agora. Avise a administração.'
  }
  return error?.message || 'Algo deu errado. Tente de novo.'
}

export default function Login() {
  const { erro: erroGlobal, setErro: setErroGlobal } = useAuth()
  const [etapa, setEtapa] = useState('email') // 'email' | 'codigo'
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [codigo, setCodigo] = useState('')
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState(null)
  const [espera, setEspera] = useState(0)

  useEffect(() => {
    if (espera <= 0) return
    const t = setTimeout(() => setEspera((e) => e - 1), 1000)
    return () => clearTimeout(t)
  }, [espera])

  const mensagem = erro || erroGlobal
  const limpar = () => {
    setErro(null)
    setErroGlobal(null)
  }

  async function enviarCodigo(e) {
    e?.preventDefault()
    limpar()
    const limpo = email.trim().toLowerCase()
    if (!emailValido(limpo)) {
      return setErro(`Digite seu e-mail @${DOMINIO}.`)
    }
    if (nome.trim().length < 3) {
      return setErro('Digite seu nome completo.')
    }
    setCarregando(true)
    const { error } = await supabase.auth.signInWithOtp({
      email: limpo,
      options: { shouldCreateUser: true, data: { full_name: nome.trim() } },
    })
    setCarregando(false)
    if (error) return setErro(traduzir(error))
    setEmail(limpo)
    setCodigo('')
    setEspera(ESPERA)
    setEtapa('codigo')
  }

  async function confirmar(e) {
    e.preventDefault()
    limpar()
    const token = codigo.replace(/\s/g, '')
    if (!/^\d{6,10}$/.test(token)) return setErro('Digite o código numérico que chegou no e-mail.')
    setCarregando(true)
    const { error } = await supabase.auth.verifyOtp({ email, token, type: 'email' })
    if (error) {
      setCarregando(false)
      return setErro(traduzir(error))
    }
    // Garante que o nome informado fique salvo (vale também para quem já tinha conta)
    if (nome.trim()) {
      await supabase.auth.updateUser({ data: { full_name: nome.trim() } })
      await supabase.auth.refreshSession()
    }
    // A sessão é pega pelo AuthProvider e a tela troca sozinha
  }

  return (
    <div className="login">
      <div className="login-in">
        <div className="login-texto">
          <span className="marca marca-grande">
            <Logo tamanho={44} />
            <span>
              <strong>Mídia</strong>
              <small>Reservas</small>
            </span>
          </span>
          <span className="pill">
            <i /> Central de Reservas
          </span>
          <h1>Reserve o Mídia 1 ou 2</h1>
          <p>De forma rápida, simples e organizada.</p>
        </div>

        <div className="cartao login-cartao">
          {etapa === 'email' ? (
            <form onSubmit={enviarCodigo} className="login-form">
              <h2>Entrar</h2>
              <p>
                Digite seu nome e seu e-mail da escola. Enviamos um código para confirmar que a
                conta é sua.
              </p>

              <label htmlFor="nome">Nome completo</label>
              <input
                id="nome"
                type="text"
                autoComplete="name"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                maxLength={120}
                required
              />

              <label htmlFor="email">E-mail institucional</label>
              <input
                id="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder={`seu.nome@${DOMINIO}`}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              {mensagem && (
                <div className="alerta" role="alert">
                  {mensagem}
                </div>
              )}

              <button type="submit" className="btn btn-escuro btn-grande" disabled={carregando}>
                {carregando ? 'Enviando…' : 'Enviar código'}
              </button>
              <small className="nota">Somente contas @{DOMINIO}.</small>
            </form>
          ) : (
            <form onSubmit={confirmar} className="login-form">
              <h2>Digite o código</h2>
              <p>
                Enviamos um código para <strong>{email}</strong>. Olhe também a caixa de spam.
              </p>

              <label htmlFor="codigo">Código</label>
              <input
                id="codigo"
                className="campo-codigo"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={12}
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                autoFocus
                required
              />

              {mensagem && (
                <div className="alerta" role="alert">
                  {mensagem}
                </div>
              )}

              <button type="submit" className="btn btn-escuro btn-grande" disabled={carregando}>
                {carregando ? 'Entrando…' : 'Entrar'}
              </button>

              <div className="login-links">
                <button
                  type="button"
                  className="link"
                  onClick={() => {
                    limpar()
                    setEtapa('email')
                  }}
                >
                  Trocar e-mail
                </button>
                <button
                  type="button"
                  className="link"
                  disabled={espera > 0 || carregando}
                  onClick={enviarCodigo}
                >
                  {espera > 0 ? `Reenviar em ${espera}s` : 'Reenviar código'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
