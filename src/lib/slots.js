// Horários de reserva: blocos de 50 min das 07:30 às 16:40 (11 blocos).
// Para mudar a grade, ajuste estas três constantes e o "check" de slot no schema.sql.
export const MINUTOS_POR_BLOCO = 50
export const PRIMEIRO_HORARIO = 7 * 60 + 30
export const TOTAL_BLOCOS = 11

const fmt = (min) =>
  `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`

export const slots = Array.from({ length: TOTAL_BLOCOS }, (_, i) => {
  const ini = PRIMEIRO_HORARIO + i * MINUTOS_POR_BLOCO
  return { i, inicio: fmt(ini), fim: fmt(ini + MINUTOS_POR_BLOCO) }
})

export const faixa = (a, b) => `${slots[a].inicio} – ${slots[b].fim}`
export const quantidadeBlocos = (a, b) => b - a + 1

// Dois espaços (Mídia 1 e Mídia 2) por dia
export const CAPACIDADE_DIA = TOTAL_BLOCOS * 2
