/**
 * Script auxiliar para criar a conta inicial no Supabase Auth sem expor senha no repositório.
 *
 * Uso:
 *   $env:SEED_USERNAME="angedws"
 *   $env:SEED_PASSWORD="SUA_SENHA_AQUI"
 *   $env:SEED_FULL_NAME="Angélica Hebertz Dewes"
 *   npm run seed:user
 */

import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import path from "node:path";

// Carrega .env.local se existir
const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, "utf-8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const value = trimmed.slice(eqIndex + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = value;
  }
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const authDomain = process.env.NEXT_PUBLIC_LUMI_AUTH_DOMAIN || "lumi.app";

const username = (process.env.SEED_USERNAME || "angedws").trim().toLowerCase();
const password = process.env.SEED_PASSWORD;
const fullName = process.env.SEED_FULL_NAME || "Angélica Hebertz Dewes";

if (!supabaseUrl || !serviceRoleKey) {
  console.error("Erro: defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no .env.local.");
  process.exit(1);
}

if (!password || password.length < 6) {
  console.error("Erro: informe SEED_PASSWORD com pelo menos 6 caracteres.");
  process.exit(1);
}

const email = `${username}@${authDomain}`;
const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function main() {
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      username,
      full_name: fullName,
    },
  });

  if (error) {
    console.error("Falha ao criar usuário:", error.message);
    process.exit(1);
  }

  console.log(`Usuário criado com sucesso! Login: "${username}" (email interno: ${email}, id: ${data.user.id})`);
}

main();
