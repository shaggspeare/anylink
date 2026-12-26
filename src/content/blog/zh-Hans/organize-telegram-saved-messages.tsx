import Link from "next/link";
import { Availability } from "../availability";

export const title = "如何整理 Telegram“我的收藏”，并把链接导出来";
export const metaTitle = "Telegram“我的收藏”整理与链接导出方法";
export const description =
  "用聊天模式、标签和“链接”标签页整理 Telegram“我的收藏”，再用 Telegram Desktop 导出你存过的所有链接。附详细步骤、各项限制和 24 小时等待说明。";

export default function Body() {
  return (
    <>
      <p>
        <strong>想整理“我的收藏”，轻点顶部的标题，选择“以聊天模式查看”，收藏的内容就会按来源分组。只想看链接，就打开这个聊天的共享媒体，选择“链接”。要把链接取出来，需要用 Telegram Desktop 把聊天导出为 JSON。</strong>手机 App 不支持导出，所以最后这一步得用电脑。
      </p>

      <h2>先整理已有的内容</h2>
      <p>
        Telegram 为“我的收藏”提供了<a href="https://telegram.org/blog/new-saved-messages-and-9-more">专门的整理工具</a>。如果里面堆满了链接，下面这三个最有用：
      </p>
      <ul>
        <li>
          <strong>以聊天模式查看。</strong>轻点“我的收藏”的标题或 ⋯ 菜单即可切换。你转发进来的内容会按原来的联系人、群组或频道分组，常用的还可以置顶。
        </li>
        <li>
          <strong>标签。</strong>给收藏的消息添加一个表情回应，它就成了标签。你可以给标签命名，并在搜索时用它筛选。标签最初是作为 Telegram Premium 功能推出的。
        </li>
        <li>
          <strong>共享媒体。</strong>每个聊天都有一个汇总图片、文件和链接的页面。在“我的收藏”里，打开其中的“链接”标签页，就能跳过夹在中间的笔记和图片，最快地看到所有网址。
        </li>
      </ul>
      <p>
        如果只有几十个链接，这些可能就够用了。到了几百个，就没那么容易了：你搜的是消息，而不是链接指向的网页。如果当初只存了一个光秃秃的网址，除非还记得前后消息里的某个词，否则很难再找到。
      </p>

      <h2>从“我的收藏”导出链接</h2>
      <p>
        Telegram 的<a href="https://telegram.org/blog/export-and-more">导出工具</a>在 Telegram Desktop 里，也就是从 <a href="https://desktop.telegram.org">desktop.telegram.org</a> 下载的那个应用。Mac App Store 里另有一个 Telegram 应用，它没有这个功能。
      </p>
      <ol>
        <li>打开 Telegram Desktop，进入“我的收藏”。</li>
        <li>打开 ⋮ 菜单，选择“导出历史记录”。</li>
        <li>取消勾选图片、视频和文件。你只需要文字，这样导出也会快得多。</li>
        <li>在格式设置中，选择“机器可读的 JSON”。</li>
        <li>开始导出。你需要的文件名为 result.json。</li>
      </ol>
      <h3>选 JSON 还是 HTML？</h3>
      <p>
        HTML 适合阅读：用浏览器打开，往下翻就行。JSON 适合迁移，因为它会标出每条消息中哪些部分是链接，并保留收藏日期。如果要让其他应用读取这个文件，就选 JSON。
      </p>
      <h3>“出于安全考虑”：为什么可能要等一等</h3>
      <p>
        如果你刚刚登录 Telegram Desktop，导出请求可能会被拒绝，并提示你在某个日期之后再来。这是为了在别人请求你的数据时，让你有时间应对，Telegram 也会通知你的其他设备。通常需要等待 24 小时。如果 Telegram 在手机上给出批准选项，批准即可；否则就过段时间，在同一台电脑上重新导出。
      </p>

      <h2>把导出的文件变成资料库</h2>
      <p>
        JSON 文件翻看起来并不舒服。你可以用脚本处理它，也可以交给能读取它的应用。我们就做了一款：AnyLink，一个 iPhone 上的链接资料库。<Availability />它会这样导入 result.json：
      </p>
      <ol>
        <li>用“隔空投送”（AirDrop）把 result.json 发到 iPhone，或存储到 iCloud Drive。</li>
        <li>在 AnyLink 的导入界面选择 Telegram，然后选取文件。</li>
        <li>AnyLink 会检查每个链接，并列出已失效的，由你决定保留还是移到废纸篓。</li>
        <li>剩下的链接会归入不同的收藏集，你可以直接采用，也可以修改。</li>
      </ol>
      <p>有几点值得事先了解：</p>
      <ul>
        <li>你在链接前后写的文字会连同日期一起保留。</li>
        <li>同一个链接存过两次，只会导入一次。</li>
        <li>即使导出的是全部聊天，也只会读取“我的收藏”。</li>
        <li>图片、语音消息和不含链接的笔记不会导入，Telegram 的标签也不会。</li>
        <li>一次最多导入 5,000 个链接。</li>
      </ul>
      <p>
        导入免费，也不需要账户。资料库保存在你的 iPhone 上。不过，在检查链接和读取标题时，AnyLink 的服务器确实会看到这些链接。只有在你允许的情况下，AI 分组才会把标题和消息文字发送给 Anthropic。如果不允许，链接会改为按网站分组。
      </p>

      <h2>别让链接再堆起来</h2>
      <p>
        “我的收藏”适合当收件箱，因为转发很快。想让它一直只是个收件箱，有两个习惯：每隔几个月导出或清理一次；一年后还会用到的链接，就放到专门用来保存的地方。我们的<Link href="/zh-Hans/blog/best-app-to-save-links-on-iphone">iPhone 链接收藏 App 对比</Link>介绍了七个选择，其中大多数都不是我们的。
      </p>

      <h2>常见问题</h2>
      <h3>能在 iPhone 上导出“我的收藏”吗？</h3>
      <p>用 Telegram 自带的导出工具不行。它只在 Telegram Desktop 里，支持 Windows、Mac 和 Linux。</p>
      <h3>导出会删除什么内容吗？</h3>
      <p>不会。导出只是在电脑上生成一份副本。消息会一直留在 Telegram 里，直到你自己删除。</p>
      <h3>别人能看到我的收藏吗？</h3>
      <p>
        不能，这个聊天只属于你自己。但导出的文件不一样：能打开它的人都能看到内容，所以用完后请把它删掉。
      </p>
    </>
  );
}
