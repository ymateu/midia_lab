import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../auth.jsx'
import Logo from './Logo.jsx'

export default function Header() {
  const { nome, admin, sair } = useAuth()

  return (
    <header className="topo">
      <div className="topo-in">
        <Link to="/" className="marca" aria-label="Mídia Reservas, início">
          <Logo />
          <span>
            <strong>Mídia</strong>
            <small>Reservas</small>
          </span>
        </Link>

        <nav className="menu" aria-label="Principal">
          <NavLink to="/" end>
            Início
          </NavLink>
          <NavLink to="/reservar">Reservar</NavLink>
          {admin === true && <NavLink to="/admin">Administração</NavLink>}
        </nav>

        <div className="usuario">
          <span className="usuario-nome" title={nome}>
            {nome}
          </span>
          <button type="button" className="btn btn-escuro" onClick={sair}>
            Sair
          </button>
        </div>
      </div>
    </header>
  )
}
