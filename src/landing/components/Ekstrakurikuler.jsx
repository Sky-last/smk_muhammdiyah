import AccordionGallery from '@/components/ui/accordion-gallery'
import { ekstrakurikuler } from '@/data/ekstrakurikuler'
import { useContent } from '../../context/ContentContext'
import './Ekstrakurikuler.css'

function waLink(name) {
  const text = encodeURIComponent(
    `Assalamu'alaikum saya ingin bertanya tentang ekstrakurikuler '${name}' di SMK Muhammadiyah 8 Medan.`,
  )
  return `https://wa.me/+6282165415890?text=${text}`
}

export function Ekstrakurikuler() {
  const { eskul } = useContent()
  const source = eskul?.length ? eskul : ekstrakurikuler
  const items = source.map((item, i) => ({
    image: item.image || ekstrakurikuler[i % ekstrakurikuler.length].image,
    label: item.name,
    link: item.href || waLink(item.name),
    target: '_blank',
    rel: 'noreferrer',
    alt: `Ekstrakurikuler ${item.name} SMK Muhammadiyah 8 Medan`,
  }))

  return (
    <section
      id="ekstrakurikuler"
      className="ekskul"
      aria-labelledby="ekskul-title"
    >
      <div className="ekskul__inner">
        <div className="ekskul__head">
          <span className="ekskul__eyebrow">Ekstrakurikuler</span>
          <h2 id="ekskul-title" className="ekskul__title">
            Ruang untuk <span>tumbuh</span> dan berprestasi
          </h2>
          <p className="ekskul__lead">
            Dari panggung musik hingga lapangan futsal, temukan kegiatan yang
            membuat minat dan bakatmu berkembang bersama teman-teman.
          </p>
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
