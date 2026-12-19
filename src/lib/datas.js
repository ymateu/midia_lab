import { CAPACIDADE_DIA } from './slots.js'

export const MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
]
export const DIAS_CURTO = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
export const DIAS_LONGO = [
  'domingo', 'segunda-feira', 'terça-feira', 'quarta-feira',
  'quinta-feira', 'sexta-feira', 'sábado',
]

const dois = (n) => String(n).padStart(2, '0')

export const iso = (d) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`

export const daIso = (s) => {
  const [a, m, d] = s.split('-').map(Number)
  return new Date(a, m - 1, d)
}

export const hoje = () => {
  const n = new Date()
  return new Date(n.getFullYear(), n.getMonth(), n.getDate())
}

export const fimDeSemana = (d) => d.getDay() === 0 || d.getDay() === 6

// Dia sem reserva: sábado, domingo ou já passou
export const bloqueado = (d) => fimDeSemana(d) || d < hoje()

export const proximoDiaUtil = (d = hoje()) => {
  const x = new Date(d)
  while (fimDeSemana(x)) x.setDate(x.getDate() + 1)
  return x
}

export function textoDia(s) {
  const d = daIso(s)
  const t = `${DIAS_LONGO[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()].toLowerCase()}`
  return t.charAt(0).toUpperCase() + t.slice(1)
}

export const dataCurta = (s) => {
  const d = daIso(s)
  return `${dois(d.getDate())}/${dois(d.getMonth() + 1)}`
}

export const diaSemanaCurto = (s) => DIAS_CURTO[daIso(s).getDay()]

// Cor do dia conforme a lotação (blocos ocupados nos dois espaços)
// verde: até 30%  |  amarelo: até 70%  |  vermelho: acima disso
export function nivel(ocupados) {
  if (!ocupados) return null
  const r = ocupados / CAPACIDADE_DIA
  if (r <= 0.3) return 'baixo'
  if (r <= 0.7) return 'medio'
  return 'alto'
}
