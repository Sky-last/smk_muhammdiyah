import AccordionGallery from '@/components/ui/accordion-gallery'
import { ekstrakurikuler } from '@/data/ekstrakurikuler'
import { useContent } from '../../context/ContentContext'
import './Ekstrakurikuler.css'

function waLink(number, schoolName, name) {
  const digits = String(number || '').replace(/\D/g, '')
  if (!digits) return '#ekstrakurikuler'
  const text = encodeURIComponent(
    `Assalamu'alaikum saya ingin bertanya tentang ekstrakurikuler '${name}' di ${schoolName}.`,
  )
  return `https://wa.me/${digits}?text=${text}`
}

export function Ekstrakurikuler() {
  const { eskul, schoolInfo, sectionCopy } = useContent()
  const c = sectionCopy?.eskul || {}
  const source = eskul?.length ? eskul : ekstrakurikuler
  const whatsapp = schoolInfo?.whatsapp || schoolInfo?.hotlineRaw || ''
  const schoolName = schoolInfo?.name || 'SMK Muhammadiyah 8 Medan'
  const items = source.map((item, i) => ({
    image: item.image || ekstrakurikuler[i % ekstrakurikuler.length].image,
    label: item.name,
    link: item.href || waLink(whatsapp, schoolName, item.name),
    target: '_blank',
    rel: 'noreferrer',
    alt: `Ekstrakurikuler ${item.name} ${schoolName}`,
  }))

  return (
    <section
      id="ekstrakurikuler"
      className="ekskul"
      aria-labelledby="ekskul-title"
    >
      <div className="ekskul__inner">
        <div className="ekskul__head">
          <span className="ekskul__eyebrow">{c.eyebrow}</span>
          <h2 id="ekskul-title" className="ekskul__title">
            {c.titleStart} <span>{c.titleAccent}</span> {c.titleEnd}
          </h2>
          <p className="ekskul__lead">{c.lead}</p>
        </div>

        <AccordionGallery
          items={items}
          className="ekskul__accordion"
          defaultIndex={0}
          accentColor="#FE4000"
          overlayColor="#060910"
          textColor="#ffffff"
          height={480}
          gap={12}
          radius={24}
          expandRatio={0.5}
          tilt={6}
          parallax={0.5}
          duration={0.65}
          trigger="hover"
          grayscale
          showLabels
        />

        <p className="ekskul__hint">
          Arahkan kursor ke panel, lalu klik panel aktif untuk bertanya via
          WhatsApp.
        </p>
      </div>
    </section>
  )
}
