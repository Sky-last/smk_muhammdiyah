import { useRef } from 'react'
import { useInView } from 'motion/react'
import { ArrowUpRight, Calculator, Network, Palette, Wrench } from 'lucide-react'
import { GlowingEffect } from '@/components/ui/glowing-effect'
import { programKeahlian } from '@/data/program'
import './ProgramKeahlian.css'

const icons = {
  network: Network,
  palette: Palette,
  calculator: Calculator,
  wrench: Wrench,
}

export function ProgramKeahlian() {
  const stageRef = useRef(null)
  const inView = useInView(stageRef, { amount: 0.35 })

  return (
    <section id="program" className="program" aria-labelledby="program-title">
      <div className="program__inner">
        <div className="program__head">
          <span className="program__eyebrow">Program Keahlian</span>
          <h2 id="program-title" className="program__title">
            Empat jurusan, satu arah: <span>siap kerja</span>
          </h2>
          <p className="program__lead">
            Pilih jalur yang paling sesuai dengan minatmu. Setiap program
            dibekali praktik industri dan guru produktif berpengalaman.
          </p>
        </div>

        <div
          ref={stageRef}
          className={`program-stage${inView ? ' is-open' : ''}`}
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
                  zIndex: 40 - index,
                }}
              >
                <div className="program-card__aura" aria-hidden="true" />
                <div className="program-card__top">
                  <span className="program-card__icon">
                    <Icon aria-hidden="true" />
                  </span>
                  <span className="program-card__badge">
                    {program.shortName}
                  </span>
                </div>
                <div className="program-card__media">
                  <img
                    className={program.imageInvert ? 'is-inverted' : undefined}
                    src={program.image}
                    alt={`Ilustrasi ${program.name}`}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <div className="program-card__spacer" />
                <h3 className="program-card__name">{program.name}</h3>
                <p className="program-card__desc">{program.description}</p>
                <ul className="program-card__features">
                  {program.features.map((feature) => (
                    <li key={feature}>{feature}</li>
                  ))}
                </ul>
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
