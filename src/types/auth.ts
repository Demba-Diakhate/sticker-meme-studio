export type AuthFieldErrors = Partial<
  Record<'displayName' | 'email' | 'password' | 'confirmPassword', string[]>
>;

export type AuthState = {
  error?: string;
  success?: string;
  fieldErrors?: AuthFieldErrors;
};

export type CurrentUser = {
  id: string;
  email: string | null;
};
