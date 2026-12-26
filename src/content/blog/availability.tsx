import { APP_STORE_URL } from "@/lib/pro";

/** Whether AnyLink can be downloaded, in an article's own words. Follows `APP_STORE_URL`, so no article goes stale the
 * day 1.0 is approved. */
export function Availability() {
  return APP_STORE_URL ? (
    <>
      It&rsquo;s on the <a href={APP_STORE_URL}>App Store</a>.
    </>
  ) : (
    <>It isn&rsquo;t on the App Store yet: version 1.0 is waiting for Apple&rsquo;s review.</>
  );
}
