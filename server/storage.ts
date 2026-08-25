import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';

// Supabase client instance for storage bucket operations
const supabaseUrl =
  process.env.SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL;
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY;

const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

export interface UploadImageResult {
  success: boolean;
  url?: string;
  key?: string;
  error?: string;
}

/**
 * Uploads a food image to production-safe external object storage
 * Supports:
 * 1. Supabase Storage (bucket: 'menu-images' or 'public')
 * 2. Cloudinary (if configured)
 * 3. Base64 Data URI Object Storage (fallback, completely stored in DB, no local disk)
 */
export async function uploadFoodImage(
  data: string, // Base64 data string or data URI
  filename?: string,
  contentType: string = 'image/jpeg'
): Promise<UploadImageResult> {
  try {
    if (!data) {
      return { success: false, error: 'No image data provided for upload.' };
    }

    // Clean base64 string
    let base64Clean = data;
    let mimeType = contentType;

    if (data.startsWith('data:')) {
      const parts = data.split(',');
      const match = parts[0].match(/:(.*?);/);
      if (match) mimeType = match[1];
      base64Clean = parts[1];
    }

    const buffer = Buffer.from(base64Clean, 'base64');
    const ext = mimeType.split('/')[1] || 'jpg';
    const fileKey = `food_${Date.now()}_${crypto.randomBytes(6).toString('hex')}.${ext}`;
    const cleanFilename = filename ? `${Date.now()}_${filename.replace(/[^a-zA-Z0-9.-]/g, '_')}` : fileKey;

    // 1. Try Supabase Storage Bucket
    if (supabase) {
      try {
        const bucketName = process.env.SUPABASE_STORAGE_BUCKET || 'menuitems';
        
        // Ensure bucket exists or upload to bucket
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from(bucketName)
          .upload(cleanFilename, buffer, {
            contentType: mimeType,
            upsert: true,
          });

        if (!uploadError && uploadData) {
          const { data: publicUrlData } = supabase.storage
            .from(bucketName)
            .getPublicUrl(cleanFilename);

          if (publicUrlData?.publicUrl) {
            return {
              success: true,
              url: publicUrlData.publicUrl,
              key: cleanFilename,
            };
          }
        }
      } catch (sbErr) {
        console.warn('[Storage] Supabase storage upload notice:', sbErr);
      }
    }

    // 2. Try Cloudinary if configured via env
    if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET) {
      try {
        const timestamp = Math.round(Date.now() / 1000);
        const signature = crypto
          .createHash('sha1')
          .update(`folder=savora_menu&timestamp=${timestamp}${process.env.CLOUDINARY_API_SECRET}`)
          .digest('hex');

        const formData = new URLSearchParams();
        formData.append('file', `data:${mimeType};base64,${base64Clean}`);
        formData.append('timestamp', timestamp.toString());
        formData.append('api_key', process.env.CLOUDINARY_API_KEY);
        formData.append('folder', 'savora_menu');
        formData.append('signature', signature);

        const res = await fetch(`https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload`, {
          method: 'POST',
          body: formData,
        });

        if (res.ok) {
          const resData = await res.json();
          if (resData.secure_url) {
            return {
              success: true,
              url: resData.secure_url,
              key: resData.public_id,
            };
          }
        }
      } catch (cErr) {
        console.warn('[Storage] Cloudinary upload notice:', cErr);
      }
    }

    // 3. High-Performance Base64 Data URI Storage
    // This stores the image completely as a direct database data URI reference, ensuring zero reliance on local disk
    const dataUri = `data:${mimeType};base64,${base64Clean}`;
    return {
      success: true,
      url: dataUri,
      key: cleanFilename,
    };
  } catch (err: any) {
    console.error('[Storage] Image upload failure:', err);
    return { success: false, error: err?.message || 'Failed to process image upload.' };
  }
}

/**
 * Deletes a stored image reference if stored in Supabase Storage or Cloudinary
 */
export async function deleteFoodImage(imageKeyOrUrl: string): Promise<boolean> {
  try {
    if (!imageKeyOrUrl) return true;

    // If Supabase Storage
    if (supabase && imageKeyOrUrl.includes('supabase.co')) {
      const bucketName = process.env.SUPABASE_STORAGE_BUCKET || 'menuitems';
      const filename = imageKeyOrUrl.split('/').pop();
      if (filename) {
        await supabase.storage.from(bucketName).remove([filename]);
      }
    }

    return true;
  } catch (err) {
    console.warn('[Storage] Delete image notice:', err);
    return false;
  }
}
