/**
 * Regras do login por código (ADR 0009). Não falam com a rede, e por isso os
 * testes de login.test.ts conseguem cobrir cada caso.
 */

/** Precisam bater com supabase/config.toml; um teste confere. */
export const CODE_LENGTH = 6;
export const CODE_VALID_MINUTES = 10;

export type LoginError =
  | "invalidEmail"
  | "invalidCode"
  | "wrongCode"
  | "rateLimited"
  | "captchaFailed"
  | "sendFailed"
  | "verifyFailed";

/** O que a tela mostra depois de cada envio do formulário. */
export type LoginState = {
  step: "email" | "code";
  email: string;
  error?: LoginError;
  resent?: boolean;
};

export const initialLoginState: LoginState = { step: "email", email: "" };

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/** Quem copia o código do e-mail às vezes traz espaços junto. */
export function normalizeCode(value: string): string {
  return value.replace(/\s/g, "");
}

export function isValidCode(code: string): boolean {
  return new RegExp(`^\\d{${CODE_LENGTH}}$`).test(code);
}

/**
 * Captcha (ADR 0013): o widget da Cloudflare põe o token num campo escondido
 * com este nome, dentro do formulário. Sem a chave do site, não há widget nem
 * token, e o Supabase do PC e do CI não pede captcha.
 */
export const CAPTCHA_FIELD = "cf-turnstile-response";

/** Os tokens do Turnstile têm até 2.048 caracteres. */
const CAPTCHA_TOKEN_MAX_LENGTH = 2048;

/** Toda Server Action recebe qualquer coisa: só passa adiante um texto de tamanho possível. */
export function captchaTokenFrom(value: FormDataEntryValue | null): string | undefined {
  if (typeof value !== "string") return undefined;
  const token = value.trim();
  return token && token.length <= CAPTCHA_TOKEN_MAX_LENGTH ? token : undefined;
}

const RATE_LIMIT_CODES = new Set(["over_email_send_rate_limit", "over_request_rate_limit"]);

/** Traduz o erro do Supabase ao pedir o código. */
export function sendErrorFrom(code: string | undefined): LoginError {
  if (code === "captcha_failed") return "captchaFailed";
  return code && RATE_LIMIT_CODES.has(code) ? "rateLimited" : "sendFailed";
}

/** Traduz o erro do Supabase ao conferir o código. Ele usa o mesmo erro para código errado e vencido. */
export function verifyErrorFrom(code: string | undefined): LoginError {
  if (code === "captcha_failed") return "captchaFailed";
  if (code && RATE_LIMIT_CODES.has(code)) return "rateLimited";
  return code === "otp_expired" ? "wrongCode" : "verifyFailed";
}
