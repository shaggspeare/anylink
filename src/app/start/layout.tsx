import { redirect } from "next/navigation";
import { currentPlan, currentUser } from "@/lib/db/current-user";
import { isPro } from "@/lib/plan";

/** Importing a bookmarks file is hundreds of saves at once: that needs an account, and Pro. */
export default async function StartLayout({ children }: LayoutProps<"/start">) {
  if (!(await currentUser())) redirect("/login");
  if (!isPro(await currentPlan())) redirect("/app");
  return children;
}
