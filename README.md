# موقع واجهة (Wajiha)

موقع ثابت: HTML و CSS و JavaScript عادي، بلا framework وبلا build.

## شنو كاين فين

| البلاصة | شنو فيها |
|---|---|
| `index.html` و`fr/index.html` و`en/index.html` | الصفحة الرئيسية بثلاث لغات |
| `amtila/` | النماذج: السناك، المقهى، التعاونية، الصالون (BERVANI) بثلاث لغات، والمتجر (ZYAN Style) بالإنجليزية |
| `404.html` | صفحة «ما لقيناهاش» |
| `assets/js/config.js` | رقم واتساب، إنستغرام، والأثمنة |
| `assets/css/tokens.css` | الألوان، الخطوط، والمسافات |
| `assets/img/` | الصور الصغار (WebP) اللي كيبانو فالموقع |
| `assets/photos/` | الصور الأصلية |

## بغيت نبدل شي حاجة

- **الثمن ولا الرقم:** بدلو فـ `assets/js/config.js`. بدلو حتى فصفحات HTML الثلاث، حيت مكتوبين فيها كاحتياط، وGoogle كيقراهم منها.
- **نخبي الأثمنة:** دير `showPrices: false` فـ `config.js`.
- **نص:** بدلو فصفحة HTML ديال كل لغة.
- **لون:** بدلو فـ `assets/css/tokens.css`.
- **منتج ولا ثمن فمتجر ZYAN:** بدلو فـ `amtila/zyan/data/products.json`.

## ملي تشري دومين

الرابط `https://wajiha-digital.github.io/` خاصو يتبدل بالدومين الجديد فكل الملفات
(فـ VS Code: ‏`Ctrl+Shift+H`). كاين فصفحات HTML، و`robots.txt`، و`sitemap.xml`.

## الحقوق

- الصور من Unsplash، والمصادر فـ `assets/photos/CREDITS.tsv`.
- صور المتجر ZYAN Style خاصة بهاد النموذج.
- الخطوط برخصة SIL Open Font License، والرخص فـ `assets/fonts/`.
