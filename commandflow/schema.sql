-- PostgreSQL + Supabase Schema for CommandFlow
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Table definition
CREATE TABLE IF NOT EXISTS tasks (
    id UUID PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    status VARCHAR DEFAULT 'todo',
    priority VARCHAR DEFAULT 'medium',
    tags TEXT[] DEFAULT '{}',
    order_rank VARCHAR NOT NULL,
    due_date TIMESTAMPTZ,
    snoozed_until TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_tasks_order_rank ON tasks USING btree (order_rank);
CREATE INDEX IF NOT EXISTS idx_tasks_status_created_at ON tasks USING btree (status, created_at DESC);
