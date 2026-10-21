import { useEffect, useState } from 'react'
import {
  ArrowUpRight,
  Globe2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react'
import DotGrid from '@/components/ui/dot-grid'
import { profil } from '@/data/profil'
import { useContent } from '../../context/ContentContext'
import './Kontak.css'

const WHATSAPP_NUMBER = '6282165415890'
const MAPS_URL = 'https://maps.app.goo.gl/7QVjJmF8Z7sJepAK6'

const phone =
  profil.identitas.contact.find((item) => item.label === 'Telepon')?.value ??
  '(061) 8229601'
const email =
  profil.identitas.contact.find((item) => item.label === 'Email')?.value ??
  'smkmd08medan@gmail.com'
const website =
  profil.identitas.contact.find((item) => item.label === 'Website')?.value ??
  'smkmuhammadiyah08.sch.id'

const phoneHref = `tel:+62${phone.replace(/\D/g, '').replace(/^0/, '')}`
const whatsappHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
  "Assalamu'alaikum, saya ingin bertanya kepada Humas SMK Muhammadiyah 8 Medan.",
)}`

const channels = [
  {
    label: 'WhatsApp Humas',
    value: '+62 821-6541-5890',
    href: whatsappHref,
    icon: MessageCircle,
    external: true,
  },
  {
    label: 'Telepon sekolah',
    value: phone,
    href: phoneHref,
    icon: Phone,
  },
  {
    label: 'Email',
    value: email,
    href: `mailto:${email}`,
    icon: Mail,
  },
  {
    label: 'Website resmi',
    value: website,
    href: `https://${website}`,
    icon: Globe2,
    external: true,
  },
]

function useDarkTheme() {
  const [isDark, setIsDark] = useState(
    () =>
      typeof document !== 'undefined' &&
      document.documentElement.classList.contains('dark'),
  )

  useEffect(() => {
    const root = document.documentElement
    const sync = () => setIsDark(root.classList.contains('dark'))
    sync()

    const observer = new MutationObserver(sync)
    observer.observe(root, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])

  return isDark
}

export function Kontak() {
  const isDark = useDarkTheme()
  const { addContactMessage } = useContent()
  const [form, setForm] = useState({ name: '', contact: '', message: '' })

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()

    const name = form.name.trim()
    const contact = form.contact.trim()
    const message = form.message.trim()
    if (!name || !message) return

    // Simpan ke tabel suggestions agar muncul di tab Pesan CMS (fire-and-forget).
    addContactMessage({
      name,
      email: contact.includes('@') ? contact : '',
      phone: contact && !contact.includes('@') ? contact : '',
      category: 'Website',
      message,
    }).catch(() => {})

    const reach = contact ? ` Saya dapat dihubungi melalui ${contact}.` : ''
    const text = `Assalamu'alaikum, saya ${name}.${reach}\n\n${message}`
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`

    window.open(url, '_blank', 'noopener,noreferrer')
  }

  return (
    <section
      id="kontak"
      className="kontak"
      aria-labelledby="kontak-title"
    >
      <div className="kontak__dots" aria-hidden="true">
        <DotGrid
          className="kontak__dot-grid"
          baseColor={isDark ? '#2b3546' : '#a99d91'}
          activeColor={isDark ? '#ff6a2b' : '#FE4000'}
          dotSize={4}
          gap={22}
          proximity={150}
          strength={0.85}
          bounce={0.5}
          tension={0.34}
          returnDuration={0.8}
          shockRadius={330}
          shockStrength={4.5}
          swell={0.75}
          stretch={0.55}
          glow={0.55}
          fade={0.15}
          opacity={isDark ? 0.85 : 0.75}
        />
      </div>

      <div className="kontak__inner">
        <div className="kontak__head">
          <div className="kontak__head-main">
            <span className="kontak__eyebrow">Hubungi kami</span>
            <h2 id="kontak-title" className="kontak__title">
              Ada yang bisa <span>kami bantu?</span>
            </h2>
          </div>

          <div className="kontak__head-side">
            <p className="kontak__lead">
              Pertanyaan tentang pendaftaran, program keahlian, atau kunjungan
              sekolah? Sampaikan lewat kanal di bawah. Tim humas kami akan
              merespons pada hari sekolah.
            </p>
            <span className="kontak__status">
              <span className="kontak__status-dot" aria-hidden="true" />
              Humas siap membantu
            </span>
          </div>
        </div>

        <div className="kontak__grid">
          <article className="kontak__card kontak__card--channels">
            <div className="kontak__card-head">
              <span className="kontak__kicker">
                <MessageCircle aria-hidden="true" />
                Kontak langsung
              </span>
              <span className="kontak__index">01</span>
            </div>

            <div className="kontak__channels">
              {channels.map((channel) => (
                <a
                  key={channel.label}
                  className="kontak__channel"
                  href={channel.href}
                  target={channel.external ? '_blank' : undefined}
                  rel={channel.external ? 'noreferrer' : undefined}
                >
                  <span className="kontak__channel-icon">
                    <channel.icon aria-hidden="true" />
                  </span>
                  <span className="kontak__channel-copy">
                    <span className="kontak__channel-label">
                      {channel.label}
                    </span>
                    <strong>{channel.value}</strong>
                  </span>
                  <ArrowUpRight
                    className="kontak__channel-arrow"
                    aria-hidden="true"
                  />
                </a>
              ))}
            </div>

            <a
              className="kontak__address"
              href={MAPS_URL}
              target="_blank"
              rel="noreferrer"
            >
              <span className="kontak__address-icon">
                <MapPin aria-hidden="true" />
              </span>
              <span className="kontak__address-copy">
                <span className="kontak__channel-label">Alamat Sekolah</span>
                <strong>{profil.identitas.address}</strong>
              </span>
              <span className="kontak__address-link">
                Buka peta
                <ArrowUpRight aria-hidden="true" />
              </span>
            </a>

            <p className="kontak__note">
              Layanan administrasi tersedia pada hari sekolah. Untuk kunjungan
              rombongan, silakan hubungi humas terlebih dahulu.
            </p>
          </article>

          <article className="kontak__card kontak__card--form">
            <form className="kontak__form" onSubmit={handleSubmit}>
              <div className="kontak__card-head">
                <span className="kontak__kicker">
                  <Send aria-hidden="true" />
                  Kirim pesan
                </span>
                <span className="kontak__index">02</span>
              </div>

              <h3 className="kontak__form-title">Ceritakan kebutuhan Anda.</h3>
              <p className="kontak__form-lead">
                Isi kolom di bawah, lalu lanjutkan percakapan melalui WhatsApp
                Humas.
              </p>

              <div className="kontak__fields">
                <label className="kontak__field">
                  <span>Nama</span>
                  <input
                    type="text"
                    name="name"
                    autoComplete="name"
                    placeholder="Nama lengkap"
                    required
                    value={form.name}
                    onChange={(event) => updateField('name', event.target.value)}
                  />
                </label>

                <label className="kontak__field">
                  <span>
                    Email / WhatsApp
                    <em>opsional</em>
                  </span>
                  <input
                    type="text"
                    name="contact"
                    autoComplete="email"
                    placeholder="Cara menghubungi Anda"
                    value={form.contact}
                    onChange={(event) =>
                      updateField('contact', event.target.value)
                    }
                  />
                </label>
              </div>

              <label className="kontak__field kontak__field--message">
                <span>Pesan</span>
                <textarea
                  name="message"
                  rows={4}
                  placeholder="Tulis pertanyaan atau kebutuhan Anda..."
                  required
                  value={form.message}
                  onChange={(event) =>
                    updateField('message', event.target.value)
                  }
                />
              </label>

              <button type="submit" className="kontak__submit">
                Kirim via WhatsApp
                <ArrowUpRight aria-hidden="true" />
              </button>

              <p className="kontak__form-note">
                Pesan akan dibuka di WhatsApp. Tidak ada data yang disimpan di
                situs ini.
              </p>
            </form>
          </article>
        </div>
      </div>
    </section>
  )
}
