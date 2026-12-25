import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth.jsx'
import { configurado } from './lib/supabase.js'
import Header from './components/Header.jsx'
import Login from './components/Login.jsx'
import DefinirSenha from './components/DefinirSenha.jsx'
import Home from './components/Home.jsx'
import ReservaForm from './components/ReservaForm.jsx'
import Admin from './components/Admin.jsx'

function SemConfig() {
  return (
    <div className="tela-centro">
      <div className="cartao aviso-config">
        <h1>Falta configurar o Supabase</h1>
        <p>
          Copie <code>.env.example</code> para <code>.env</code>, preencha{' '}
          <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code> e reinicie o{' '}
          <code>npm run dev</code>.
        </p>
      </div>
    </div>
  )
}

export default function App() {
  const { sessao, carregando, precisaSenha } = useAuth()

  if (!configurado) return <SemConfig />
  if (carregando) return <div className="tela-centro">Carregando…</div>
  if (!sessao) return <Login />
  if (precisaSenha) return <DefinirSenha />

  return (
    <>
      <Header />
      <main className="pagina">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/reservar" element={<ReservaForm />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  )
}
