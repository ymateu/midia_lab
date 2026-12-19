import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../auth.jsx'
import { supabase } from '../lib/supabase.js'
import { dataCurta, diaSemanaCurto, hoje, iso } from '../lib/datas.js'
import { faixa } from '../lib/slots.js'
import SwipeRow from './SwipeRow.jsx'

function Detalhes({ r }) {
  return (
    <>
      <div className="c-data">
        <strong>{dataCurta(r.data)}</strong>
        <span>{diaSemanaCurto(r.data)}</span>
      </div>
      <div className="c-hora">{faixa(r.slot_inicio, r.slot_fim)}</div>
      <div className="c-espaco">
        <span className={`tag-midia m${r.espaco}`}>Mídia {r.espaco}</span>
      </div>
      <div className="c-quem">
        <strong>{r.solicitante_nome || '—'}</strong>
        <span>{r.solicitante_email}</span>
      </div>
      <div className="c-det">
        <span>
          <b>{r.materia}</b> · Prof. {r.professor}
        </span>
        <span>Quem: {r.pessoas}</span>
        {r.observacoes && <span className="obs">Obs.: {r.observacoes}</span>}
      </div>
    </>
  )
}

export default function Admin() {
  const { admin } = useAuth()
  const [aba, setAba] = useState('pendentes')
  const [pendentes, setPendentes] = useState(null)
  const [aprovadas, setAprovadas] = useState(null)
  const [aviso, setAviso] = useState(null)

  const carregar = useCallback(async () => {
    const [p, a] = await Promise.all([
      supabase
        .from('reservas')
        .select('*')
        .eq('status', 'pendente')
        .order('data')
        .order('slot_inicio'),
      supabase
        .from('reservas')
        .select('*')
        .eq('status', 'aprovada')
        .gte('data', iso(hoje()))
        .order('data')
        .order('slot_inicio'),
    ])
    if (p.error || a.error) {
      setAviso({ tipo: 'erro', texto: 'Não foi possível carregar as reservas.' })
    }
    setPendentes(p.data || [])
    setAprovadas(a.data || [])
  }, [])

  useEffect(() => {
    if (admin === true) carregar()
  }, [admin, carregar])

  async function decidir(r, status, de = 'pendente') {
    // some da lista na hora; se der erro, recarrega
    setPendentes((l) => (l ? l.filter((x) => x.id !== r.id) : l))
    setAprovadas((l) => (l ? l.filter((x) => x.id !== r.id) : l))

    const { error } = await supabase
      .from('reservas')
      .update({ status })
      .eq('id', r.id)
      .eq('status', de)

    if (error) {
      setAviso({ tipo: 'erro', texto: `Não foi possível salvar. ${error.message}` })
    } else {
      const verbo = status === 'aprovada' ? 'aprovada' : 'recusada'
      setAviso({
        tipo: 'ok',
        texto: `Reserva de ${r.solicitante_nome || r.solicitante_email} ${verbo}.`,
      })
    }
    carregar()
  }

  if (admin === null) return <p className="vazio">Verificando acesso…</p>
  if (admin === false) {
    return (
      <div className="cartao aviso-config">
        <h1>Acesso restrito</h1>
        <p>Esta área é só para administradores.</p>
      </div>
    )
  }

  return (
    <section className="cartao admin">
      <div className="admin-topo">
        <div>
          <h1>Administração</h1>
          <p className="ajuda">
            {aba === 'pendentes'
              ? 'Arraste a linha para a direita para aceitar e para a esquerda para recusar. Os botões também funcionam.'
              : 'Reservas aprovadas a partir de hoje.'}
          </p>
        </div>
        <div className="abas" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={aba === 'pendentes'}
            className={aba === 'pendentes' ? 'ativa' : ''}
            onClick={() => setAba('pendentes')}
          >
            Pendentes{pendentes ? ` (${pendentes.length})` : ''}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={aba === 'aprovadas'}
            className={aba === 'aprovadas' ? 'ativa' : ''}
            onClick={() => setAba('aprovadas')}
          >
            Aprovadas
          </button>
        </div>
      </div>

      {aviso && (
        <div className={aviso.tipo === 'ok' ? 'alerta ok' : 'alerta'} role="status">
          {aviso.texto}
          <button type="button" className="fechar" onClick={() => setAviso(null)} aria-label="Fechar aviso">
            ×
          </button>
        </div>
      )}

      {aba === 'pendentes' && (
        <div className="tabela" role="table" aria-label="Pedidos pendentes">
          <div className="linha linha-cab" role="row">
            <span>Dia</span>
            <span>Horário</span>
            <span>Espaço</span>
            <span>Solicitante</span>
            <span>Detalhes</span>
            <span>Ações</span>
          </div>
          {pendentes === null ? (
            <p className="vazio">Carregando…</p>
          ) : pendentes.length === 0 ? (
            <p className="vazio">Nenhum pedido pendente.</p>
          ) : (
            pendentes.map((r) => (
              <SwipeRow
                key={r.id}
                onAceitar={() => decidir(r, 'aprovada')}
                onRecusar={() => decidir(r, 'recusada')}
              >
                <div className="linha" role="row">
                  <Detalhes r={r} />
                  <div className="c-acoes">
                    <button type="button" className="btn btn-recusar" onClick={() => decidir(r, 'recusada')}>
                      Recusar
                    </button>
                    <button type="button" className="btn btn-aceitar" onClick={() => decidir(r, 'aprovada')}>
                      Aceitar
                    </button>
                  </div>
                </div>
              </SwipeRow>
            ))
          )}
        </div>
      )}

      {aba === 'aprovadas' && (
        <div className="tabela" role="table" aria-label="Reservas aprovadas">
          <div className="linha linha-cab" role="row">
            <span>Dia</span>
            <span>Horário</span>
            <span>Espaço</span>
            <span>Solicitante</span>
            <span>Detalhes</span>
            <span>Ações</span>
          </div>
          {aprovadas === null ? (
            <p className="vazio">Carregando…</p>
          ) : aprovadas.length === 0 ? (
            <p className="vazio">Nenhuma reserva aprovada pela frente.</p>
          ) : (
            aprovadas.map((r) => (
              <div className="swipe" key={r.id}>
                <div className="linha" role="row">
                  <Detalhes r={r} />
                  <div className="c-acoes">
                    <button
                      type="button"
                      className="btn btn-recusar"
                      onClick={() => decidir(r, 'recusada', 'aprovada')}
                    >
                      Cancelar reserva
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </section>
  )
}
