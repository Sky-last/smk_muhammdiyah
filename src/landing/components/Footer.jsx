import { useContent } from '../../context/ContentContext'
import './Footer.css'

const navigation = [
  { label: 'Beranda', href: '#' },
  { label: 'Profil Sekolah', href: '#' },
  { label: 'Kurikulum', href: '#' },
  { label: 'Fasilitas', href: '#fasilitas' },
  { label: 'Ekstrakurikuler', href: '#ekstrakurikuler' },
  { label: 'Galeri', href: '#galeri' },
]

const programs = [
  { label: 'Akuntansi', href: '#' },
  { label: 'Desain Komunikasi Visual', href: '#' },
  { label: 'Teknik Komputer & Jaringan', href: '#' },
  { label: 'Teknik Bisnis Sepeda Motor', href: '#' },
]

export function Footer() {
  const year = new Date().getFullYear()
  const { schoolInfo } = useContent()
  const name = schoolInfo?.name || 'SMK Muhammadiyah 8 Medan'
  const address = schoolInfo?.address || 'Jl. Pelajar, Medan, Sumatera Utara'
  const email = schoolInfo?.email || 'humas@smkm8medan.sch.id'

  return (
    <footer className="relative w-full overflow-hidden border-t border-white/20 bg-[var(--color-primary)] text-white/80 dark:border-white/10 dark:bg-[#0a0a0a] dark:text-neutral-400">
      <div className="footer-grid pointer-events-none absolute inset-0" />

      <div className="relative z-10 mx-auto flex max-w-6xl flex-col gap-12 px-6 pt-16 md:px-10 md:pt-20">
        <div className="flex flex-col gap-10 md:flex-row md:justify-between">
          <div className="max-w-xs">
            <p className="text-sm font-semibold tracking-[0.2em] text-white">
              SMKM 8 MEDAN
            </p>
            <p className="mt-4 text-sm leading-relaxed text-white/80 dark:text-neutral-500">
              {name} — membentuk generasi terampil, siap
              bersaing di dunia kerja, dan berkarakter.
            </p>
          </div>

          <nav className="grid grid-cols-2 gap-x-12 gap-y-10 sm:grid-cols-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-white/90 dark:text-neutral-300">
                Navigasi
              </p>
              <ul className="mt-4 space-y-2 text-sm">
                {navigation.map((item) => (
                  <li key={item.label}>
                    <a
                      href={item.href}
                      className="text-white/75 transition-colors hover:text-white dark:text-neutral-500 dark:hover:text-white"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-white/90 dark:text-neutral-300">
                Program Keahlian
              </p>
              <ul className="mt-4 space-y-2 text-sm">
                {programs.map((item) => (
                  <li key={item.label}>
                    <a
                      href={item.href}
                      className="text-white/75 transition-colors hover:text-white dark:text-neutral-500 dark:hover:text-white"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <p className="text-xs font-semibold uppercase tracking-widest text-white/90 dark:text-neutral-300">
                Kontak
              </p>
              <ul className="mt-4 space-y-2 text-sm text-white/80 dark:text-neutral-500">
                <li>{address}</li>
                <li>
                  <a
                    href={`mailto:${email}`}
                    className="transition-colors hover:text-white dark:hover:text-white"
                  >
                    {email}
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="transition-colors hover:text-white dark:hover:text-white"
                  >
                    Instagram
                  </a>
                </li>
              </ul>
            </div>
          </nav>
        </div>

        <div className="flex flex-col gap-3 border-t border-white/20 pt-6 text-xs text-white/65 md:flex-row md:items-center md:justify-between dark:border-white/10 dark:text-neutral-600">
          <p>© {year} {name}. Seluruh hak cipta dilindungi.</p>
          <div className="flex gap-6">
            <a href="#" className="transition-colors hover:text-white dark:hover:text-white">
              Kebijakan Privasi
            </a>
            <a href="#" className="transition-colors hover:text-white dark:hover:text-white">
              Syarat & Ketentuan
            </a>
          </div>
        </div>
      </div>

      <div className="footer-wordmark px-4 pb-[0.06em] pt-8 md:pt-12">
        SMKM 8 MEDAN
      </div>
    </footer>
  )
}
