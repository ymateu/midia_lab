import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { bloqueado, daIso, hoje, iso, proximoDiaUtil, textoDia } from '../lib/datas.js'
import { faixa, quantidadeBlocos, slots } from '../lib/slots.js'

const MATERIAS = [
  'Português',
  'Matemática',
  'Técnico',
  'Ciências da Natureza',
  'Ciências Humanas',
  'Inglês',
  'Artes',
  'Educação Física',
  'Projeto de vida',
  'Outra',
]

export default function ReservaForm() {
  const [params] = useSearchParams()
  const limiteMax = iso(new Date(hoje().getFullYear(), hoje().getMonth() + 2, 0))
  const limiteMin = iso(hoje())

  const dataInicial = (() => {
    const p = params.get('data')
    if (p && /^\d{4}-\d{2}-\d{2}$/.test(p) && !bloqueado(daIso(p))) return p
    return iso(proximoDiaUtil())
  })()

  const [pessoas, setPessoas] = useState('')
  const [espaco, setEspaco] = useState(null)
  const [data, setData] = useState(dataInicial)
  const [sel, setSel] = useState(null) // { a, b } (índices de slot)
  const [materia, setMateria] = useState('')
  const [outraMateria, setOutraMateria] = useState('')
  const [professor, setProfessor] = useState('')
  const [obs, setObs] = useState('')

  const [ocupacao, setOcupacao] = useState([])
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState(null)
  const [enviado, setEnviado] = useState(null)

  const dataValida = data && !bloqueado(daIso(data)) && data <= limiteMax

  const carregarOcupacao = useCallback(async () => {
    if (!data || bloqueado(daIso(data))) {
      setOcupacao([])
      return
    }
    const { data: linhas } = await supabase.rpc('ocupacao', { p_inicio: data, p_fim: data })
    setOcupacao(linhas || [])
  }, [data])

  useEffect(() => {
    carregarOcupacao()
  }, [carregarOcupacao])

  // Horários já pedidos ou aprovados no espaço escolhido, naquele dia
  const ocupados = useMemo(() => {
    const set = new Set()
    if (!espaco) return set
    for (const r of ocupacao) {
      if (r.espaco !== espaco) continue
      for (let i = r.slot_inicio; i <= r.slot_fim; i++) set.add(i)
    }
    return set
  }, [ocupacao, espaco])

  // Se a seleção passou a bater com um horário ocupado, limpa
  useEffect(() => {
    if (!sel) return
    for (let i = sel.a; i <= sel.b; i++) {
      if (ocupados.has(i)) {
        setSel(null)
        return
      }
    }
  }, [ocupados, sel])

  function clicarHorario(i) {
    if (ocupados.has(i)) return
    if (sel && sel.a === sel.b && sel.a === i) {
      setSel(null)
      return
    }
    if (!sel || sel.a !== sel.b) {
      setSel({ a: i, b: i })
      return
    }
    const a = Math.min(sel.a, i)
    const b = Math.max(sel.a, i)
    for (let k = a; k <= b; k++) {
      if (ocupados.has(k)) {
        setSel({ a: i, b: i })
        return
      }
    }
    setSel({ a, b })
  }

  async function enviar(e) {
    e.preventDefault()
    setErro(null)

    if (!dataValida) return setErro('Escolha um dia útil dentro do mês atual ou do próximo.')
    if (!espaco) return setErro('Escolha o espaço (Mídia 1 ou Mídia 2).')
    if (!sel) return setErro('Escolha o horário.')
    const nomeMateria = materia === 'Outra' ? outraMateria.trim() : materia
    if (!nomeMateria) return setErro('Informe a matéria.')

    setEnviando(true)
    const { error } = await supabase.from('reservas').insert({
      data,
      espaco,
      slot_inicio: sel.a,
      slot_fim: sel.b,
      pessoas: pessoas.trim(),
      materia: nomeMateria,
      professor: professor.trim(),
      observacoes: obs.trim() || null,
    })
    setEnviando(false)

    if (error) {
      if (error.code === '23P01') {
        setErro('Esse horário acabou de ser pedido por outra pessoa. Escolha outro.')
        setSel(null)
        carregarOcupacao()
      } else {
        setErro(`Não foi possível enviar o pedido. ${error.message}`)
      }
      return
    }
    setEnviado({ data, espaco, faixa: faixa(sel.a, sel.b) })
  }

  if (enviado) {
    return (
      <div className="forms">
        <div className="forms-cartao forms-titulo">
          <h1>Pedido enviado</h1>
          <p>
            Mídia {enviado.espaco}, {textoDia(enviado.data).toLowerCase()}, {enviado.faixa}.
          </p>
          <p>
            O pedido fica aguardando aprovação. Você acompanha o resultado na página inicial, em
            “Suas próximas reservas”.
          </p>
          <div className="forms-acoes">
            <Link to="/" className="btn btn-escuro">
              Voltar ao início
            </Link>
            <button type="button" className="btn btn-claro" onClick={() => window.location.reload()}>
              Fazer outro pedido
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <form className="forms" onSubmit={enviar} noValidate={false}>
      <div className="forms-cartao forms-titulo">
        <h1>Reserva do Mídia</h1>
        <p>Preencha os dados abaixo. A reserva só vale depois que for aprovada.</p>
        <span className="obrig-nota">* Obrigatório</span>
      </div>

      <div className="forms-cartao">
        <label htmlFor="pessoas" className="pergunta">
          Quem vai estar no espaço? <b>*</b>
        </label>
        <p className="ajuda">Turma ou nomes dos estudantes.</p>
        <textarea
          id="pessoas"
          required
          maxLength={500}
          rows={2}
          value={pessoas}
          onChange={(e) => setPessoas(e.target.value)}
          placeholder="Ex.: 2º A, grupo do projeto de vídeo"
        />
      </div>

      <div className="forms-cartao">
        <span className="pergunta" id="rotulo-espaco">
          Qual espaço vai usar? <b>*</b>
        </span>
        <div className="opcoes" role="radiogroup" aria-labelledby="rotulo-espaco">
          {[1, 2].map((n) => (
            <label key={n} className="opcao">
              <input
                type="radio"
                name="espaco"
                value={n}
                checked={espaco === n}
                onChange={() => setEspaco(n)}
                required
              />
              Mídia {n}
            </label>
          ))}
        </div>
      </div>

      <div className="forms-cartao">
        <label htmlFor="data" className="pergunta">
          Dia <b>*</b>
        </label>
        <input
          id="data"
          type="date"
          required
          min={limiteMin}
          max={limiteMax}
          value={data}
          onChange={(e) => {
            setData(e.target.value)
            setSel(null)
          }}
          className="campo-data"
        />
        {data && !dataValida && (
          <p className="erro-campo">Escolha um dia útil (segunda a sexta) dentro dos próximos dois meses.</p>
        )}
      </div>

      <div className="forms-cartao">
        <span className="pergunta" id="rotulo-horario">
          Horário <b>*</b>
        </span>
        <p className="ajuda">
          Toque no primeiro horário e, para reservar mais de um seguido, toque também no último.
          Horários riscados já foram pedidos.
        </p>
        <div className="chips" role="group" aria-labelledby="rotulo-horario">
          {slots.map((s) => {
            const tomado = ocupados.has(s.i)
            const ativo = sel && s.i >= sel.a && s.i <= sel.b
            return (
              <button
                key={s.i}
                type="button"
                className={`chip ${ativo ? 'ativo' : ''} ${tomado ? 'tomado' : ''} ${s.rotulo ? 'intervalo' : ''}`}
                disabled={!espaco || !dataValida || tomado}
                aria-pressed={Boolean(ativo)}
                onClick={() => clicarHorario(s.i)}
              >
                {s.inicio}
                <small>até {s.fim}</small>
                {s.rotulo && <em>{s.rotulo}</em>}
              </button>
            )
          })}
        </div>
        {!espaco && <p className="ajuda">Escolha o espaço para ver os horários livres.</p>}
        <p className="ajuda">Intervalos e almoço também podem ser reservados.</p>
        {sel && (
          <p className="resumo-horario">
            Selecionado: {faixa(sel.a, sel.b)} ({quantidadeBlocos(sel.a, sel.b)}{' '}
            {quantidadeBlocos(sel.a, sel.b) === 1 ? 'horário' : 'horários'})
          </p>
        )}
      </div>

      <div className="forms-cartao">
        <label htmlFor="materia" className="pergunta">
          Matéria <b>*</b>
        </label>
        <select id="materia" required value={materia} onChange={(e) => setMateria(e.target.value)}>
          <option value="" disabled>
            Escolher
          </option>
          {MATERIAS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
        {materia === 'Outra' && (
          <input
            id="outra-materia"
            type="text"
            required
            maxLength={80}
            value={outraMateria}
            onChange={(e) => setOutraMateria(e.target.value)}
            placeholder="Qual matéria?"
            aria-label="Qual matéria?"
          />
        )}
      </div>

      <div className="forms-cartao">
        <label htmlFor="professor" className="pergunta">
          Professor(a) <b>*</b>
        </label>
        <input
          id="professor"
          type="text"
          required
          maxLength={120}
          value={professor}
          onChange={(e) => setProfessor(e.target.value)}
          placeholder="Nome de quem acompanha a atividade"
        />
      </div>

      <div className="forms-cartao">
        <label htmlFor="obs" className="pergunta">
          Observações
        </label>
        <p className="ajuda">Opcional. Conte o que pretendem fazer e se precisam de algum equipamento.</p>
        <textarea id="obs" rows={3} maxLength={1000} value={obs} onChange={(e) => setObs(e.target.value)} />
      </div>

      {erro && (
        <div className="alerta" role="alert">
          {erro}
        </div>
      )}

      <div className="forms-acoes">
        <button type="submit" className="btn btn-escuro btn-grande" disabled={enviando}>
          {enviando ? 'Enviando…' : 'Enviar pedido'}
        </button>
        <Link to="/" className="btn btn-claro btn-grande">
          Cancelar
        </Link>
      </div>
    </form>
  )
}
