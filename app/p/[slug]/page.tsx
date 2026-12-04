// app/p/[slug]/page.tsx — página pública do espaço com formulário de pedido.
// Pode ser incorporada no site do espaço com ?embed=1 (sem cabeçalho).
import { notFound } from 'next/navigation'
import { createAdminClient } from '@/lib/supabase/server'
import LeadForm from './LeadForm'

type Props = {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ embed?: string }>
}

async function getVenue(slug: string) {
  const admin = createAdminClient()
  const { data } = await admin
    .from('venues')
    .select('name, slug, city, description, capacity_max, phone, website')
    .eq('slug', slug)
    .maybeSingle()
  return data
}

export default async function PublicVenuePage({ params, searchParams }: Props) {
  const { slug } = await params
  const { embed } = await searchParams
  const venue = await getVenue(slug)
  if (!venue) notFound()
  const isEmbed = embed === '1'

  return (
    <div style={{ minHeight: isEmbed ? undefined : '100vh', background: isEmbed ? 'transparent' : '#f7f5f2', color: '#1f2937', fontFamily: 'var(--font-body)', padding: isEmbed ? '0' : '48px 20px' }}>
      <div style={{ maxWidth: '560px', margin: '0 auto' }}>
        {!isEmbed && (
          <header style={{ marginBottom: '28px', textAlign: 'center' }}>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '30px', fontWeight: 700, marginBottom: '6px' }}>{venue.name}</h1>
            <p style={{ color: '#6b7280', fontSize: '14px' }}>
              {[venue.city, venue.capacity_max ? `até ${venue.capacity_max} convidados` : null].filter(Boolean).join(' · ')}
            </p>
            {venue.description && (
              <p style={{ color: '#4b5563', fontSize: '15px', lineHeight: 1.6, marginTop: '16px' }}>{venue.description}</p>
            )}
          </header>
        )}
        <div style={{ background: '#fff', borderRadius: '16px', padding: '28px', boxShadow: isEmbed ? 'none' : '0 1px 3px rgba(0,0,0,0.08)', border: '1px solid #e5e7eb' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 700, marginBottom: '4px' }}>Pedir orçamento</h2>
          <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '20px' }}>Respondemos o mais rápido possível.</p>
          <LeadForm venueSlug={venue.slug} />
        </div>
        {!isEmbed && (
          <p style={{ textAlign: 'center', color: '#9ca3af', fontSize: '12px', marginTop: '20px' }}>Com tecnologia EventsDock</p>
        )}
      </div>
    </div>
  )
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  const venue = await getVenue(slug)
  return {
    title: venue ? `Pedir orçamento: ${venue.name}` : 'Espaço não encontrado',
    description: venue?.description ?? undefined,
  }
}
