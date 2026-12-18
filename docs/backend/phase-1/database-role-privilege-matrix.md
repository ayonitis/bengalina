# Database roles and effective access

| Role | Allowed | Denied or isolated |
|---|---|---|
| bengalina_owner | NOLOGIN owner of app schemas/tables in local/test; used only through migrator role assumption | Direct authentication |
| bengalina_migrator | Connect local/test, explicitly SET ROLE owner, create SQL and journal under advisory lock | Inherited ownership and restore DB access |
| bengalina_runtime | Read catalogue projection, stock balances and guard marker | Cost, ledger, DDL, grant, mutation, journal, backup artifacts and restore |
| bengalina_backup | Read eight catalogue/inventory tables and guard marker to create filtered dump | DML, DDL, restore, ownership |
| bengalina_restore | Connect dedicated target only, use distinct NOLOGIN bengalina_restore_owner | Source DB and runtime access |
| bengalina_anon | Connect negative-test DB only | All private application reads and writes |
| phase1_cluster | Short-lived scratch cluster bootstrap authority | Never application or deployment credential |

Real PostgreSQL tests used the login identities to verify allowed reads and rejected operations. Backup and restore logins were also independently exercised. Deployment must test managed Postgres role/backup capabilities afresh. Anonymous application isolation here relies on database/schema grants and absence of a browser/Data API exposure; future RLS rules are a separate design gate.
