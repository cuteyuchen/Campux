-- 保留上游迁移的校验和，旧频道凭据继续使用原字段名和原加密格式。
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = current_schema() AND table_name = 'BotAccount' AND column_name = 'preservedOfficialAppId'
  ) THEN
    ALTER TABLE "BotAccount" RENAME COLUMN "preservedOfficialAppId" TO "officialAppId";
    ALTER TABLE "BotAccount" RENAME COLUMN "preservedOfficialAppSecret" TO "officialAppSecret";
  ELSE
    ALTER TABLE "BotAccount" ADD COLUMN IF NOT EXISTS "officialAppId" TEXT,
                             ADD COLUMN IF NOT EXISTS "officialAppSecret" JSONB;
  END IF;
END $$;
