import { z } from 'zod';

const hexColorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/);

export const imageToGifOptionsSchema = z.object({
  fps: z.coerce.number().min(1).max(30).default(10),
  width: z.coerce.number().int().min(32).max(1920).optional(),
  height: z.coerce.number().int().min(32).max(1920).optional(),
  fit: z.enum(['contain', 'cover', 'stretch']).default('contain'),
  background: z.enum(['transparent', 'solid']).default('transparent'),
  backgroundColor: hexColorSchema.default('#ffffff'),
  alphaThreshold: z.coerce.number().int().min(0).max(255).default(128)
});

export const videoToGifOptionsSchema = z.object({
  start: z.coerce.number().min(0).default(0),
  duration: z.coerce.number().min(0.2).max(30).default(3),
  fps: z.coerce.number().min(1).max(30).default(12),
  width: z.coerce.number().int().min(64).max(1280).optional(),
  qualityPreset: z.enum(['high', 'medium', 'small']).default('medium'),
  dither: z.enum(['bayer', 'floyd_steinberg', 'sierra2_4a', 'none']).default('sierra2_4a')
});

export const mattingOptionsSchema = z.object({
  maxWidth: z.coerce.number().int().min(64).max(1024).optional(),
  frameStep: z.coerce.number().int().min(1).max(10).default(1),
  alphaThreshold: z.coerce.number().int().min(0).max(255).default(128),
  qualityPreset: z.enum(['high', 'medium', 'small']).default('medium'),
  mode: z.enum(['ai', 'edge-color']).default('edge-color'),
  backgroundColor: hexColorSchema.default('#ffffff'),
  colorTolerance: z.coerce.number().int().min(0).max(120).default(32),
  feather: z.coerce.number().int().min(0).max(5).default(1),
  cleanup: z.coerce.number().int().min(0).max(200).default(16)
});

export function parseJsonOptions<T extends z.ZodTypeAny>(value: unknown, schema: T): z.output<T> {
  const raw = typeof value === 'string' && value.length > 0 ? JSON.parse(value) : {};
  return schema.parse(raw);
}

export const adjustOptionsSchema = z.object({
  brightness: z.coerce.number().min(-1).max(1).default(0.15),
  contrast: z.coerce.number().min(-2).max(2).default(1.1),
  gamma: z.coerce.number().min(0.1).max(5).default(1),
  saturation: z.coerce.number().min(0).max(3).default(1.1),
  fps: z.coerce.number().min(1).max(30).optional(),
  width: z.coerce.number().int().min(32).max(1920).optional()
});
