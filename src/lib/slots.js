// Horários de reserva: blocos de 50 min das 07:30 às 16:40, sem os intervalos.
//
// Intervalos (não podem ser reservados):
//   09:10 - 09:30 | 12:00 - 13:00 | 14:40 - 15:00
//
// Para mudar a grade, edite a lista BLOCOS abaixo e ajuste o "check ... between 0 and N"
// do schema.sql, onde N = quantidade de blocos - 1.
export const BLOCOS = [
  ['07:30', '08:20'],
  ['08:20', '09:10'],
  // intervalo 09:10 - 09:30
  ['09:30', '10:20'],
  ['10:20', '11:10'],
  ['11:10', '12:00'],
  // intervalo 12:00 - 13:00
  ['13:00', '13:50'],
  ['13:50', '14:40'],
  // intervalo 14:40 - 15:00
  ['15:00', '15:50'],
  ['15:50', '16:40'],
]

export const INTERVALOS = [
  ['09:10', '09:30'],
  ['12:00', '13:00'],
  ['14:40', '15:00'],
]

export const TOTAL_BLOCOS = BLOCOS.length

export const slots = BLOCOS.map(([inicio, fim], i) => ({ i, inicio, fim }))

export const faixa = (a, b) => `${slots[a].inicio} – ${slots[b].fim}`
export const quantidadeBlocos = (a, b) => b - a + 1

export const textoIntervalos = INTERVALOS.map(([a, b]) => `${a} às ${b}`).join(', ')

// Dois espaços (Mídia 1 e Mídia 2) por dia
export const CAPACIDADE_DIA = TOTAL_BLOCOS * 2
