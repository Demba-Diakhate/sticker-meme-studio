import { z } from 'zod';

export const loginSchema = z.object({
  email: z.email('Saisissez une adresse email valide.').trim(),
  password: z.string().min(1, 'Saisissez votre mot de passe.'),
});

export const registerSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, 'Le nom affiché doit contenir au moins 2 caractères.')
    .max(100, 'Le nom affiché ne peut pas dépasser 100 caractères.'),
  email: z.email('Saisissez une adresse email valide.').trim(),
  password: z
    .string()
    .min(8, 'Le mot de passe doit contenir au moins 8 caractères.')
    .regex(/[a-zA-Z]/, 'Le mot de passe doit contenir une lettre.')
    .regex(/[0-9]/, 'Le mot de passe doit contenir un chiffre.'),
});

export const resetSchema = z.object({
  email: z.email('Saisissez une adresse email valide.').trim(),
});

export const updatePasswordSchema = z.object({
  password: z
    .string()
    .min(8, 'Le mot de passe doit contenir au moins 8 caractères.')
    .regex(/[a-zA-Z]/, 'Le mot de passe doit contenir une lettre.')
    .regex(/[0-9]/, 'Le mot de passe doit contenir un chiffre.'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Les mots de passe ne correspondent pas.',
  path: ['confirmPassword'],
});
