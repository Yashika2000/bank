import { z } from "zod";

// Zod schemas shared by the API (to check requests) and the web app (to check forms).

const isRealDate = (s: string) => {
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_]{3,20}$/, "Use 3 to 20 letters, numbers or underscores");

export const passwordSchema = z
  .string()
  .min(10, "Use at least 10 characters")
  .max(128, "Use at most 128 characters");

export const signupSchema = z.object({
  fullName: z.string().trim().min(1, "Enter your full name").max(60, "Use at most 60 characters"),
  username: usernameSchema,
  password: passwordSchema,
});
export type SignupInput = z.infer<typeof signupSchema>;

export const loginSchema = z.object({
  username: z.string().trim().toLowerCase().min(1).max(40),
  password: z.string().min(1).max(128),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const branchCodeSchema = z.string().regex(/^\d{3}$/, "Branch code is 3 digits");
export const accountNumberSchema = z.string().regex(/^\d{7}$/, "Account number is 7 digits");

export const lookupQuerySchema = z.object({
  branch: branchCodeSchema,
  number: accountNumberSchema,
});

// amountYen is only checked for "is a number" here.
// The service decides between INVALID_AMOUNT and LIMIT_EXCEEDED, so the user gets the right dialog.
export const transferSchema = z.object({
  toBranch: branchCodeSchema,
  toAccountNumber: accountNumberSchema,
  amountYen: z.number().finite(),
});
export type TransferInput = z.infer<typeof transferSchema>;

export const idempotencyKeySchema = z.string().min(8).max(100);

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(isRealDate, "Not a real date");

export const statementQuerySchema = z.object({
  from: dateSchema.optional(),
  to: dateSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export type StatementQuery = z.infer<typeof statementQuerySchema>;
