import { useEffect, useState } from 'react'
import { useAuth } from '../auth.jsx'
import { DOMINIO, emailValido, supabase } from '../lib/supabase.js'
import Logo from './Logo.jsx'

const ESPERA = 60 // o Supabase aceita um novo envio por minuto para o mesmo e-mail

function traduzir(error) {
  const m = (error?.message || '').toLowerCase()
  if (m.includes('invalid login credentials')) return 'E-mail ou senha incorretos.'
  if (m.includes('email not confirmed')) {
    return 'Esse e-mail ainda não foi confirmado. Use “Primeiro acesso” para receber o link.'
  }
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
  const [modo, setModo] = useState('entrar') // 'entrar' | 'primeiro' | 'esqueci'
  const [enviado, setEnviado] = useState(null) // null | 'primeiro' | 'esqueci'
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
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
  const trocarModo = (m) => {
    limpar()
    setModo(m)
    setEnviado(null)
  }

  const emailLimpo = () => email.trim().toLowerCase()
  const redirecionar = () => window.location.origin + window.location.pathname

  async function entrar(e) {
    e.preventDefault()
    limpar()
    const limpo = emailLimpo()
    if (!emailValido(limpo)) return setErro(`Digite seu e-mail @${DOMINIO}.`)
    if (!senha) return setErro('Digite sua senha.')
    setCarregando(true)
    const { error } = await supabase.auth.signInWithPassword({ email: limpo, password: senha })
    setCarregando(false)
    if (error) setErro(traduzir(error))
    // com sucesso, o AuthProvider pega a sessão e a tela troca sozinha
  }

  async function enviarLink(e) {
    e?.preventDefault()
    limpar()
    const limpo = emailLimpo()
    if (!emailValido(limpo)) return setErro(`Digite seu e-mail @${DOMINIO}.`)
    if (modo === 'primeiro' && nome.trim().length < 3) return setErro('Digite seu nome completo.')

    setCarregando(true)
    const { error } =
      modo === 'esqueci'
        ? await supabase.auth.resetPasswordForEmail(limpo, { redirectTo: redirecionar() })
        : await supabase.auth.signInWithOtp({
            email: limpo,
            options: {
              shouldCreateUser: true,
              data: { full_name: nome.trim() },
              emailRedirectTo: redirecionar(),
            },
          })
    setCarregando(false)
    if (error) return setErro(traduzir(error))
    setEmail(limpo)
    setEspera(ESPERA)
    setEnviado(modo)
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
          {enviado ? (
            <div className="login-form">
              <h2>Confira seu e-mail</h2>
              <p>
                Enviamos um link para <strong>{email}</strong>.{' '}
                {enviado === 'esqueci'
                  ? 'Clique nele para criar uma nova senha.'
                  : 'Clique nele para confirmar seu e-mail e criar sua senha.'}{' '}
                Olhe também a caixa de spam.
              </p>
              <p className="nota-link">
                O link vale uma vez só e funciona em qualquer navegador.
              </p>

              {mensagem && (
                <div className="alerta" role="alert">
                  {mensagem}
                </div>
              )}

              <div className="login-links">
                <button type="button" className="link" onClick={() => trocarModo('entrar')}>
                  Voltar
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
          ) : (
            <>
              {modo !== 'esqueci' && (
                <div className="abas" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={modo === 'entrar'}
                    className={modo === 'entrar' ? 'ativa' : ''}
                    onClick={() => trocarModo('entrar')}
                  >
                    Entrar
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={modo === 'primeiro'}
                    className={modo === 'primeiro' ? 'ativa' : ''}
                    onClick={() => trocarModo('primeiro')}
                  >
                    Primeiro acesso
                  </button>
                </div>
              )}

              {modo === 'entrar' && (
                <form onSubmit={entrar} className="login-form">
                  <p>Entre com seu e-mail da escola e a senha que você criou.</p>

                  <label htmlFor="email">E-mail institucional</label>
                  <input
                    id="email"
                    type="email"
                    inputMode="email"
                    autoComplete="username"
                    placeholder={`seu.nome@${DOMINIO}`}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />

                  <label htmlFor="senha">Senha</label>
                  <input
                    id="senha"
                    type="password"
                    autoComplete="current-password"
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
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
                    <button type="button" className="link" onClick={() => trocarModo('esqueci')}>
                      Esqueci minha senha
                    </button>
                  </div>
                </form>
              )}

              {modo === 'primeiro' && (
                <form onSubmit={enviarLink} className="login-form">
                  <p>
                    Digite seu nome e seu e-mail da escola. Enviamos um link para confirmar que a
                    conta é sua. Depois você cria uma senha para os próximos acessos.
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

                  <label htmlFor="email-p">E-mail institucional</label>
                  <input
                    id="email-p"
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
              )}

              {modo === 'esqueci' && (
                <form onSubmit={enviarLink} className="login-form">
                  <h2>Esqueci minha senha</h2>
                  <p>Digite seu e-mail da escola e enviaremos um link para criar uma nova senha.</p>

                  <label htmlFor="email-e">E-mail institucional</label>
                  <input
                    id="email-e"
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
                    {carregando ? 'Enviando…' : 'Enviar link'}
                  </button>
                  <div className="login-links">
                    <button type="button" className="link" onClick={() => trocarModo('entrar')}>
                      Voltar
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
