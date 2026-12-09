import type { SupabaseClient } from "@supabase/supabase-js";
import type { Application, ApplicationStatus } from "./types";
import type { Database } from "./supabase/database.types";

type DbApplication = Database["public"]["Tables"]["applications"]["Row"];
type ApplicationWrite = Database["public"]["Tables"]["applications"]["Insert"];
type AppClient = SupabaseClient<Database>;

const logoColors = ["#7467e8", "#635bff", "#1f9c71", "#f16b5b", "#4353ff"];
function companyColor(company: string) {
  const hash = [...company].reduce((sum, character) => sum + character.charCodeAt(0), 0);
  return logoColors[hash % logoColors.length];
}

export function fromDatabase(row: DbApplication): Application {
  return {
    id: row.id,
    company: row.company,
    role: row.job_title,
    location: row.location ?? "",
    salary: row.salary ?? "",
    date: row.applied_at,
    status: row.status as ApplicationStatus,
    color: companyColor(row.company),
    note: row.notes ?? "",
    description: row.job_description ?? "",
    url: row.job_url ?? "",
    // Interview scheduling is not represented by the current SQL schema.
    interview: "",
  };
}

function toDatabase(userId: string, app: Omit<Application, "id" | "color">): ApplicationWrite {
  return {
    user_id: userId,
    company: app.company.trim(),
    job_title: app.role.trim(),
    location: app.location.trim() || null,
    salary: app.salary.trim() || null,
    status: app.status,
    job_url: app.url?.trim() || null,
    job_description: app.description?.trim() || null,
    notes: app.note?.trim() || null,
    applied_at: app.date,
  };
}

export async function fetchApplications(client: AppClient, userId: string) {
  const { data, error } = await client
    .from("applications")
    .select("*")
    .eq("user_id", userId)
    .order("applied_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map(fromDatabase);
}

export async function addApplication(client: AppClient, userId: string, app: Omit<Application, "id" | "color">) {
  const { data, error } = await client
    .from("applications")
    .insert(toDatabase(userId, app))
    .select("*")
    .single();
  if (error) throw error;
  return fromDatabase(data);
}

export async function updateApplication(client: AppClient, userId: string, id: string, app: Omit<Application, "id" | "color">) {
  const { data, error } = await client
    .from("applications")
    .update(toDatabase(userId, app))
    .eq("id", id)
    .eq("user_id", userId)
    .select("*")
    .single();
  if (error) throw error;
  return fromDatabase(data);
}

export async function updateApplicationStatus(client: AppClient, userId: string, id: string, status: ApplicationStatus) {
  const { data, error } = await client
    .from("applications")
    .update({ status })
    .eq("id", id)
    .eq("user_id", userId)
    .select("*")
    .single();
  if (error) throw error;
  return fromDatabase(data);
}

export async function deleteApplication(client: AppClient, userId: string, id: string) {
  const { error } = await client
    .from("applications")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
}
