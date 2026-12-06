'use client'
// app/page.tsx — página inicial (para espaços de eventos)
import Link from 'next/link'

const ICON = (d: React.ReactNode, stroke = 'var(--teal)') => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{d}</svg>
)

const features = [
  {
    icon: ICON(<><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></>),
    tag: 'Pedidos',
    title: 'Pedidos de orçamento num só sítio',
    desc: 'Formulário para o site, Instagram ou WhatsApp. Cada pedido entra num quadro, com aviso quando a data já está ocupada.',
  },
  {
    icon: ICON(<><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></>, 'var(--green)'),
    tag: 'Propostas',
    title: 'Propostas que o cliente aceita online',
    desc: 'Monte a proposta com os seus pacotes e preços por pessoa. O cliente aceita por link e vê o sinal a pagar.',
  },
  {
    icon: ICON(<><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></>),
    tag: 'Calendário',
    title: 'Datas sempre certas',
    desc: 'Calendário com visitas, eventos reservados e datas livres, partilhado por toda a equipa.',
  },
  {
    icon: ICON(<><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></>, 'var(--green)'),
    tag: 'Noivos',
    title: 'Portal dos noivos',
    desc: 'Os noivos gerem a lista de convidados e as mesas numa página privada. Sem emails com Excel para trás e para a frente.',
  },
  {
    icon: ICON(<><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></>),
    tag: 'Confirmações',
    title: 'Confirmações e escolha de prato',
    desc: 'Cada convidado recebe um link (por WhatsApp, por exemplo), confirma a presença e escolhe o prato. Sem apps nem contas.',
  },
  {
    icon: ICON(<><path d="M3 2v7c0 1.1.9 2 2 2h2a2 2 0 0 0 2-2V2"/><line x1="6" y1="2" x2="6" y2="22"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3zm0 0v7"/></>, 'var(--green)'),
    tag: 'Cozinha',
    title: 'Mesas e folha da cozinha',
    desc: 'Plano de mesas, contagem de pratos e restrições alimentares por mesa, prontos a imprimir para a cozinha.',
  },
]

const steps = [
  { n: '01', label: 'Recebe o pedido', desc: 'Pelo formulário do espaço' },
  { n: '02', label: 'Envia a proposta', desc: 'Com pacotes e sinal' },
  { n: '03', label: 'Os noivos preparam', desc: 'Convidados e mesas no portal' },
  { n: '04', label: 'A cozinha sabe tudo', desc: 'Pratos e restrições por mesa' },
]

const stats = [
  { value: '1 sítio', label: 'para pedidos, propostas e eventos' },
  { value: '1 link', label: 'por convidado para confirmar' },
  { value: '0 Excels', label: 'trocados com os noivos' },
]

export default function LandingPage() {
  return (
    <div className="min-h-screen grid-bg" style={{ background: 'var(--navy)', position: 'relative', overflow: 'hidden' }}>

      {/* Ambient glows */}
      <div style={{ position: 'absolute', top: '-200px', left: '50%', transform: 'translateX(-50%)', width: '800px', height: '600px', background: 'radial-gradient(ellipse, rgba(10,191,188,0.1) 0%, transparent 70%)', pointerEvents: 'none', zIndex: 0 }} />
      <div style={{ position: 'absolute', bottom: '100px', right: '-100px', width: '500px', height: '500px', background: 'radial-gradient(ellipse, rgba(6,214,160,0.06) 0%, transparent 70%)', pointerEvents: 'none', zIndex: 0 }} />

      {/* Nav */}
      <nav style={{ borderBottom: '1px solid var(--border-subtle)', backdropFilter: 'blur(20px)', background: 'rgba(11,22,40,0.85)', position: 'sticky', top: 0, zIndex: 50 }}
        className="px-6 sm:px-12 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div style={{ background: 'linear-gradient(135deg, var(--teal), var(--green))', borderRadius: '10px', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0B1628" strokeWidth="2.5" strokeLinecap="round">
              <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
            </svg>
          </div>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)', letterSpacing: '-0.3px' }}>EventsDock</span>
        </div>
        <div className="flex items-center gap-1">
          <Link href="/pricing" style={{ color: 'var(--text-secondary)', fontSize: '14px', padding: '8px 14px', borderRadius: '8px' }} className="hover:text-white transition-colors">Preços</Link>
          <Link href="/login" style={{ color: 'var(--text-secondary)', fontSize: '14px', padding: '8px 14px', borderRadius: '8px' }} className="hover:text-white transition-colors">Entrar</Link>
          <Link href="/register" className="btn-primary" style={{ padding: '9px 18px', borderRadius: '8px', fontSize: '14px', marginLeft: '4px' }}>
            Começar grátis
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-5xl mx-auto px-6 pt-28 pb-16 text-center" style={{ position: 'relative', zIndex: 1 }}>
        <div className="animate-fade-up" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'var(--teal-glow)', border: '1px solid var(--border)', borderRadius: '99px', padding: '5px 16px 5px 8px', fontSize: '13px', color: 'var(--teal)', marginBottom: '40px' }}>
          <span style={{ background: 'var(--teal)', borderRadius: '99px', padding: '2px 8px', fontSize: '10px', fontWeight: '700', color: 'var(--navy)', letterSpacing: '0.05em' }}>NOVO</span>
          Para quintas e espaços de eventos
        </div>

        <h1 className="animate-fade-up-1" style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(44px, 7vw, 80px)', fontWeight: '800', lineHeight: '1.05', letterSpacing: '-2.5px', marginBottom: '28px' }}>
          O seu espaço de eventos,<br />
          <span className="gradient-text">organizado de ponta a ponta.</span>
        </h1>

        <p className="animate-fade-up-2" style={{ color: 'var(--text-secondary)', fontSize: '18px', fontWeight: '300', lineHeight: '1.7', maxWidth: '560px', margin: '0 auto 44px' }}>
          Do pedido de orçamento à folha da cozinha: propostas, calendário, convidados e mesas num só lugar, para toda a equipa.
        </p>

        <div className="animate-fade-up-3 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link href="/register" className="btn-primary" style={{ padding: '14px 32px', borderRadius: '10px', fontSize: '15px', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            Experimentar grátis
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
          </Link>
          <Link href="/login" className="btn-ghost" style={{ padding: '14px 32px', borderRadius: '10px', fontSize: '15px' }}>
            Entrar
          </Link>
        </div>
      </section>

      {/* Stats */}
      <section className="max-w-5xl mx-auto px-6 pb-20" style={{ position: 'relative', zIndex: 1 }}>
        <div className="grid grid-cols-3 gap-4 max-w-md mx-auto">
          {stats.map((s, i) => (
            <div key={s.label} className={`text-center animate-fade-up-${i + 2}`}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: '800' }} className="gradient-text">{s.value}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: '12px', marginTop: '4px' }}>{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Feature cards */}
      <section className="max-w-5xl mx-auto px-6 pb-28" style={{ position: 'relative', zIndex: 1 }}>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {features.map((f) => (
            <div key={f.title} className="glass card-hover" style={{ borderRadius: '16px', padding: '28px' }}>
              <div style={{ background: 'var(--teal-glow)', borderRadius: '12px', width: '48px', height: '48px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '20px' }}>
                {f.icon}
              </div>
              <div style={{ display: 'inline-block', background: 'rgba(10,191,188,0.08)', border: '1px solid var(--border)', borderRadius: '99px', padding: '2px 10px', fontSize: '11px', color: 'var(--teal)', fontWeight: '600', marginBottom: '12px', letterSpacing: '0.03em' }}>
                {f.tag}
              </div>
              <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: '700', fontSize: '16px', color: 'var(--text-primary)', marginBottom: '8px' }}>{f.title}</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: '1.6', fontWeight: '300' }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Steps */}
      <section style={{ borderTop: '1px solid var(--border-subtle)', borderBottom: '1px solid var(--border-subtle)', background: 'rgba(17,34,64,0.5)', position: 'relative', zIndex: 1 }} className="py-24 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <h2 style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)', fontSize: 'clamp(28px, 4vw, 40px)', fontWeight: '800', letterSpacing: '-1px', marginBottom: '12px' }}>
            Como funciona
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '15px', fontWeight: '300', marginBottom: '56px' }}>
            Cada evento passa pelos mesmos passos, sem papéis nem folhas soltas.
          </p>
          <div className="grid sm:grid-cols-4 gap-8">
            {steps.map((s) => (
              <div key={s.n} className="text-center">
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '11px', fontWeight: '700', color: 'var(--teal)', letterSpacing: '2px', marginBottom: '16px' }}>{s.n}</div>
                <p style={{ color: 'var(--text-primary)', fontSize: '14px', fontFamily: 'var(--font-display)', fontWeight: '600', marginBottom: '6px' }}>{s.label}</p>
                <p style={{ color: 'var(--text-muted)', fontSize: '12px' }}>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="text-center py-28 px-6" style={{ position: 'relative', zIndex: 1 }}>
        <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: '600px', height: '300px', background: 'radial-gradient(ellipse, rgba(10,191,188,0.08) 0%, transparent 70%)', pointerEvents: 'none' }} />
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(32px, 5vw, 52px)', fontWeight: '800', letterSpacing: '-1.5px', color: 'var(--text-primary)', marginBottom: '12px' }}>
          Menos emails,<br />
          <span className="gradient-text">mais eventos bem feitos.</span>
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '15px', fontWeight: '300', marginBottom: '36px' }}>
          Comece grátis, sem cartão de crédito.
        </p>
        <Link href="/register" className="btn-primary" style={{ padding: '16px 40px', borderRadius: '10px', fontSize: '16px', display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
          Criar conta do espaço
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
        </Link>
      </section>

      {/* Footer */}
      <footer style={{ borderTop: '1px solid var(--border-subtle)', position: 'relative', zIndex: 1 }} className="py-8 px-6">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div style={{ background: 'linear-gradient(135deg, var(--teal), var(--green))', borderRadius: '7px', width: '24px', height: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#0B1628" strokeWidth="2.5" strokeLinecap="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            </div>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: '14px', fontWeight: '700', color: 'var(--text-secondary)' }}>EventsDock</span>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
            © {new Date().getFullYear()} EventsDock. Feito para quintas e espaços de eventos.
          </p>
          <div className="flex items-center gap-6">
            <Link href="/pricing" style={{ color: 'var(--text-muted)', fontSize: '13px' }} className="hover:text-white transition-colors">Preços</Link>
            <Link href="/terms" style={{ color: 'var(--text-muted)', fontSize: '13px' }} className="hover:text-white transition-colors">Termos</Link>
            <Link href="/privacy" style={{ color: 'var(--text-muted)', fontSize: '13px' }} className="hover:text-white transition-colors">Privacidade</Link>
            <Link href="/cookies" style={{ color: 'var(--text-muted)', fontSize: '13px' }} className="hover:text-white transition-colors">Cookies</Link>
            <Link href="/login" style={{ color: 'var(--text-muted)', fontSize: '13px' }} className="hover:text-white transition-colors">Entrar</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
