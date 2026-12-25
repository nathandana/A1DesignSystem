"use client";
import { useEffect, useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  audiences,
  clothingRanges,
  dimensions,
  emptyQuiz,
  readQuiz,
  styleBrief,
  type StyleQuiz as Answers,
} from "../lib/style-quiz";
import {
  Button,
  ButtonContainer,
  ChoiceGroup,
  ErrorNote,
  Heading,
  Link,
  Paragraph,
  Section,
  Stack,
  StepTracker,
  StickyActions,
  TextareaField,
  TextField,
  useAction,
} from "./ui";

const draftKey = "professor.guest-style.v1";
const options = (values: readonly string[]) =>
  values.map((value) => ({
    value,
    label: value === "Open" ? "No preference" : value,
  }));
export function StyleQuiz({
  client,
  initial,
  signedIn,
  onSaved,
}: {
  client: SupabaseClient | null;
  initial?: Answers | null;
  signedIn: boolean;
  onSaved: () => void;
}) {
  const [answers, setAnswers] = useState<Answers>(initial ?? emptyQuiz);
  const [step, setStep] = useState(0);
  const [restoreReady, setRestoreReady] = useState(false);
  const [confirmation, setConfirmation] = useState(false);
  const [existing, setExisting] = useState(false);
  const task = useAction();
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (!signedIn) {
      try {
        const draft = JSON.parse(sessionStorage.getItem(draftKey) || "null");
        const valid = readQuiz(draft?.answers);
        if (
          valid &&
          Number.isInteger(draft.step) &&
          draft.step >= 0 &&
          draft.step <= 6
        ) {
          setAnswers(valid);
          setStep(draft.step);
        }
      } catch {
        /* Browser storage is optional. */
      }
    }
    setRestoreReady(true);
  }, [signedIn]);
  useEffect(() => {
    if (!restoreReady || signedIn || confirmation) return;
    try {
      sessionStorage.setItem(draftKey, JSON.stringify({ answers, step }));
    } catch {
      /* The quiz still works in memory. */
    }
  }, [answers, step, restoreReady, signedIn, confirmation]);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    heading.current?.focus();
  }, [step]);
  const clearDraft = () => {
    try {
      sessionStorage.removeItem(draftKey);
    } catch {}
  };
  const result: Answers = {
    ...answers,
    brief: answers.brief.trim() || styleBrief(answers),
  };
  function saveMember() {
    void task.run(async () => {
      if (!client) throw Error("Account sign-in is unavailable.");
      const { error } = await client.auth.updateUser({
        data: { vp_style_quiz: result },
      });
      if (error) throw Error("Your style could not be saved. " + error.message);
      clearDraft();
      onSaved();
    });
  }
  function submitAccount(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    void task.run(async () => {
      if (!client) throw Error("Account sign-up is unavailable.");
      const email = String(form.get("email")).trim(),
        password = String(form.get("password"));
      if (existing) {
        const login = await client.auth.signInWithPassword({ email, password });
        if (login.error) throw Error(login.error.message);
        const saved = await client.auth.updateUser({
          data: { vp_style_quiz: result },
        });
        if (saved.error) throw Error(saved.error.message);
        clearDraft();
        onSaved();
        return;
      }
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin + "/onboarding?confirmed=1",
          data: { vp_style_quiz: result },
        },
      });
      if (error)
        throw Error("The account could not be created. " + error.message);
      clearDraft();
      if (data.session) {
        onSaved();
        return;
      }
      setConfirmation(true);
    });
  }
  if (
    signedIn &&
    initial &&
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).has("confirmed")
  )
    return (
      <Stack gap={16} align="start">
        <Heading as="h1">Your style is saved</Heading>
        <Paragraph>{initial.brief || styleBrief(initial)}</Paragraph>
        <Link href="/">Open your wardrobe</Link>
      </Stack>
    );
  if (confirmation)
    return (
      <Stack gap={16} align="start">
        <Heading as="h1">Check your email</Heading>
        <Paragraph>
          Follow the account confirmation link to finish signing in. New
          accounts keep the quiz answers with their profile.
        </Paragraph>
        <Link href="/">Return to sign in</Link>
      </Stack>
    );
  const axis = step >= 1 && step <= 4 ? dimensions[step - 1] : null;
  const total = signedIn ? 6 : 7;
  const title =
    step === 0
      ? "Who are you styling?"
      : (axis?.question ??
        (step === 5
          ? "Your style brief"
          : existing
            ? "Sign in to save your style"
            : "Create your account"));
  return (
    <Section contentWidth="md" padding="none">
      <Stack gap={24}>
        <Stack gap={4}>
          <Paragraph size="sm" color="muted">
            Style quiz · Step {step + 1} of {total}
          </Paragraph>
          <h1 className="quiz-heading" ref={heading} tabIndex={-1}>
            {title}
          </h1>
        </Stack>
        {step === 0 && (
          <Stack gap={20}>
            <ChoiceGroup
              label="Wearer’s age range"
              name="age"
              value={answers.age}
              options={options(audiences)}
              onChange={(value) =>
                setAnswers({ ...answers, age: value as Answers["age"] })
              }
            />
            <ChoiceGroup
              label="Clothing preferences"
              name="range"
              value={answers.range}
              options={options(clothingRanges)}
              onChange={(value) =>
                setAnswers({ ...answers, range: value as Answers["range"] })
              }
            />
          </Stack>
        )}
        {axis && (
          <fieldset className="quiz-options">
            <legend className="visually-hidden">{axis.name}</legend>
            {axis.labels.map((label, i) => (
              <label key={label} className="quiz-choice">
                <input
                  type="radio"
                  name={axis.key}
                  value={i + 1}
                  checked={answers.scores[axis.key] === i + 1}
                  onChange={() =>
                    setAnswers({
                      ...answers,
                      brief: "",
                      scores: { ...answers.scores, [axis.key]: i + 1 },
                    })
                  }
                />
                <span
                  aria-hidden="true"
                  className={
                    "quiz-swatch quiz-" + axis.key + " quiz-level-" + (i + 1)
                  }
                  style={
                    { "--quiz-position": i * 25 + "%" } as React.CSSProperties
                  }
                />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>
        )}
        {step === 5 && (
          <TextareaField
            label="Your style brief"
            value={answers.brief || styleBrief(answers)}
            maxLength={1500}
            rows={4}
            onChange={(e) => setAnswers({ ...answers, brief: e.target.value })}
          />
        )}
        {step === 6 && (
          <form id="quiz-account" onSubmit={submitAccount}>
            <Stack gap={16}>
              <Paragraph>{result.brief}</Paragraph>
              <TextField
                name="email"
                label="Email address"
                type="email"
                autoComplete="email"
                required
              />
              <TextField
                name="password"
                label="Password"
                type="password"
                autoComplete={existing ? "current-password" : "new-password"}
                minLength={existing ? undefined : 8}
                required
              />
              <Button
                type="button"
                variant="tertiary"
                onClick={() => setExisting(!existing)}
              >
                {existing
                  ? "Create a new account"
                  : "I already have an account"}
              </Button>
            </Stack>
          </form>
        )}
        <ErrorNote message={task.error} />
        <StickyActions contentWidth="md" className="vp-quiz-actions">
          <StepTracker steps={total} currentStep={step + 1} align="center" />
          <ButtonContainer align="end">
            {step > 0 && (
              <Button
                size="sm"
                variant="secondary"
                disabled={task.pending}
                onClick={() => setStep(step - 1)}
              >
                Back
              </Button>
            )}
            {step === 6 ? (
              <Button form="quiz-account" type="submit" loading={task.pending}>
                {existing
                  ? "Sign in and save style"
                  : "Create account and save style"}
              </Button>
            ) : step === 5 && signedIn ? (
              <Button loading={task.pending} onClick={saveMember}>
                Save style brief
              </Button>
            ) : (
              <Button onClick={() => setStep(step + 1)}>
                {step === 4
                  ? "See my style brief"
                  : step === 5
                    ? "Continue to account"
                    : "Continue"}
              </Button>
            )}
          </ButtonContainer>
        </StickyActions>
      </Stack>
    </Section>
  );
}
