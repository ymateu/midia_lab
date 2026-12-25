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
  if (m.includes('error sending') || m.includes('smtp')) {
    return 'Não foi possível enviar o e-mail agora. Avise a administração.'
  }
  return error?.message || 'Algo deu errado. Tente de novo.'
}

export default function Login() {
  const { erro: erroGlobal, setErro: setErroGlobal } = useAuth()
  const [enviado, setEnviado] = useState(false)
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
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

  async function enviarLink(e) {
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
      options: {
        shouldCreateUser: true,
        data: { full_name: nome.trim() },
        // volta para esta mesma página depois do clique no link
        emailRedirectTo: window.location.origin + window.location.pathname,
      },
    })
    setCarregando(false)
    if (error) return setErro(traduzir(error))
    setEmail(limpo)
    setEspera(ESPERA)
    setEnviado(true)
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
          {!enviado ? (
            <form onSubmit={enviarLink} className="login-form">
              <h2>Entrar</h2>
              <p>
                Digite seu nome e seu e-mail da escola. Enviamos um link de acesso para confirmar
                que a conta é sua.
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
                {carregando ? 'Enviando…' : 'Enviar link de acesso'}
              </button>
              <small className="nota">Somente contas @{DOMINIO}.</small>
            </form>
          ) : (
            <div className="login-form">
              <h2>Confira seu e-mail</h2>
              <p>
                Enviamos um link para <strong>{email}</strong>. Abra o e-mail e clique em
                “Confirmar” para entrar. Olhe também a caixa de spam.
              </p>
              <p className="nota-link">
                O link vale uma vez só. Abra no mesmo aparelho, de preferência no navegador.
              </p>

              {mensagem && (
                <div className="alerta" role="alert">
                  {mensagem}
                </div>
              )}

              <div className="login-links">
                <button
                  type="button"
                  className="link"
                  onClick={() => {
                    limpar()
                    setEnviado(false)
                  }}
                >
                  Trocar e-mail
                </button>
                <button
                  type="button"
                  className="link"
                  disabled={espera > 0 || carregando}
                  onClick={enviarLink}
                >
                  {espera > 0 ? `Reenviar em ${espera}s` : 'Reenviar link'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
