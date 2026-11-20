import { z } from "zod";

export const inviteSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter the email address.")
    .pipe(z.email("Enter a valid email address like name@company.com.")),
  role: z.enum(["dispatcher", "driver"], { error: "Choose a role." }),
});

export type InviteValues = z.infer<typeof inviteSchema>;