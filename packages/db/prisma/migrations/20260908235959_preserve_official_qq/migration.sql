-- 上游 20260909000000 会删除旧频道授权列。先将原列改名保留，
-- 让该迁移仅删除空列。已经升级到个人 QQ 版的库没有旧列。
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = current_schema() AND table_name = 'BotAccount' AND column_name = 'officialAppId'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = current_schema() AND table_name = 'BotAccount'
      AND column_name IN ('personalQqToken', 'preservedOfficialAppId')
  ) THEN
    ALTER TABLE "BotAccount" RENAME COLUMN "officialAppId" TO "preservedOfficialAppId";
    ALTER TABLE "BotAccount" RENAME COLUMN "officialAppSecret" TO "preservedOfficialAppSecret";
    ALTER TABLE "BotAccount" ADD COLUMN "officialAppId" TEXT, ADD COLUMN "officialAppSecret" JSONB;
  END IF;
END $$;
