// Horários do dia: 9 aulas de 50 min e 3 intervalos, das 07:30 às 16:40.
// Os intervalos também podem ser reservados (campo "rotulo").
//
// Para mudar a grade, edite a lista BLOCOS e ajuste o "check ... between 0 and N"
// do schema.sql, onde N = quantidade de blocos - 1.
export const BLOCOS = [
  { inicio: '07:30', fim: '08:20' },
  { inicio: '08:20', fim: '09:10' },
  { inicio: '09:10', fim: '09:30', rotulo: 'Intervalo' },
  { inicio: '09:30', fim: '10:20' },
  { inicio: '10:20', fim: '11:10' },
  { inicio: '11:10', fim: '12:00' },
  { inicio: '12:00', fim: '13:00', rotulo: 'Almoço' },
  { inicio: '13:00', fim: '13:50' },
  { inicio: '13:50', fim: '14:40' },
  { inicio: '14:40', fim: '15:00', rotulo: 'Intervalo' },
  { inicio: '15:00', fim: '15:50' },
  { inicio: '15:50', fim: '16:40' },
]

export const TOTAL_BLOCOS = BLOCOS.length

export const slots = BLOCOS.map((b, i) => ({ i, ...b }))

export const faixa = (a, b) => `${slots[a].inicio} – ${slots[b].fim}`
export const quantidadeBlocos = (a, b) => b - a + 1

const emMinutos = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

// Duração de uma reserva (do bloco a ao bloco b), em minutos
export const minutosDe = (a, b) => emMinutos(slots[b].fim) - emMinutos(slots[a].inicio)

// Capacidade do dia em minutos: o dia todo nos dois espaços (Mídia 1 e Mídia 2)
export const CAPACIDADE_DIA = 2 * minutosDe(0, TOTAL_BLOCOS - 1)
