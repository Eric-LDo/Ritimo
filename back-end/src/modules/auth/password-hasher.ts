// Interface do hash de senha: o AuthService não sabe qual algoritmo é usado, então dá para trocar argon2id por bcrypt sem mexer nele
export interface PasswordHasher {
  hash(password: string): Promise<string>
  verify(password: string, hash: string): Promise<boolean>
}


export class BunPasswordHasher implements PasswordHasher {
  hash(password: string): Promise<string> {
    return Bun.password.hash(password, { algorithm: "argon2id" })
  }

  verify(password: string, hash: string): Promise<boolean> {
    return Bun.password.verify(password, hash)
  }
}
