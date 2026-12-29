import 'dotenv/config';
import { Pool } from 'pg';
import { getDatabaseErrorMessage } from './dbUtils';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL não configurada. O servidor não será iniciado com um banco temporário.');
}

const getPoolSslConfig = (url: string) => {
  if (url.includes('sslmode=disable')) return false;
  if (url.includes('localhost') || url.includes('127.0.0.1')) {
    return url.includes('sslmode=require') ? { rejectUnauthorized: false } : false;
  }
  return { rejectUnauthorized: false };
};

// Always use the configured persistent PostgreSQL database.
// Never silently replace a failed production connection with an in-memory database.
const activePool = new Pool({
  connectionString: databaseUrl,
  ssl: getPoolSslConfig(databaseUrl),
  connectionTimeoutMillis: 10000
});

activePool.on('error', (err: any) => {
  console.error('❌ Erro no pool PostgreSQL:', err?.message || err);
});

const INIT_RETRY_COOLDOWN_MS = 5000;
let initialized = false;
let initPromise: Promise<void> | null = null;
let lastInitError: any = null;
let lastInitAttemptAt = 0;

const ensureInitialized = async () => {
  if (initialized) return;
  if (initPromise) {
    await initPromise;
    if (initialized) return;
    throw lastInitError;
  }

  const now = Date.now();
  if (lastInitError && now - lastInitAttemptAt < INIT_RETRY_COOLDOWN_MS) {
    throw lastInitError;
  }

  lastInitAttemptAt = now;
  initPromise = (async () => {
    try {
      await runSchema(activePool);
      initialized = true;
      lastInitError = null;
      console.log('✅ Conexão com o banco PostgreSQL estabelecida com sucesso.');
    } catch (err: any) {
      lastInitError = err;
      console.error('❌ Erro ao inicializar o banco PostgreSQL configurado:', err?.message || err);
      console.error('   ↳', getDatabaseErrorMessage(err));
    } finally {
      initPromise = null;
    }
  })();

  await initPromise;
  if (!initialized) {
    throw lastInitError;
  }
};

const pool = {
  query: async (text: string, params?: any[]) => {
    await ensureInitialized();
    return activePool.query(text, params);
  },
  on: (event: Parameters<typeof activePool.on>[0], listener: (...args: any[]) => void) => {
    activePool.on(event, listener);
    return pool;
  },
  connect: async () => {
    await ensureInitialized();
    return activePool.connect();
  }
};

export const query = async (text: string, params?: any[]) => {
  return pool.query(text, params);
};

const runSchema = async (targetPool: any) => {
  // Tentar registrar extensão se possível
  try {
    await targetPool.query('CREATE EXTENSION IF NOT EXISTS pgcrypto;');
  } catch (e) {
    // silently continue if extension creation not allowed
  }

  await targetPool.query(`
    CREATE TABLE IF NOT EXISTS image_assets (
      id TEXT PRIMARY KEY,
      mime_type TEXT NOT NULL,
      content_base64 TEXT NOT NULL,
      remote_url TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password TEXT,
      plain_password TEXT,
      name TEXT,
      role TEXT DEFAULT 'CLIENT',
      reset_token TEXT,
      reset_token_expires TIMESTAMP,
      expires_at TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS courses (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      image_url TEXT
    );

    CREATE TABLE IF NOT EXISTS modules (
      id SERIAL PRIMARY KEY,
      course_id INTEGER REFERENCES courses(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      order_index INTEGER DEFAULT 1,
      image_url TEXT
    );

    CREATE TABLE IF NOT EXISTS lessons (
      id SERIAL PRIMARY KEY,
      module_id INTEGER REFERENCES modules(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      video_url TEXT,
      content TEXT,
      file_url TEXT,
      duration INTEGER DEFAULT 15,
      order_index INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS user_access (
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      course_id INTEGER REFERENCES courses(id) ON DELETE CASCADE,
      PRIMARY KEY(user_id, course_id)
    );

    CREATE TABLE IF NOT EXISTS user_progress (
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      lesson_id INTEGER REFERENCES lessons(id) ON DELETE CASCADE,
      completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY(user_id, lesson_id)
    );

    CREATE TABLE IF NOT EXISTS lesson_ratings (
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      lesson_id INTEGER REFERENCES lessons(id) ON DELETE CASCADE,
      rating INTEGER CHECK (rating >= 1 AND rating <= 5),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, lesson_id)
    );

    CREATE TABLE IF NOT EXISTS lesson_comments (
      id SERIAL PRIMARY KEY,
      lesson_id INTEGER REFERENCES lessons(id) ON DELETE CASCADE,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      content TEXT NOT NULL,
      parent_id INTEGER REFERENCES lesson_comments(id) ON DELETE CASCADE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS lesson_comment_likes (
      comment_id INTEGER REFERENCES lesson_comments(id) ON DELETE CASCADE,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      PRIMARY KEY (comment_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );

    CREATE TABLE IF NOT EXISTS library_links (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      url TEXT NOT NULL,
      category TEXT DEFAULT 'Ferramentas',
      image_url TEXT,
      order_index INTEGER DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS dashboard_links (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      url TEXT NOT NULL,
      category TEXT DEFAULT 'FERRAMENTA',
      color_theme TEXT DEFAULT 'blue',
      image_url TEXT,
      icon TEXT DEFAULT 'link',
      order_index INTEGER DEFAULT 1,
      enabled BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS internal_tools (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      url TEXT NOT NULL,
      badge TEXT DEFAULT 'SISTEMA INTERNO',
      button_label TEXT DEFAULT 'Acessar Ferramenta',
      icon TEXT DEFAULT 'Calculator',
      order_index INTEGER DEFAULT 1,
      enabled BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS prospecting_entries (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      lead_name TEXT NOT NULL,
      type TEXT DEFAULT 'PAGO',
      channel TEXT DEFAULT 'Meta Ads',
      status TEXT DEFAULT 'NOVO',
      investment NUMERIC(10,2) DEFAULT 0,
      expected_value NUMERIC(10,2) DEFAULT 0,
      notes TEXT,
      entry_date DATE DEFAULT CURRENT_DATE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS daily_tasks (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      category TEXT DEFAULT 'Geral',
      completed BOOLEAN DEFAULT FALSE,
      completed_at TIMESTAMP,
      due_date DATE DEFAULT CURRENT_DATE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- Tabela de Controle Comercial: Métricas Consolidadas do Mês
    CREATE TABLE IF NOT EXISTS commercial_metrics (
      id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      month_year VARCHAR(7) NOT NULL,
      goal_value NUMERIC(15,2) DEFAULT 0,
      sales_value NUMERIC(15,2) DEFAULT 0,
      leads_count INTEGER DEFAULT 0,
      meetings_count INTEGER DEFAULT 0,
      deals_count INTEGER DEFAULT 0,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT unique_user_month UNIQUE (user_id, month_year)
    );
  `);


};

// Kick off initialization without crashing the process or switching to an empty in-memory DB.
// Subsequent requests will automatically retry after INIT_RETRY_COOLDOWN_MS if PostgreSQL recovers.
ensureInitialized().catch(() => {});

export default pool;
