"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";
import {
  isValidInstagramHandle,
  normalizeInstagramHandle,
} from "@/lib/instagram";
import { queueProfessionalIndex } from "@/lib/professional-embedding";
import {
  isAllowedPhotoType,
  MAX_ADDRESS,
  MAX_AUTHOR_NAME,
  MAX_PHOTO_BYTES,
  MAX_TESTIMONIAL_CONTENT,
  MAX_TESTIMONIALS,
  PHOTO_BUCKET,
  PHOTO_EXTENSIONS,
  photoPathFromPublicUrl,
} from "@/lib/profile";

export type ProfileFormState = {
  success: boolean;
  error?: string;
  message?: string;
};

function toDigits(value: string): string {
  return value.replace(/\D/g, "");
}

async function requireUser() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();

  if (!auth.user) {
    return { supabase, user: null, error: "Não autenticado." as const };
  }

  return { supabase, user: auth.user, error: null };
}

async function ensureProfessional(
  supabase: Awaited<ReturnType<typeof createClient>>,
  user: { id: string; email?: string; user_metadata?: Record<string, unknown> }
) {
  const { data: existing } = await supabase
    .from("professionals")
    .select("id, photo_url")
    .eq("user_id", user.id)
    .maybeSingle();

  if (existing?.id) {
    return {
      id: existing.id as string,
      photo_url: (existing.photo_url as string | null) ?? null,
    };
  }

  const phone = toDigits(
    (user.user_metadata?.phone as string | undefined) ?? ""
  );

  const { data: inserted, error } = await supabase
    .from("professionals")
    .insert({
      name:
        (user.user_metadata?.username as string | undefined) ||
        user.email?.split("@")[0] ||
        "Profissional",
      email: user.email,
      user_id: user.id,
      available_days: {},
      ...(phone ? { phone } : {}),
    })
    .select("id, photo_url")
    .single();

  if (error || !inserted) {
    return null;
  }

  return {
    id: inserted.id as string,
    photo_url: (inserted.photo_url as string | null) ?? null,
  };
}

function revalidateProfile(professionalId: string) {
  revalidatePath("/profile");
  revalidatePath("/dashboard");
  revalidatePath(`/schedule/${professionalId}`);
}

export async function updateProfileDetails(
  _prev: ProfileFormState,
  formData: FormData
): Promise<ProfileFormState> {
  const address = String(formData.get("address") ?? "").trim();
  const instagramRaw = String(formData.get("instagram") ?? "").trim();
  const instagram = instagramRaw ? normalizeInstagramHandle(instagramRaw) : "";

  if (address.length > MAX_ADDRESS) {
    return {
      success: false,
      error: `Endereço pode ter no máximo ${MAX_ADDRESS} caracteres.`,
    };
  }

  if (instagram && !isValidInstagramHandle(instagram)) {
    return {
      success: false,
      error: "Instagram inválido. Use o @ ou o nome do perfil.",
    };
  }

  const { supabase, user, error } = await requireUser();

  if (!user) {
    return { success: false, error };
  }

  const professional = await ensureProfessional(supabase, user);

  if (!professional) {
    return {
      success: false,
      error:
        "Não foi possível criar o perfil. Rode o SQL de perfil no Supabase e tente de novo.",
    };
  }

  const { error: updateError } = await supabase
    .from("professionals")
    .update({
      address: address || null,
      instagram: instagram || null,
    })
    .eq("id", professional.id)
    .eq("user_id", user.id);

  if (updateError) {
    return {
      success: false,
      error:
        "Não foi possível salvar. Rode o SQL de perfil no Supabase e tente de novo.",
    };
  }

  revalidateProfile(professional.id);
  queueProfessionalIndex(supabase, professional.id);

  return { success: true, message: "Perfil atualizado." };
}

export async function uploadProfilePhoto(
  _prev: ProfileFormState,
  formData: FormData
): Promise<ProfileFormState> {
  const file = formData.get("photo");

  if (!(file instanceof File) || file.size === 0) {
    return { success: false, error: "Escolha uma foto para enviar." };
  }

  if (!isAllowedPhotoType(file.type)) {
    return {
      success: false,
      error: "Use uma imagem JPG, PNG ou WebP.",
    };
  }

  if (file.size > MAX_PHOTO_BYTES) {
    return { success: false, error: "A foto pode ter no máximo 2 MB." };
  }

  const { supabase, user, error } = await requireUser();

  if (!user) {
    return { success: false, error };
  }

  const professional = await ensureProfessional(supabase, user);

  if (!professional) {
    return {
      success: false,
      error:
        "Não foi possível criar o perfil. Rode o SQL de perfil no Supabase e tente de novo.",
    };
  }

  const path = `${user.id}/${crypto.randomUUID()}.${PHOTO_EXTENSIONS[file.type]}`;
  const bytes = await file.arrayBuffer();

  const { error: uploadError } = await supabase.storage
    .from(PHOTO_BUCKET)
    .upload(path, bytes, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return {
      success: false,
      error:
        "Não foi possível enviar a foto. Confira o bucket professional-photos no Supabase.",
    };
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path);

  const { error: updateError } = await supabase
    .from("professionals")
    .update({ photo_url: publicUrl })
    .eq("id", professional.id)
    .eq("user_id", user.id);

  if (updateError) {
    await supabase.storage.from(PHOTO_BUCKET).remove([path]);
    return {
      success: false,
      error:
        "Não foi possível salvar a foto. Rode o SQL de perfil no Supabase e tente de novo.",
    };
  }

  if (professional.photo_url) {
    const oldPath = photoPathFromPublicUrl(professional.photo_url, user.id);

    if (oldPath) {
      await supabase.storage.from(PHOTO_BUCKET).remove([oldPath]);
    }
  }

  revalidateProfile(professional.id);

  return { success: true, message: "Foto atualizada." };
}

export async function removeProfilePhoto(
  _prev: ProfileFormState,
  formData: FormData
): Promise<ProfileFormState> {
  void formData;
  const { supabase, user, error } = await requireUser();

  if (!user) {
    return { success: false, error };
  }

  const { data: professional } = await supabase
    .from("professionals")
    .select("id, photo_url")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!professional) {
    return { success: false, error: "Perfil não encontrado." };
  }

  const { error: updateError } = await supabase
    .from("professionals")
    .update({ photo_url: null })
    .eq("id", professional.id)
    .eq("user_id", user.id);

  if (updateError) {
    return { success: false, error: "Não foi possível remover a foto." };
  }

  if (professional.photo_url) {
    const oldPath = photoPathFromPublicUrl(professional.photo_url, user.id);

    if (oldPath) {
      await supabase.storage.from(PHOTO_BUCKET).remove([oldPath]);
    }
  }

  revalidateProfile(professional.id);

  return { success: true, message: "Foto removida." };
}

export async function createTestimonial(
  _prev: ProfileFormState,
  formData: FormData
): Promise<ProfileFormState> {
  const authorName = String(formData.get("author_name") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();

  if (!authorName) {
    return {
      success: false,
      error: "Informe o nome de quem deu o depoimento.",
    };
  }

  if (!content) {
    return { success: false, error: "Escreva o depoimento." };
  }

  if (authorName.length > MAX_AUTHOR_NAME) {
    return {
      success: false,
      error: `Nome pode ter no máximo ${MAX_AUTHOR_NAME} caracteres.`,
    };
  }

  if (content.length > MAX_TESTIMONIAL_CONTENT) {
    return {
      success: false,
      error: `Depoimento pode ter no máximo ${MAX_TESTIMONIAL_CONTENT} caracteres.`,
    };
  }

  const { supabase, user, error } = await requireUser();

  if (!user) {
    return { success: false, error };
  }

  const professional = await ensureProfessional(supabase, user);

  if (!professional) {
    return {
      success: false,
      error:
        "Não foi possível criar o perfil. Rode o SQL de perfil no Supabase e tente de novo.",
    };
  }

  const { count, error: countError } = await supabase
    .from("professional_testimonials")
    .select("id", { count: "exact", head: true })
    .eq("professional_id", professional.id);

  if (countError) {
    return {
      success: false,
      error:
        "Não foi possível salvar. Rode o SQL de perfil no Supabase e tente de novo.",
    };
  }

  if ((count ?? 0) >= MAX_TESTIMONIALS) {
    return {
      success: false,
      error: `Você pode cadastrar no máximo ${MAX_TESTIMONIALS} depoimentos.`,
    };
  }

  const { error: insertError } = await supabase
    .from("professional_testimonials")
    .insert({
      professional_id: professional.id,
      author_name: authorName,
      content,
      sort_order: count ?? 0,
    });

  if (insertError) {
    return {
      success: false,
      error:
        "Não foi possível salvar. Rode o SQL de perfil no Supabase e tente de novo.",
    };
  }

  revalidateProfile(professional.id);

  return { success: true, message: "Depoimento adicionado." };
}

export async function deleteTestimonial(
  _prev: ProfileFormState,
  formData: FormData
): Promise<ProfileFormState> {
  const id = String(formData.get("testimonial_id") ?? "").trim();

  if (!id) {
    return { success: false, error: "Depoimento inválido." };
  }

  const { supabase, user, error } = await requireUser();

  if (!user) {
    return { success: false, error };
  }

  const { data: professional } = await supabase
    .from("professionals")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!professional) {
    return { success: false, error: "Não autenticado." };
  }

  const { error: deleteError } = await supabase
    .from("professional_testimonials")
    .delete()
    .eq("id", id)
    .eq("professional_id", professional.id);

  if (deleteError) {
    return { success: false, error: "Não foi possível remover o depoimento." };
  }

  revalidateProfile(professional.id);

  return { success: true, message: "Depoimento removido." };
}
