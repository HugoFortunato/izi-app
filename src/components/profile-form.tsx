"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createTestimonial,
  deleteTestimonial,
  removeProfilePhoto,
  updateProfileDetails,
  uploadProfilePhoto,
  type ProfileFormState,
} from "@/app/(private)/profile/actions";
import { privateCardClass } from "@/components/private/styles";
import {
  authInputClass,
  authLabelClass,
  authPrimaryButtonClass,
  authSecondaryButtonClass,
} from "@/components/auth/styles";
import { cn } from "@/lib/utils";
import { PendingWave } from "@/components/pending-wave";
import {
  MAX_ADDRESS,
  MAX_AUTHOR_NAME,
  MAX_PHOTO_BYTES,
  MAX_TESTIMONIAL_CONTENT,
  MAX_TESTIMONIALS,
  type ProfessionalProfile,
  type PublicTestimonial,
} from "@/lib/profile";

const initial: ProfileFormState = { success: false };

function useFormToast(state: ProfileFormState) {
  useEffect(() => {
    if (state.success && state.message) {
      toast.success(state.message);
    } else if (state.error) {
      toast.error(state.error);
    }
  }, [state]);
}

export default function ProfileForm({
  profile,
  testimonials,
}: {
  profile: ProfessionalProfile;
  testimonials: PublicTestimonial[];
}) {
  return (
    <div className="space-y-6">
      <PhotoCard photoUrl={profile.photo_url} />
      <DetailsCard
        address={profile.address ?? ""}
        instagram={profile.instagram ?? ""}
      />
      <TestimonialsCard testimonials={testimonials} />
    </div>
  );
}

function PhotoCard({ photoUrl }: { photoUrl: string | null }) {
  const [uploadState, uploadAction, uploadPending] = useActionState(
    uploadProfilePhoto,
    initial
  );
  const [removeState, removeAction, removePending] = useActionState(
    removeProfilePhoto,
    initial
  );
  const [preview, setPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useFormToast(uploadState);
  useFormToast(removeState);

  useEffect(() => {
    if (uploadState.success) {
      setPreview(null);
      setFileName("");
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  }, [uploadState]);

  useEffect(() => {
    return () => {
      if (preview) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  const isBusy = uploadPending || removePending;

  return (
    <section className={cn(privateCardClass, "p-6 sm:p-8")} aria-busy={isBusy}>
      <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-amber-200/50">
        foto
      </p>
      <h2 className="mt-3 text-2xl font-medium tracking-tight text-zinc-100">
        Foto do comércio
      </h2>
      <p className="mt-2 max-w-md text-zinc-400">
        JPG, PNG ou WebP, até 2 MB. Aparece no link da agenda.
      </p>

      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="relative aspect-[16/9] w-full max-w-sm overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]">
          {preview ? (
            // Preview local (blob:) — next/image não aceita.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={preview}
              alt="Prévia da foto do comércio"
              className="h-full w-full object-cover"
            />
          ) : photoUrl ? (
            <Image
              src={photoUrl}
              alt="Foto do comércio"
              fill
              className="object-cover"
              sizes="(max-width: 640px) 100vw, 24rem"
            />
          ) : (
            <div className="flex h-full min-h-[10rem] items-center justify-center text-zinc-600">
              <ImagePlus className="h-8 w-8" />
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <form action={uploadAction} className="flex flex-col gap-3">
            <input
              ref={inputRef}
              id="profile-photo"
              name="photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              required
              disabled={isBusy}
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];

                if (preview) {
                  URL.revokeObjectURL(preview);
                }

                if (!file) {
                  setPreview(null);
                  setFileName("");
                  return;
                }

                if (file.size > MAX_PHOTO_BYTES) {
                  toast.error("A foto pode ter no máximo 2 MB.");
                  event.target.value = "";
                  setPreview(null);
                  setFileName("");
                  return;
                }

                setFileName(file.name);
                setPreview(URL.createObjectURL(file));
              }}
            />
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                className={cn(authSecondaryButtonClass, "w-auto px-5")}
                disabled={isBusy}
                onClick={() => inputRef.current?.click()}
              >
                Escolher foto
              </Button>
              <Button
                type="submit"
                className={cn(
                  authPrimaryButtonClass,
                  "relative w-auto overflow-hidden px-5",
                  uploadPending && "disabled:opacity-100"
                )}
                disabled={isBusy || !fileName}
              >
                {uploadPending ? <PendingWave /> : null}
                <span className="relative z-10">Salvar foto</span>
              </Button>
            </div>
            {fileName ? (
              <p className="truncate font-mono text-xs text-zinc-500">
                {fileName}
              </p>
            ) : null}
          </form>
          {photoUrl ? (
            <form action={removeAction}>
              <Button
                type="submit"
                className={cn(
                  authSecondaryButtonClass,
                  "relative w-auto overflow-hidden px-5 text-red-300",
                  removePending && "disabled:opacity-100"
                )}
                disabled={isBusy}
              >
                {removePending ? <PendingWave /> : null}
                <span className="relative z-10">Remover</span>
              </Button>
            </form>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function DetailsCard({
  address,
  instagram,
}: {
  address: string;
  instagram: string;
}) {
  const [state, action, pending] = useActionState(
    updateProfileDetails,
    initial
  );

  useFormToast(state);

  return (
    <section className={cn(privateCardClass, "p-6 sm:p-8")} aria-busy={pending}>
      <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-amber-200/50">
        contato
      </p>
      <h2 className="mt-3 text-2xl font-medium tracking-tight text-zinc-100">
        Endereço e Instagram
      </h2>
      <p className="mt-2 max-w-md text-zinc-400">
        Campos vazios não aparecem no link. Pode preencher só o que fizer
        sentido.
      </p>

      <form action={action} className="mt-6 space-y-4">
        <div>
          <Label htmlFor="profile-address" className={authLabelClass}>
            Endereço
          </Label>
          <textarea
            id="profile-address"
            name="address"
            defaultValue={address}
            maxLength={MAX_ADDRESS}
            rows={3}
            placeholder="Rua X, 123 — Bairro, Cidade - SP"
            disabled={pending}
            className={cn(
              authInputClass,
              "mt-1 min-h-[5.5rem] w-full resize-y px-3 py-2 text-sm"
            )}
          />
        </div>
        <div>
          <Label htmlFor="profile-instagram" className={authLabelClass}>
            Instagram
          </Label>
          <Input
            id="profile-instagram"
            name="instagram"
            defaultValue={instagram}
            maxLength={80}
            placeholder="@seucomercio"
            disabled={pending}
            className={cn(authInputClass, "mt-1")}
          />
        </div>
        <Button
          type="submit"
          className={cn(
            authPrimaryButtonClass,
            "relative overflow-hidden sm:w-auto sm:min-w-[14rem] sm:px-6",
            pending && "disabled:opacity-100"
          )}
          disabled={pending}
        >
          {pending ? <PendingWave /> : null}
          <span className="relative z-10">Salvar detalhes</span>
        </Button>
      </form>
    </section>
  );
}

function TestimonialsCard({
  testimonials,
}: {
  testimonials: PublicTestimonial[];
}) {
  const [createState, createAction, createPending] = useActionState(
    createTestimonial,
    initial
  );
  const [deleteState, deleteAction, deletePending] = useActionState(
    deleteTestimonial,
    initial
  );
  const formRef = useRef<HTMLFormElement>(null);

  useFormToast(createState);
  useFormToast(deleteState);

  useEffect(() => {
    if (createState.success) {
      formRef.current?.reset();
    }
  }, [createState]);

  const isBusy = createPending || deletePending;
  const atLimit = testimonials.length >= MAX_TESTIMONIALS;

  return (
    <section className={cn(privateCardClass, "p-6 sm:p-8")} aria-busy={isBusy}>
      <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-amber-200/50">
        depoimentos
      </p>
      <h2 className="mt-3 text-2xl font-medium tracking-tight text-zinc-100">
        O que os clientes dizem
      </h2>
      <p className="mt-2 max-w-md text-zinc-400">
        Até {MAX_TESTIMONIALS} depoimentos. Nome de quem falou e o texto.
      </p>

      {testimonials.length > 0 ? (
        <ul className="mt-6 space-y-2">
          {testimonials.map((item) => (
            <li
              key={item.id}
              className="flex items-start justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3"
            >
              <div className="min-w-0">
                <p className="text-sm leading-relaxed text-zinc-200">
                  “{item.content}”
                </p>
                <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.18em] text-zinc-500">
                  {item.author_name}
                </p>
              </div>
              <form action={deleteAction}>
                <input type="hidden" name="testimonial_id" value={item.id} />
                <Button
                  type="submit"
                  variant="ghost"
                  size="sm"
                  className={cn(
                    "relative h-8 w-8 overflow-hidden rounded-full p-0 text-red-400 hover:bg-red-400/10 hover:text-red-300",
                    deletePending && "disabled:opacity-100"
                  )}
                  disabled={deletePending}
                  aria-label={`Remover depoimento de ${item.author_name}`}
                >
                  {deletePending ? <PendingWave /> : null}
                  <Trash2 className="relative z-10 h-4 w-4" />
                </Button>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-6 text-sm text-zinc-500">
          Ainda não há depoimentos. Adicione o primeiro abaixo.
        </p>
      )}

      {atLimit ? (
        <p className="mt-6 text-sm text-zinc-500">
          Limite de {MAX_TESTIMONIALS} depoimentos atingido.
        </p>
      ) : (
        <form
          ref={formRef}
          action={createAction}
          className="mt-6 grid gap-3 sm:grid-cols-3"
        >
          <div className="sm:col-span-1">
            <Label htmlFor="testimonial-author" className={authLabelClass}>
              Nome
            </Label>
            <Input
              id="testimonial-author"
              name="author_name"
              required
              maxLength={MAX_AUTHOR_NAME}
              placeholder="Ana"
              className={cn(authInputClass, "mt-1")}
              disabled={createPending}
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="testimonial-content" className={authLabelClass}>
              Depoimento
            </Label>
            <Input
              id="testimonial-content"
              name="content"
              required
              maxLength={MAX_TESTIMONIAL_CONTENT}
              placeholder="Atendimento impecável, já indiquei."
              className={cn(authInputClass, "mt-1")}
              disabled={createPending}
            />
          </div>
          <div className="sm:col-span-3">
            <Button
              type="submit"
              className={cn(
                authPrimaryButtonClass,
                "relative overflow-hidden sm:w-auto sm:min-w-[18rem] sm:px-6",
                createPending && "disabled:opacity-100"
              )}
              disabled={createPending}
            >
              {createPending ? <PendingWave /> : null}
              <span className="relative z-10">Adicionar depoimento</span>
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
