import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { MESES, hoje, iso, proximoDiaUtil } from '../lib/datas.js'
import { slots } from '../lib/slots.js'
import Calendario from './Calendario.jsx'
import DiaPainel from './DiaPainel.jsx'
import MinhasReservas from './MinhasReservas.jsx'

export default function Home() {
  const base = hoje()
  const meses = [
    new Date(base.getFullYear(), base.getMonth(), 1),
    new Date(base.getFullYear(), base.getMonth() + 1, 1),
  ]
  const inicio = iso(meses[0])
  const fim = iso(new Date(base.getFullYear(), base.getMonth() + 2, 0))

  const [aba, setAba] = useState(0)
  const [selecionado, setSelecionado] = useState(() => iso(proximoDiaUtil()))
  const [ocupacao, setOcupacao] = useState([])
  const [erro, setErro] = useState(null)

  const carregar = useCallback(async () => {
    const { data, error } = await supabase.rpc('ocupacao', { p_inicio: inicio, p_fim: fim })
    if (error) {
      setErro('Não foi possível carregar o calendário. Tente de novo em instantes.')
      return
    }
    setErro(null)
    setOcupacao(data || [])
  }, [inicio, fim])

  useEffect(() => {
    carregar()
    const aoVoltar = () => {
      if (document.visibilityState === 'visible') carregar()
    }
    document.addEventListener('visibilitychange', aoVoltar)
    return () => document.removeEventListener('visibilitychange', aoVoltar)
  }, [carregar])

  const porDia = useMemo(() => {
    const mapa = new Map()
    for (const r of ocupacao) {
      const lista = mapa.get(r.data) || []
      lista.push(r)
      mapa.set(r.data, lista)
    }
    return mapa
  }, [ocupacao])

  const mes = meses[aba]

  return (
    <>
      <section className="hero">
        <div className="hero-texto">
          <span className="pill">
            <i /> Central de Reservas
          </span>
          <h1>Reserve o Mídia 1 ou 2</h1>
          <p>De forma rápida, simples e organizada.</p>
          <Link className="btn btn-escuro btn-grande" to="/reservar">
            Nova reserva
          </Link>
        </div>
        <dl className="hero-info">
          <div>
            <dt>Funcionamento</dt>
            <dd>
              {slots[0].inicio} às {slots[slots.length - 1].fim}
            </dd>
          </div>
          <div>
            <dt>Dias</dt>
            <dd>Segunda a sexta</dd>
          </div>
          <div>
            <dt>Cada horário</dt>
            <dd>50 minutos</dd>
          </div>
        </dl>
      </section>

      <div className="grade-home">
        <section className="cartao calendario-cartao" aria-label="Calendário de reservas">
          <div className="cal-topo">
            <h2>Calendário de Reservas</h2>
            <div className="cal-nav">
              <button
                type="button"
                className="seta"
                onClick={() => setAba(0)}
                disabled={aba === 0}
                aria-label="Mês atual"
              >
                ‹
              </button>
              <strong>
                {MESES[mes.getMonth()]} de {mes.getFullYear()}
              </strong>
              <button
                type="button"
                className="seta"
                onClick={() => setAba(1)}
                disabled={aba === 1}
                aria-label="Próximo mês"
              >
                ›
              </button>
            </div>
          </div>

          {erro && (
            <div className="alerta" role="alert">
              {erro}
            </div>
          )}

          <Calendario
            ano={mes.getFullYear()}
            mes={mes.getMonth()}
            porDia={porDia}
            selecionado={selecionado}
            onSelecionar={setSelecionado}
          />

          <ul className="legenda">
            <li><i className="lg livre" /> Livre</li>
            <li><i className="lg baixo" /> Poucas reservas</li>
            <li><i className="lg medio" /> Algumas reservas</li>
            <li><i className="lg alto" /> Cheio</li>
            <li><i className="lg bloq" /> Indisponível</li>
          </ul>
        </section>

        <div className="coluna">
          <DiaPainel data={selecionado} reservas={porDia.get(selecionado) || []} />
          <MinhasReservas recarregar={ocupacao} />
        </div>
      </div>
    </>
  )
}
