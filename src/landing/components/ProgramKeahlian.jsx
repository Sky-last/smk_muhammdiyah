import { useRef } from 'react'
import { useInView } from 'motion/react'
import { ArrowUpRight, Calculator, Network, Palette, Wrench } from 'lucide-react'
import { GlowingEffect } from '@/components/ui/glowing-effect'
import { programKeahlian as staticPrograms } from '@/data/program'
import { useContent } from '../../context/ContentContext'
import './ProgramKeahlian.css'

const icons = {
  network: Network,
  palette: Palette,
  calculator: Calculator,
  wrench: Wrench,
}

const iconByCode = { tkj: 'network', dkv: 'palette', akl: 'calculator', tbsm: 'wrench' }
const invertByCode = { akl: true, tbsm: true }

function waLink(number, name) {
  const digits = String(number || '').replace(/\D/g, '')
  if (!digits) return '#program'
  const text = encodeURIComponent(
    `Assalamu'alaikum saya ingin bertanya, apakah pendaftaran untuk jurusan '${name}' masih terbuka?`,
  )
  return `https://wa.me/${digits}?text=${text}`
}

function iconFor(m, code) {
  const fromDb = String(m.icon || '').toLowerCase()
  return icons[fromDb] ? fromDb : (iconByCode[code] || 'network')
}

function mapMajorToProgram(m, whatsapp) {
  const code = String(m.code || m.id || '').toLowerCase()
  return {
    id: m.id,
    shortName: m.code || code.toUpperCase(),
    name: m.name || 'Program Keahlian',
    description: m.description || m.tagline || '',
    features: (m.curriculum || []).slice(0, 4),
    icon: iconFor(m, code),
    accent: m.color || '#38BDF8',
    image: m.facilityImage || m.image || '/images/hero-bg.jpg',
    imageStyle: m.imageStyle === 'full' ? 'full' : 'icon',
    imageInvert: invertByCode[code] || false,
    href: waLink(whatsapp, m.name),
  }
}

const FALLBACK_IMAGE = '/images/hero-bg.jpg'

export function ProgramKeahlian() {
  const stageRef = useRef(null)
  const inView = useInView(stageRef, { amount: 0.35 })
  const { majors, schoolInfo, sectionCopy } = useContent()
  const programKeahlian = majors?.length
    ? majors.map((m) => mapMajorToProgram(m, schoolInfo?.whatsapp || schoolInfo?.hotlineRaw))
    : staticPrograms
  const midIndex = (programKeahlian.length - 1) / 2
  const c = sectionCopy?.program || {}

  return (
    <section id="program" className="program" aria-labelledby="program-title">
      <div className="program__inner">
        <div className="program__head">
          <span className="program__eyebrow">{c.eyebrow}</span>
          <h2 id="program-title" className="program__title">
            {c.titleStart} <span>{c.titleAccent}</span> {c.titleEnd}
          </h2>
          <p className="program__lead">{c.lead}</p>
        </div>

        <div
          ref={stageRef}
          className={`program-stage${inView ? ' is-open' : ''}`}
          style={{
            '--count': programKeahlian.length,
            '--mid': midIndex,
          }}
        >
          {programKeahlian.map((program, index) => {
            const Icon = icons[program.icon]

            return (
              <article
                key={program.id}
                className="program-card"
                style={{
                  '--i': index,
                  '--program-accent': program.accent,
                  zIndex: Math.round(40 - Math.abs(index - midIndex)),
                }}
              >
                <div className="program-card__aura" aria-hidden="true" />
                <div className="program-card__top">
                  <span className="program-card__icon">
                    <Icon aria-hidden="true" />
                  </span>
                  <span className="program-card__badge" title={program.shortName}>
                    {program.shortName}
                  </span>
                </div>
                <div
                  className={`program-card__media${program.imageStyle === 'full' ? ' is-full' : ''}`}
                >
                  <img
                    className={program.imageStyle !== 'full' && program.imageInvert ? 'is-inverted' : undefined}
                    src={program.image}
                    alt={`Ilustrasi ${program.name}`}
                    loading="lazy"
                    decoding="async"
                    onError={(event) => {
                      const img = event.currentTarget
                      if (img.dataset.fallback === 'true') return
                      img.dataset.fallback = 'true'
                      img.src = FALLBACK_IMAGE
                    }}
                  />
                </div>
                <div className="program-card__spacer" />
                <h3 className="program-card__name">{program.name}</h3>
                {program.description ? (
                  <p className="program-card__desc">{program.description}</p>
                ) : null}
                {program.features.length > 0 ? (
                  <ul className="program-card__features">
                    {program.features.map((feature) => (
                      <li key={feature}>{feature}</li>
                    ))}
                  </ul>
                ) : null}
                <a
                  className="program-card__cta"
                  href={program.href}
                  target="_blank"
                  rel="noreferrer"
                >
                  Info Pendaftaran
                  <ArrowUpRight aria-hidden="true" />
                </a>
                <GlowingEffect
                  spread={40}
                  glow
                  disabled={false}
                  proximity={70}
                  inactiveZone={0.01}
                  borderWidth={2}
                />
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
