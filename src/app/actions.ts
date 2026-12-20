"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function togglePurchased(formData: FormData) {
  const id = String(formData.get("id"));
  const purchased = formData.get("purchased") === "true";
  const supabase = await createClient();
  await supabase.from("gifts").update({ purchased: !purchased }).eq("id", id);
  revalidatePath("/");
}
