import { getLocale, getT } from "@/i18n/server";
import { APP_STORE_URL } from "@/lib/pro";

/** Whether AnyLink can be downloaded, in an article's own words. Follows `APP_STORE_URL`, so no article goes stale the
 * day 1.0 is approved. */
export async function Availability() {
  const t = await getT();
  return APP_STORE_URL ? (
    <>
      <a href={APP_STORE_URL}>{t("Get AnyLink on the App Store")}</a>
      {/^(ja|zh)/.test(await getLocale()) ? "。" : "."}
    </>
  ) : (
    t("It isn't on the App Store yet: version 1.0 is waiting for Apple's review.")
  );
}
