export default function Logo({ tamanho = 34 }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <path
        d="M9 6H6.5A2.5 2.5 0 0 0 4 8.5v19A2.5 2.5 0 0 0 6.5 30H9"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M14 9.2v17.6a1 1 0 0 0 1.5.86L31 18.86a1 1 0 0 0 0-1.72L15.5 8.34a1 1 0 0 0-1.5.86z"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinejoin="round"
      />
    </svg>
  )
}
