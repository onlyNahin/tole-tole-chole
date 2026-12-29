import { supabase } from './supabaseClient';

export async function readProfileImage(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Please select a JPG, PNG or WebP image.');
  }
  if (file.size > 8 * 1024 * 1024) throw new Error('Choose an image smaller than 8 MB.');
  const bitmap = await createImageBitmap(file);
  try {
    const ratio = Math.min(1, 768 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('This browser cannot process images.');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const image = canvas.toDataURL('image/jpeg', 0.76);
    if (image.length > 350000) throw new Error('Choose a smaller image.');
    return image;
  } finally {
    bitmap.close();
  }
}

export async function changeAccountPassword(userId: string, email: string, current: string, password: string) {
  const result = await supabase.auth.signInWithPassword({ email, password: current });
  if (result.error) throw result.error;
  if (result.data.user.id !== userId) throw new Error('Account verification failed.');
  const updated = await supabase.auth.updateUser({ password });
  if (updated.error) throw updated.error;
}
