import { readFile, readdir, writeFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import {
  excludedRoutes,
  inferCategory,
  inferOutput,
  pdfContract,
  primaryActionIds,
  routeOverrides,
  siteOrigin,
} from "./tool-contracts.mjs";

const root = new URL("../", import.meta.url);
const projectRoot = fileURLToPath(root);
const execFileAsync = promisify(execFile);
const googleVerification = process.env.GOOGLE_SITE_VERIFICATION?.trim();
const bingVerification = process.env.BING_SITE_VERIFICATION?.trim();
const brandMark = '<img class="brand-mark" src="/assets/brand/shiagent-mark-black.svg" width="28" height="28" alt="" aria-hidden="true">';
const noindexPages = new Set([
  "line-art-generator/index.html",
  "ja/line-art-generator/index.html",
]);

const pageCopy = {
  "pdf/index.html": {
    title: "Free PDF Tools — Convert, Number, Watermark, Crop & Organize | SHIAGENT",
    description: "Free on-device PDF tools to merge, split, reorder, convert pages to images, add page numbers or watermarks, and crop margins without uploading files.",
  },
  "ja/pdf/index.html": {
    title: "無料PDFツール｜画像変換・ページ番号・透かし・クロップ | SHIAGENT",
    description: "PDFの結合・分割・並べ替え・画像変換・ページ番号・透かし・クロップを無料で。アップロードせずブラウザ内で安全に処理できます。",
  },
  "ja/terms/index.html": {
    title: "利用規約 | SHIAGENT",
    description: "SHIAGENTの画像・SVG・PDFツールおよびワークフローをご利用いただく際の条件を定めた利用規約です。",
  },
  "terms/index.html": {
    title: "Terms of Use | SHIAGENT",
    description: "Terms governing your use of SHIAGENT's browser-based image, SVG and PDF tools and workflows.",
  },
  "ja/privacy/index.html": {
    title: "プライバシーポリシー | SHIAGENT",
    description: "SHIAGENTにおける画像・PDF等のローカル処理、ブラウザ内ストレージ、アクセスログなどの情報の取扱いを説明します。",
  },
  "privacy/index.html": {
    title: "Privacy Policy | SHIAGENT",
    description: "How SHIAGENT handles local file processing, browser storage, server logs and related information.",
  },
  "ja/index.html": {
    title: "無料の画像・SVG・PDFツール｜ブラウザで一括処理 | SHIAGENT",
    description: "画像圧縮、HEIC・WebP変換、リサイズ、トリミング、SVG変換、PDF結合・分割を無料で一括処理。ファイルをアップロードせず、ブラウザ内で安全に使えます。",
  },
  "index.html": {
    title: "Free Image, SVG & PDF Tools — Private Batch Processing | SHIAGENT",
    description: "Compress, convert, resize and crop images; edit SVGs; and merge or split PDFs for free. Files stay on your device with private, in-browser batch processing.",
  },
  "ja/tools/index.html": {
    title: "ツール・ワークフロー一覧 | シアゲント",
    description: "シアゲントで使える画像・SVG・PDF・ファイルツールと、ブラウザで完結するワークフローを一覧から探せます。",
  },
  "tools/index.html": {
    title: "All Tools & Workflows | SHIAGENT",
    description: "Browse every SHIAGENT image, SVG, PDF and file tool, plus complete browser-based workflows in one catalog.",
  },
  "ja/use-cases/index.html": {
    title: "目的から選ぶツール一覧 | シアゲント",
    description: "画像を軽くする、SVGに変換する、背景を透明にするなど、目的からシアゲントのツールを選べる用途別一覧です。",
  },
  "use-cases/index.html": {
    title: "Find a Tool by Use Case | SHIAGENT",
    description: "Find the right SHIAGENT tool for compressing images, creating SVGs, removing backgrounds and other common creative tasks.",
  },
  "ja/image-compressor/index.html": {
    description: "PNG・JPEG（JPG）・WebP画像を自動判別し、画質を保ちながら容量を一括圧縮。無料・アップロード不要・枚数制限なしでブラウザ内処理できます。",
    lead: "PNG・JPEG（JPG）・WebPを自動判別し、画質を保ちながら画像容量を削減。<br>複数画像もアップロードせず、ブラウザ内でまとめて圧縮します。",
  },
  "ja/image-converter/index.html": {
    title: "HEICをJPG・PNG・WebPに変換｜画像形式を一括変換 | SHIAGENT",
    description: "iPhoneのHEIC・HEIFをJPGへ変換。PNG、JPEG、WebP、AVIF、GIF、BMP、TIFFも追加でき、選択したPNG・JPEG・WebP形式へ無料で一括変換できます。",
    lead: "iPhoneのHEIC・HEIFやPNG・JPEG・WebPなどをまとめて追加。<br>すべての画像を、選んだPNG・JPEG（JPG）・WebP形式へ一括変換します。",
  },
  "ja/image-resizer/index.html": {
    title: "画像リサイズ｜ピクセル・比率指定で一括サイズ変更 | SHIAGENT",
    description: "PNG・JPEG・WebP・HEIC画像を、任意の縦横pxまたは元画像の％で一括リサイズ。縦横比を維持して指定範囲へ収める無料の画像サイズ変更ツールです。",
    lead: "画像の幅・高さをピクセル指定、または元サイズに対する％で変更。<br>縦横比を維持した縮小・拡大も、複数画像へまとめて適用できます。",
  },
  "ja/image-cropper/index.html": {
    title: "画像トリミング｜余白を自動削除・一括切り抜き | SHIAGENT",
    description: "画像を手動トリミング、または白・透明背景の余白を自動削除。余白、キャンバスサイズ、対象物の占有率まで複数画像で一括統一できます。",
    lead: "画像の手動切り抜き、白・透明余白の自動トリミング、Canvas規格の統一に対応。<br>大量の画像も同じ範囲・余白・対象物サイズへまとめて整えます。",
  },
  "ja/canvas-padding/index.html": {
    title: "画像に余白を追加｜キャンバスサイズを一括調整 | SHIAGENT",
    description: "画像の上下左右へpx・％で余白を追加し、512×512など指定キャンバスの中央へ配置。透明・白・黒・任意色の背景で複数画像を一括処理できます。",
    lead: "画像の上下左右に余白を追加し、指定キャンバスの中央へ配置。<br>透明・白・任意色の背景で、複数画像を同じサイズと余白へ統一します。",
  },
  "ja/image-joiner/index.html": {
    title: "画像結合｜複数画像を横・縦・グリッドで1枚に | SHIAGENT",
    description: "複数画像を横並び・縦並び・グリッドで1枚に結合。画像の順番、間隔、背景色を調整し、ブラウザ内でアップロードせずに作成できます。",
    lead: "複数画像を横並び、縦並び、グリッド配置で1枚に結合。<br>順番や間隔を確認しながら、比較画像やコラージュをブラウザ内で作れます。",
  },
  "ja/metadata-cleaner/index.html": {
    title: "EXIF・画像メタデータ削除｜GPS情報を一括消去 | SHIAGENT",
    description: "PNG・JPEG・WebPからEXIF、GPS位置情報、撮影日時、カメラ情報、XMP、IPTCを一括削除。再圧縮せず画質を維持し、ブラウザ内で安全に保存できます。",
    lead: "EXIF、GPS位置情報、撮影日時、カメラ情報などを複数画像から一括削除。<br>画像を再圧縮せず、画質を変えないままプライバシー情報を消去します。",
  },
  "ja/image-to-svg/index.html": {
    title: "画像をSVGに変換｜PNG・JPEG・WebPをベクター化 | SHIAGENT",
    description: "PNG・JPEG・WebPの線画、ロゴ、アイコンを編集可能なSVGへ変換。複数素材の自動分割、トレース品質調整、一括保存に対応した無料ベクター化ツールです。",
    lead: "PNG・JPEG・WebPの線画、ロゴ、アイコンを編集しやすいSVGへベクター化。<br>1画像ずつの変換にも、複数イラストの自動分割にも対応します。",
  },
  "ja/svg-to-image/index.html": {
    title: "SVGをPNG・WebPに変換｜サイズ・背景を一括指定 | SHIAGENT",
    description: "複数SVGをPNG・WebPへ一括変換。倍率、幅、高さ、DPI相当、透明背景・白背景・任意色を指定し、高解像度画像としてブラウザ内で保存できます。",
    lead: "SVGを希望のサイズ・倍率・背景でPNGまたはWebPへ変換。<br>複数のSVGも同じ設定でまとめて高解像度画像にラスタライズできます。",
  },
  "ja/color-tool/index.html": {
    title: "画像・SVGの色置換｜白を透明・白黒化を一括処理 | SHIAGENT",
    description: "PNG・JPEG・WebP・SVGの指定色を置換し、白背景の透明化、グレースケール、白黒2値化を一括処理。色の許容範囲も調整できます。",
    lead: "白を透明にする、黒を別色へ置き換える、画像全体を白黒化。<br>色の許容範囲を調整し、線画やSVG素材を同じルールで一括処理します。",
  },
  "ja/favicon-generator/index.html": {
    title: "Favicon・アプリアイコン作成｜ICO・PWAを一括生成 | SHIAGENT",
    description: "1枚の画像・SVGからfavicon.ico、16・32・48px PNG、Apple Touch Icon、PWA・maskableアイコン、manifestを無料で一括生成できます。",
    lead: "1枚の画像またはSVGから、WebサイトとPWA用のアイコン一式を自動作成。<br>favicon.ico、Apple Touch Icon、maskable icon、manifestまでまとめて生成します。",
  },
  "ja/image-splitter/index.html": {
    title: "画像分割｜1枚の画像から複数イラストを自動切り出し | SHIAGENT",
    description: "1枚のPNG・JPGに並んだイラスト、スタンプ、スプライトを余白から自動検出して個別画像へ分割。切り出したPNGを個別またはZIPで保存できます。",
    lead: "1枚に並んだ複数のイラストやスタンプを、白い余白から自動検出して分割。<br>切り出したPNGは個別保存またはZIPでまとめてダウンロードできます。",
  },
  "ja/background-remover/index.html": {
    title: "画像背景を透明化・背景色を変更｜一括背景削除 | SHIAGENT",
    description: "PNG・JPEG・WebP・HEIC画像の白・単色背景を透明化し、白・黒・任意色へ置換。複数画像をアップロードせずブラウザ内で一括処理できます。",
    lead: "画像の白背景・単色背景を透明化し、必要なら白・黒・好きな色へ変更。<br>PNG・JPEG・WebP・HEICもブラウザ内でまとめて背景処理できます。",
  },
  "ja/batch-rename/index.html": {
    title: "ファイル名を一括変更｜連番でまとめてリネーム | SHIAGENT",
    description: "画像、PDF、文書、音声、動画などのファイル名を連番で一括変更。接頭辞、開始番号、桁数、区切り文字を指定し、拡張子を維持して保存できます。",
    lead: "画像、PDF、文書、音声、動画などのファイル名をルールと連番で一括変更。<br>元の拡張子とファイル内容は変えず、整理した名前でまとめて保存します。",
  },
  "ja/svg-cleaner/index.html": {
    title: "SVG最適化・軽量化｜メタデータと不要コードを削除 | SHIAGENT",
    description: "SVGの見た目を維持しながら、メタデータ、コメント、編集ソフト固有属性、余分な小数精度・空白を削除。複数SVGをブラウザ内で整理・軽量化できます。",
    lead: "SVGの見た目を変えずに、メタデータや編集ソフト固有情報、不要なコードを整理。<br>複数のSVGをまとめて読みやすく軽量なファイルへ最適化します。",
  },
  "ja/svg-white-fill/index.html": {
    title: "SVGを白塗り｜線画の閉じた領域を自動塗りつぶし | SHIAGENT",
    description: "SVG線画の閉じた領域を自動検出し、線の背面へ白いfillパスを追加。素材を重ねたときの透けを防ぎ、複数SVGをブラウザ内で一括処理できます。",
    lead: "SVG線画の閉じた領域を検出し、白いfillを線の背面へ自動追加。<br>素材を重ねたときに奥の線が透けにくい、扱いやすいSVGへ整えます。",
  },
  "ja/svg-white-fill/editor/index.html": {
    description: "SVG線画の隙間をガイド線で閉じ、白塗りから除外する領域をクリックで手動調整。変更をリアルタイムで確認できるブラウザ内SVGフィルエディターです。",
  },
  "ja/svg-style-editor/index.html": {
    title: "SVGスタイルエディター｜色・線の太さを変更 | SHIAGENT",
    description: "SVGのパーツをクリックして、塗り色・線色・線の太さ・不透明度をブラウザ内で変更。Undo・Redo、一括適用、SVG保存に対応します。",
  },
  "ja/pdf/merge/index.html": {
    description: "複数のPDFを1つに結合。ページのサムネイルを確認し、ドラッグで並べ替えてから保存できます。アップロード不要でブラウザ内処理します。",
  },
  "ja/pdf/split/index.html": {
    description: "PDFを指定したページ範囲で分割・抽出、または1ページずつ別ファイルとして保存。アップロード不要でブラウザ内処理できます。",
  },
  "ja/pdf/reorder/index.html": {
    description: "PDFページをサムネイルで確認しながらドラッグで並べ替え。ページの複製や逆順化にも対応し、画質を変えずブラウザ内で保存できます。",
  },
  "ja/pdf/interleave/index.html": {
    description: "2つ以上のPDFからページを交互に並べて結合。奇数・偶数ページを別々にスキャンした両面原稿を、正しいページ順のPDFへまとめられます。",
  },
  "ja/pdf/delete-pages/index.html": {
    description: "PDFの不要ページをサムネイルで確認しながら削除。残すページを並べ替え、整理したPDFをアップロードせずブラウザ内で保存できます。",
  },
  "ja/pdf/images-to-pdf/index.html": {
    description: "PNG・JPEG・WebP画像を好きな順番へ並べ替えて1つのPDFに変換。複数画像をアップロードせず、安全にブラウザ内でまとめられます。",
  },
  "ja/pdf/pdf-to-images/index.html": {
    title: "PDFを画像に変換｜PNG・JPEG・WebPで一括保存 | SHIAGENT",
    description: "PDFをPNG・JPEG・WebP画像へ一括変換。対象ページ、96・150・300 DPI、画質を指定し、アップロードせずブラウザ内でZIP保存できます。",
  },
  "ja/pdf/page-numbers/index.html": {
    title: "PDFにページ番号を追加｜位置・開始番号を指定 | SHIAGENT",
    description: "PDFへページ番号を追加。対象ページ、開始番号、1 / 全ページなどの形式、位置、余白、文字サイズを指定してブラウザ内で保存できます。",
  },
  "ja/pdf/watermark/index.html": {
    title: "PDFに透かしを追加｜文字・画像を一括配置 | SHIAGENT",
    description: "PDFへ文字・画像の透かしを追加。対象ページ、透明度、角度、位置、大きさを指定し、ファイルをアップロードせず保存できます。",
  },
  "ja/pdf/crop/index.html": {
    title: "PDFの余白を削除・クロップ｜白余白を自動検出 | SHIAGENT",
    description: "PDFの白い余白を自動検出して削除、または上下左右をmm指定してクロップ。対象ページを選び、画質を変えずブラウザ内で保存できます。",
  },
  "ja/pdf/metadata-cleaner/index.html": {
    title: "PDFの文書情報を削除｜作成者・タイトルを消去 | SHIAGENT",
    description: "PDFのタイトル、作成者、件名、キーワードなどの文書情報を端末内で削除。ファイルをアップロードせず新しいPDFとして保存できます。",
  },
  "ja/pdf/n-up/index.html": {
    title: "PDFを複数ページ／1枚に配置｜2・4・6ページ面付け | SHIAGENT",
    description: "PDFの2・4・6ページをA4用紙1枚に配置。縦横、余白、間隔、境界線を指定してブラウザ内で面付けPDFを作成できます。",
  },
  "ja/pdf/form-fill/index.html": {
    title: "PDFフォームに入力｜記入・固定して保存 | SHIAGENT",
    description: "入力可能なPDFフォームのテキスト欄、チェックボックス、選択欄へブラウザ上で記入。必要なら内容を固定して端末内で保存できます。",
  },
  "ja/pdf/signature/index.html": {
    title: "PDFに署名を配置｜文字・画像・手書き対応 | SHIAGENT",
    description: "文字入力、PNG・JPEG画像、手書きで作った署名をPDFへ配置。対象ページ、位置、大きさ、余白を指定して端末内で保存できます。",
  },
  "ja/pdf/compare/index.html": {
    title: "PDF比較｜2つのPDFを左右・重ね合わせ・差分表示 | SHIAGENT",
    description: "2つのPDFをアップロードせずブラウザ内で比較。ページ数の違いと差分率を表示し、差分強調画像をZIP保存できます。",
  },
  "ja/pdf/ocr/index.html": {
    title: "OCR・検索可能PDF｜スキャンPDFへ透明文字層を追加 | SHIAGENT",
    description: "スキャンPDFを日本語・英語OCRで認識し、元の見た目を保った検索可能PDFをブラウザ内で作成。PDFは外部へアップロードしません。",
  },
  "ja/pdf/compress/index.html": {
    title: "PDF圧縮｜埋め込み画像を再圧縮して軽量化 | SHIAGENT",
    description: "PDF内のJPEG画像をブラウザ内で再圧縮して軽量化。画質優先・おすすめ・最大圧縮を選択でき、ファイルは外部へアップロードしません。",
  },
  "ja/workflows/pdf-finisher/index.html": {
    title: "PDF一括仕上げ｜余白・向き・番号・文書情報・連番名 | SHIAGENT",
    description: "PDFの余白除去、向き自動補正、ページ番号追加、文書情報削除、連番ファイル名への整理をブラウザ内で一括処理します。",
  },
};

async function htmlFiles(directory, prefix = "") {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if ([".agents", ".codex", ".git", ".vscode", "assets", "dist", "node_modules", "pages", "public", "scripts", "src", "test", "tmp"].includes(entry.name)) continue;
    const relative = path.posix.join(prefix, entry.name);
    if (entry.isDirectory()) files.push(...await htmlFiles(new URL(`${entry.name}/`, directory), relative));
    else if (entry.name === "index.html") files.push(relative);
  }
  return files;
}

function replaceElement(source, pattern, replacement, file) {
  if (!pattern.test(source)) throw new Error(`Expected SEO element was not found in ${file}`);
  return source.replace(pattern, replacement);
}

function legalFooter(file) {
  const ja = file.startsWith("ja/");
  return ja
    ? `<footer><div class="footer-intro"><a class="brand footer-brand" href="/ja/">${brandMark}<span>SHIAGENT</span></a><p>つくる。整える。仕上げる。</p></div><div class="footer-groups"><details class="footer-group"><summary>SHIAGENTについて</summary><div class="footer-links"><a href="/ja/about/">このサイトについて</a><a href="/ja/specifications/">対応環境</a><a href="/ja/local-processing/">ローカル処理</a><a href="/ja/pdf/">PDFツール</a><a href="/ja/changelog/">更新履歴</a><a href="/ja/examples/">事例</a><a href="/ja/accessibility/">アクセシビリティ</a></div></details><details class="footer-group"><summary>サポート</summary><div class="footer-links"><a href="/ja/faq/">FAQ</a><a href="/ja/status/">障害・既知の問題</a><a href="/ja/feedback/">フィードバック</a><a href="/ja/contact/">お問い合わせ</a></div></details><details class="footer-group"><summary>リーガル</summary><div class="footer-links"><a href="/ja/terms/">利用規約</a><a href="/ja/privacy/">プライバシーポリシー</a></div></details></div><small>© 2026 SHIAGENT</small></footer>`
    : `<footer><div class="footer-intro"><a class="brand footer-brand" href="/">${brandMark}<span>SHIAGENT</span></a><p>Generate. Refine. Finish.</p></div><div class="footer-groups"><details class="footer-group"><summary>About SHIAGENT</summary><div class="footer-links"><a href="/about/">About</a><a href="/specifications/">Compatibility</a><a href="/local-processing/">Local processing</a><a href="/pdf/">PDF tools</a><a href="/changelog/">Changelog</a><a href="/examples/">Examples</a><a href="/accessibility/">Accessibility</a></div></details><details class="footer-group"><summary>Support</summary><div class="footer-links"><a href="/faq/">FAQ</a><a href="/status/">Status</a><a href="/feedback/">Feedback</a><a href="/contact/">Contact</a></div></details><details class="footer-group"><summary>Legal</summary><div class="footer-links"><a href="/terms/">Terms</a><a href="/privacy/">Privacy</a></div></details></div><small>© 2026 SHIAGENT</small></footer>`;
}

const toolExamples = {
  "image-compressor": ["例：Web掲載前のPNG・JPEG・WebPを「おすすめ」でまとめて圧縮し、前後容量を確認してZIP保存します。", "Example: compress PNG, JPEG and WebP files with Recommended, compare sizes, then save a ZIP."],
  "image-converter": ["例：iPhoneのHEIC写真を追加し、JPEGを選んでWeb掲載用ファイルへ一括変換します。", "Example: add iPhone HEIC photos and batch-convert them to JPEG for the web."],
  "image-resizer": ["例：商品画像を長辺1200px・縦横比維持で揃え、WebPとして保存します。", "Example: fit product images within 1200 px, preserve aspect ratio and export WebP."],
  "image-cropper": ["例：白背景の商品画像をAuto Trimし、対象物の周囲に同じ余白を残します。", "Example: Auto Trim white product photos and keep consistent space around each object."],
  "canvas-padding": ["例：複数の素材を512×512の透明Canvas中央へ配置し、同じ余白へ揃えます。", "Example: center multiple assets on transparent 512×512 canvases with equal padding."],
  "image-joiner": ["例：2枚の比較画像を横並びにし、間隔16px・白背景の1枚画像として保存します。", "Example: place two comparison images side by side with a 16 px white gap."],
  "metadata-cleaner": ["例：公開前のJPEGからEXIF・GPSを削除し、画素を再圧縮せず保存します。", "Example: remove EXIF and GPS from JPEGs before publishing without re-encoding pixels."],
  "image-to-svg": ["例：白背景の線画PNGを1024サイズでトレースし、編集可能なSVGとして保存します。", "Example: trace a white-background line drawing at size 1024 and save editable SVG."],
  "svg-to-image": ["例：SVGロゴを幅2048px・透明背景のPNGへまとめて変換します。", "Example: batch-render SVG logos as 2048 px transparent PNG files."],
  "color-tool": ["例：線画の白背景を透明化し、黒線はそのままPNGで保存します。", "Example: make a line drawing's white background transparent while keeping black lines."],
  "favicon-generator": ["例：正方形ロゴ1枚からfavicon.ico、Apple Touch Icon、PWA一式をZIP生成します。", "Example: create favicon.ico, Apple Touch Icon and a PWA icon set from one square logo."],
  "image-splitter": ["例：4つのスタンプが並ぶ1枚画像を余白で検出し、4枚のPNGへ分割します。", "Example: detect whitespace in a four-sticker sheet and split it into four PNG files."],
  "background-remover": ["例：単色背景の商品画像を透明PNGへ変換し、境界の柔らかさを調整します。", "Example: remove a solid product-photo background and tune the edge softness."],
  "batch-rename": ["例：20枚の画像をworksheet-001からの連番へ変更し、ZIPで保存します。", "Example: rename 20 images from worksheet-001 onward and save them as a ZIP."],
  "svg-white-fill": ["例：線画SVGの閉領域へ白い背面パスを追加し、重ねたときの透けを防ぎます。", "Example: add white backing paths to closed SVG regions so artwork below does not show through."],
  "svg-white-fill/editor": ["例：自動白塗りで漏れた隙間を補助線で閉じ、不要な領域を除外して保存します。", "Example: close a missed gap, exclude an unwanted region and save the corrected SVG."],
  "svg-style-editor": ["例：SVGロゴの一部をブランドカラーへ変更し、すべての輪郭線を2pxへ揃えて保存します。", "Example: recolor part of an SVG logo, set every outline to 2 px and save the edited SVG."],
  "svg-cleaner": ["例：編集ソフトから書き出したSVGのメタデータと不要属性を除去して軽量化します。", "Example: remove editor metadata and redundant attributes from exported SVG files."],
  "pdf/merge": ["例：3つのPDFを追加し、サムネイルで順番を確認して1つに結合します。", "Example: add three PDFs, verify thumbnail order and merge them into one file."],
  "pdf/split": ["例：50ページのPDFから1-5、12、30-35ページを指定して別PDFへ抽出します。", "Example: extract pages 1–5, 12 and 30–35 from a 50-page PDF."],
  "pdf/reorder": ["例：スキャンPDFのページをドラッグで正しい順番へ並べ直して保存します。", "Example: drag scanned PDF pages into the correct order and save a new file."],
  "pdf/interleave": ["例：奇数面と偶数面を別々にスキャンした2つのPDFを交互に結合します。", "Example: interleave separate front-side and back-side scan PDFs."],
  "pdf/rotate": ["例：横向き・逆さまのページを自動判定し、必要なページだけ手動で微調整します。", "Example: auto-detect sideways pages, then manually correct only uncertain pages."],
  "pdf/delete-pages": ["例：末尾の空白ページと不要な表紙を削除し、残りを1つのPDFで保存します。", "Example: remove a blank final page and unwanted cover, then save the remaining PDF."],
  "pdf/images-to-pdf": ["例：12枚のJPEGを名前順に並べ、1つのPDF資料へまとめます。", "Example: arrange 12 JPEGs by name and bind them into one PDF."],
  "pdf/pdf-to-images": ["例：資料PDFの全ページを150 DPIのWebPへ変換し、画像トレイから圧縮やリネームへ続けます。", "Example: render every page as 150 DPI WebP, then continue to compression or renaming from the image tray."],
  "pdf/page-numbers": ["例：表紙を除く2ページ目から、下中央へ「1 / 12」形式の番号を追加します。", "Example: skip the cover and number the remaining pages at the bottom center in 1 / 12 format."],
  "pdf/watermark": ["例：全ページ中央へ「社外秘」を薄い斜め文字で追加します。", "Example: place a faint diagonal CONFIDENTIAL watermark across every page."],
  "pdf/crop": ["例：スキャンPDFの白い外周を自動検出し、内容の周囲に3mmだけ残して切り抜きます。", "Example: detect a scanned document's white border and keep 3 mm around its content."],
  "pdf/metadata-cleaner": ["例：外部共有前の資料から、作成者名や編集ソフト名などの文書情報を削除します。", "Example: remove author and editing-software information before sharing a document externally."],
  "pdf/n-up": ["例：講義資料をA4横の4ページ／1枚に配置し、紙の使用量を抑えて印刷します。", "Example: arrange lecture slides four per landscape A4 sheet to reduce paper use."],
  "pdf/form-fill": ["例：申請書PDFの氏名・住所・選択項目を入力し、内容を固定して提出用に保存します。", "Example: complete an application form, flatten the values and save a submission-ready copy."],
  "pdf/signature": ["例：最終ページの右下へ手書き署名を配置し、確認用PDFとして保存します。", "Example: place a hand-drawn signature at the bottom right of the final page and save a review copy."],
  "pdf/compare": ["例：修正前と修正後の資料を比較し、文字や配置の変更箇所を赤色で確認します。", "Example: compare original and revised documents and review changed text or layout highlighted in red."],
  "pdf/ocr": ["例：紙資料をスキャンしたPDFへ日本語と英語の透明文字層を追加し、文書内検索できる状態で保存します。", "Example: add a Japanese and English text layer to a scanned document and save it as a searchable PDF."],
  "pdf/compress": ["例：写真を多く含む資料PDFを「おすすめ」で圧縮し、文字検索を維持したまま共有しやすい容量へ軽量化します。", "Example: compress a photo-heavy report with Recommended mode while keeping its text searchable."],
  "pdf/sort-by-page-number": ["例：複数のスキャンPDFから外周のページ番号を検出し、番号順へ復元します。", "Example: detect edge page numbers across scanned PDFs and restore document order."],
  "workflows/web-image-optimizer": ["例：スマホ写真をブログ用プリセットで縮小・WebP化・圧縮・連番化します。", "Example: resize phone photos with the Blog preset, convert to WebP, compress and number them."],
  "workflows/line-art-to-svg": ["例：スキャン線画をトリミングし、SVG化・白塗り・クリーニングまで一括実行します。", "Example: trim scanned line art, vectorize it, add white fill and clean the SVG."],
  "workflows/ai-asset-prep": ["例：AI生成画像20枚を正方形へ揃え、連番名とWeb向け容量へ一括調整します。", "Example: normalize 20 generated images to square canvases, numbered names and web-ready sizes."],
  "workflows/asset-normalizer": ["例：寸法の違う素材を同じCanvas・占有率・背景・ファイル名へ統一します。", "Example: standardize mixed assets to one canvas, occupancy, background and naming rule."],
  "workflows/pdf-finisher": ["例：複数のスキャンPDFを追加し、余白と向きを整え、ページ番号を付けて document-001.pdf からの連番で保存します。", "Example: add several scanned PDFs, fix margins and orientation, add page numbers, then save them from document-001.pdf onward."],
  "workflows/scan-pdf-optimizer": ["例：紙資料のスキャン画像をまとめ、向きと余白を整えてOCRし、軽量な検索可能PDFとして保存します。", "Example: combine document scans, correct their orientation and margins, run OCR, then save a compact searchable PDF."],
  "workflows/custom": ["例：Auto Trim→リサイズ→WebP変換→連番化を自分用ワークフローとして保存します。", "Example: save Auto Trim → Resize → WebP → Rename as a reusable workflow."],
};

const searchOpportunityGuides = {
  "canvas-padding": {
    ja: {
      kicker: "設定の選び方",
      title: "画像に余白を追加するときの3つの判断",
      intro: "元画像を切らずに周囲を広げます。追加したい余白の決まり方に合わせて、相対余白か固定キャンバスを選びます。",
      cards: [
        ["元画像に対して同じ比率を足す", "相対余白では、横幅と高さを基準に上下左右へ余白を追加します。寸法が違う画像にも、見た目が近い比率の余白を付けたい場合に向いています。"],
        ["仕上がり寸法を統一する", "固定キャンバスでは、512×512など出力サイズを先に決めて中央へ配置します。複数の商品画像やアイコンの外形を揃える用途に適しています。"],
        ["余白を消したい場合", "このツールはキャンバスを広げるためのものです。既存の白・透明余白を検出して削除する場合は、画像トリミングのAuto Trimを使います。"],
      ],
      related: ["余白を削除する：", "/ja/image-cropper/", "画像トリミングを開く"],
    },
    en: {
      kicker: "Choosing settings",
      title: "Three decisions when adding image padding",
      intro: "This tool expands the area around an image without cropping it. Choose relative padding or a fixed canvas based on how the final margin must be defined.",
      cards: [
        ["Add the same proportion", "Relative padding uses each image's width and height to calculate the added space. It suits mixed dimensions that need a visually similar margin ratio."],
        ["Standardize final dimensions", "Fixed canvas starts with an output size such as 512×512 and centers the source. Use it for product images or icons that must share one outer size."],
        ["When space must be removed", "This tool makes the canvas larger. To detect and remove existing white or transparent margins, use Auto Trim in Image Cropper instead."],
      ],
      related: ["Remove existing margins: ", "/image-cropper/", "open Image Cropper"],
    },
  },
  "image-cropper": {
    ja: {
      kicker: "切り抜きの判断",
      title: "自動トリミングが向く画像、向かない画像",
      intro: "Auto Trimは、被写体の外側にある均一な白または透明の余白を検出して切り取ります。画像の端まで背景や被写体が続く写真は、手動指定が安全です。",
      cards: [
        ["白・透明余白を自動削除", "スキャン素材、商品画像、書き出したロゴなど、外周がほぼ同じ色の画像に向きます。余白量を残せば、被写体ぎりぎりに切りすぎるのを防げます。"],
        ["端に内容がある写真は手動で", "空や壁などの背景が画像端まで続く写真では、背景と余白の区別がつきません。プレビューを見ながら切り抜き範囲を指定します。"],
        ["複数画像の見た目を統一", "切り抜いた後に固定キャンバスへ配置すると、画像ごとの外寸と被写体の位置を揃えられます。商品一覧や教材素材の整理に適しています。"],
      ],
      related: ["切り抜き後の外寸を揃える：", "/ja/canvas-padding/", "画像に余白を追加"],
    },
    en: {
      kicker: "Cropping decisions",
      title: "When automatic image trimming works—and when it does not",
      intro: "Auto Trim detects a uniform white or transparent border outside the subject. Manual cropping is safer when a photo's background or subject reaches the image edge.",
      cards: [
        ["Remove white or transparent borders", "Use Auto Trim for scans, product shots and exported logos with a mostly uniform outer edge. Keep a small margin to avoid cutting too close to the subject."],
        ["Crop edge-to-edge photos manually", "A sky, wall or other background that reaches the edge cannot be reliably distinguished from intentional space. Set the crop area while checking the preview."],
        ["Normalize a group of images", "After trimming, place results on a fixed canvas to standardize their outer dimensions and subject position for product grids or teaching materials."],
      ],
      related: ["Standardize the result: ", "/canvas-padding/", "open Canvas Padding"],
    },
  },
  "pdf/compress": {
    ja: {
      kicker: "圧縮方式の選び方",
      title: "PDFの品質を維持して圧縮するには",
      intro: "圧縮効果はPDFの中身で変わります。写真やスキャン画像が多いPDFほど軽くなりやすく、文字・図形中心または最適化済みのPDFはほとんど変わらない場合があります。",
      cards: [
        ["文字検索を保つなら「画質優先／おすすめ」", "埋め込まれたJPEG画像を再圧縮するため、PDF内の文字、リンク、ベクター図形はそのまま保たれます。まずは「おすすめ」で結果を確認します。"],
        ["最大圧縮はページを画像化", "最大圧縮は各ページを画像として作り直します。容量を優先できますが、文字検索やリンク、ベクターの鮮明さが必要な文書には向きません。"],
        ["圧縮後が大きい場合", "元PDFがすでに効率よく圧縮されていると、再処理で容量が増えることがあります。その場合は大きくなった結果を採用せず、元ファイルを返します。"],
      ],
      related: ["スキャンPDFを検索可能にする：", "/ja/pdf/ocr/", "OCR・検索可能PDFを開く"],
    },
    en: {
      kicker: "Choosing a compression mode",
      title: "How to compress a PDF while preserving useful quality",
      intro: "The result depends on what is inside the PDF. Files with many photos or scanned pages usually shrink more; text, vector or already optimized PDFs may change very little.",
      cards: [
        ["Keep search with Quality or Recommended", "These modes recompress embedded JPEG images while preserving PDF text, links and vector artwork. Start with Recommended and inspect the saved result."],
        ["Maximum turns pages into images", "Maximum rebuilds every page as an image. It can prioritize file size, but is unsuitable when searchable text, links or crisp vector graphics must remain."],
        ["When compression makes a file larger", "An efficiently compressed source can grow after reprocessing. In that case the tool rejects the larger output and returns the original file instead."],
      ],
      related: ["Make scanned pages searchable: ", "/pdf/ocr/", "open OCR Searchable PDF"],
    },
  },
  "svg-white-fill": {
    ja: {
      kicker: "検出精度の選び方",
      title: "SVG線画の白塗りが漏れるときの確認点",
      intro: "元の線を塗り替えず、閉じた領域の背面に白いパスを追加します。線の隙間と形状に合わせて自動検出の精度を選びます。",
      cards: [
        ["閉じた線画は自動処理", "線が連続して閉じているロゴ、アイコン、線画は自動検出に向きます。追加される白い形は元の線の後ろに置かれます。"],
        ["小さな隙間は精度を上げる", "線の切れ目が小さい場合は、検出精度を上げると領域を閉じて扱えることがあります。隣接する別領域まで結合されていないか確認します。"],
        ["大きな隙間は編集画面で補助", "開いた輪郭や意図的な大きい隙間は、自動判定だけでは閉領域になりません。手動編集で補助線を加え、対象領域を選び直します。"],
      ],
      related: ["自動検出を修正する：", "/ja/svg-white-fill/editor/", "白塗り編集を開く"],
    },
    en: {
      kicker: "Choosing detection precision",
      title: "What to check when white fill leaks from SVG line art",
      intro: "The tool adds white paths behind closed regions without repainting the original lines. Choose detection precision according to gaps and contour complexity.",
      cards: [
        ["Closed line art works automatically", "Continuous closed logos, icons and line drawings are good candidates for automatic detection. Added white shapes sit behind the original strokes."],
        ["Increase precision for small gaps", "A higher detection precision can bridge a small break in a contour. Check that nearby regions have not been joined unintentionally."],
        ["Repair large gaps in the editor", "An open contour or intentional large gap is not a closed region. Add a guide line in the manual editor, then select the intended area again."],
      ],
      related: ["Correct automatic detection: ", "/svg-white-fill/editor/", "open the fill editor"],
    },
  },
  "image-to-svg": {
    ja: {
      kicker: "素材の見極め",
      title: "画像をSVG変換するときに向いている素材",
      intro: "PNGやJPEGの輪郭をパスへ変換します。線画、ロゴ、アイコン、色数の少ない図は編集しやすいSVGになりやすく、写真や細かなグラデーションには向きません。",
      cards: [
        ["線画・ロゴ・アイコン", "輪郭が明確で背景とのコントラストが高い画像ほど、少ないパスで形を再現しやすくなります。変換前に余白やノイズを取り除くと調整しやすくなります。"],
        ["写真・グラデーションは不向き", "色や明暗が連続する写真は、多数の細かなパスになりやすく、容量も増えます。写真の軽量化が目的ならWebP変換や画像圧縮を使います。"],
        ["変換後は形を確認", "しきい値や簡略化を調整し、細線が消えていないか、不要な点が増えていないかを確認します。必要ならSVGクリーナーで不要情報を整理します。"],
      ],
      related: ["変換後のSVGを整理する：", "/ja/svg-cleaner/", "SVGクリーナーを開く"],
    },
    en: {
      kicker: "Choosing source artwork",
      title: "Which images are suitable for SVG conversion",
      intro: "This tool converts PNG or JPEG contours into paths. Line art, logos, icons and limited-color graphics tend to produce editable SVGs; photographs and subtle gradients do not.",
      cards: [
        ["Line art, logos and icons", "Clear contours and strong background contrast are easier to reproduce with fewer paths. Removing margins and noise before tracing also makes the result easier to tune."],
        ["Avoid photos and gradients", "Continuous color and light changes create many small paths and can increase file size. Use WebP conversion or image compression when the goal is to optimize a photo."],
        ["Inspect the paths after tracing", "Tune threshold and simplification, then check for lost thin lines or excessive points. SVG Cleaner can remove unnecessary information afterward."],
      ],
      related: ["Clean the traced SVG: ", "/svg-cleaner/", "open SVG Cleaner"],
    },
  },
};

function installSearchOpportunityGuide(source, contract, ja) {
  source = source.replace(/<section class="content-section search-opportunity" data-search-opportunity>[\s\S]*?<\/section>/g, "");
  const guide = searchOpportunityGuides[contract?.route]?.[ja ? "ja" : "en"];
  if (!guide) return source;
  const cards = guide.cards.map(([title, body]) => `<article><h3>${title}</h3><p>${body}</p></article>`).join("");
  const section = `<section class="content-section search-opportunity" data-search-opportunity><div class="section-kicker">${guide.kicker}</div><h2>${guide.title}</h2><p class="search-opportunity-intro">${guide.intro}</p><div class="tool-proof-cases">${cards}</div><p class="tool-proof-related">${guide.related[0]}<a href="${guide.related[1]}">${guide.related[2]}</a></p></section>`;
  const insertionPoint = source.match(/<section class="content-section faq-section"|<section class="content-section pdf-support" data-pdf-support>|<section class="content-section tool-example" data-site-example>/)?.[0];
  return insertionPoint
    ? source.replace(insertionPoint, `${section}${insertionPoint}`)
    : source.replace("</main>", `${section}</main>`);
}

const pdfSupportDetails = {
  merge: { name: ["PDF結合", "Merge PDFs"], input: ["2つ以上のPDF", "Two or more PDF files"], output: ["ページ順を保った1つのPDF", "One PDF in the chosen page order"], note: ["パスワード保護されたPDFは読み込めません。", "Password-protected PDFs cannot be opened."], related: ["reorder", "split", "compress"] },
  split: { name: ["PDF分割・抽出", "Split PDF"], input: ["1つのPDFと抽出するページ範囲", "One PDF and the page ranges to extract"], output: ["範囲ごとのPDF、または1ページずつのPDF", "PDFs by range or one PDF per page"], note: ["存在しないページ番号は指定できません。", "Page numbers outside the document cannot be selected."], related: ["delete-pages", "merge", "reorder"] },
  reorder: { name: ["PDF並べ替え", "Reorder PDF"], input: ["ページ順を変更したいPDF", "A PDF whose pages need reordering"], output: ["並べ替え・複製・逆順化したPDF", "A reordered, duplicated or reversed PDF"], note: ["ページ内容そのものは編集しません。", "The content inside each page is not edited."], related: ["delete-pages", "merge", "page-numbers"] },
  interleave: { name: ["PDF交互結合", "Interleave PDFs"], input: ["交互に並べたい2つ以上のPDF", "Two or more PDFs to alternate"], output: ["各PDFのページを交互に配置したPDF", "One PDF with pages alternated between inputs"], note: ["原稿によっては片側のページ順を逆にしてから結合します。", "Some scan workflows require reversing one input before interleaving."], related: ["merge", "reorder", "sort-by-page-number"] },
  rotate: { name: ["PDF向き補正", "Rotate PDF"], input: ["横向き・逆向きページを含むPDF", "A PDF containing sideways or upside-down pages"], output: ["向きを補正したPDF", "A PDF with corrected page orientation"], note: ["文字が少ないページは自動判定の確度が下がるため、プレビュー確認が必要です。", "Automatic detection is less reliable on pages with little text, so review the preview."], related: ["crop", "ocr", "reorder"] },
  "delete-pages": { name: ["PDFページ削除", "Delete PDF Pages"], input: ["不要ページを含むPDF", "A PDF containing unwanted pages"], output: ["選択したページを除いたPDF", "A PDF without the selected pages"], note: ["すべてのページを削除することはできません。", "At least one page must remain."], related: ["split", "reorder", "merge"] },
  "images-to-pdf": { name: ["画像をPDFに変換", "Images to PDF"], input: ["PNG・JPEG・WebP画像", "PNG, JPEG or WebP images"], output: ["画像を選択順に配置したPDF", "A PDF containing images in the chosen order"], note: ["画像の解像度と縦横比によってページ余白が変わります。", "Page margins vary with image resolution and aspect ratio."], related: ["pdf-to-images", "compress", "merge"] },
  "pdf-to-images": { name: ["PDFを画像に変換", "PDF to Images"], input: ["1つのPDFと対象ページ", "One PDF and selected pages"], output: ["PNG・JPEG・WebP画像、複数時はZIP", "PNG, JPEG or WebP images, with ZIP for multiple files"], note: ["高いDPIほど鮮明になりますが、処理時間と容量も増えます。", "Higher DPI improves detail but increases processing time and file size."], related: ["images-to-pdf", "compress", "crop"] },
  "page-numbers": { name: ["PDFページ番号追加", "Add PDF Page Numbers"], input: ["PDFと開始番号・位置・形式", "A PDF plus starting number, position and format"], output: ["ページ番号を追加したPDF", "A PDF with page numbers added"], note: ["既存のページ番号は自動では削除されません。", "Existing page numbers are not removed automatically."], related: ["reorder", "n-up", "watermark"] },
  watermark: { name: ["PDF透かし追加", "Add PDF Watermark"], input: ["PDFと文字または画像の透かし", "A PDF and a text or image watermark"], output: ["指定ページへ透かしを配置したPDF", "A PDF with watermarks on selected pages"], note: ["電子署名ではなく、表示用の文字・画像を追加する機能です。", "This adds a visible mark; it is not a cryptographic signature."], related: ["signature", "page-numbers", "metadata-cleaner"] },
  crop: { name: ["PDF余白クロップ", "Crop PDF Margins"], input: ["余白を調整したいPDF", "A PDF whose page margins need adjustment"], output: ["表示範囲を変更したPDF", "A PDF with adjusted visible page bounds"], note: ["自動検出は白い余白を対象とします。色付き背景は手動指定が適しています。", "Automatic detection targets white margins; colored backgrounds are better handled manually."], related: ["rotate", "ocr", "n-up"] },
  "metadata-cleaner": { name: ["PDF文書情報削除", "Remove PDF Metadata"], input: ["文書情報を含むPDF", "A PDF containing document metadata"], output: ["タイトル・作成者等を削除したPDF", "A PDF with title, author and related metadata removed"], note: ["ページ本文に書かれた氏名や注釈は削除されません。", "Names or notes visible in page content are not removed."], related: ["compress", "watermark", "signature"] },
  "n-up": { name: ["PDF面付け", "PDF Pages per Sheet"], input: ["印刷用にまとめたいPDF", "A PDF to arrange for compact printing"], output: ["1枚に2・4・6ページを配置したA4 PDF", "An A4 PDF with 2, 4 or 6 source pages per sheet"], note: ["小さい文字は縮小されるため、保存前に倍率を確認してください。", "Small text is reduced, so check legibility before saving."], related: ["page-numbers", "crop", "compress"] },
  "form-fill": { name: ["PDFフォーム入力", "Fill PDF Forms"], input: ["入力欄が設定されたPDFフォーム", "A PDF containing interactive form fields"], output: ["入力済み、または内容を固定したPDF", "A completed PDF, optionally with flattened values"], note: ["スキャン画像だけの申請書には入力欄がないため、この機能では直接記入できません。", "Scanned forms without interactive fields cannot be filled directly with this tool."], related: ["signature", "metadata-cleaner", "compress"] },
  signature: { name: ["PDF署名配置", "Place Signature on PDF"], input: ["PDFと文字・画像・手書きの署名", "A PDF and a typed, image or drawn signature"], output: ["選択位置へ署名画像を配置したPDF", "A PDF with a visual signature placed on selected pages"], note: ["これは電子署名証明書を付与する機能ではありません。", "This does not apply a certificate-based digital signature."], related: ["form-fill", "watermark", "metadata-cleaner"] },
  compare: { name: ["PDF比較", "Compare PDFs"], input: ["比較する2つのPDF", "Two PDF files to compare"], output: ["左右・重ね合わせ・差分強調表示と差分画像", "Side-by-side, overlay and highlighted visual differences"], note: ["文字の意味ではなく、同じ位置の画素差を比較します。", "The comparison is visual and does not interpret the meaning of text."], related: ["ocr", "pdf-to-images", "compress"] },
  ocr: { name: ["OCR・検索可能PDF", "OCR Searchable PDF"], input: ["画像としてスキャンされたPDF", "An image-based scanned PDF"], output: ["透明文字層を持つ検索可能PDF", "A searchable PDF with an invisible text layer"], note: ["手書き・縦書き・低解像度・傾きや汚れの大きい原稿は認識精度が下がります。", "Accuracy drops for handwriting, vertical text, low resolution, skewed or dirty scans."], related: ["rotate", "crop", "compress"] },
  compress: { name: ["PDF圧縮", "Compress PDF"], input: ["写真・スキャン画像を含むPDF", "A PDF containing photos or scanned images"], output: ["画像容量を抑えたPDF", "A PDF with recompressed image data"], note: ["文字・図形中心、または既に最適化済みのPDFは小さくならない場合があります。", "Text-heavy or already optimized PDFs may not become smaller."], related: ["ocr", "metadata-cleaner", "pdf-to-images"] },
  "sort-by-page-number": { name: ["ページ番号でPDF整列", "Sort PDF by Page Number"], input: ["ページ番号が外周にあるPDFまたはスキャン群", "PDFs or scans with page numbers near an edge"], output: ["検出した番号順に並べたPDF", "A PDF ordered by detected page numbers"], note: ["番号が不鮮明なページは、検出結果を手動確認・修正してください。", "Review and correct pages whose numbers are faint or misdetected."], related: ["interleave", "reorder", "ocr"] },
};

function installPdfSupportContent(source, contract, ja) {
  source = source.replace(/<section class="content-section pdf-support" data-pdf-support>[\s\S]*?<\/section>/g, "");
  if (!contract?.route.startsWith("pdf/")) return source;
  const slug = contract.route.slice("pdf/".length);
  const details = pdfSupportDetails[slug];
  if (!details) return source;
  const languageIndex = ja ? 0 : 1;
  const description = source.match(/<meta name="description" content="([^"]*)">/)?.[1] || "";
  const prefix = ja ? "/ja" : "";
  const related = details.related.map(relatedSlug => {
    const relatedDetails = pdfSupportDetails[relatedSlug];
    return `<a href="${prefix}/pdf/${relatedSlug}/"><span>PDF TOOL</span><strong>${relatedDetails.name[languageIndex]}</strong></a>`;
  }).join("");
  const section = `<section class="content-section pdf-support" data-pdf-support><div class="section-kicker">${ja ? "ツール詳細" : "Tool details"}</div><h2>${ja ? "処理内容と注意点" : "What it does and what to expect"}</h2><p class="pdf-support-summary">${description}</p><dl class="pdf-support-facts"><div><dt>${ja ? "入力" : "Input"}</dt><dd>${details.input[languageIndex]}</dd></div><div><dt>${ja ? "出力" : "Output"}</dt><dd>${details.output[languageIndex]}</dd></div><div><dt>${ja ? "処理場所" : "Processing"}</dt><dd>${ja ? "ファイルを送信せず、このブラウザ内で処理します。" : "Files stay on this device and are processed in the browser."}</dd></div><div><dt>${ja ? "注意点" : "Limit"}</dt><dd>${details.note[languageIndex]}</dd></div></dl><h3>${ja ? "使い方" : "How to use it"}</h3><ol class="pdf-support-steps"><li>${ja ? "対象ファイルを追加します。" : "Add the source file or files."}</li><li>${ja ? "設定とプレビューを確認します。" : "Choose settings and review the preview."}</li><li>${ja ? "結果を新しいファイルとして保存します。" : "Save the result as a new file."}</li></ol><nav class="pdf-related-tools" aria-label="${ja ? "関連PDFツール" : "Related PDF tools"}"><h3>${ja ? "関連するPDFツール" : "Related PDF tools"}</h3><div>${related}</div></nav></section>`;
  const example = source.match(/<section class="content-section tool-example" data-site-example>/);
  return example
    ? source.replace(example[0], `${section}${example[0]}`)
    : source.replace("</main>", `${section}</main>`);
}

function installToolExample(source, contract, ja) {
  source = source.replace(/<section class="content-section tool-example" data-site-example>[\s\S]*?<\/section>/g, "");
  if (!contract || contract.status !== "active") return source;
  const example = toolExamples[contract.route]?.[ja ? 0 : 1];
  if (!example) return source;
  const section = `<section class="content-section tool-example" data-site-example><div><div class="section-kicker">${ja ? "使用例" : "Example"}</div><h2>${ja ? "たとえば、こんな処理。" : "One practical use."}</h2><p>${example}</p></div></section>`;
  // The manual fill editor's <main> is the full-height interactive workspace.
  // Keep supporting content outside it so rebuilding metadata cannot shrink
  // the canvas area again.
  if (["svg-white-fill/editor", "svg-style-editor"].includes(contract.route)) {
    return source.replace("</main>", `</main>${section}`);
  }
  return source.replace("</main>", `${section}</main>`);
}

const sitemapPages = [];
const catalogPages = new Map();

function routeFromFile(file) {
  return file.replace(/^ja\//, "").replace(/\/?index\.html$/, "").replace(/\/$/, "");
}

function textContent(value = "") {
  return value.replace(/<[^>]*>/g, " ").replaceAll("&amp;", "&").replaceAll("&nbsp;", " ").replace(/\s+/g, " ").trim();
}

function attribute(tag, name) {
  return tag.match(new RegExp(`\\b${name}="([^"]*)"`, "i"))?.[1] ?? null;
}

function hasAttribute(tag, name) {
  return new RegExp(`\\b${name}(?:\\s|=|>|$)`, "i").test(tag);
}

function selectorForId(source, ids) {
  return ids.find(id => new RegExp(`\\bid="${id}"`).test(source)) ? `#${ids.find(id => new RegExp(`\\bid="${id}"`).test(source))}` : null;
}

function discoverControls(page) {
  // The shared site header (search box) is not a tool setting.
  const source = page.replace(/<header class="site-header">[\s\S]*?<\/header>/, "");
  const tags = [
    ...source.matchAll(/<input\b[^>]*>/gi),
    ...source.matchAll(/<select\b[^>]*>[\s\S]*?<\/select>/gi),
    ...source.matchAll(/<textarea\b[^>]*>[\s\S]*?<\/textarea>/gi),
  ].sort((a, b) => a.index - b.index);
  return tags.map(match => {
    const tag = match[0];
    const element = tag.match(/^<(input|select|textarea)\b/i)?.[1].toLowerCase();
    const type = element === "input" ? (attribute(tag, "type") || "text") : element;
    if (type === "file" || type === "hidden") return null;
    const id = attribute(tag, "id");
    const name = attribute(tag, "name");
    const inputValue = attribute(tag.match(/^<[^>]*>/)?.[0] || tag, "value");
    const selector = id
      ? `#${id}`
      : name && type === "radio" && inputValue !== null
        ? `input[name="${name}"][value="${inputValue}"]`
        : null;
    if (!selector) return null;
    const control = { selector, element, type };
    const openingTag = tag.match(/^<[^>]*>/)?.[0] || tag;
    for (const key of ["min", "max", "step", "value"]) {
      const value = attribute(openingTag, key);
      if (value !== null) control[key] = value;
    }
    if (element === "select") {
      const options = [...tag.matchAll(/<option\b[^>]*value="([^"]*)"[^>]*>/gi)];
      control.values = options.map(option => option[1]);
      const selected = options.find(option => hasAttribute(option[0], "selected"));
      if (selected) control.value = selected[1];
      else if (control.values.length) control.value = control.values[0];
    }
    if (type === "checkbox" || type === "radio") control.checked = hasAttribute(openingTag, "checked");
    return control;
  }).filter(Boolean);
}

function pageContract(file, source) {
  const route = routeFromFile(file);
  if (excludedRoutes.has(route)) return null;
  const override = routeOverrides[route] || {};
  const pdf = pdfContract(route) || {};
  const fileTag = source.match(/<input\b[^>]*type="file"[^>]*>/i)?.[0]
    || source.match(/<input\b[^>]*id="fileInput"[^>]*>/i)?.[0];
  const fileId = fileTag ? attribute(fileTag, "id") : null;
  const input = override.input !== undefined ? override.input : (pdf.input || (fileId ? `#${fileId}` : null));
  const action = override.action !== undefined ? override.action : (pdf.action || selectorForId(source, primaryActionIds));
  const download = override.download !== undefined ? override.download : (pdf.download || selectorForId(source, ["downloadAllButton", "downloadButton"]));
  const result = override.result !== undefined ? override.result : (pdf.result || selectorForId(source, ["resultsPanel", "resultPanel", "sourcePanel"]));
  const status = override.statusSelector !== undefined ? override.statusSelector : (pdf.status || selectorForId(source, ["resultStatus", "progressText", "builderStatus", "fileStatus", "status"]));
  if (!input && !action && route !== "line-art-generator") return null;
  return {
    id: route.replaceAll("/", "-"),
    route,
    status: override.status || "active",
    category: inferCategory(route),
    localProcessing: true,
    accepts: (override.accept || pdf.accept || attribute(fileTag || "", "accept") || "").split(",").map(value => value.trim()).filter(Boolean),
    outputs: override.outputs || inferOutput(route),
    automation: {
      input,
      action,
      result,
      download,
      status,
      controls: override.controls || pdf.controls || discoverControls(source),
      events: {
        ready: "shiagent:ready",
        state: "shiagent:statechange",
        outputs: "shiagent:outputs",
        tray: "shiagent:traychange",
        error: "shiagent:error",
      },
    },
  };
}

for (const file of await htmlFiles(root)) {
  const url = new URL(file, root);
  let source = await readFile(url, "utf8");
  const copy = pageCopy[file];

  if (copy?.title) {
    source = replaceElement(source, /<title>[\s\S]*?<\/title>/, `<title>${copy.title}</title>`, file);
  }
  if (copy?.description) {
    source = replaceElement(
      source,
      /<meta name="description" content="[^"]*">/,
      `<meta name="description" content="${copy.description}">`,
      file,
    );
  }
  if (copy?.lead) {
    source = replaceElement(source, /<p class="lead">[\s\S]*?<\/p>/, `<p class="lead">${copy.lead}</p>`, file);
  }

  const title = source.match(/<title>([\s\S]*?)<\/title>/)?.[1];
  const description = source.match(/<meta name="description" content="([^"]*)">/)?.[1];
  if (!title || !description) continue;

  source = source.replace(/(<link rel="canonical" href=")([^"]+)(">)/, (_, before, href, after) => {
    return `${before}${new URL(href, siteOrigin).href}${after}`;
  });
  source = source.replace(/(<link rel="alternate" hreflang="[^"]+" href=")([^"]+)(">)/g, (_, before, href, after) => {
    return `${before}${new URL(href, siteOrigin).href}${after}`;
  });
  const canonical = source.match(/<link rel="canonical" href="([^"]+)">/)?.[1];
  if (!canonical) throw new Error(`Canonical URL was not found in ${file}`);

  source = source.replace(/<meta property="og:(?:site_name|type|locale|title|description|url)"[^>]*>\s*/g, "");
  source = source.replace(/<meta name="twitter:(?:card|title|description)"[^>]*>\s*/g, "");
  source = source.replace(/<meta name="robots"[^>]*>\s*/g, "");
  const locale = file.startsWith("ja/") ? "ja_JP" : "en_US";
  const robots = noindexPages.has(file)
    ? "noindex,follow"
    : "index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1";
  const social = [
    `<meta name="robots" content="${robots}">`,
    '<meta property="og:site_name" content="SHIAGENT">',
    '<meta property="og:type" content="website">',
    `<meta property="og:locale" content="${locale}">`,
    `<meta property="og:url" content="${canonical}">`,
    `<meta property="og:title" content="${title}">`,
    `<meta property="og:description" content="${description}">`,
    '<meta name="twitter:card" content="summary">',
    `<meta name="twitter:title" content="${title}">`,
    `<meta name="twitter:description" content="${description}">`,
  ].join("");
  source = source.replace(/(<meta name="description" content="[^"]*">)/, `$1${social}`);

  source = source.replace(/<script type="application\/ld\+json" data-seo="website">[\s\S]*?<\/script>/g, "");
  source = source.replace(/<script type="application\/ld\+json" data-seo="software-application">[\s\S]*?<\/script>/g, "");
  source = source.replace(/<link rel="manifest" href="\/site\.webmanifest">\s*/g, "");
  source = source.replace(/<link rel="alternate" type="application\/json" href="\/ai\/tools\.json"[^>]*>\s*/g, "");
  source = source.replace(/<link rel="help" href="\/llms\.txt">\s*/g, "");
  source = source.replace(/<link rel="stylesheet" href="\/assets\/css\/information\.css">\s*/g, "");
  source = source.replace(/<script type="module" src="\/assets\/js\/agent-bridge\.js"[^>]*><\/script>\s*/g, "");
  source = source.replace(/<script type="module" src="\/assets\/js\/site-observability\.js"[^>]*><\/script>\s*/g, "");
  source = source.replace(/<script type="module" src="\/assets\/js\/analytics\.js"[^>]*><\/script>\s*/g, "");
  source = source.replace(/<script type="module" src="\/assets\/js\/site-search\.js"[^>]*><\/script>\s*/g, "");
  source = source.replace(/<script type="module" src="\/assets\/js\/mobile-nav\.js"[^>]*><\/script>\s*/g, "");
  source = source.replace(/<meta name="(?:google-site-verification|msvalidate\.01)"[^>]*>\s*/g, "");
  source = source.replace(/<link [^>]*data-brand-icon[^>]*>\s*/g, "");
  const machineLinks = [
    '<link rel="icon" href="/assets/brand/favicon.svg" type="image/svg+xml" data-brand-icon>',
    '<link rel="icon" href="/assets/brand/favicon-32.png" sizes="32x32" type="image/png" data-brand-icon>',
    '<link rel="icon" href="/assets/brand/favicon-16.png" sizes="16x16" type="image/png" data-brand-icon>',
    '<link rel="shortcut icon" href="/assets/brand/favicon.ico" data-brand-icon>',
    '<link rel="apple-touch-icon" href="/assets/brand/apple-touch-icon.png" sizes="180x180" data-brand-icon>',
    '<link rel="manifest" href="/site.webmanifest">',
    '<link rel="alternate" type="application/json" href="/ai/tools.json" title="SHIAGENT tool catalog">',
    '<link rel="help" href="/llms.txt">',
    '<link rel="stylesheet" href="/assets/css/information.css">',
    '<script type="module" src="/assets/js/site-observability.js"></script>',
    '<script type="module" src="/assets/js/analytics.js"></script>',
    '<script type="module" src="/assets/js/site-search.js"></script>',
    '<script type="module" src="/assets/js/mobile-nav.js"></script>',
    '<script type="module" src="/assets/js/agent-bridge.js" data-agent-bridge></script>',
  ].join("");
  source = source.replace("</head>", `${machineLinks}</head>`);
  source = source.replace(
    /(<header class="site-header">[\s\S]*?<a class="brand"[^>]*>)(?!<img class="brand-mark")/,
    `$1${brandMark}`,
  );
  source = source.replace(/<button class="menu-toggle"[\s\S]*?<\/button>/, "");
  source = source.replace(/<nav id="siteNavigation"/, "<nav");
  const menuLabel = file.startsWith("ja/") ? "メニューを開く" : "Open menu";
  const menuButton = `<button class="menu-toggle" type="button" aria-expanded="false" aria-controls="siteNavigation" aria-label="${menuLabel}"><span></span><span></span><span></span></button>`;
  source = source.replace(
    /(<header class="site-header">[\s\S]*?<a class="brand"[\s\S]*?<\/a>)(<nav\s)/,
    `$1${menuButton}$2id="siteNavigation" `,
  );

  if (["index.html", "ja/index.html"].includes(file)) {
    const verification = [
      googleVerification ? `<meta name="google-site-verification" content="${googleVerification}">` : "",
      bingVerification ? `<meta name="msvalidate.01" content="${bingVerification}">` : "",
    ].join("");
    source = source.replace("</head>", `${verification}</head>`);
  }

  const contract = pageContract(file, source);
  source = installToolExample(source, contract, file.startsWith("ja/"));
  source = installPdfSupportContent(source, contract, file.startsWith("ja/"));
  source = installSearchOpportunityGuide(source, contract, file.startsWith("ja/"));
  if (contract) {
    const locale = file.startsWith("ja/") ? "ja" : "en";
    const heading = textContent(source.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]) || textContent(title.replace(/\s*[|—].*$/, ""));
    const softwareData = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: heading,
      ...(locale === "ja" ? { alternateName: contract.route.split("/").at(-1).split("-").map(word => word[0].toUpperCase() + word.slice(1)).join(" ") } : {}),
      description,
      url: canonical,
      applicationCategory: contract.category,
      operatingSystem: "Any",
      browserRequirements: "Requires a modern web browser with JavaScript enabled",
      inLanguage: locale,
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      featureList: ["On-device processing", "No file upload", "Browser-based processing"],
    });
    source = source.replace("</head>", `<script type="application/ld+json" data-seo="software-application">${softwareData}</script></head>`);
    const entry = catalogPages.get(contract.route) || { ...contract, name: {}, description: {}, paths: {} };
    entry.name[locale] = heading;
    entry.description[locale] = description;
    entry.paths[locale] = new URL(canonical).pathname;
    catalogPages.set(contract.route, entry);
  }
  if (file === "index.html") {
    const websiteData = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "SHIAGENT",
      alternateName: ["シアゲント", "shiagent.com"],
      url: `${siteOrigin}/`,
    });
    source = source.replace("</head>", `<script type="application/ld+json" data-seo="website">${websiteData}</script></head>`);
  }

  if (file === "ja/image-compressor/index.html") {
    source = source
      .replace('<a href="#"><span>IMAGE</span><h3>Image Resizer</h3>', '<a href="/ja/image-resizer/"><span>IMAGE</span><h3>画像リサイズ</h3>')
      .replace('<a href="#"><span>IMAGE</span><h3>Line Art Cleaner</h3><p>線画のゴミやグレーを除去</p>', '<a href="/ja/color-tool/"><span>IMAGE</span><h3>色置換・白黒化</h3><p>線画を白黒化・透明化する</p>')
      .replace('<a href="#">プライバシー</a>', '<a href="/ja/#local-first">プライバシー</a>');
  }
  if (file === "image-compressor/index.html") {
    source = source
      .replace('<a href="#"><span>IMAGE</span><h3>Image Resizer</h3>', '<a href="/image-resizer/"><span>IMAGE</span><h3>Image Resizer</h3>')
      .replace('<a href="#"><span>IMAGE</span><h3>Line Art Cleaner</h3><p>Remove dust and gray from line art</p>', '<a href="/color-tool/"><span>IMAGE</span><h3>Color &amp; Monochrome</h3><p>Recolor or simplify line art</p>')
      .replace('<a href="#">Privacy</a>', '<a href="/#local-first">Privacy</a>');
  }

  if (/<main\b(?![^>]*\bid=)/i.test(source)) source = source.replace(/<main\b/i, '<main id="main-content"');
  if (!/class="skip-link"/.test(source)) {
    source = source.replace(/<body([^>]*)>/i, `<body$1><a class="skip-link" href="#main-content">${file.startsWith("ja/") ? "本文へ移動" : "Skip to content"}</a>`);
  }

  const footer = legalFooter(file);
  if (/<footer(?:\s[^>]*)?>[\s\S]*?<\/footer>/.test(source)) {
    source = source.replace(/<footer(?:\s[^>]*)?>[\s\S]*?<\/footer>/, footer);
  } else {
    source = source.replace("</body>", `${footer}</body>`);
  }

  await writeFile(url, source);
  if (!noindexPages.has(file)) {
    sitemapPages.push({
      file,
      canonical,
      alternates: [...source.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)]
        .map(([, lang, href]) => ({ lang, href })),
    });
  }
}

const xmlEscape = (value) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
async function pageLastModifiedDates() {
  const dates = new Map();
  try {
    // Preserve the published date for pages whose primary content has not
    // changed. Git history also contains shared header/footer commits, so the
    // latest commit date alone would incorrectly refresh every sitemap entry.
    const currentSitemap = await execFileAsync(
      "git",
      ["show", "HEAD:sitemap.xml"],
      { cwd: projectRoot, maxBuffer: 10 * 1024 * 1024 },
    ).then(({ stdout }) => stdout).catch(() => readFile(new URL("sitemap.xml", root), "utf8")).catch(() => "");
    const existingDates = new Map(
      [...currentSitemap.matchAll(/<url>[\s\S]*?<loc>([^<]+)<\/loc>[\s\S]*?<lastmod>([^<]+)<\/lastmod>[\s\S]*?<\/url>/g)]
        .map(([, canonical, date]) => [canonical, date]),
    );
    for (const page of sitemapPages) {
      const existingDate = existingDates.get(page.canonical);
      if (existingDate) dates.set(page.file, existingDate);
    }
    const { stdout: history } = await execFileAsync(
      "git",
      ["log", "--name-only", "--format=@@%cs", "--diff-filter=AM", "--", "*.html"],
      { cwd: projectRoot, maxBuffer: 10 * 1024 * 1024 },
    );
    let commitDate = null;
    for (const line of history.split(/\r?\n/)) {
      if (line.startsWith("@@")) {
        commitDate = line.slice(2).trim();
      } else if (commitDate && line.endsWith("index.html") && !dates.has(line.trim().replaceAll("\\", "/"))) {
        dates.set(line.trim().replaceAll("\\", "/"), commitDate);
      }
    }
    const { stdout: status } = await execFileAsync(
      "git",
      ["status", "--porcelain=v1", "--untracked-files=all"],
      { cwd: projectRoot, maxBuffer: 10 * 1024 * 1024 },
    );
    const today = new Intl.DateTimeFormat("sv-SE", {
      timeZone: "Asia/Tokyo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
    for (const line of status.split(/\r?\n/)) {
      if (!line) continue;
      const file = line.slice(3).replaceAll("\\", "/").replace(/^"|"$/g, "");
      if (!file.endsWith("index.html")) continue;

      // Shared navigation changes make every generated page dirty, but they do
      // not represent a meaningful update to every page's primary content.
      // Keep historical lastmod dates for footer-only changes so crawlers can
      // spend their limited refresh activity on pages that actually changed.
      let primaryContentChanged = true;
      try {
        const [{ stdout: committed }, working] = await Promise.all([
          execFileAsync("git", ["show", `HEAD:${file}`], { cwd: projectRoot, maxBuffer: 10 * 1024 * 1024 }),
          readFile(new URL(file, root), "utf8"),
        ]);
        const withoutFooter = value => value.replace(/<footer(?:\s[^>]*)?>[\s\S]*?<\/footer>/, "");
        primaryContentChanged = withoutFooter(committed) !== withoutFooter(working);
      } catch {
        // New pages have no committed version and need today's date.
      }
      if (primaryContentChanged) dates.set(file, today);
    }
  } catch (error) {
    console.warn(`Could not derive sitemap lastmod dates from Git: ${error.message}`);
  }
  return dates;
}

const lastModifiedDates = await pageLastModifiedDates();
const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
  ...sitemapPages
    .sort((a, b) => a.canonical.localeCompare(b.canonical))
    .map(({ file, canonical, alternates }) => [
      "  <url>",
      `    <loc>${xmlEscape(canonical)}</loc>`,
      ...(lastModifiedDates.get(file) ? [`    <lastmod>${lastModifiedDates.get(file)}</lastmod>`] : []),
      ...alternates.map(({ lang, href }) => `    <xhtml:link rel="alternate" hreflang="${xmlEscape(lang)}" href="${xmlEscape(href)}" />`),
      "  </url>",
    ].join("\n")),
  "</urlset>",
  "",
].join("\n");
await writeFile(new URL("sitemap.xml", root), sitemap);

await writeFile(new URL("robots.txt", root), [
  "User-agent: *",
  "Allow: /",
  "Disallow: /design/",
  "Disallow: /scripts/",
  "Disallow: /src/",
  "Disallow: /test/",
  "Disallow: /tmp/",
  "",
  "User-agent: OAI-SearchBot",
  "Allow: /",
  "",
  "User-agent: GPTBot",
  "Allow: /",
  "",
  `Sitemap: ${siteOrigin}/sitemap.xml`,
  "",
].join("\n"));

const tools = [...catalogPages.values()].sort((a, b) => a.id.localeCompare(b.id));
await writeFile(new URL("ai/tools.json", root), `${JSON.stringify({
  schema: `${siteOrigin}/ai/tools.schema.json`,
  version: "1.0",
  site: { name: "SHIAGENT", origin: siteOrigin, privacy: "Files are processed on the user's device and are not uploaded." },
  browserApi: { global: "window.SHIAGENT", documentation: `${siteOrigin}/llms-full.txt` },
  tools,
}, null, 2)}\n`);

await writeFile(new URL("llms.txt", root), [
  "# SHIAGENT",
  "",
  "> Private, browser-based tools for images, SVG, and PDF. Files are processed on the user's device and are not uploaded.",
  "",
  "## Machine-readable resources",
  `- [Tool catalog](${siteOrigin}/ai/tools.json): Routes, accepted formats, outputs, stable selectors, and browser events.`,
  `- [Automation guide](${siteOrigin}/llms-full.txt): Browser-agent usage and cross-tool workflow contract.`,
  `- [Catalog schema](${siteOrigin}/ai/tools.schema.json): JSON Schema for the tool catalog.`,
  "",
  "## Important constraints",
  "- Tools run client-side and require a JavaScript-capable browser.",
  "- Local files must be selected or attached in the browser context; there is no server upload API.",
  "- Finished files can be passed between compatible tools through the persistent Work Tray.",
  "",
].join("\n"));

await writeFile(new URL("llms-full.txt", root), [
  "# SHIAGENT browser-agent guide",
  "",
  "SHIAGENT is a local-first static web application. Do not look for a remote conversion API: operate the browser page so the user's files stay on their device.",
  "",
  "## Discovery",
  `Read ${siteOrigin}/ai/tools.json and choose an active tool whose accepts and outputs match the job. Open paths.ja or paths.en.`,
  "",
  "## Stable browser contract",
  "Every page loads window.SHIAGENT. Await window.SHIAGENT.ready before automation.",
  "- getCatalog(): returns the full tool catalog.",
  "- getContract(): returns the current tool contract.",
  "- getState(): returns input count, busy state, visible result state, status text, and the latest event.",
  "- loadFiles(File[]): attaches browser File objects and emits the same change event as human selection.",
  "- setValue(cssSelector, value): updates an option and emits input/change events.",
  "- setValues(cssSelector, values[]): updates a repeated control group in DOM order, such as detected PDF page numbers.",
  "- click(cssSelector): activates a documented secondary action, such as PDF auto-orientation.",
  "- run(): activates the primary processing action.",
  "- download(): activates the primary download action.",
  "- waitFor(eventName, timeoutMs): waits for a documented event.",
  "- navigate(toolId, {tray:true}): moves to another tool and imports compatible Work Tray files.",
  "",
  "## Recommended sequence",
  "1. Open the selected tool path and await SHIAGENT.ready.",
  "2. Attach files with the browser's file-upload capability or SHIAGENT.loadFiles when File objects are already available in page context.",
  "3. Set only controls listed in automation.controls. For controls whose action is click, call SHIAGENT.click(selector). For repeated controls, call SHIAGENT.setValues(selector, values).",
  "4. Call SHIAGENT.run(), monitor getState(), and wait for shiagent:outputs, shiagent:traychange, or a visible result.",
  "5. Validate output count and statusText before downloading or navigating onward with tray:true.",
  "6. Never claim success solely because a button was clicked.",
  "",
  "## Events",
  "shiagent:ready — catalog and current contract are available.",
  "shiagent:statechange — relevant DOM state changed.",
  "shiagent:outputs — a tool produced in-memory output files.",
  "shiagent:traychange — files were persisted to the cross-tool Work Tray; detail contains safe metadata, not file contents.",
  "shiagent:error — a tool reported an automation-visible failure.",
  "",
  "## Privacy",
  "Do not transmit input or output files to another service unless the user explicitly asks. Prefer the Work Tray for SHIAGENT-to-SHIAGENT handoffs.",
  "",
].join("\n"));

console.log(`SEO metadata refreshed for ${sitemapPages.length} pages; published ${tools.length} AI tool contracts.`);
