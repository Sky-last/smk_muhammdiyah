import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { ASSETS } from '../data/assets';
import { SCHOOL_INFO, MAJORS_DATA, TEACHERS_DATA, SHOWCASE_EPISODES } from '../data/schoolData';

const majorImages = {
  TKJ: ASSETS.majors.tkj,
  DKV: ASSETS.majors.dkv,
  AKL: ASSETS.majors.akl,
  TBSM: ASSETS.majors.tsm,
};

const rupiah = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');

const mapMajor = (m) => ({
  id: m.kode.toLowerCase(),
  code: m.kode,
  name: m.nama,
  tagline: m.tagline,
  color: m.warna,
  colorSoft: m.warna_soft,
  icon: m.ikon,
  registrationFee: m.biaya_pendaftaran,
  monthlySpp: m.spp_bulanan,
  registrationFormatted: rupiah(m.biaya_pendaftaran),
  sppFormatted: rupiah(m.spp_bulanan) + ' / bulan',
  image: majorImages[m.kode],
  facilityImage: m.foto_url || majorImages[m.kode],
  description: m.deskripsi,
  curriculum: m.kurikulum || [],
  facilities: m.fasilitas || [],
  careers: m.karir || [],
  certifications: m.sertifikasi || [],
});

const mapTeacher = (t) => ({
  id: t.id,
  name: t.nama,
  role: t.jabatan,
  department: t.department,
  image: t.foto_url,
  certifications: t.sertifikasi || [],
  bio: t.bio,
  hours: t.jam_kerja,
  email: t.email,
});

const mapEskul = (e) => ({
  id: e.id,
  name: e.nama,
  category: e.kategori,
  color: e.warna,
  colorSoft: e.warna_soft,
  description: e.deskripsi,
  schedule: e.jadwal,
  coach: e.pembina,
  achievements: e.prestasi,
  members: e.jumlah_anggota,
  maxMembers: e.max_anggota,
});

const mapFacility = (f) => ({
  id: f.id,
  title: f.judul,
  category: f.kategori,
  image: f.image_url,
  specs: f.specs,
  description: f.deskripsi,
  tags: f.tags || [],
  badge: f.badge,
});

const mapVideo = (v) => ({
  id: v.id,
  epNumber: v.episode_no ? `Ep. ${String(v.episode_no).padStart(2, '0')}` : '',
  title: v.judul,
  creator: v.kreator,
  duration: v.durasi_text,
  description: v.deskripsi,
  software: v.software || [],
  image: v.thumbnail_url,
});

const mapGallery = (g) => ({
  id: g.id,
  title: g.judul,
  category: g.kategori,
  date: g.tanggal,
  description: g.deskripsi,
  image: g.image_url,
  rotate: Number(g.rotate) || 0,
  sort_order: g.sort_order,
  is_active: g.is_active,
});

const mapPpdb = (p) => ({
  id: p.id,
  date: p.created_at,
  fullName: p.nama_lengkap,
  nisn: p.nisn,
  phone: p.no_hp,
  schoolOrigin: p.asal_sekolah,
  major: p.majors?.kode?.toLowerCase(),
  majorName: p.majors?.nama,
  status:
    p.status === 'baru' ? 'Baru Masuk'
    : p.status === 'menunggu_verifikasi' ? 'Menunggu Verifikasi'
    : p.status === 'diterima' ? 'Diterima'
    : 'Ditolak',
  _rawStatus: p.status,
});

const mapMessage = (s) => ({
  id: s.id,
  date: s.created_at,
  name: s.nama,
  email: s.email,
  phone: s.no_hp,
  category: s.kategori,
  message: s.pesan,
});

export const HERO_DEFAULTS = {
  eyebrow: 'SMK Pusat Keunggulan',
  titleLine1: 'Tempat Tumbuhnya',
  titleAccent: 'Generasi Hebat',
  titleLine2: 'Masa Depan',
  desc: 'SMK Muhammadiyah 8 Medan hadir untuk mencetak lulusan yang cerdas, kreatif, religius, siap kerja, santun, mandiri, dan inovatif.',
  ctaLabel: 'Daftar PPDB 2026',
  videoLabel: 'Tonton\nVideo Profil',
  videoUrl: '/profil.mp4',
  stats: [
    { value: '4', label: 'Program Keahlian' },
    { value: 'Terakreditasi', label: 'Pendidikan Berkualitas' },
    { value: 'Siap Kerja', label: 'Masa Depan Lebih Baik' },
  ],
  scriptWords: ['Cerdas,', 'Kreatif,', 'Religius'],
  backgroundImage: '',
};

const ContentContext = createContext(null);

export function ContentProvider({ children }) {
  const [content, setContent] = useState({
    schoolInfo: SCHOOL_INFO,
    profileExtras: {
      visi: '', misi: [], tujuan: '',
      sejarahJudul: '', sejarahParagraf: [], sejarahMilestones: [],
      kepsekSambutan: '', kepsekPesan: [],
    },
    hero: HERO_DEFAULTS,
    majors: MAJORS_DATA,
    teachers: TEACHERS_DATA,
    eskul: [],
    facilities: [],
    galeri: [],
    showcase: SHOWCASE_EPISODES,
  });
  const [ppdbSubmissions, setPpdbSubmissions] = useState([]);
  const [contactMessages, setContactMessages] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    setLoading(true);

    const [
      settingsRes,
      majorsRes,
      teachersRes,
      eskulRes,
      facilitiesRes,
      videosRes,
      galleryRes,
    ] = await Promise.all([
      supabase.from('site_settings').select('key, value'),
      supabase.from('majors').select('*').eq('is_active', true).order('kode'),
      supabase.from('teachers').select('*').eq('is_active', true).order('sort_order'),
      supabase.from('eskul').select('*').eq('is_active', true).order('nama'),
      supabase.from('facilities').select('*').eq('is_active', true).order('sort_order'),
      supabase.from('videos').select('*').eq('is_published', true).eq('kategori', 'showreel').order('sort_order'),
      supabase.from('gallery').select('*').eq('is_active', true).order('sort_order'),
    ]);

    const settings = {};
    (settingsRes.data || []).forEach((r) => { settings[r.key] = r.value; });

    const schoolInfo = {
      ...SCHOOL_INFO,
      hotline: settings.topbar?.hotline || SCHOOL_INFO.hotline,
      npsn: settings.topbar?.npsn || SCHOOL_INFO.npsn,
      address: settings.kontak?.alamat || SCHOOL_INFO.address,
      operatingHours: settings.kontak?.jam_pelayanan || SCHOOL_INFO.operatingHours,
      principal: (settings.profil?.kepala_sekolah && settings.profil.kepala_sekolah !== 'Luliadi, M.Pd')
        ? settings.profil.kepala_sekolah
        : SCHOOL_INFO.principal,
      principalPhoto: SCHOOL_INFO.principalPhoto,
    };

    const rawTeachers = (teachersRes.data || []).map(mapTeacher);
    const mappedTeachers = rawTeachers.map((t) => {
      if (t.name.includes('Sulastri')) {
        return { ...t, role: 'Kepala Sekolah', image: t.image || ASSETS.teachers.umiSulastri };
      }
      if (t.name.includes('Luliadi') && t.role === 'Kepala Sekolah') {
        return { ...t, role: 'Wakil Kepala Sekolah & Pengajar Senior' };
      }
      return t;
    });
    if (mappedTeachers.length > 0) {
      mappedTeachers.sort((a, b) => (a.role === 'Kepala Sekolah' ? -1 : b.role === 'Kepala Sekolah' ? 1 : 0));
    }

    setContent({
      schoolInfo,
      profileExtras: {
        visi: settings.profil?.visi || '',
        misi: settings.profil?.misi || [],
        tujuan: settings.profil?.tujuan || '',
        sejarahJudul: settings.profil?.sejarah_judul || '',
        sejarahParagraf: settings.profil?.sejarah_paragraf || [],
        sejarahMilestones: settings.profil?.sejarah_milestones || [],
        kepsekSambutan: settings.profil?.kepsek_sambutan || '',
        kepsekPesan: settings.profil?.kepsek_pesan || [],
      },
      hero: { ...HERO_DEFAULTS, ...(settings.hero || {}) },
      majors: (majorsRes.data && majorsRes.data.length > 0) ? majorsRes.data.map(mapMajor) : MAJORS_DATA,
      teachers: (mappedTeachers && mappedTeachers.length > 0) ? mappedTeachers : TEACHERS_DATA,
      eskul: (eskulRes.data || []).map(mapEskul),
      facilities: (facilitiesRes.data || []).map(mapFacility),
      galeri: (galleryRes.data || []).map(mapGallery),
      showcase: (videosRes.data && videosRes.data.length > 0) ? videosRes.data.map(mapVideo) : SHOWCASE_EPISODES,
    });

    const ppdbRes = await supabase
      .from('ppdb_registrations')
      .select('*, majors(kode, nama)')
      .order('created_at', { ascending: false });
    if (!ppdbRes.error) setPpdbSubmissions((ppdbRes.data || []).map(mapPpdb));

    const msgRes = await supabase
      .from('suggestions')
      .select('*')
      .order('created_at', { ascending: false });
    if (!msgRes.error) setContactMessages((msgRes.data || []).map(mapMessage));

    setLoading(false);
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // PPDB & pesan masuk hanya bisa dibaca admin (RLS), jadi saat app dibuka
  // dalam keadaan anonim hasilnya kosong. Muat ulang tiap sesi berubah.
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') fetchAll();
    });
    return () => sub.subscription.unsubscribe();
  }, [fetchAll]);

  const updateSiteSetting = async (key, patch) => {
    const { data: cur } = await supabase.from('site_settings').select('value').eq('key', key).single();
    const merged = { ...(cur?.value || {}), ...patch };
    const { error } = await supabase.from('site_settings').upsert({ key, value: merged });
    if (error) throw error;
    await fetchAll();
  };

  const updateSchoolInfo = async (info) => {
    if (info.hotline || info.npsn) {
      await updateSiteSetting('topbar', {
        ...(info.hotline ? { hotline: info.hotline } : {}),
        ...(info.npsn ? { npsn: info.npsn } : {}),
      });
    }
    if (info.address || info.operatingHours) {
      await updateSiteSetting('kontak', {
        ...(info.address ? { alamat: info.address } : {}),
        ...(info.operatingHours ? { jam_pelayanan: info.operatingHours } : {}),
      });
    }
  };

  const updateProfileExtras = async (extras) => {
    const patch = {};
    if (extras.visi !== undefined) patch.visi = extras.visi;
    if (extras.misi !== undefined) patch.misi = extras.misi;
    if (extras.tujuan !== undefined) patch.tujuan = extras.tujuan;
    if (extras.principal) patch.kepala_sekolah = extras.principal;
    if (extras.sejarahJudul !== undefined) patch.sejarah_judul = extras.sejarahJudul;
    if (extras.sejarahParagraf !== undefined) patch.sejarah_paragraf = extras.sejarahParagraf;
    if (extras.sejarahMilestones !== undefined) patch.sejarah_milestones = extras.sejarahMilestones;
    if (extras.kepsekSambutan !== undefined) patch.kepsek_sambutan = extras.kepsekSambutan;
    if (extras.kepsekPesan !== undefined) patch.kepsek_pesan = extras.kepsekPesan;
    await updateSiteSetting('profil', patch);
  };

  const updateHero = async (heroData) => {
    await updateSiteSetting('hero', { ...HERO_DEFAULTS, ...heroData });
  };

  const updateMajors = async (majors) => {
    for (const m of majors) {
      const { error } = await supabase.from('majors').update({
        nama: m.name,
        tagline: m.tagline,
        biaya_pendaftaran: m.registrationFee,
        spp_bulanan: m.monthlySpp,
        deskripsi: m.description,
        kurikulum: m.curriculum,
        fasilitas: m.facilities,
        karir: m.careers,
        sertifikasi: m.certifications,
        warna: m.color,
        warna_soft: m.colorSoft,
      }).eq('kode', m.code);
      if (error) throw error;
    }
    await fetchAll();
  };

  const updateTeachers = async (teachers) => {
    for (const t of teachers) {
      const { error } = await supabase.from('teachers').update({
        nama: t.name,
        jabatan: t.role,
        department: t.department,
        bio: t.bio,
        sertifikasi: t.certifications,
        jam_kerja: t.hours,
        email: t.email,
        foto_url: typeof t.image === 'string' && t.image.startsWith('http') ? t.image : undefined,
      }).eq('id', t.id);
      if (error) throw error;
    }
    await fetchAll();
  };

  const updateEskul = async (list) => {
    for (const e of list) {
      const { error } = await supabase.from('eskul').update({
        nama: e.name,
        kategori: e.category,
        warna: e.color,
        warna_soft: e.colorSoft,
        deskripsi: e.description,
        jadwal: e.schedule,
        pembina: e.coach,
        prestasi: e.achievements,
        jumlah_anggota: e.members,
        max_anggota: e.maxMembers,
      }).eq('id', e.id);
      if (error) throw error;
    }
    await fetchAll();
  };

  const updateFacilities = async (list) => {
    for (const f of list) {
      const { error } = await supabase.from('facilities').update({
        judul: f.title,
        kategori: f.category,
        specs: f.specs,
        deskripsi: f.description,
        tags: f.tags,
        badge: f.badge,
      }).eq('id', f.id);
      if (error) throw error;
    }
    await fetchAll();
  };

  const createGalleryItem = async (data = {}) => {
    const { data: row, error } = await supabase
      .from('gallery')
      .insert({
        judul: data.judul || 'Foto baru',
        kategori: data.kategori || 'Kegiatan',
        tanggal: data.tanggal || '',
        deskripsi: data.deskripsi || '',
        image_url: data.image_url || '',
        rotate: data.rotate ?? 0,
        sort_order: data.sort_order ?? 99,
      })
      .select()
      .single();
    if (error) throw error;
    return row;
  };

  const deleteGalleryItem = async (id) => {
    const { data: deleted, error } = await supabase
      .from('gallery').delete().eq('id', id).select('id');
    if (error) throw error;
    if (!deleted || deleted.length === 0) {
      throw new Error('Ditolak database (RLS): akun Anda tidak punya hak hapus galeri.');
    }
  };

  const updateGallery = async (list) => {
    for (const g of list) {
      if (!g.id) continue;
      const { error } = await supabase.from('gallery').update({
        judul: g.title,
        kategori: g.category,
        tanggal: g.date,
        deskripsi: g.description,
        image_url: g.image,
        rotate: Number(g.rotate) || 0,
        is_active: g.is_active !== false,
      }).eq('id', g.id);
      if (error) throw error;
    }
    await fetchAll();
  };

  const addPpdbSubmission = async (sub) => {
    let majorId = null;
    if (sub.major) {
      const { data } = await supabase.from('majors').select('id')
        .eq('kode', String(sub.major).toUpperCase()).single();
      majorId = data?.id || null;
    }
    const { error } = await supabase.from('ppdb_registrations').insert({
      nama_lengkap: sub.fullName,
      nisn: sub.nisn,
      asal_sekolah: sub.schoolOrigin,
      no_hp: sub.phone,
      email: sub.email || null,
      major_id: majorId,
      status: 'baru',
    });
    if (error) throw error;
  };

  const deletePpdbSubmission = async (id) => {
    // .select() memaksa PostgREST mengembalikan baris yang benar-benar
    // terhapus; kalau kosong berarti ditolak RLS (bukan sukses diam-diam).
    const { data: deleted, error } = await supabase
      .from('ppdb_registrations').delete().eq('id', id).select('id');
    if (error) throw error;
    if (!deleted || deleted.length === 0) {
      throw new Error('Ditolak database (RLS): akun Anda tidak punya hak hapus data PPDB.');
    }
    setPpdbSubmissions((prev) => prev.filter((p) => p.id !== id));
  };

  const updatePpdbStatus = async (id, status) => {
    const { error } = await supabase.from('ppdb_registrations').update({ status }).eq('id', id);
    if (error) throw error;
    const label =
      status === 'baru' ? 'Baru Masuk'
      : status === 'menunggu_verifikasi' ? 'Menunggu Verifikasi'
      : status === 'diterima' ? 'Diterima'
      : 'Ditolak';
    setPpdbSubmissions((prev) => prev.map((p) => (p.id === id ? { ...p, status: label, _rawStatus: status } : p)));
  };

  const addContactMessage = async (msg) => {
    const { error } = await supabase.from('suggestions').insert({
      nama: msg.name,
      email: msg.email || null,
      no_hp: msg.phone || null,
      kategori: msg.category || null,
      pesan: msg.message,
      status: 'baru',
    });
    if (error) throw error;
  };

  const deleteContactMessage = async (id) => {
    const { data: deleted, error } = await supabase
      .from('suggestions').delete().eq('id', id).select('id');
    if (error) throw error;
    if (!deleted || deleted.length === 0) {
      throw new Error('Ditolak database (RLS): akun Anda tidak punya hak hapus pesan.');
    }
    setContactMessages((prev) => prev.filter((m) => m.id !== id));
  };

  const createTeacher = async (data) => {
    const { data: row, error } = await supabase
      .from('teachers')
      .insert({
        nama: data.nama,
        jabatan: data.jabatan || null,
        department: data.department || null,
        email: data.email || null,
        jam_kerja: data.jam_kerja || null,
        bio: data.bio || null,
        sertifikasi: data.sertifikasi || [],
      })
      .select()
      .single();
    if (error) throw error;
    return row;
  };

  const deleteTeacher = async (id) => {
    const { error } = await supabase.from('teachers').delete().eq('id', id);
    if (error) throw error;
  };

  const importContentJson = async (jsonString) => {
    try {
      const parsed = JSON.parse(jsonString);
      const c = parsed.content || parsed;
      if (c.schoolInfo) await updateSchoolInfo(c.schoolInfo);
      if (c.profileExtras) await updateProfileExtras(c.profileExtras);
      if (c.majors) await updateMajors(c.majors);
      if (c.teachers) await updateTeachers(c.teachers);
      if (c.eskul) await updateEskul(c.eskul);
      if (c.facilities) await updateFacilities(c.facilities);
      await fetchAll();
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  };

  const resetToDefaults = async () => {
    alert('Reset data hanya bisa lewat Supabase: jalankan ulang file supabase_all_in_one.sql di SQL Editor, lalu refresh halaman ini.');
    await fetchAll();
    return true;
  };

  const exportContentJson = () => {
    const blob = new Blob(
      [JSON.stringify({ content, ppdbSubmissions, contactMessages }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `konten-smk-mapan-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <ContentContext.Provider value={{
      content,
      loading,
      schoolInfo: content.schoolInfo,
      profileExtras: content.profileExtras,
      hero: content.hero,
      majors: content.majors,
      teachers: content.teachers,
      eskul: content.eskul,
      facilities: content.facilities,
      galeri: content.galeri,
      showcase: content.showcase,
      ppdbSubmissions,
      contactMessages,
      updateSchoolInfo,
      updateProfileExtras,
      updateHero,
      updateMajors,
      updateTeachers,
      updateEskul,
      updateFacilities,
      updateGallery,
      createGalleryItem,
      deleteGalleryItem,
      addPpdbSubmission,
      deletePpdbSubmission,
      updatePpdbStatus,
      addContactMessage,
      deleteContactMessage,
      createTeacher,
      deleteTeacher,
      exportContentJson,
      importContentJson,
      resetToDefaults,
      refresh: fetchAll,
    }}>
      {children}
    </ContentContext.Provider>
  );
}

export function useContent() {
  const context = useContext(ContentContext);
  if (!context) {
    throw new Error('useContent must be used within a ContentProvider');
  }
  return context;
}
