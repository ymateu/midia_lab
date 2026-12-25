import { DIAS_CURTO, bloqueado, hoje, iso, nivel } from '../lib/datas.js'
import { minutosDe } from '../lib/slots.js'

const TEXTO_NIVEL = {
  baixo: 'poucas reservas',
  medio: 'algumas reservas',
  alto: 'quase cheio',
}

export default function Calendario({ ano, mes, porDia, selecionado, onSelecionar }) {
  const primeiro = new Date(ano, mes, 1)
  const total = new Date(ano, mes + 1, 0).getDate()
  const hojeIso = iso(hoje())

  const celulas = []
  for (let i = 0; i < primeiro.getDay(); i++) celulas.push(null)
  for (let d = 1; d <= total; d++) celulas.push(new Date(ano, mes, d))

  return (
    <div>
      <div className="cal-semana" aria-hidden="true">
        {DIAS_CURTO.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="cal-grade">
        {celulas.map((d, i) => {
          if (!d) return <span key={`v${i}`} />
          const chave = iso(d)
          const ocupados = (porDia.get(chave) || []).reduce(
            (s, r) => s + minutosDe(r.slot_inicio, r.slot_fim),
            0,
          )
          const n = nivel(ocupados)
          const bloq = bloqueado(d)
          const classes = [
            'dia',
            n && !bloq ? n : '',
            bloq ? 'bloqueado' : '',
            chave === selecionado ? 'sel' : '',
            chave === hojeIso ? 'hoje' : '',
          ]
            .filter(Boolean)
            .join(' ')

          return (
            <button
              key={chave}
              type="button"
              className={classes}
              disabled={bloq}
              aria-pressed={chave === selecionado}
              aria-label={`${d.getDate()}${n ? ', ' + TEXTO_NIVEL[n] : ', livre'}`}
              onClick={() => onSelecionar(chave)}
            >
              {d.getDate()}
              {n && !bloq && <i className="ponto" />}
            </button>
          )
        })}
      </div>
    </div>
  )
}
