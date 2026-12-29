const UNAVAILABLE_ERROR_CODES = new Set([
  'ENOTFOUND',
  'EAI_AGAIN',
  'ECONNREFUSED',
  'ECONNRESET',
  'ETIMEDOUT',
  'EHOSTUNREACH',
  'ENETUNREACH',
  '57P03', // cannot_connect_now
  '08000', // connection_exception
  '08001', // sqlclient_unable_to_establish_sqlconnection
  '08003', // connection_does_not_exist
  '08004', // sqlserver_rejected_establishment_of_sqlconnection
  '08006', // connection_failure
]);

export function isDatabaseUnavailableError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const record = err as { code?: string; message?: string };
  if (record.code && UNAVAILABLE_ERROR_CODES.has(record.code)) return true;

  const message = typeof record.message === 'string' ? record.message : '';
  return (
    /ENOTFOUND|EAI_AGAIN|ECONNREFUSED|ETIMEDOUT|EHOSTUNREACH|ENETUNREACH/i.test(message) ||
    /connection terminated|timeout expired|could not connect|database .* unavailable/i.test(message)
  );
}

export function getDatabaseErrorMessage(err: unknown): string {
  const record = err as { code?: string; hostname?: string; message?: string } | null;
  const code = record?.code || '';
  const message = typeof record?.message === 'string' ? record.message : '';
  const host = typeof record?.hostname === 'string' ? record.hostname : '';

  if (code === 'ENOTFOUND' || /ENOTFOUND/i.test(message)) {
    const isSupabase = /supabase\.(co|com)/i.test(host) || /supabase\.(co|com)/i.test(message);
    if (isSupabase) {
      return 'Banco de dados Supabase não encontrado (ENOTFOUND). Verifique se o projeto está ativo (não pausado) no painel do Supabase e se a DATABASE_URL está correta.';
    }
    return 'Endereço do banco de dados não encontrado (ENOTFOUND). Verifique o host configurado na variável DATABASE_URL.';
  }

  if (code === 'ECONNREFUSED' || /ECONNREFUSED/i.test(message)) {
    return 'Conexão recusada pelo servidor PostgreSQL. Verifique se o banco está online e aceitando conexões.';
  }

  if (code === 'ETIMEDOUT' || /timeout/i.test(message)) {
    return 'Tempo esgotado ao conectar ao banco de dados PostgreSQL. Tente novamente em instantes.';
  }

  if (isDatabaseUnavailableError(err)) {
    return 'Banco de dados temporariamente indisponível. Verifique se o projeto Supabase está ativo e tente novamente.';
  }

  return 'Erro interno ao consultar o banco de dados.';
}
