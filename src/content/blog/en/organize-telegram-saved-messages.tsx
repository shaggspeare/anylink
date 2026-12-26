import Link from "next/link";
import { Availability } from "../availability";

export const title = "How to organize Telegram Saved Messages, and get your links out";
export const metaTitle = "Organize Telegram Saved Messages & Export Your Links";
export const description =
  "Sort Telegram Saved Messages with chats, tags and the links tab, then export every link you saved with Telegram Desktop. Steps, limits and the 24-hour wait.";

export default function Body() {
  return (
    <>
      <p>
        <strong>
          To tidy Saved Messages, tap its title and choose View as Chats, which groups what you saved by where it came
          from. To see only links, open the chat&rsquo;s shared media and pick Links. To get the links out, export the
          chat as JSON from Telegram Desktop.
        </strong>{" "}
        The phone apps can&rsquo;t export, so that last part takes a computer.
      </p>

      <h2>Sort what&rsquo;s already there</h2>
      <p>
        Telegram gave Saved Messages{" "}
        <a href="https://telegram.org/blog/new-saved-messages-and-9-more">its own organizing tools</a>. These three help
        most when the chat is full of links:
      </p>
      <ul>
        <li>
          <strong>View as Chats.</strong> Tap the title of Saved Messages, or the ⋯ menu, to switch. Everything you
          forwarded is grouped by the person, group or channel it came from, and you can pin the ones you use.
        </li>
        <li>
          <strong>Tags.</strong> Add an emoji reaction to a saved message and it becomes a tag you can name and filter by
          in search. Telegram introduced tags as a Premium feature.
        </li>
        <li>
          <strong>Shared media.</strong> Every chat has a section for its photos, files and links. In Saved Messages, its
          links tab is the quickest way to see URLs without the notes and pictures between them.
        </li>
      </ul>
      <p>
        For a few dozen links, that may be all you need. It gets harder in the hundreds: you search messages, not the
        pages they point to, so a bare URL is hard to find again unless you remember a word from the message around it.
      </p>

      <h2>Export the links from Saved Messages</h2>
      <p>
        Telegram&rsquo;s <a href="https://telegram.org/blog/export-and-more">export tool</a> is part of Telegram Desktop,
        the app from <a href="https://desktop.telegram.org">desktop.telegram.org</a>. The separate Telegram app in the
        Mac App Store doesn&rsquo;t have it.
      </p>
      <ol>
        <li>Open Telegram Desktop and go to Saved Messages.</li>
        <li>Open the ⋮ menu and choose Export chat history.</li>
        <li>Untick photos, videos and files. You only want the text, and the export finishes much sooner.</li>
        <li>Under the format setting, choose Machine-readable JSON.</li>
        <li>Export. The file you need is called result.json.</li>
      </ol>
      <h3>JSON or HTML?</h3>
      <p>
        HTML is for reading: open it in a browser and scroll. JSON is for moving, because it marks which parts of each
        message are links and keeps the date you saved them. Pick JSON if another app will read the file.
      </p>
      <h3>&ldquo;For security reasons&rdquo;: why you may have to wait</h3>
      <p>
        If you&rsquo;ve just signed in to Telegram Desktop, the export can be refused with a date to come back on. It
        gives you time to react if somebody else asked for your data, and Telegram notifies your other devices. The wait
        is typically 24 hours. Approve the request from your phone if Telegram offers that, or come back later and repeat
        the export on the same computer.
      </p>

      <h2>Turn the export into a library</h2>
      <p>
        A JSON file isn&rsquo;t pleasant to browse. You can hand it to a script, or to an app that reads it. We make one
        of those: AnyLink, a link library for iPhone. <Availability /> Here&rsquo;s what its importer does with
        result.json:
      </p>
      <ol>
        <li>AirDrop result.json to your iPhone, or save it to iCloud Drive.</li>
        <li>In AnyLink, choose Telegram on the import screen and pick the file.</li>
        <li>AnyLink checks every link and shows you the ones that are gone, so you can keep or bin them.</li>
        <li>What&rsquo;s left is grouped into collections, which you can accept or change.</li>
      </ol>
      <p>A few details worth knowing first:</p>
      <ul>
        <li>The text you wrote around a link is kept with it, along with the date.</li>
        <li>The same link saved twice comes in once.</li>
        <li>From an export of all your chats, only Saved Messages is read.</li>
        <li>Photos, voice messages and notes without a link stay behind, and so do Telegram&rsquo;s tags.</li>
        <li>One import holds up to 5,000 links.</li>
      </ul>
      <p>
        Importing is free and needs no account. The library stays on your iPhone. AnyLink&rsquo;s server does see the
        links while it checks them and reads their titles, and AI grouping sends titles and message text to Anthropic
        only if you allow it. Say no, and links are grouped by site instead.
      </p>

      <h2>Keep the pile from coming back</h2>
      <p>
        Saved Messages works as an inbox because forwarding is quick. Two habits keep it one: export or clear it every
        few months, and send links you&rsquo;ll want in a year somewhere built to hold them. Our{" "}
        <Link href="/blog/best-app-to-save-links-on-iphone">comparison of link-saving apps for iPhone</Link> covers seven
        options, most of them not ours.
      </p>

      <h2>Common questions</h2>
      <h3>Can I export Saved Messages from my iPhone?</h3>
      <p>Not with Telegram&rsquo;s own export tool. It&rsquo;s in Telegram Desktop, on Windows, Mac or Linux.</p>
      <h3>Does exporting delete anything?</h3>
      <p>No. It makes a copy on your computer. The messages stay in Telegram until you delete them.</p>
      <h3>Can other people see my Saved Messages?</h3>
      <p>
        No, the chat is yours alone. An exported file is different: anyone who can open it can read it, so delete it once
        you&rsquo;ve finished.
      </p>
    </>
  );
}
