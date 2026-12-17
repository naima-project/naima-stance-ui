// Signing in: with a username and a password, with a passkey, and with a one-time code when the service asks for
// one. It is app state, so it is a machine in the store and moves only through its transitions; checking what
// was entered is the business of its outputs, since only the service knows the answer.
//
// Its control (which step follows which, when a field is refused, that no input is taken while a reply is awaited) is
// a model, src/lib/machines/auth/model, with its properties checked, and the machine is generated from it by
// naima-codegen. This file keeps what the model has no data for and nothing else decides: the username, the words of an
// error, and the calls to the outputs, whose replies come back as the machine's inputs.
//
// What it never does, by design (WCAG 2.2 SC 3.3.8, accessible authentication): it asks no puzzle, no CAPTCHA and
// nothing to remember or transcribe beyond the password, which a password manager can fill, and the one-time
// code, which the browser can fill from a message. It never keeps the password: it is passed to its outputs and
// dropped. It keeps the username, so a later step never asks for it again.

import { Auth as Control } from "../machines/auth/generated/typescript/auth/auth.svelte.ts";
import type { Field, Step_ } from "../machines/auth/generated/typescript/auth/auth.svelte.ts";

export type AuthStep = "credentials" | "checking" | "code" | "checking-code" | "signed-in";

/** The field an error is about, so the form can tie the message to it. */
export type AuthField = "username" | "password" | "code";

/** What the service answered: signed in, a one-time code needed, or refused with why, in words a person reads. */
export type AuthReply =
  | { result: "signed-in" }
  | { result: "code" }
  | { result: "refused"; error: string; field?: AuthField };

export interface AuthView {
  readonly step: AuthStep;
  /** Why the last attempt was refused, in words, or null. */
  readonly error: string | null;
  /** The field the error is about, or null for an error about the whole attempt. */
  readonly field: AuthField | null;
  /** The username given, kept for the next steps. */
  readonly username: string;
  /** Whether signing in with a passkey is offered: the outputs can do it. */
  readonly passkey: boolean;
}

export interface AuthOutputs {
  /** Checks a username and a password. */
  password(username: string, password: string): Promise<AuthReply>;
  /** Signs in with a passkey (WebAuthn); absent when the service or the browser has none. */
  passkey?(): Promise<AuthReply>;
  /** Checks a one-time code. */
  code(code: string): Promise<AuthReply>;
}

/** @deprecated The old name of AuthOutputs, kept for one release, then removed. */
export type AuthPort = AuthOutputs;

export type AuthEvent =
  | { type: "password" }
  | { type: "passkey" }
  | { type: "code" }
  | { type: "back" };

const STEPS: Record<Step_, AuthStep> = {
  CREDENTIALS: "credentials",
  CHECKING: "checking",
  CODE: "code",
  CHECKING_CODE: "checking-code",
  SIGNED_IN: "signed-in",
};
const FIELDS: Record<Field, AuthField | null> = {
  NO_FIELD: null,
  F_USERNAME: "username",
  F_PASSWORD: "password",
  F_CODE: "code",
};
const ASKED: Record<AuthField, Field> = { username: "F_USERNAME", password: "F_PASSWORD", code: "F_CODE" };

export class Auth {
  #username = $state("");
  /** The words of the service's own refusal, shown while the machine's error is a refusal. */
  #refusal = $state("");
  readonly view: AuthView;
  readonly #control: Control;
  readonly #outputs: AuthOutputs;
  /** The question the machine asked the outputs, whose reply is awaited; null in the reply is no answer at all. */
  #asked: Promise<AuthReply | null> | null = null;
  #call: (() => Promise<AuthReply>) | null = null;

  constructor(outputs: AuthOutputs) {
    this.#outputs = outputs;
    this.#control = new Control({ passkey: typeof outputs.passkey === "function" }, {
      askPassword: () => this.#ask(this.#call!),
      askPasskey: () => this.#ask(() => outputs.passkey!()),
      askCode: () => this.#ask(this.#call!),
    });
    const control = this.#control;
    const self = this;
    this.view = {
      get step() {
        return STEPS[control.view.step];
      },
      get error() {
        switch (control.view.err) {
          case "NO_ERROR":
            return null;
          case "ENTER_USERNAME":
            return "Enter your username.";
          case "ENTER_PASSWORD":
            return "Enter your password.";
          case "ENTER_CODE":
            return "Enter the code you received.";
          case "REFUSED":
            return self.#refusal;
          case "UNANSWERED":
            return "The service did not answer. Try again in a moment.";
        }
      },
      get field() {
        return FIELDS[control.view.field];
      },
      get username() {
        return self.#username;
      },
      passkey: typeof outputs.passkey === "function",
    };
  }

  allowed(event: AuthEvent): boolean {
    switch (event.type) {
      case "password":
        return this.#control.allowed({ type: "password", user: true, secret: true });
      case "passkey":
        return this.#control.allowed({ type: "passkey" });
      case "code":
        return this.#control.allowed({ type: "code", given: true });
      case "back":
        return this.#control.allowed({ type: "back" });
    }
  }

  /**
   * Signs in with a username and a password. An empty one is refused here, with the field it is about.
   * @person
   */
  async password(username: string, password: string): Promise<boolean> {
    if (!this.allowed({ type: "password" })) return false;
    const name = username.trim();
    this.#call = () => this.#outputs.password(name, password);
    this.#control.password(name !== "", password !== "");
    if (!name || !password) return false;
    this.#username = name;
    return await this.#settle();
  }

  /**
   * Signs in with a passkey, through the outputs.
   * @person
   */
  async passkey(): Promise<boolean> {
    if (!this.#control.passkey()) return false;
    return await this.#settle();
  }

  /**
   * Gives the one-time code the service asked for.
   * @person
   */
  async code(code: string): Promise<boolean> {
    if (!this.allowed({ type: "code" })) return false;
    const given = code.replace(/\s+/g, "");
    this.#call = () => this.#outputs.code(given);
    this.#control.code(given !== "");
    if (!given) return false;
    return await this.#settle();
  }

  /** Leaves the code step for the credentials, to sign in another way. */
  back(): boolean {
    return this.#control.back();
  }

  /** What the machine asks of the service: the call is made now, its reply is awaited by #settle. */
  #ask(call: () => Promise<AuthReply>): void {
    this.#asked = (async () => {
      try {
        return await call();
      } catch {
        return null;
      }
    })();
  }

  /** Waits for the service's reply to the question just asked and gives it to the machine as its input. */
  async #settle(): Promise<boolean> {
    const reply = await this.#asked!;
    this.#asked = null;
    if (reply === null) this.#control.unanswered();
    else if (reply.result === "signed-in") this.#control.signedIn();
    else if (reply.result === "code") this.#control.needCode();
    else {
      this.#refusal = reply.error;
      this.#control.refused(reply.field ? ASKED[reply.field] : "NO_FIELD");
    }
    return true;
  }
}
