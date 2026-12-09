"""Add storage_url to documents, phone bio to users

Revision ID: a1b2c3d4e5f6
Revises: 6ba7bc9ed593
Create Date: 2026-10-08 14:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a1b2c3d4e5f6'
down_revision: Union[str, None] = '6ba7bc9ed593'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add storage_url to documents table (Supabase public URL)
    with op.batch_alter_table('documents', schema=None) as batch_op:
        batch_op.add_column(sa.Column('storage_url', sa.String(length=1000), nullable=True))
        # Make storage_path optional (nullable) since Supabase path replaces it
        batch_op.alter_column('storage_path', existing_type=sa.String(length=500),
                              nullable=True)

    # Add phone and bio to users table
    with op.batch_alter_table('users', schema=None) as batch_op:
        batch_op.add_column(sa.Column('phone', sa.String(length=30), nullable=True))
        batch_op.add_column(sa.Column('bio', sa.Text(), nullable=True))


def downgrade() -> None:
    with op.batch_alter_table('users', schema=None) as batch_op:
        batch_op.drop_column('bio')
        batch_op.drop_column('phone')

    with op.batch_alter_table('documents', schema=None) as batch_op:
        batch_op.drop_column('storage_url')
        batch_op.alter_column('storage_path', existing_type=sa.String(length=500),
                              nullable=False)
