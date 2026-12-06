// app/event/[slug]/page.tsx
import { createAdminClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import TemplateElegant from '@/components/templates/TemplateElegant'
import TemplateRustic from '@/components/templates/TemplateRustic'
import TemplateModern from '@/components/templates/TemplateModern'

type Props = { params: Promise<{ slug: string }> }

export default async function PublicEventPage({ params }: Props) {
  const { slug } = await params
  const admin = createAdminClient()

  const { data: event } = await admin
    .from('events')
    // Colunas explícitas: a página pública só recebe o que mostra (nada de ids de conta/espaço).
    .select('id, name, slug, date, location, description, template, template_config, cover_image, is_published, created_at')
    .eq('slug', slug)
    .eq('is_published', true)
    .single()

  if (!event) notFound()

  const templates: Record<string, React.ComponentType<any>> = {
    elegant: TemplateElegant,
    rustic: TemplateRustic,
    modern: TemplateModern,
  }

  const Template = templates[event.template] ?? TemplateElegant

  return <Template event={event} />
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  const admin = createAdminClient()

  const { data: event } = await admin
    .from('events')
    .select('name, description')
    .eq('slug', slug)
    .eq('is_published', true)
    .maybeSingle()

  return {
    title: event?.name ?? 'Convite',
    description: event?.description ?? 'Está convidado(a)!',
  }
}
