import asyncio
import asyncpg
import json
from datetime import datetime, date
from sqlalchemy.schema import CreateTable
from sqlalchemy.dialects import postgresql
from app.core.database import Base
import app.models  # register all models

async def export_full_sql():
    # 1. Generate DDL from SQLAlchemy Base.metadata
    ddl_statements = []
    ddl_statements.append("-- ====================================================================")
    ddl_statements.append("-- UniProject AI — Full Production Database Schema & Seed Data")
    ddl_statements.append("-- Target Engine: PostgreSQL 15+ / Supabase")
    ddl_statements.append(f"-- Generated At: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    ddl_statements.append("-- ====================================================================")
    ddl_statements.append("")
    ddl_statements.append("CREATE EXTENSION IF NOT EXISTS \"uuid-ossp\";")
    ddl_statements.append("CREATE EXTENSION IF NOT EXISTS \"vector\";")
    ddl_statements.append("")
    ddl_statements.append("-- --------------------------------------------------------------------")
    ddl_statements.append("-- 1. DDL: TABLE DEFINITIONS")
    ddl_statements.append("-- --------------------------------------------------------------------")
    ddl_statements.append("")

    # Sort tables by dependency
    sorted_tables = Base.metadata.sorted_tables
    for table in sorted_tables:
        create_stmt = str(CreateTable(table).compile(dialect=postgresql.dialect())).strip()
        # Add IF NOT EXISTS
        create_stmt = create_stmt.replace("CREATE TABLE ", "CREATE TABLE IF NOT EXISTS ")
        ddl_statements.append(create_stmt + ";")
        ddl_statements.append("")

    # 2. Fetch live data from Supabase
    conn = await asyncpg.connect(
        host='aws-0-ap-southeast-1.pooler.supabase.com',
        port=5432,
        user='postgres.vlmrwwtnllbzckaalhwl',
        password='Yw9o6cdEQZtjeTGQ',
        database='postgres',
        ssl='require'
    )

    ddl_statements.append("-- --------------------------------------------------------------------")
    ddl_statements.append("-- 2. DML: SEED DATA (36 Users, 5 Projects, 10 Proposals, Tasks, Chat)")
    ddl_statements.append("-- --------------------------------------------------------------------")
    ddl_statements.append("")

    for table in sorted_tables:
        tbl_name = table.name
        rows = await conn.fetch(f'SELECT * FROM "{tbl_name}"')
        if not rows:
            continue

        cols = list(rows[0].keys())
        cols_str = ", ".join([f'"{c}"' for c in cols])
        ddl_statements.append(f"-- Table: {tbl_name} ({len(rows)} rows)")

        for row in rows:
            vals = []
            for c in cols:
                val = row[c]
                if val is None:
                    vals.append("NULL")
                elif isinstance(val, bool):
                    vals.append("TRUE" if val else "FALSE")
                elif isinstance(val, (int, float)):
                    vals.append(str(val))
                elif isinstance(val, (dict, list)):
                    s = json.dumps(val).replace("'", "''")
                    vals.append(f"'{s}'::jsonb" if isinstance(val, dict) else f"'{s}'")
                elif isinstance(val, (datetime, date)):
                    vals.append(f"'{val.isoformat()}'")
                else:
                    s = str(val).replace("'", "''")
                    vals.append(f"'{s}'")
            vals_str = ", ".join(vals)
            ddl_statements.append(f'INSERT INTO "{tbl_name}" ({cols_str}) VALUES ({vals_str}) ON CONFLICT DO NOTHING;')
        ddl_statements.append("")

    await conn.close()

    # Also add alembic_version record so Alembic is happy
    ddl_statements.append("-- Alembic Version Stamp")
    ddl_statements.append("CREATE TABLE IF NOT EXISTS alembic_version (version_num VARCHAR(32) NOT NULL, CONSTRAINT alembic_version_pkc PRIMARY KEY (version_num));")
    ddl_statements.append("INSERT INTO alembic_version (version_num) VALUES ('a1b2c3d4e5f6') ON CONFLICT DO NOTHING;")
    ddl_statements.append("")

    full_sql = "\n".join(ddl_statements)

    # Save to both backend and root for easy user access
    output_path = "uniproject_supabase_complete.sql"
    with open(output_path, "w", encoding="utf-8") as f:
        f.write(full_sql)

    # Also copy to root directory
    import shutil
    shutil.copyfile(output_path, "../uniproject_supabase_complete.sql")

    print(f"Full SQL Schema + Data written successfully ({len(ddl_statements)} lines) to {output_path} and root!")

if __name__ == "__main__":
    asyncio.run(export_full_sql())
