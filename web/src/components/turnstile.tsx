"use client";

// Captcha da Cloudflare (Turnstile) na tela de entrar (ADR 0013). Quase sempre
// confere sozinho, sem pedir nada à pessoa. O token vai num campo escondido
// (`cf-turnstile-response`) que o próprio widget põe dentro do formulário.
//
// Sem a chave do site (NEXT_PUBLIC_TURNSTILE_SITE_KEY), o componente não
// mostra nada: no PC e no CI o login funciona sem captcha.

import Script from "next/script";
import { useEffect, useRef } from "react";

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

type TurnstileApi = {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      language: string;
      theme: "auto";
      size: "flexible";
      callback: () => void;
      "expired-callback": () => void;
      "error-callback": () => void;
      "timeout-callback": () => void;
    },
  ) => string | undefined;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

/** Sem a chave do site não há captcha, e os botões do login não esperam por ele. */
export const CAPTCHA_ENABLED = SITE_KEY !== "";

type TurnstileProps = {
  resetKey: unknown;
  /** Avisa quando há um token pronto para o próximo envio (true) e quando deixa de haver (false). */
  onReadyChange?: (ready: boolean) => void;
};

/**
 * Cada token vale uma vez só. Quando `resetKey` muda (a resposta de um envio
 * chegou), o widget gera outro, para o próximo envio.
 */
export function Turnstile({ resetKey, onReadyChange }: TurnstileProps) {
  const container = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | undefined>(undefined);
  // Guardado num ref: o widget é criado uma vez e chama sempre a versão mais nova.
  const notifyReady = useRef(onReadyChange);
  useEffect(() => {
    notifyReady.current = onReadyChange;
  });

  // O script carrega uma vez; `onReady` roda também quando o formulário troca
  // de passo e o componente volta a aparecer.
  function renderWidget() {
    if (!container.current || widgetId.current || !window.turnstile) return;
    notifyReady.current?.(false);
    widgetId.current = window.turnstile.render(container.current, {
      sitekey: SITE_KEY,
      language: "pt-br",
      theme: "auto",
      size: "flexible",
      callback: () => notifyReady.current?.(true),
      "expired-callback": () => notifyReady.current?.(false),
      "error-callback": () => notifyReady.current?.(false),
      "timeout-callback": () => notifyReady.current?.(false),
    });
  }

  useEffect(() => {
    if (!widgetId.current) return;
    notifyReady.current?.(false);
    window.turnstile?.reset(widgetId.current);
  }, [resetKey]);

  useEffect(
    () => () => {
      if (widgetId.current) window.turnstile?.remove(widgetId.current);
      widgetId.current = undefined;
    },
    [],
  );

  if (!SITE_KEY) return null;

  return (
    <>
      <Script id="cloudflare-turnstile" src={SCRIPT_URL} onReady={renderWidget} />
      {/* Altura reservada para a tela não pular quando o widget aparece. */}
      <div ref={container} className="min-h-[65px]" />
    </>
  );
}
