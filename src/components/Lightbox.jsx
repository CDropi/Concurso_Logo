import { useEffect, useRef } from 'react'

export default function Lightbox({ src, code, onClose }) {
  const btn = useRef(null)
  useEffect(() => {
    btn.current?.focus()
    const k = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  }, [onClose])

  return (
    <div className="lb" role="dialog" aria-modal="true" aria-label={'Vista ampliada ' + code}
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <button ref={btn} className="btn ghost x" type="button" onClick={onClose}>Cerrar</button>
      <div className="box">
        <img alt={'Propuesta ' + code} src={src} />
      </div>
    </div>
  )
}
