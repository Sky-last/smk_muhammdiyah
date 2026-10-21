import { useEffect, useRef, useState } from 'react'
import { useInView } from 'motion/react'
import { Grip, Move, RotateCcw } from 'lucide-react'
import {
  DraggableCardBody,
  DraggableCardContainer,
} from '@/components/ui/draggable-card'
import { galeri as staticGaleri } from '@/data/galeri'
import { useContent } from '../../context/ContentContext'
import './Galeri.css'

const layers = [20, 40, 10, 50, 30]

export function Galeri() {
  const { galeri } = useContent()
  const items = galeri?.length ? galeri : staticGaleri
  const sectionRef = useRef(null)
  const inView = useInView(sectionRef, { amount: 0.2 })
  const hasEntered = useRef(false)
  const [resetKey, setResetKey] = useState(0)

  useEffect(() => {
    if (inView) {
      hasEntered.current = true
      return
    }
    if (hasEntered.current) setResetKey((key) => key + 1)
  }, [inView])

  return (
    <section
      id="galeri"
      ref={sectionRef}
      className="galeri"
      aria-labelledby="galeri-title"
    >
      <div className="galeri__inner">
        <div className="galeri__head">
          <span className="galeri__eyebrow">Galeri</span>
          <h2 id="galeri-title" className="galeri__title">
            Jejak kegiatan, <span>cerita</span> yang hidup
          </h2>
          <p className="galeri__lead">
            Kumpulan momen dari kelas, workshop, dan kegiatan sekolah — dari
            prestasi hingga keseharian.
          </p>
        </div>

        <DraggableCardContainer className="galeri__stage">
          {items.map((item, index) => (
            <DraggableCardBody
              key={`${resetKey}-${item.id}`}
              rotate={item.rotate}
              zIndex={layers[index] ?? 10}
              className={`galeri-card galeri-card--${index + 1}`}
            >
              <span className="galeri-card__tape" aria-hidden="true" />
              <img
                src={item.image}
                alt={item.title}
                loading="lazy"
                draggable={false}
                className="galeri-card__img"
              />
              <div className="galeri-card__meta">
                <div className="galeri-card__row">
                  <span className="galeri-card__category">
                    {item.category}
                  </span>
                  <Grip
                    className="galeri-card__grip"
                    aria-hidden="true"
                  />
                </div>
                <p className="galeri-card__title">{item.title}</p>
                <span className="galeri-card__date">{item.date}</span>
              </div>
            </DraggableCardBody>
          ))}
        </DraggableCardContainer>

        <div className="galeri__footer">
          <span className="galeri__hint">
            <Move aria-hidden="true" />
            Tarik kartu untuk menjelajah. Posisi dirapikan otomatis saat
            section ditinggalkan.
          </span>
          <button
            type="button"
            onClick={() => setResetKey((key) => key + 1)}
            className="galeri__reset"
          >
            <RotateCcw aria-hidden="true" />
            Rapikan
          </button>
        </div>
      </div>
    </section>
  )
}
