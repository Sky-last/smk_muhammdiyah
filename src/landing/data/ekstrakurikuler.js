const waNumber = '+6282165415890'

function waLink(name) {
  const text = encodeURIComponent(
    `Assalamu'alaikum saya ingin bertanya tentang ekstrakurikuler '${name}' di SMK Muhammadiyah 8 Medan.`,
  )
  return `https://wa.me/${waNumber}?text=${text}`
}

export const ekstrakurikuler = [
  {
    id: 'band',
    name: 'Band',
    category: 'Seni Musik',
    description:
      'Pengembangan minat dan bakat musik siswa dengan peralatan musik modern.',
    schedule: 'Sabtu, 14.00 - 16.00',
    icon: 'music',
    accent: '#8B5CF6',
    image: '/images/ekskul/band.jpg',
    href: waLink('Band'),
  },
  {
    id: 'tapak-suci',
    name: 'Tapak Suci',
    category: 'Bela Diri',
    description:
      'Seni bela diri khas Muhammadiyah berprestasi dan pembentukan raga kuat.',
    schedule: 'Jumat, 15.00 - 17.00',
    icon: 'shield',
    accent: '#22C55E',
    image: '/images/ekskul/tapak-suci.jpg',
    href: waLink('Tapak Suci'),
  },
  {
    id: 'paskibra',
    name: 'Paskibra',
    category: 'Kedisiplinan',
    description:
      'Pelatihan kedisiplinan dan baris-berbaris untuk upacara dan lomba.',
    schedule: 'Kamis, 15.00 - 17.00',
    icon: 'flag',
    accent: '#EF4444',
    image: '/images/ekskul/paskibra.jpg',
    href: waLink('Paskibra'),
  },
  {
    id: 'futsal',
    name: 'Futsal',
    category: 'Olahraga',
    description:
      'Olahraga futsal kompetitif melatih fisik, strategi, dan kerja sama tim.',
    schedule: 'Sabtu, 08.00 - 10.00',
    icon: 'goal',
    accent: '#F59E0B',
    image: '/images/ekskul/futsal.jpg',
    href: waLink('Futsal'),
  },
]
