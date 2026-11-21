import { z } from "zod";

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(100, "Name is too long."),
  company: z
    .string()
    .trim()
    .min(2, "Enter your company name.")
    .max(150, "Company name is too long."),
  contact: z
    .string()
    .trim()
    .min(5, "Enter a phone number or an email address.")
    .max(150, "That is too long."),
  message: z
    .string()
    .trim()
    .min(10, "Tell us a little more (at least 10 characters).")
    .max(2000, "Please keep the message under 2000 characters."),
  // A hidden trap field. People never see it. Bots fill it.
  website: z.string().max(200).optional(),
});

export type ContactValues = z.infer<typeof contactSchema>;