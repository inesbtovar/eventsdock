'use client'
import toast from 'react-hot-toast'

export default function EmbedCode({ slug, appUrl }: { slug: string; appUrl: string }) {
  const origin = appUrl || (typeof window !== 'undefined' ? window.location.origin : '')
  const link = `${origin}/p/${slug}`
  const iframe = `<iframe src="${link}?embed=1" style="width:100%;min-height:760px;border:0" title="Pedir orçamento"></iframe>`

  async function copy(text: string) {
    await navigator.clipboard.writeText(text)
    toast.success('Copiado')
  }

  const box = { background: 'rgba(0,0,0,0.25)', borderRadius: '10px', padding: '12px 14px', fontSize: '12px', color: 'var(--text-secondary)', wordBreak: 'break-all', fontFamily: 'monospace' } as const
  const btn = { background: 'none', border: 'none', color: 'var(--teal)', fontSize: '13px', cursor: 'pointer', padding: 0, marginTop: '8px' } as const

  return (
    <section className="glass" style={{ borderRadius: '16px', padding: '24px', marginTop: '20px' }}>
      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '17px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>
        Formulário de pedidos
      </h2>
      <p style={{ color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 300, marginBottom: '16px' }}>
        Partilhe o link no Instagram ou WhatsApp, ou cole o código no seu site. Os pedidos aparecem em Pedidos.
      </p>
      <div style={{ marginBottom: '16px' }}>
        <div style={box}>{link}</div>
        <button onClick={() => copy(link)} style={btn}>Copiar link</button>
        <a href={link} target="_blank" rel="noreferrer" style={{ ...btn, marginLeft: '16px', textDecoration: 'none' }}>Abrir →</a>
      </div>
      <div>
        <div style={box}>{iframe}</div>
        <button onClick={() => copy(iframe)} style={btn}>Copiar código para o site</button>
      </div>
    </section>
  )
}
