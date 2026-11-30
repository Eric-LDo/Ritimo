export type LoginRequest = { email: string; password: string }

export type RegisterRequest = { name: string; email: string; password: string }

export type ForgotPasswordRequest = { email: string }
export type ForgotPasswordResponse = { message?: string }

export type ValidateResetTokenRequest = { token: string }
export type ValidateResetTokenResponse = { email: string }

export type ResetPasswordRequest = { token: string; password: string }
export type ResetPasswordResponse = { message?: string }
