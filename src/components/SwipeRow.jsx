import { useRef, useState } from 'react'

// Linha que aceita arrastar: direita = aceitar, esquerda = recusar.
// Funciona com dedo e com mouse. Os botões dentro da linha continuam valendo.
export default function SwipeRow({ children, onAceitar, onRecusar }) {
  const caixa = useRef(null)
  const inicio = useRef(null)
  const dxRef = useRef(0)
  const [dx, setDx] = useState(0)
  const [arrastando, setArrastando] = useState(false)
  const [saindo, setSaindo] = useState(false)

  const mover = (v) => {
    dxRef.current = v
    setDx(v)
  }
  const largura = () => caixa.current?.offsetWidth || 400
  const limiar = () => Math.min(120, largura() * 0.3)

  function aoPressionar(e) {
    if (saindo) return
    if (e.pointerType === 'mouse' && e.button !== 0) return
    if (e.target.closest('button,a,input,select,textarea,label')) return
    inicio.current = { x: e.clientX, y: e.clientY, id: e.pointerId, ativo: false }
  }

  function aoMover(e) {
    const s = inicio.current
    if (!s) return
    const mx = e.clientX - s.x
    const my = e.clientY - s.y
    if (!s.ativo) {
      if (Math.abs(mx) < 8 || Math.abs(mx) < Math.abs(my)) return
      s.ativo = true
      setArrastando(true)
      try {
        e.currentTarget.setPointerCapture(s.id)
      } catch {
        /* sem captura, segue mesmo assim */
      }
    }
    mover(mx)
  }

  function aoSoltar() {
    const s = inicio.current
    inicio.current = null
    if (!s || !s.ativo) return
    setArrastando(false)
    const v = dxRef.current
    if (v > limiar()) {
      setSaindo(true)
      mover(largura())
      setTimeout(onAceitar, 200)
    } else if (v < -limiar()) {
      setSaindo(true)
      mover(-largura())
      setTimeout(onRecusar, 200)
    } else {
      mover(0)
    }
  }

  function aoCancelar() {
    inicio.current = null
    setArrastando(false)
    if (!saindo) mover(0)
  }

  return (
    <div className="swipe" ref={caixa}>
      <div className={`swipe-fundo ${dx > 0 ? 'd' : dx < 0 ? 'e' : ''}`} aria-hidden="true">
        <span>✓ Aceitar</span>
        <span>Recusar ✕</span>
      </div>
      <div
        className="swipe-conteudo"
        style={{
          transform: `translateX(${dx}px)`,
          transition: arrastando ? 'none' : 'transform .2s ease',
        }}
        onPointerDown={aoPressionar}
        onPointerMove={aoMover}
        onPointerUp={aoSoltar}
        onPointerCancel={aoCancelar}
      >
        {children}
      </div>
    </div>
  )
}
