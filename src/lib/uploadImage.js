import { supabase } from './supabase';

const MAX_SIZE = 5 * 1024 * 1024;

const safeFileName = (name) => String(name || 'foto')
  .replace(/[^\w.-]+/g, '_')
  .replace(/^_+/, '');

export async function uploadImage(bucket, file) {
  if (!file) throw new Error('Tidak ada berkas yang dipilih.');
  if (!String(file.type || '').startsWith('image/')) {
    throw new Error('Berkas harus berupa gambar (JPG, PNG, WEBP).');
  }
  if (file.size > MAX_SIZE) {
    throw new Error('Ukuran gambar maksimal 5 MB.');
  }

  const path = `${Date.now()}-${safeFileName(file.name)}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    cacheControl: '3600',
    contentType: file.type,
    upsert: false,
  });
  if (error) throw error;

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  if (!data?.publicUrl) throw new Error('URL publik foto tidak tersedia.');
  return data.publicUrl;
}
