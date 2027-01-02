"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { z } from "zod";

import { ButtonLink } from "@/components/ui/button";
import { Choices, Form, PasswordField, TextField } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { Notice } from "@/components/ui/page";
import { api, unwrap } from "@/lib/api/client";
import { checkPasswordIdentity, email, newPassword, text } from "@/lib/rules";

import { AuthSide, IdentityPreview } from "./auth-side";

/** Only addresses inside this site, so a link cannot send a user elsewhere after sign-in. */
export function safeNext(next: string | null): string {
  return next && /^\/(?![/\\])/.test(next) && !next.startsWith("/sign-in") ? next : "/dashboard";
}

const signIn = z.object({
  email: text(1, 254),
  password: z.string().min(1, "Enter your password."),
});

// One clear action, as wide as the fields.
const wideButton = "[&_button[type=submit]]:w-full";

export function SignIn() {
  const router = useRouter();
  const params = useSearchParams();
  const client = useQueryClient();
  return (
    <>
      <AuthSide>
        <p className="max-w-[16ch] font-serif text-[clamp(36px,3.8vw,60px)] leading-[1.08] tracking-tight">
          Train on data that never leaves its owner
        </p>
        <p className="mt-5 max-w-[46ch] text-muted">
          Owners keep their files. Researchers get the model. Every permission is on the blockchain.
        </p>
      </AuthSide>
      <h1 className="text-[56px]">Sign in</h1>
      <p className="mt-3 mb-9 text-muted">With the email address of your account.</p>
      {params.has("ended") && (
        <div className="mb-7">
          <Notice>Your session has ended. Sign in to continue.</Notice>
        </div>
      )}
      <Form
        schema={signIn}
        defaults={{ email: "", password: "" }}
        submitLabel="Sign in"
        className={wideButton}
        onSubmit={async (body) => {
          await unwrap(api.POST("/api/auth/sign-in", { body }));
          client.clear();
          router.replace(safeNext(params.get("next")));
        }}
      >
        <TextField name="email" label="Email address" type="email" autoComplete="username" />
        <PasswordField name="password" label="Password" autoComplete="current-password" />
      </Form>
      <p className="mt-4 text-sm text-muted">
        If you forgot your password, contact an Administrator.
      </p>
      <OtherPage question="No account yet?" href="/create-account">
        Create one
      </OtherPage>
    </>
  );
}

function OtherPage({
  question,
  href,
  children,
}: {
  question: string;
  href: string;
  children: string;
}) {
  return (
    <p className="mt-9 flex items-center justify-between gap-4 border-t border-line pt-6">
      {question}
      <Link
        href={href}
        className="group inline-flex min-h-9 items-center gap-2 text-blue underline underline-offset-4"
      >
        {children}
        <Icon name="arrow" className="size-4 transition-transform group-hover:translate-x-0.5" />
      </Link>
    </p>
  );
}

const registration = z
  .object({
    role: z.enum(["Dataset Owner", "Researcher"], "Choose how you want to take part."),
    fullName: text(2, 100),
    email,
    password: newPassword,
    institution: text(0, 150),
  })
  .superRefine(checkPasswordIdentity);

const filled = "filled in";

export function CreateAccount() {
  const chosen = useSearchParams().get("role");
  const [pseudonym, setPseudonym] = useState<string | null>(null);

  if (pseudonym) {
    return (
      <>
        <AuthSide>
          <IdentityPreview
            pseudonym={pseudonym}
            hidden={[
              ["Full name", filled],
              ["Email address", filled],
              ["Institution", filled],
            ]}
          />
        </AuthSide>
        <h1 className="text-[56px]">Your account was created</h1>
        <p role="status" className="mt-5 mb-9 text-muted">
          Your pseudonym is <strong className="text-ink">{pseudonym}</strong>. The other side sees
          this instead of your name.
        </p>
        <ButtonLink href="/sign-in" look="primary">
          Sign in
        </ButtonLink>
      </>
    );
  }
  return (
    <>
      <h1 className="text-[56px]">Create an account</h1>
      <p className="mt-3 mb-9 text-muted">You take part under a pseudonym, not your name.</p>
      <Form
        schema={registration}
        defaults={{
          role:
            chosen === "owner"
              ? "Dataset Owner"
              : chosen === "researcher"
                ? "Researcher"
                : undefined,
          fullName: "",
          email: "",
          password: "",
          institution: "",
        }}
        submitLabel="Create account"
        className={wideButton}
        onSubmit={async ({ institution, ...body }) => {
          const made = await unwrap(
            api.POST("/api/auth/register", { body: { ...body, institution: institution || null } }),
          );
          setPseudonym(made.pseudonym);
        }}
      >
        <Preview />
        <Choices
          name="role"
          label="I want to"
          options={[
            {
              value: "Dataset Owner",
              label: "Share datasets for training",
              description: "Register datasets and decide who may train on them.",
            },
            {
              value: "Researcher",
              label: "Train models",
              description: "Find datasets, ask for access and run training jobs.",
            },
          ]}
        />
        <TextField
          name="fullName"
          label="Full name"
          autoComplete="name"
          hint="Never shown to other users. Only an Administrator can look it up, with a reason."
        />
        <TextField name="email" label="Email address" type="email" autoComplete="email" />
        <PasswordField
          name="password"
          label="Password"
          autoComplete="new-password"
          hint="8 to 64 characters, with at least one letter and one digit."
        />
        <TextField name="institution" label="Institution" optional autoComplete="organization" />
      </Form>
      <OtherPage question="Already have an account?" href="/sign-in">
        Sign in
      </OtherPage>
    </>
  );
}

/** Follows the form, so that people see what their name turns into before they send it. */
function Preview() {
  const { control } = useFormContext<z.input<typeof registration>>();
  const [role, fullName, address, institution] = useWatch({
    control,
    name: ["role", "fullName", "email", "institution"],
  });
  return (
    <AuthSide>
      <IdentityPreview
        role={role}
        hidden={[
          ["Full name", fullName],
          ["Email address", address],
          ["Institution", institution],
        ]}
      />
    </AuthSide>
  );
}
