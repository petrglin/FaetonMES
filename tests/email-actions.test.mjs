import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import test from "node:test";
import ts from "typescript";
import { inquiryRecipients } from "../src/lib/quote-request.ts";

const config = { host: "smtp.example.com", port: 465, user: "sender@example.com", pass: "test-only", from: "sender@example.com" };

function loadAction(path, dependencies) {
  const source = readFileSync(new URL(path, import.meta.url), "utf8");
  const code = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  runInNewContext(code, {
    exports,
    process: { env: {} },
    require(name) {
      if (!(name in dependencies)) throw new Error(`Unexpected dependency: ${name}`);
      return dependencies[name];
    },
  });
  return exports;
}

function actionDependencies(capture) {
  return {
    "@/lib/quote-mail": {
      getQuoteMailConfig: () => config,
      async sendSiteMail(settings, message) { capture(settings, message); },
    },
    "@/lib/quote-request": { inquiryRecipients, isEmail: (value) => /^[^@]+@[^@]+\.[^@]+$/.test(value) },
  };
}

test("demo request sends to both approved mailboxes", async () => {
  let delivered;
  const { requestDemo } = loadAction("../src/app/contacts/demo-action.ts", actionDependencies((settings, message) => {
    delivered = { settings, message };
  }));
  const form = new FormData();
  form.set("name", "Иван Иванов");
  form.set("company", "Мебель");
  form.set("phone", "+7 921 123-45-67");
  form.set("email", "client@example.com");

  const result = await requestDemo(form);
  assert.equal(result.ok, true);
  assert.deepEqual(Array.from(delivered.message.to), inquiryRecipients);
  assert.equal(delivered.message.replyTo.address, "client@example.com");
  assert.match(delivered.message.text, /Компания: Мебель/);
});

test("callback request sends to both approved mailboxes", async () => {
  let delivered;
  const { requestCallback } = loadAction("../src/app/contacts/callback-action.ts", actionDependencies((settings, message) => {
    delivered = { settings, message };
  }));
  const form = new FormData();
  form.set("name", "Иван Иванов");
  form.set("phone", "+7 921 123-45-67");
  form.set("comment", "Позвонить утром");

  const result = await requestCallback(form);
  assert.equal(result.ok, true);
  assert.deepEqual(Array.from(delivered.message.to), inquiryRecipients);
  assert.match(delivered.message.text, /Позвонить утром/);
});
