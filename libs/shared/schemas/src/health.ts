import { z } from "zod";

export const healthSchema = z.object({
  status: z.literal("OK"),
  version: z.string().min(1),
  database: z.enum(["UP", "DOWN"]),
});

export type Health = z.infer<typeof healthSchema>;
