import "server-only";
import { revalidatePath } from "next/cache";

export function revalidateDashboard() {
  revalidatePath("/");
  revalidatePath("/dashboard");
}
