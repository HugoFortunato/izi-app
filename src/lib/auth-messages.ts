export function authErrorMessage(message: string): string {
  const normalized = message.toLowerCase();

  if (normalized.includes("rate limit")) {
    return "Muitos e-mails em pouco tempo. Aguarde um momento e tente novamente.";
  }

  if (normalized.includes("already registered")) {
    return "Este e-mail já tem conta. Entre ou recupere a senha.";
  }

  if (
    normalized.includes("invalid login") ||
    normalized.includes("invalid credentials")
  ) {
    return "E-mail ou senha incorretos.";
  }

  if (normalized.includes("email not confirmed")) {
    return "Confirme o e-mail antes de entrar. Veja a caixa de entrada.";
  }

  if (
    normalized.includes("already been registered") ||
    normalized.includes("email address is already")
  ) {
    return "Este e-mail já está em uso.";
  }

  if (normalized.includes("invalid") && normalized.includes("email")) {
    return "E-mail inválido.";
  }

  if (normalized.includes("password")) {
    return "A senha precisa ter pelo menos 6 caracteres.";
  }

  return message;
}
