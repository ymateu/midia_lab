import { useState } from 'react'
import { useAuth } from '../auth.jsx'
import { supabase } from '../lib/supabase.js'
import Logo from './Logo.jsx'

const MINIMO = 8

export default function DefinirSenha() {
  const { nome, sair, recuperando, setRecuperando } = useAuth()
  const [senha, setSenha] = useState('')
  const [repete, setRepete] = useState('')
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState(null)

  async function salvar(e) {
    e.preventDefault()
    setErro(null)
    if (senha.length < MINIMO) return setErro(`Use pelo menos ${MINIMO} caracteres.`)
    if (senha !== repete) return setErro('As duas senhas precisam ser iguais.')

    setCarregando(true)
    const { error } = await supabase.auth.updateUser({
      password: senha,
      data: { senha_definida: true },
    })
    setCarregando(false)
    if (error) {
      const m = (error.message || '').toLowerCase()
      if (m.includes('same') || m.includes('different')) {
        return setErro('Escolha uma senha diferente da anterior.')
      }
      if (m.includes('weak') || m.includes('password')) {
        return setErro('Essa senha é fraca demais. Misture letras e números.')
      }
      return setErro(error.message)
    }
    // O Supabase avisa a mudança, o AuthProvider atualiza a sessão e o site abre
    setRecuperando(false)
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
          <h1>{recuperando ? 'Nova senha' : 'Crie sua senha'}</h1>
          <p>
            {recuperando
              ? 'Escolha a senha que vai usar nos próximos acessos.'
              : 'Seu e-mail foi confirmado. Escolha uma senha para entrar da próxima vez sem precisar de link.'}
          </p>
        </div>

        <form className="cartao login-cartao login-form" onSubmit={salvar}>
          <p>
            Conta: <strong>{nome}</strong>
          </p>

          <label htmlFor="nova">Senha</label>
          <input
            id="nova"
            type="password"
            autoComplete="new-password"
            minLength={MINIMO}
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            autoFocus
            required
          />

          <label htmlFor="repete">Repita a senha</label>
          <input
            id="repete"
            type="password"
            autoComplete="new-password"
            minLength={MINIMO}
            value={repete}
            onChange={(e) => setRepete(e.target.value)}
            required
          />
          <small className="nota">Mínimo de {MINIMO} caracteres.</small>

          {erro && (
            <div className="alerta" role="alert">
              {erro}
            </div>
          )}

          <button type="submit" className="btn btn-escuro btn-grande" disabled={carregando}>
            {carregando ? 'Salvando…' : 'Salvar senha e entrar'}
          </button>
          <div className="login-links">
            <button type="button" className="link" onClick={sair}>
              Cancelar e sair
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
