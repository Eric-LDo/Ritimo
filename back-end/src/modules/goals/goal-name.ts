export const MAX_GOAL_NAME_LENGTH = 60

// Chave usada no unique do banco: sem acento, sem maiúsculas e com espaços simples, a mesma regra que o front usa para avisar nome repetido
export function goalNameKey(name: string): string {
  return name
    .trim()
    .toLocaleLowerCase("pt-BR")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/\s+/g, " ")
}
