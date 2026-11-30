import { test } from "node:test"
import assert from "node:assert/strict"
import {
  ApiError,
  noticeFromUrl,
  isValidEmail,
  formatCountdown,
  messages,
  isValidPassword,
  translateError,
} from "../app/lib/auth-helpers.ts"

const searchParams = (text) => new URLSearchParams(text)

test("e-mail: aceita nome@dominio.tld e recusa formatos incompletos", () => {
  assert.equal(isValidEmail("mariana.albuquerque@gmail.com"), true)
  assert.equal(isValidEmail("  mariana@gmail.com  "), true)
  assert.equal(isValidEmail("mariana.albuquerque@gmail"), false)
  assert.equal(isValidEmail("mariana@"), false)
  assert.equal(isValidEmail(""), false)
})

test("senha: mínimo de 8 caracteres", () => {
  assert.equal(isValidPassword("1234567"), false)
  assert.equal(isValidPassword("12345678"), true)
})

test("contagem do reenviar no formato 0:45", () => {
  assert.equal(formatCountdown(60), "1:00")
  assert.equal(formatCountdown(45), "0:45")
  assert.equal(formatCountdown(5), "0:05")
  assert.equal(formatCountdown(-3), "0:00")
})

test("login: 401 vira banner de credenciais + borda na senha", () => {
  const screenError = translateError(new ApiError(401), "login")
  assert.deepEqual(screenError.banner, { tone: "danger", text: messages.invalidCredentials })
  assert.equal(screenError.field?.name, "password")
})

test("login: conta criada com Google vira banner info", () => {
  const screenError = translateError(new ApiError(403, "google_account"), "login")
  assert.deepEqual(screenError.banner, { tone: "info", text: messages.googleAccount })
})

test("sem conexão em qualquer tela vira o banner de conexão", () => {
  for (const context of ["login", "register", "forgot-password", "reset-password"]) {
    assert.deepEqual(translateError(new ApiError(0, "OFFLINE"), context).banner, { tone: "danger", text: messages.offline })
  }
})

test("cadastro: 409 marca o campo e-mail como já cadastrado", () => {
  const screenError = translateError(new ApiError(409), "register")
  assert.equal(screenError.field?.name, "email")
  assert.equal(screenError.field?.key, "email-in-use")
  assert.equal(screenError.banner, undefined)
})

test("nova senha: link expirado ou inválido redireciona para /link-expired", () => {
  assert.equal(translateError(new ApiError(410), "reset-password").redirectTo, "/link-expired")
  assert.equal(translateError(new ApiError(400, "TOKEN_EXPIRED"), "reset-password").redirectTo, "/link-expired")
})

test("erro desconhecido vira banner genérico", () => {
  assert.deepEqual(translateError(new Error("boom"), "forgot-password").banner, { tone: "danger", text: messages.generic })
  assert.deepEqual(translateError(new ApiError(500), "login").banner, { tone: "danger", text: messages.generic })
})

test("avisos da URL: sessão expirada no topo, Google no formulário", () => {
  assert.equal(noticeFromUrl(searchParams("session=expired"))?.position, "top")
  assert.equal(noticeFromUrl(searchParams("google=cancelled"))?.tone, "info")
  assert.equal(noticeFromUrl(searchParams("google=failed"))?.tone, "danger")
  assert.equal(noticeFromUrl(searchParams("password=changed"))?.text, messages.passwordChanged)
  assert.equal(noticeFromUrl(searchParams("")), null)
})
