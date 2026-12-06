《字游记》基础字卡数据说明 / About the character-card data

文件 Files
  data/zi-cards.js    课本写字表以外的 1693 个字：拼音、一个组词、简短说明。
  data/zi-struct.js   2882 个字的字形结构：是什么结构、由哪几个部件组成、
                      哪个偏旁多表示意思、哪一部分提示读音。

来源 Source
  zi-cards.js：拼音、组词和说明是为本站另外写的，逐条对照过词典（包括下面这部开源字典的读音）。
  zi-struct.js：整理自开源项目 Make Me a Hanzi 的 dictionary.txt
  （https://github.com/skishore/makemeahanzi ，版本 commit bddc96d41bef78427ed0e034e9f7e31d71fd1b92）。
  按原项目的说明，dictionary.txt 源自 Unihan 数据库和 CJKlib。
  zi-struct.js is derived from dictionary.txt of the Make Me a Hanzi project, which is itself
  derived from the Unihan database and CJKlib.

许可 License
  dictionary.txt 按 GNU Lesser General Public License 第 3 版或更新版本发布。
  zi-struct.js 是它的衍生数据，同样按 LGPL-3.0-or-later 提供，可以自由复制、修改和再分发。
  许可全文（含 Unihan 数据的版权声明）见同目录的 MMAH-LGPL.txt，原项目的授权说明见 MMAH-COPYING.txt。
  LGPL 第 3 版是在 GNU 通用公共许可证（GPL）第 3 版之上附加条款，
  GPL 第 3 版全文见 https://www.gnu.org/licenses/gpl-3.0.html 。
  zi-struct.js is licensed under the GNU LGPL, version 3 or (at your option) any later version.
  See MMAH-LGPL.txt and MMAH-COPYING.txt in this directory.

本站所做的改动（2026年12月6日） Modifications made for this site
  THIS DATA HAS BEEN MODIFIED. 与原数据相比：
  1. 只用到“字形拆分”“形声字的形旁和声旁”“部首”“拼音”四项，没有收录英文释义和字源说明。
  2. 用程序筛选：部件的笔画数加起来和整个字对不上的、部件太生僻的、结构叫法有分歧的字不收；
     公认的独体字不拆。
  3. 改写成给小学生看的中文句子。偏旁的名称（如“三点水”）和“多和……有关”的说法是本站另外写的。
  4. “提示读音”按现在普通话的读音重新判断（同音、只差声调、只有韵母相同三种），
     多音字只取常见读音，读音不像的不提。
  5. 个别字按课本的讲法做了人工调整。
  Only the decomposition, phonetic/semantic component, radical and pinyin fields were used.
  Entries were filtered by program (stroke-count consistency, well-known components only),
  rewritten as simplified-Chinese sentences for children, and a few were adjusted by hand.

提醒 Note
  这些说明是程序整理的，没有经过语文老师审校；和课本、老师讲的不一样时，以课本和老师为准。
  两个文件都是纯文本数据，可以直接打开查看和修改。
