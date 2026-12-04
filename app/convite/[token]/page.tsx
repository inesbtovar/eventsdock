// app/convite/[token]/page.tsx — aceitar convite para a equipa de um espaço
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import AcceptInviteButton from './AcceptInviteButton'

type Props = { params: Promise<{ token: string }> }

const box = { borderRadius: '20px', padding: '40px', width: '100%', maxWidth: '440px', textAlign: 'center' } as const
const h1 = { fontFamily: 'var(--font-display)', fontSize: '24px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '12px' } as const
const p = { color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 300, lineHeight: 1.6, marginBottom: '24px' } as const

export default async function InvitePage({ params }: Props) {
  const { token } = await params
  const supabase = await createClient()
  const { data: preview } = await supabase.rpc('get_invite_preview', { p_token: token }).maybeSingle<{
    venue_name: string; email: string; accepted: boolean
  }>()
  const { data: { user } } = await supabase.auth.getUser()
  const back = encodeURIComponent(`/convite/${token}`)

  let content: React.ReactNode
  if (!preview || preview.accepted) {
    content = (
      <>
        <h1 style={h1}>Convite inválido</h1>
        <p style={p}>Este convite já foi usado ou foi cancelado. Peça um novo convite ao dono do espaço.</p>
        <Link href="/dashboard" style={{ color: 'var(--teal)', fontSize: '14px' }}>Ir para o painel →</Link>
      </>
    )
  } else if (!user) {
    content = (
      <>
        <h1 style={h1}>Junte-se a {preview.venue_name}</h1>
        <p style={p}>Crie uma conta ou inicie sessão com <strong style={{ color: 'var(--teal)' }}>{preview.email}</strong> para aceitar.</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <Link href={`/register?redirectTo=${back}&email=${encodeURIComponent(preview.email)}`} className="btn-primary" style={{ padding: '13px', borderRadius: '10px', fontSize: '15px', textDecoration: 'none' }}>
            Criar conta
          </Link>
          <Link href={`/login?redirectTo=${back}`} style={{ color: 'var(--teal)', fontSize: '14px' }}>Já tenho conta</Link>
        </div>
      </>
    )
  } else if (user.email?.toLowerCase() !== preview.email.toLowerCase()) {
    content = (
      <>
        <h1 style={h1}>Conta diferente</h1>
        <p style={p}>
          Este convite é para <strong>{preview.email}</strong>, mas tem sessão iniciada como <strong>{user.email}</strong>.
          Termine sessão e entre com o email do convite.
        </p>
      </>
    )
  } else {
    content = (
      <>
        <h1 style={h1}>Junte-se a {preview.venue_name}</h1>
        <p style={p}>Vai passar a ver e gerir os eventos deste espaço.</p>
        <AcceptInviteButton token={token} />
      </>
    )
  }

  return (
    <div className="min-h-screen grid-bg" style={{ background: 'var(--navy)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px', fontFamily: 'var(--font-body)' }}>
      <div className="glass animate-fade-up" style={box}>{content}</div>
    </div>
  )
}
