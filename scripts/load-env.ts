// Script chạy ngoài Next nên tự nạp .env.local (Node >= 20.12 có process.loadEnvFile).
import { existsSync } from 'node:fs';

for (const f of ['.env.local', '.env']) if (existsSync(f)) process.loadEnvFile(f);
