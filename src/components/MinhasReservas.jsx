import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { dataCurta, diaSemanaCurto, hoje, iso } from '../lib/datas.js'
import { faixa } from '../lib/slots.js'

const ROTULO = {
  pendente: ['Aguardando aprovação', 'pend'],
  aprovada: ['Confirmada', 'ok'],
  recusada: ['Recusada', 'rec'],
}

export default function MinhasReservas({ recarregar }) {
  const [lista, setLista] = useState(null)

  const carregar = useCallback(async () => {
    const { data, error } = await supabase
      .from('reservas')
      .select('id,data,slot_inicio,slot_fim,espaco,materia,status')
      .gte('data', iso(hoje()))
      .order('data')
      .order('slot_inicio')
      .limit(8)
    setLista(error ? [] : data)
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar, recarregar])

  return (
    <section className="cartao minhas">
      <h2>Suas próximas reservas</h2>
      {lista === null ? (
        <p className="vazio">Carregando…</p>
      ) : lista.length === 0 ? (
        <p className="vazio">Você ainda não tem reservas marcadas.</p>
      ) : (
        <ul className="lista-minhas">
          {lista.map((r) => {
            const [texto, classe] = ROTULO[r.status] || [r.status, 'rec']
            return (
              <li key={r.id}>
                <div className="data-bloco">
                  <strong>{dataCurta(r.data)}</strong>
                  <span>{diaSemanaCurto(r.data)}</span>
                </div>
                <div className="info">
                  <strong>Mídia {r.espaco}</strong>
                  <span>
                    {faixa(r.slot_inicio, r.slot_fim)} · {r.materia}
                  </span>
                </div>
                <span className={`badge ${classe}`}>{texto}</span>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
