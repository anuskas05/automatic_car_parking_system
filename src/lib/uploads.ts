import { supabase } from "@/integrations/supabase/client";

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(",");
  const mime = header.match(/data:(.*?);/)?.[1] ?? "image/jpeg";
  const bin = atob(base64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

/**
 * Uploads a data URL to the verification-photos bucket under the user's folder
 * and returns a signed URL valid for 1 year.
 */
export async function uploadVerificationPhoto(
  userId: string,
  bookingId: string,
  kind: "dl" | "live",
  dataUrl: string,
): Promise<string> {
  const blob = dataUrlToBlob(dataUrl);
  const path = `${userId}/${bookingId}/${kind}.jpg`;
  const { error: upErr } = await supabase.storage
    .from("verification-photos")
    .upload(path, blob, { upsert: true, contentType: blob.type });
  if (upErr) throw upErr;
  const { data, error } = await supabase.storage
    .from("verification-photos")
    .createSignedUrl(path, 60 * 60 * 24 * 365);
  if (error) throw error;
  return data.signedUrl;
}