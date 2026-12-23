"use client";

// Client Component: cada escolha das Configurações é gravada na hora e mostra se deu certo.

import { useState, useTransition } from "react";

import {
  updateBio,
  updateConsent,
  updateDefaultVisibility,
  updateName,
  updatePrivateProfile,
  updateShowHomeCity,
  type SettingsResult,
} from "@/app/configuracoes/actions";
import { softChipClass } from "@/components/chip-styles";
import { strings } from "@/content/pt-BR";
import { BIO_MAX_LENGTH } from "@/lib/profile-visual";
import { NAME_MAX_LENGTH, OPTIONAL_PURPOSES, type OptionalPurpose } from "@/lib/signup";
import { VISIBILITY_OPTIONS, type Visibility } from "@/lib/visit-draft";

const text = strings.settings;
const visibilityLabels = strings.register.visibilityOptions;
const purposes = strings.signup.purposes;

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const fieldClass = `mt-2 block min-h-12 w-full rounded-control border border-line bg-surface px-4 text-base text-ink aria-invalid:border-danger ${focusRing}`;
const secondaryButton = `min-h-11 rounded-control border border-line px-4 text-sm font-semibold aria-disabled:opacity-60 ${focusRing}`;
const card = "rounded-card bg-surface p-4";

type Status = "idle" | "saving" | "saved" | "failed";

/** O resultado de uma ação: a sessão trocada recarrega a página, porque outra pessoa entrou. */
function handled(result: SettingsResult | { ok: false; error: string }): boolean {
  if (!result.ok && "sessionChanged" in result && result.sessionChanged) {
    window.location.reload();
    return false;
  }
  return result.ok;
}

function StatusText({ status, id }: { status: Status; id?: string }) {
  return (
    <p id={id} role="status" className={`mt-2 text-sm ${status === "failed" ? "font-medium text-danger" : "text-ink-muted"}`}>
      {status === "saving" ? text.saving : status === "saved" ? text.saved : status === "failed" ? text.failed : ""}
    </p>
  );
}

export function NameSettings({
  userId,
  name,
  username,
  homeCity,
}: {
  userId: string;
  name: string;
  username: string;
  homeCity: string | null;
}) {
  const [value, setValue] = useState(name);
  const [error, setError] = useState<keyof typeof text.errors | null>(null);
  const [status, setStatus] = useState<"idle" | "saved" | "failed">("idle");
  const [pending, startTransition] = useTransition();

  return (
    <section aria-labelledby="settings-profile" className={card}>
      <h2 id="settings-profile" className="font-semibold">
        {text.profileTitle}
      </h2>
      <form
        className="mt-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (pending) return;
          setStatus("idle");
          setError(null);
          startTransition(async () => {
            const result = await updateName(value, userId);
            if (!result.ok && "error" in result) {
              setError(result.error);
              return;
            }
            setStatus(handled(result) ? "saved" : "failed");
          });
        }}
      >
        <label htmlFor="settings-name" className="font-medium">
          {text.name}
        </label>
        <input
          id="settings-name"
          type="text"
          value={value}
          maxLength={NAME_MAX_LENGTH}
          autoComplete="name"
          onChange={(event) => {
            setValue(event.target.value);
            setStatus("idle");
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "settings-name-error" : "settings-name-note"}
          className={fieldClass}
        />
        {error ? (
          <p id="settings-name-error" className="mt-2 text-sm font-medium text-danger">
            {text.errors[error]}
          </p>
        ) : null}
        <p id="settings-name-note" className="mt-2 text-sm text-ink-muted">
          {text.fixedFields(username, homeCity)}
        </p>
        <button type="submit" aria-disabled={pending} className={`mt-3 ${secondaryButton}`}>
          {pending ? text.savingName : text.saveName}
        </button>
        <p role="status" className={`mt-2 text-sm ${status === "failed" ? "font-medium text-danger" : "text-ink-muted"}`}>
          {status === "saved" ? text.nameSaved : status === "failed" ? text.failed : ""}
        </p>
      </form>
    </section>
  );
}

export function PrivacySettings({
  userId,
  defaultVisibility,
  showHomeCity,
  isPrivate,
}: {
  userId: string;
  defaultVisibility: Visibility;
  showHomeCity: boolean;
  isPrivate: boolean;
}) {
  const [visibility, setVisibility] = useState(defaultVisibility);
  const [showCity, setShowCity] = useState(showHomeCity);
  const [privateProfile, setPrivateProfile] = useState(isPrivate);
  const [status, setStatus] = useState<Status>("idle");
  const [, startTransition] = useTransition();

  function save(apply: () => void, undo: () => void, action: () => Promise<SettingsResult>) {
    apply();
    setStatus("saving");
    startTransition(async () => {
      const result = await action();
      if (handled(result)) {
        setStatus("saved");
        return;
      }
      undo();
      setStatus("failed");
    });
  }

  return (
    <section aria-labelledby="settings-privacy" className={card}>
      <h2 id="settings-privacy" className="font-semibold">
        {text.privacyTitle}
      </h2>
      <fieldset className="mt-3" aria-describedby="settings-visibility-note">
        <legend className="font-medium">{text.defaultVisibility}</legend>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {VISIBILITY_OPTIONS.map((option) => (
            <label key={option} className={softChipClass}>
              <input
                type="radio"
                name="default-visibility"
                value={option}
                checked={visibility === option}
                onChange={() => {
                  const previous = visibility;
                  save(
                    () => setVisibility(option),
                    () => setVisibility(previous),
                    () => updateDefaultVisibility(option, userId),
                  );
                }}
                className="sr-only"
              />
              {visibilityLabels[option]}
            </label>
          ))}
        </div>
        <p id="settings-visibility-note" className="mt-2 text-sm text-ink-muted">
          {text.defaultVisibilityHint}
        </p>
      </fieldset>

      <label className="mt-4 flex min-h-11 items-start gap-3">
        <input
          type="checkbox"
          checked={showCity}
          onChange={(event) => {
            const next = event.target.checked;
            save(
              () => setShowCity(next),
              () => setShowCity(!next),
              () => updateShowHomeCity(next, userId),
            );
          }}
          aria-describedby="settings-show-city-note"
          className={`mt-0.5 size-5 shrink-0 accent-accent ${focusRing}`}
        />
        <span>
          <span className="font-medium">{text.showHomeCity}</span>
          <span id="settings-show-city-note" className="block text-sm text-ink-muted">
            {text.showHomeCityHint}
          </span>
        </span>
      </label>

      {/* Perfil privado (seção 7.13): seguir passa a exigir aprovação. */}
      <label className="mt-4 flex min-h-11 items-start gap-3">
        <input
          type="checkbox"
          checked={privateProfile}
          onChange={(event) => {
            const next = event.target.checked;
            save(
              () => setPrivateProfile(next),
              () => setPrivateProfile(!next),
              () => updatePrivateProfile(next, userId),
            );
          }}
          aria-describedby="settings-private-note"
          className={`mt-0.5 size-5 shrink-0 accent-accent ${focusRing}`}
        />
        <span>
          <span className="font-medium">{text.privateProfile}</span>
          <span id="settings-private-note" className="block text-sm text-ink-muted">
            {text.privateProfileHint}
          </span>
        </span>
      </label>
      <StatusText status={status} />
    </section>
  );
}

export function ConsentSettings({
  userId,
  consents,
}: {
  userId: string;
  consents: Record<OptionalPurpose, boolean>;
}) {
  const [granted, setGranted] = useState(consents);
  const [status, setStatus] = useState<Status>("idle");
  const [, startTransition] = useTransition();

  function toggle(purpose: OptionalPurpose, next: boolean) {
    setGranted((current) => ({ ...current, [purpose]: next }));
    setStatus("saving");
    startTransition(async () => {
      const result = await updateConsent(purpose, next, userId);
      if (handled(result)) {
        setStatus("saved");
        return;
      }
      setGranted((current) => ({ ...current, [purpose]: !next }));
      setStatus("failed");
    });
  }

  return (
    <section aria-labelledby="settings-consents" className={card}>
      <h2 id="settings-consents" className="font-semibold">
        {text.consentsTitle}
      </h2>
      <p className="mt-1 text-sm text-ink-muted">{text.consentsIntro}</p>
      <div className="mt-3 flex flex-col gap-3">
        {OPTIONAL_PURPOSES.map((purpose) => (
          <label key={purpose} className="flex min-h-11 items-start gap-3">
            <input
              type="checkbox"
              checked={granted[purpose]}
              onChange={(event) => toggle(purpose, event.target.checked)}
              aria-describedby={`consent-${purpose}-note`}
              className={`mt-0.5 size-5 shrink-0 accent-accent ${focusRing}`}
            />
            <span>
              <span className="font-medium">{purposes[purpose].label}</span>
              <span id={`consent-${purpose}-note`} className="block text-sm text-ink-muted">
                {purposes[purpose].description}
              </span>
            </span>
          </label>
        ))}
      </div>
      <StatusText status={status} />
    </section>
  );
}

/** A bio do perfil (identidade.md, "Perfil"): opcional, curta, e qualquer pessoa logada lê. */
export function BioSettings({ userId, bio }: { userId: string; bio: string | null }) {
  const [value, setValue] = useState(bio ?? "");
  const [error, setError] = useState<keyof typeof text.errors | null>(null);
  const [status, setStatus] = useState<"idle" | "saved" | "failed">("idle");
  const [pending, startTransition] = useTransition();

  return (
    <section aria-labelledby="settings-bio" className={card}>
      <h2 id="settings-bio" className="font-semibold">
        {text.bioTitle}
      </h2>
      <form
        className="mt-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (pending) return;
          setStatus("idle");
          setError(null);
          startTransition(async () => {
            const result = await updateBio(value, userId);
            if (!result.ok && "error" in result) {
              setError(result.error);
              return;
            }
            setStatus(handled(result) ? "saved" : "failed");
          });
        }}
      >
        <label htmlFor="settings-bio-field" className="font-medium">
          {text.bio}
        </label>
        <textarea
          id="settings-bio-field"
          value={value}
          rows={3}
          maxLength={BIO_MAX_LENGTH}
          onChange={(event) => {
            setValue(event.target.value);
            setStatus("idle");
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "settings-bio-error" : "settings-bio-note"}
          className={`${fieldClass} py-3`}
        />
        {error ? (
          <p id="settings-bio-error" className="mt-2 text-sm font-medium text-danger">
            {text.errors[error]}
          </p>
        ) : null}
        <p id="settings-bio-note" className="mt-2 text-sm text-ink-muted">
          {text.bioHint}
        </p>
        <button type="submit" aria-disabled={pending} className={`mt-3 ${secondaryButton}`}>
          {pending ? text.savingBio : text.saveBio}
        </button>
        <p role="status" className={`mt-2 text-sm ${status === "failed" ? "font-medium text-danger" : "text-ink-muted"}`}>
          {status === "saved" ? text.bioSaved : status === "failed" ? text.failed : ""}
        </p>
      </form>
    </section>
  );
}
