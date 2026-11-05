-- =====================================================================
-- نقطة التراجع — إصلاح الأمان 2026-11-05
-- يعيد الصلاحيات وحالة RLS للعناصر المشمولة بالإصلاح كما كانت قبل التعديل.
-- اللقطة الكاملة محفوظة في المخطط الخاص rollback_snapshots:
--   school_readiness_plans_20261105            (56 سجلاً)
--   school_readiness_evidence_20261105         (232 سجلاً)
--   school_external_access_tokens_20261105     (21 سجلاً)
--   acl_state_20261105                         (حالة الصلاحيات لكل جداول وعروض ودوال public)
-- كود الواجهة قبل التعديل: commit 39a8e0e07686c6cfcf78ddfc65de3af0472464cc
-- التشغيل: الصق هذا الملف كاملاً في SQL Editor في Supabase ثم Run.
-- =====================================================================
begin;

-- 1) الجداول: إيقاف RLS وإعادة الصلاحيات كما كانت
alter table public.school_sessions                 disable row level security;
alter table public.weekly_followup_archive         disable row level security;
alter table public.teacher_followup_notifications  disable row level security;
alter table public.school_readiness_plans          disable row level security;
alter table public.school_readiness_evidence       disable row level security;

grant all on public.school_sessions, public.weekly_followup_archive, public.teacher_followup_notifications to anon, authenticated;
grant select, insert, update, delete on public.school_readiness_plans, public.school_readiness_evidence to anon, authenticated;

-- 2) العروض: إعادة security_invoker إلى وضعه الافتراضي وإعادة الصلاحيات
do $$
declare v text;
begin
  foreach v in array array['vw_school_task_summary','vw_assignee_task_workload','vw_student_guidance_signals',
    'vw_task_execution_facts','vw_school_execution_summary','vw_execution_by_record_group',
    'vw_platform_core_dashboard','vw_school_activity_facts','vw_impact_bank_summary'] loop
    execute format('alter view public.%I reset (security_invoker)', v);
    execute format('grant all on public.%I to anon, authenticated', v);
  end loop;
end $$;

-- 3) الدوال: إعادة صلاحية التشغيل
grant execute on function public.register_school_external_access(text,uuid,text,uuid,text,jsonb,jsonb,text,timestamptz) to public, anon, authenticated;
grant execute on function public.revoke_school_external_access(text,uuid,uuid) to public, anon, authenticated;
grant execute on function public.sync_task_delegation_lifecycle() to public, anon, authenticated;
grant execute on function public.match_knowledge_chunks(vector,double precision,integer,text) to anon, authenticated;

commit;

-- (اختياري) استعادة بيانات خطط الجاهزية من اللقطة إن تضررت البيانات:
-- truncate public.school_readiness_plans;
-- insert into public.school_readiness_plans select * from rollback_snapshots.school_readiness_plans_20261105;
