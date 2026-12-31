import { z } from "zod";

const backendId = z.string().regex(/^hb_[a-f0-9]{16}$/i);

export const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create"),
    id: backendId.optional(),
    name: z.string().trim().min(1).max(80),
    createdAt: z.number().int().positive().optional(),
  }),
  z.object({
    action: z.literal("rename"),
    id: backendId,
    name: z.string().trim().min(1).max(80),
  }),
  z.object({
    action: z.literal("delete"),
    id: backendId,
  }),
]);
