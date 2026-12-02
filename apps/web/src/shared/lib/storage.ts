import { supabase } from "./supabaseClient";

export interface UploadResult {
  url: string;
  name: string;
  size: number;
  error?: string | null;
}

/**
 * Convierte un archivo local a Data URL (base64) para previsualización inmediata o fallback.
 */
export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(file);
  });
}

/**
 * Sube un archivo público a Supabase Storage (bucket 'media') con fallback seguro a Data URL.
 */
export async function uploadMediaFile(
  file: File,
  folder: "avatars" | "services" | "attachments" | "deliveries" | "disputes" = "avatars"
): Promise<UploadResult> {
  const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
  const fileName = `${folder}/${Date.now()}_${sanitizedName}`;

  try {
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from("media")
      .upload(fileName, file, {
        cacheControl: "3600",
        upsert: true,
      });

    if (!uploadError && uploadData) {
      const { data: publicData } = supabase.storage.from("media").getPublicUrl(fileName);
      return {
        url: publicData.publicUrl,
        name: file.name,
        size: file.size,
        error: null,
      };
    }

    console.warn("Supabase storage upload returned error, applying data-url fallback:", uploadError?.message);
  } catch (err) {
    console.warn("Storage network error, applying data-url fallback:", err);
  }

  try {
    const dataUrl = await fileToDataUrl(file);
    return {
      url: dataUrl,
      name: file.name,
      size: file.size,
      error: null,
    };
  } catch (readErr) {
    return {
      url: "",
      name: file.name,
      size: file.size,
      error: readErr instanceof Error ? readErr.message : "Error al leer archivo local",
    };
  }
}

/**
 * Sube un documento de verificación KYC al bucket privado 'kyc-documents' bajo la carpeta del usuario.
 */
export async function uploadKycDocument(
  userId: string,
  file: File
): Promise<UploadResult> {
  const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
  const filePath = `${userId}/${Date.now()}_${sanitizedName}`;

  try {
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from("kyc-documents")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: true,
      });

    if (!uploadError && uploadData) {
      const { data: signedData } = await supabase.storage
        .from("kyc-documents")
        .createSignedUrl(filePath, 60 * 60 * 24 * 30);

      return {
        url: signedData?.signedUrl || filePath,
        name: file.name,
        size: file.size,
        error: null,
      };
    }

    console.warn("KYC bucket upload returned error, applying data-url fallback:", uploadError?.message);
  } catch (err) {
    console.warn("KYC storage error, applying data-url fallback:", err);
  }

  try {
    const dataUrl = await fileToDataUrl(file);
    return { url: dataUrl, name: file.name, size: file.size, error: null };
  } catch (readErr) {
    return {
      url: "",
      name: file.name,
      size: file.size,
      error: readErr instanceof Error ? readErr.message : "Error al leer el documento de identidad",
    };
  }
}
