export const MAX_TESTIMONIALS = 8;
export const MAX_AUTHOR_NAME = 80;
export const MAX_TESTIMONIAL_CONTENT = 400;
export const MAX_ADDRESS = 200;
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
export const PHOTO_BUCKET = "professional-photos";

export const ALLOWED_PHOTO_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type AllowedPhotoType = (typeof ALLOWED_PHOTO_TYPES)[number];

export const PHOTO_EXTENSIONS: Record<AllowedPhotoType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export type PublicTestimonial = {
  id: string;
  author_name: string;
  content: string;
};

export type ProfessionalProfile = {
  photo_url: string | null;
  instagram: string | null;
  address: string | null;
};

export function isAllowedPhotoType(type: string): type is AllowedPhotoType {
  return ALLOWED_PHOTO_TYPES.includes(type as AllowedPhotoType);
}

export function photoPathFromPublicUrl(
  url: string,
  userId: string
): string | null {
  const marker = `/storage/v1/object/public/${PHOTO_BUCKET}/`;
  const index = url.indexOf(marker);

  if (index === -1) {
    return null;
  }

  const path = decodeURIComponent(url.slice(index + marker.length));

  if (!path.startsWith(`${userId}/`)) {
    return null;
  }

  return path;
}
