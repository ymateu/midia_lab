import { Link } from 'react-router-dom'
import { faixa } from '../lib/slots.js'
import { textoDia } from '../lib/datas.js'

export default function DiaPainel({ data, reservas }) {
  if (!data) {
    return (
      <section className="cartao painel-dia">
        <h2>Agendamentos do dia</h2>
        <p className="vazio">Escolha um dia no calendário para ver os horários.</p>
      </section>
    )
  }

  const ordenadas = [...reservas].sort(
    (a, b) => a.slot_inicio - b.slot_inicio || a.espaco - b.espaco,
  )

  return (
    <section className="cartao painel-dia">
      <div className="painel-topo">
        <div>
          <span className="rotulo">Agendamentos</span>
          <h2>{textoDia(data)}</h2>
        </div>
        <Link
          to={`/reservar?data=${data}`}
          className="btn-mais"
          aria-label={`Fazer uma reserva em ${textoDia(data)}`}
          title="Fazer reserva neste dia"
        >
          +
        </Link>
      </div>

      {ordenadas.length === 0 ? (
        <p className="vazio">Nenhum agendamento. Os dois espaços estão livres.</p>
      ) : (
        <ul className="lista-dia">
          {ordenadas.map((r, i) => (
            <li key={`${r.espaco}-${r.slot_inicio}-${i}`}>
              <span className="hora">{faixa(r.slot_inicio, r.slot_fim)}</span>
              <span className={`tag-midia m${r.espaco}`}>Mídia {r.espaco}</span>
              {r.status === 'pendente' && <span className="mini-aguardando">aguardando</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
