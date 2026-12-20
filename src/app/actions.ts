"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { after } from "next/server";
import { enrichGift } from "@/lib/enrich";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

async function childSlug(supabase: Supabase, childId: string) {
  const { data } = await supabase
    .from("children")
    .select("slug")
    .eq("id", childId)
    .single();
  return data?.slug ?? "";
}

// Devuelve el id del familiar elegido, creando uno nuevo si hace falta.
async function resolveGiver(supabase: Supabase, fd: FormData) {
  const giverId = str(fd, "giver_id");
  if (giverId !== "__new") return giverId || null;

  const name = str(fd, "new_giver_name").slice(0, 80);
  if (!name) return null;
  const { data: existing } = await supabase
    .from("givers")
    .select("id")
    .ilike("name", name)
    .maybeSingle();
  if (existing) return existing.id as string;

  const { data, error } = await supabase
    .from("givers")
    .insert({ name })
    .select("id")
    .single();
  if (error) throw new Error("No se pudo crear el familiar");
  return data.id as string;
}

function giftFields(fd: FormData) {
  const occasion = str(fd, "occasion") === "papa_noel" ? "papa_noel" : "reyes";
  const mode = str(fd, "purchase_mode");
  const url = str(fd, "product_url");
  const price = Number(str(fd, "price_eur").replace(",", "."));
  const photo = str(fd, "photo_path");
  return {
    child_id: str(fd, "child_id"),
    title: str(fd, "title").slice(0, 200),
    occasion,
    store: str(fd, "store").slice(0, 80) || null,
    purchase_mode: mode === "online" || mode === "tienda" ? mode : null,
    product_url: /^https?:\/\//i.test(url) ? url.slice(0, 1000) : null,
    price_eur: str(fd, "price_eur") && Number.isFinite(price) && price >= 0 ? Math.round(price * 100) / 100 : null,
    photo_path: /^regalos\/[\w-]+\.jpg$/.test(photo) ? photo : null,
    comment: str(fd, "comment").slice(0, 1000) || null,
  };
}

export async function addGift(fd: FormData) {
  const supabase = await createClient();
  const fields = giftFields(fd);
  const giver_id = await resolveGiver(supabase, fd);
  const { data: gift, error } = await supabase
    .from("gifts")
    .insert({ ...fields, giver_id })
    .select("id")
    .single();
  if (error || !gift) throw new Error("No se pudo guardar el regalo");
  after(() => enrichGift(gift.id, fields.title));
  revalidatePath("/");
  redirect(`/?nino=${await childSlug(supabase, fields.child_id)}`);
}

export async function updateGift(fd: FormData) {
  const supabase = await createClient();
  const id = str(fd, "id");
  const fields = giftFields(fd);
  const giver_id = await resolveGiver(supabase, fd);
  const { data: before } = await supabase.from("gifts").select("title").eq("id", id).single();
  const titleChanged = before?.title !== fields.title;
  const { error } = await supabase
    .from("gifts")
    .update({
      ...fields,
      giver_id,
      purchased: fd.get("purchased") === "on",
      ...(titleChanged ? { enrichment_status: "pending" } : {}),
    })
    .eq("id", id);
  if (error) throw new Error("No se pudo guardar el regalo");
  if (titleChanged) after(() => enrichGift(id, fields.title));
  revalidatePath("/");
  redirect(`/?nino=${await childSlug(supabase, fields.child_id)}`);
}

export async function deleteGift(fd: FormData) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("gifts")
    .delete()
    .eq("id", str(fd, "id"))
    .select("child_id")
    .single();
  revalidatePath("/");
  redirect(data ? `/?nino=${await childSlug(supabase, data.child_id)}` : "/");
}

export async function togglePurchased(fd: FormData) {
  const supabase = await createClient();
  const purchased = fd.get("purchased") === "true";
  await supabase.from("gifts").update({ purchased: !purchased }).eq("id", str(fd, "id"));
  revalidatePath("/");
}

export async function saveGiver(fd: FormData) {
  const supabase = await createClient();
  const name = str(fd, "name").slice(0, 80);
  const email = str(fd, "email").toLowerCase() || null;
  const id = str(fd, "id");
  const row = { name, email };
  const { error } = id
    ? await supabase.from("givers").update(row).eq("id", id)
    : await supabase.from("givers").insert(row);
  revalidatePath("/familia");
  if (error) redirect(`/familia?error=${error.code === "23505" ? "email" : "save"}`);
  redirect("/familia");
}

export async function inviteGiver(fd: FormData) {
  const supabase = await createClient();
  const id = str(fd, "id");
  const email = str(fd, "email").toLowerCase();
  if (!email) redirect("/familia?error=email");

  const { data: giver, error } = await supabase
    .from("givers")
    .update({ email })
    .eq("id", id)
    .select("id, name")
    .single();
  if (error || !giver) redirect(`/familia?error=${error?.code === "23505" ? "email" : "save"}`);

  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const { error: inviteError } = await createAdminClient().auth.admin.inviteUserByEmail(
    email,
    { data: { name: giver.name }, redirectTo: `${origin}/set-password` },
  );
  if (inviteError) {
    const already = /already/i.test(inviteError.message);
    redirect(`/familia?error=${already ? "registered" : "invite"}`);
  }

  await supabase.from("givers").update({ invited_at: new Date().toISOString() }).eq("id", id);
  revalidatePath("/familia");
  redirect(`/familia?invitado=${encodeURIComponent(giver.name)}`);
}

export async function retryEnrich(fd: FormData) {
  const supabase = await createClient();
  const id = str(fd, "id");
  const { data: gift } = await supabase
    .from("gifts")
    .update({ enrichment_status: "pending" })
    .eq("id", id)
    .select("id, title")
    .single();
  if (gift) after(() => enrichGift(gift.id, gift.title));
  revalidatePath(`/regalo/${id}`);
}
