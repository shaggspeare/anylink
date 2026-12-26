import Link from "next/link";
import { Availability } from "../availability";

export const title = "How to find every link in a WhatsApp chat, and save them all";
export const metaTitle = "Find All Links in a WhatsApp Chat (and Export Them)";
export const description =
  "See every link shared in a WhatsApp chat on iPhone, search links across all chats, and export a chat to pull the links out. Plus why Export Chat can be blocked.";

export default function Body() {
  return (
    <>
      <p>
        <strong>
          On iPhone, open the chat, tap its name at the top, then tap Media, links and docs and choose Links. To search
          every chat at once, tap the search bar in the Chats tab and choose Links.
        </strong>{" "}
        To take the links out of WhatsApp, export the chat without media and read them from the text file.
      </p>

      <h2>See the links in one chat</h2>
      <ol>
        <li>Open the chat, whether it&rsquo;s a person, a group or your own &ldquo;Message yourself&rdquo; chat.</li>
        <li>Tap the name at the top.</li>
        <li>Tap Media, links and docs, then Links.</li>
      </ol>
      <p>
        This is the quickest answer when you know who sent the link. Tap one to open it, or go to the message to see what
        was said about it.
      </p>

      <h2>Search links across every chat</h2>
      <p>
        If you remember the link but not the chat, start from the Chats tab. Tap the search bar and pick the Links filter.
        WhatsApp <a href="https://faq.whatsapp.com/1131773267485499">offers these filters only there</a>, not in the
        search inside a single chat. That one looks for a word or jumps to a date.
      </p>
      <p>
        WhatsApp also has a view of <a href="https://faq.whatsapp.com/842274731791640">media from all chats</a>, with
        links included. It covers the past 14 days, so it suits last week&rsquo;s link and not last year&rsquo;s.
      </p>

      <h2>Export a chat to get all its links out</h2>
      <p>
        WhatsApp can&rsquo;t export only the links. It can <a href="https://faq.whatsapp.com/1180414079177245">export the
        conversation</a>, and the links are in it as plain text. On iPhone:
      </p>
      <ol>
        <li>Open the chat and tap its name.</li>
        <li>Tap Export chat.</li>
        <li>Choose Without media. Links are text, so nothing you need is lost and the file stays small.</li>
        <li>Choose Save to Files.</li>
      </ol>
      <p>
        You get a ZIP file with a text file inside, one line or more per message. From there you can search the text for
        &ldquo;http&rdquo;, or give the file to something that picks the links out.
      </p>
      <h3>When Export chat is missing or blocked</h3>
      <p>
        Someone may have turned on <a href="https://faq.whatsapp.com/715385484388016">Restricted chat</a>, or its
        predecessor, Advanced chat privacy. Both stop everyone in the chat from exporting it. In a group, the admins
        control the setting. In a one-to-one chat, either of you can. The links are still there to open and copy, but
        there&rsquo;s no way to export them in bulk, and it&rsquo;s fair to treat that as the other person&rsquo;s wish.
      </p>

      <h2>Turn the export into a list you can use</h2>
      <p>
        We make AnyLink, a link library for iPhone, and it reads this export as it is. <Availability />
      </p>
      <ol>
        <li>On the import screen, choose WhatsApp and pick the ZIP. There&rsquo;s nothing to unzip.</li>
        <li>AnyLink pulls out every link that starts with http or www, and drops repeats.</li>
        <li>It checks which links still work, and lets you keep or bin the ones that are gone.</li>
        <li>The rest is sorted into collections you can change.</li>
      </ol>
      <p>
        The message around each link is kept, because &ldquo;this is the place I told you about&rdquo; is often the only
        clue to what it is. Sender names are dropped. In a group, everyone&rsquo;s links come in, not only yours.
      </p>
      <p>
        It&rsquo;s free, with no account, and the library stays on your iPhone. AnyLink&rsquo;s server sees the links
        while it checks them and reads their titles. If you allow AI grouping, the titles and the message text go to
        Anthropic to be sorted. If you don&rsquo;t, links are grouped by site.
      </p>

      <h2>If you message links to yourself</h2>
      <p>
        A chat with yourself is a good place to drop a link and a poor place to find one a year later, once hundreds have
        scrolled by. You don&rsquo;t have to give up the habit. Export the chat now and then, or save the ones that matter
        to <Link href="/blog/best-app-to-save-links-on-iphone">an app made for keeping links</Link> in the first place. If
        your pile is in Telegram instead,{" "}
        <Link href="/blog/organize-telegram-saved-messages">Saved Messages has its own way out</Link>.
      </p>

      <h2>Common questions</h2>
      <h3>Does the other person know I exported the chat?</h3>
      <p>
        WhatsApp&rsquo;s help page on exporting doesn&rsquo;t mention a notification. It does let people prevent exports,
        with Restricted chat.
      </p>
      <h3>Can I put an exported chat back into WhatsApp?</h3>
      <p>No. WhatsApp says the export is a text file, not a backup, and can&rsquo;t be imported again.</p>
      <h3>Are view once messages included?</h3>
      <p>No. WhatsApp leaves them out of exports.</p>
    </>
  );
}
