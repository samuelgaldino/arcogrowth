import 'dotenv/config';
import { Pool } from 'pg';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { newDb, DataType } from 'pg-mem';

const databaseUrl = process.env.DATABASE_URL;

let activePool: any;
let isUsingMemoryDb = false;

// Create fallback pg-mem instance with UUID and custom functions support
const createMemoryPool = () => {
  const memDb = newDb();
  
  // Register gen_random_uuid
  memDb.public.registerFunction({
    name: 'gen_random_uuid',
    returns: DataType.uuid,
    impure: true,
    implementation: () => crypto.randomUUID(),
  });

  memDb.public.registerFunction({
    name: 'version',
    returns: DataType.text,
    implementation: () => 'PostgreSQL 15.0 (pg-mem fallback)'
  });

  memDb.public.registerFunction({
    name: 'current_database',
    returns: DataType.text,
    implementation: () => 'postgres'
  });

  const pgAdapter = memDb.adapters.createPg();
  return new pgAdapter.Pool();
};

const getPoolSslConfig = (url: string) => {
  if (url.includes('sslmode=disable')) return false;
  if (url.includes('localhost') || url.includes('127.0.0.1')) {
    return url.includes('sslmode=require') ? { rejectUnauthorized: false } : false;
  }
  return { rejectUnauthorized: false };
};

if (!databaseUrl) {
  console.warn('⚠️ DATABASE_URL não encontrada. Inicializando PostgreSQL em memória (pg-mem).');
  activePool = createMemoryPool();
  isUsingMemoryDb = true;
} else {
  activePool = new Pool({
    connectionString: databaseUrl,
    ssl: getPoolSslConfig(databaseUrl),
    connectionTimeoutMillis: 5000
  });
  activePool.on('error', (err: any) => {
    console.warn('⚠️ Erro no pool PostgreSQL externo:', err?.message || err);
  });
}

let initPromise: Promise<void> | null = null;

const switchToMemoryDb = async (reason?: any) => {
  if (!isUsingMemoryDb) {
    console.warn('⚠️ Alternando para engine local pg-mem:', reason?.message || reason || 'falha de conexão');
    activePool = createMemoryPool();
    isUsingMemoryDb = true;
    await runSchema(activePool);
  }
};

// Wrapper pool that can delegate queries
const pool = {
  query: async (text: string, params?: any[]) => {
    if (initPromise) {
      await initPromise;
    }
    try {
      return await activePool.query(text, params);
    } catch (err: any) {
      if (!isUsingMemoryDb) {
        await switchToMemoryDb(err);
        return activePool.query(text, params);
      }
      throw err;
    }
  },
  on: (event: string, listener: (...args: any[]) => void) => {
    if (activePool.on) activePool.on(event, listener);
    return pool;
  },
  connect: async () => {
    if (initPromise) {
      await initPromise;
    }
    try {
      return await activePool.connect();
    } catch (err: any) {
      if (!isUsingMemoryDb) {
        await switchToMemoryDb(err);
        return activePool.connect();
      }
      throw err;
    }
  }
};

// Helper para rodar queries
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

  // ==========================================
  // DADOS DE TESTE (SEED)
  // ==========================================
  
  // 1. Admin
  const adminEmail = 'samuelgaldino86@gmail.com';
  const adminRes = await targetPool.query('SELECT * FROM users WHERE email = $1', [adminEmail]);
  let adminId: number;
  if (adminRes.rows.length === 0) {
    const hash = bcrypt.hashSync('admin123', 10);
    const ins = await targetPool.query(
      'INSERT INTO users (email, password, plain_password, name, role) VALUES ($1, $2, $3, $4, $5) RETURNING id', 
      [adminEmail, hash, 'admin123', 'Samuel Galdino', 'ADMIN']
    );
    adminId = ins.rows[0].id;
    console.log('✅ Admin criado');
  } else {
    adminId = adminRes.rows[0].id;
    await targetPool.query('UPDATE users SET plain_password = $1 WHERE email = $2 AND plain_password IS NULL', ['admin123', adminEmail]);
  }

  // 2. Alunos de Exemplo (Empresários de Consórcios)
  const seedStudents = [
    { email: 'aluno@arcogrowth.com', name: 'Aluno Teste', pass: 'aluno123', role: 'CLIENT' },
    { email: 'carlos.mendes@consorcios.com', name: 'Carlos Mendes (Consórcios SP)', pass: 'aluno123', role: 'CLIENT' },
    { email: 'mariana.rios@imoveiscredito.com', name: 'Mariana Rios (Crédito Imobiliário)', pass: 'aluno123', role: 'CLIENT' },
    { email: 'rafael.borges@cartasprime.com', name: 'Rafael Borges (Prime Invest)', pass: 'aluno123', role: 'CLIENT' }
  ];

  const studentUserIds: { id: number; name: string }[] = [];

  for (const st of seedStudents) {
    let sRes = await targetPool.query('SELECT id, name FROM users WHERE email = $1', [st.email]);
    if (sRes.rows.length === 0) {
      const hash = bcrypt.hashSync(st.pass, 10);
      const inserted = await targetPool.query(
        'INSERT INTO users (email, password, plain_password, name, role) VALUES ($1, $2, $3, $4, $5) RETURNING id, name',
        [st.email, hash, st.pass, st.name, st.role]
      );
      studentUserIds.push(inserted.rows[0]);
    } else {
      studentUserIds.push(sRes.rows[0]);
    }
  }

  // 3. Seed de Cursos & Módulos básicos se não existirem
  const coursesCount = await targetPool.query('SELECT COUNT(*) FROM courses');
  if (parseInt(coursesCount.rows[0].count, 10) === 0) {
    const courseRes = await targetPool.query(`
      INSERT INTO courses (title, description, image_url)
      VALUES (
        'Formação Estratégica em Consórcios de Alto Padrão',
        'Domine captação de leads qualificados, reuniões de fechamento de crédito e escala de vendas de cotas.',
        'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80'
      ) RETURNING id
    `);
    const cId = courseRes.rows[0].id;
    
    // Conceder acesso a todos os alunos
    for (const st of studentUserIds) {
      await targetPool.query('INSERT INTO user_access (user_id, course_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [st.id, cId]).catch(() => {});
    }
    await targetPool.query('INSERT INTO user_access (user_id, course_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [adminId, cId]).catch(() => {});
  }

  // 4. Seed de Links do Dashboard
  const dashLinksCount = await targetPool.query('SELECT COUNT(*) FROM dashboard_links');
  if (parseInt(dashLinksCount.rows[0].count, 10) === 0) {
    await targetPool.query(`
      INSERT INTO dashboard_links (title, description, url, category, color_theme, icon, order_index, enabled)
      VALUES 
        ('Grupo do WhatsApp', 'Comunidade VIP de alunos e suporte exclusivo do consultor', 'https://chat.whatsapp.com/GzCklEA2GVEI9sADRyENmC', 'COMUNIDADE', 'green', 'MessageCircle', 1, TRUE),
        ('Calculadora de Metas', 'Calcule métricas de vendas, investimento em anúncios e projeções', 'https://calculadora.arcogrowth.com.br', 'FERRAMENTA', 'cyan', 'Calculator', 2, TRUE),
        ('Controle Comercial', 'Acompanhe sua meta mensal e registre seus leads, reuniões e vendas.', '/tracker', 'GESTÃO', 'amber', 'Table', 3, TRUE),
        ('Biblioteca de Links', 'Acesse a biblioteca completa de arquivos, planilhas e links essenciais do consultor', '/library', 'BIBLIOTECA', 'purple', 'FolderSymlink', 4, TRUE)
    `);
    console.log('✅ Seed de links do dashboard concluído');
  } else {
    // Atualizar a descrição do card Controle Comercial conforme especificação
    await targetPool.query(`
      UPDATE dashboard_links 
      SET description = 'Acompanhe sua meta mensal e registre seus leads, reuniões e vendas.' 
      WHERE url = '/tracker' OR title ILIKE '%Controle Comercial%'
    `).catch(() => {});
    // Remover link antigo de checklist caso ainda exista no banco
    await targetPool.query("DELETE FROM dashboard_links WHERE url = '/checklist'").catch(() => {});
  }

  // 4b. Seed de Ferramentas Internas (Biblioteca -> Ferramentas Principais)
  const internalSeedFlag = await targetPool.query("SELECT value FROM settings WHERE key = 'internal_tools_seeded'");
  if (internalSeedFlag.rows.length === 0) {
    const toolsCount = await targetPool.query('SELECT COUNT(*) FROM internal_tools');
    if (parseInt(toolsCount.rows[0].count, 10) === 0) {
      await targetPool.query(`
        INSERT INTO internal_tools (title, description, url, badge, button_label, icon, order_index, enabled)
        VALUES
          ('Calculadora de Metas', 'Calculadora completa para planejar faturamento e projeções do consultor.', 'https://calculadora.samuelgaldinoads.com.br/', 'SISTEMA EXTERNO', 'Acessar Calculadora', 'Calculator', 1, TRUE),
          ('Controle Comercial', 'Gestão completa de leads (Pago e Orgânico), métricas de CPL/CAC e tutoriais com apoio comercial.', '/tracker', 'SISTEMA INTEGRADO', 'Abrir Controle Comercial', 'Table', 2, TRUE)
      `);
    }
    await targetPool.query("INSERT INTO settings (key, value) VALUES ('internal_tools_seeded', '1') ON CONFLICT (key) DO NOTHING").catch(() => {});
  }

  // 5. Seed de Métricas de Controle Comercial para o Mês Atual e Mês Anterior
  const currentMonth = '2026-10';
  const prevMonth = '2026-09';

  const metricsSeeds = [
    // Aluno Teste
    { email: 'aluno@arcogrowth.com', month: currentMonth, goal: 1000000, sales: 650000, leads: 84, meetings: 21, deals: 4 },
    { email: 'aluno@arcogrowth.com', month: prevMonth, goal: 800000, sales: 750000, leads: 70, meetings: 18, deals: 3 },
    // Carlos Mendes
    { email: 'carlos.mendes@consorcios.com', month: currentMonth, goal: 1500000, sales: 1250000, leads: 112, meetings: 32, deals: 6 },
    // Mariana Rios
    { email: 'mariana.rios@imoveiscredito.com', month: currentMonth, goal: 800000, sales: 900000, leads: 68, meetings: 19, deals: 5 },
    // Rafael Borges
    { email: 'rafael.borges@cartasprime.com', month: currentMonth, goal: 2000000, sales: 1600000, leads: 145, meetings: 40, deals: 7 },
    // Admin (para testes de lançamento pessoal)
    { email: 'samuelgaldino86@gmail.com', month: currentMonth, goal: 2500000, sales: 2100000, leads: 160, meetings: 45, deals: 9 }
  ];

  for (const m of metricsSeeds) {
    const uRes = await targetPool.query('SELECT id FROM users WHERE email = $1', [m.email]);
    if (uRes.rows.length > 0) {
      const uid = uRes.rows[0].id;
      await targetPool.query(`
        INSERT INTO commercial_metrics (user_id, month_year, goal_value, sales_value, leads_count, meetings_count, deals_count, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP)
        ON CONFLICT (user_id, month_year) DO NOTHING
      `, [uid, m.month, m.goal, m.sales, m.leads, m.meetings, m.deals]).catch(() => {});
    }
  }

  console.log('✅ Banco de dados PostgreSQL / commercial_metrics inicializado com sucesso.');
};

// Criar tabelas e rodar seed
const initDB = async () => {
  try {
    await runSchema(activePool);
  } catch (err: any) {
    if (!isUsingMemoryDb) {
      console.warn('⚠️ Conexão PostgreSQL falhou na inicialização. Alternando para pg-mem:', err?.message || err);
      activePool = createMemoryPool();
      isUsingMemoryDb = true;
      await runSchema(activePool);
    } else {
      console.error('❌ Erro ao inicializar banco de dados:', err);
    }
  }
};

initPromise = initDB();

export default pool;
