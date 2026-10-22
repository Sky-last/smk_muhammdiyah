import { supabase } from './supabase';

const MAX_SIZE = 5 * 1024 * 1024;

const safeFileName = (name) => String(name || 'foto')
  .replace(/[^\w.-]+/g, '_')
  .replace(/^_+/, '');

const STORAGE_EXT = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

export async function uploadImage(bucket, file) {
  if (!file) throw new Error('Tidak ada berkas yang dipilih.');
  if (!String(file.type || '').startsWith('image/')) {
    throw new Error('Berkas harus berupa gambar (JPG, PNG, WEBP).');
  }
  if (file.size > MAX_SIZE) {
    throw new Error('Ukuran gambar maksimal 5 MB.');
  }

  const response = await fetch(`/api/upload?bucket=${encodeURIComponent(bucket)}`, {
    method: 'POST',
    headers: {
      'Content-Type': file.type,
      'X-File-Name': encodeURIComponent(safeFileName(file.name)),
    },
    body: file,
  });

  let payload = {};
  try {
    payload = await response.json();
  } catch {
    payload = {};
  }

  if (!response.ok) {
    throw new Error(payload.error || `Gagal mengunggah gambar (${response.status}).`);
  }
  if (!payload.url) throw new Error('URL gambar tidak tersedia.');

  return payload.url;
}

// Endpoint /api/upload hanya ada di dev server Vite, jadi upload yang harus
// bertahan di produksi (Vercel) lewat Supabase Storage.
export async function uploadSupabaseImage(bucket, file) {
  if (!file) throw new Error('Tidak ada berkas yang dipilih.');
  if (!String(file.type || '').startsWith('image/')) {
    throw new Error('Berkas harus berupa gambar (JPG, PNG, WEBP).');
  }
  if (file.size > MAX_SIZE) {
    throw new Error('Ukuran gambar maksimal 5 MB.');
  }

  const ext = STORAGE_EXT[file.type] || '.png';
  const baseName = safeFileName(file.name).replace(/\.[^.]+$/, '') || 'gambar';
  const filePath = `${Date.now()}-${baseName}${ext}`;

  const { error } = await supabase.storage.from(bucket).upload(filePath, file, {
    contentType: file.type,
    upsert: false,
  });
  if (error) throw new Error(error.message);

  const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
  return data.publicUrl;
}
