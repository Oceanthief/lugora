import { runSql, TEST_EMAIL_PREFIX } from "./db";

/** Depois de tudo: apaga as contas criadas pelos testes. Visitas, viagens e consentimentos vão junto. */
export default function globalTeardown() {
  // As fotos das contas de teste. O Storage não deixa apagar pelo banco sem esta licença; os arquivos
  // no disco do container local ficam sem uso e saem com um `npx supabase stop --no-backup`.
  runSql(
    `set storage.allow_delete_query = 'true';
     delete from storage.objects
     where bucket_id = 'photos'
       and owner_id in (select id::text from auth.users where email like '${TEST_EMAIL_PREFIX}%@example.com');`,
  );
  runSql(`delete from auth.users where email like '${TEST_EMAIL_PREFIX}%@example.com';`);
  // Os lugares que os testes criaram ficam sem dono quando a conta sai.
  runSql(`delete from public.places where origin = 'user' and created_by is null and name like '% E2E %';`);
}
