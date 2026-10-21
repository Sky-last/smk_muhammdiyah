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
