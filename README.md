# موقع واجهة (Wajiha)

موقع ثابت: HTML و CSS و JavaScript عادي، بلا framework وبلا build.

## شنو كاين فين

| البلاصة | شنو فيها |
|---|---|
| `index.html`، `aamal.html`، `baqat.html`، `matjar.html`، `man-nahnu.html` | الرئيسية، أعمالنا، الباقات، المتاجر، ومن نحن بالعربية. نفس الصفحات بالفرنسية فـ `fr/` وبالإنجليزية فـ `en/` |
| `amtila/` | النماذج: متجر السناك (3ADDA) بثلاث لغات، المقهى، التعاونية، الصالون (BERVANI) بثلاث لغات، ومتجر الملابس (ZYAN Style) بالإنجليزية |
| `404.html` | صفحة «الصفحة غير موجودة» |
| `assets/js/config.js` | رقم واتساب، إنستغرام، والأثمنة |
| `assets/css/site.css` و`assets/js/site.js` | التصميم والأزرار ديال صفحات واجهة |
| `assets/img/work/` | صور النماذج اللي كيبانو وسط الهاتف وفالباقات |
| `assets/css/tokens.css` | الألوان، الخطوط، والمسافات |
| `assets/img/` | الصور الصغار (WebP) اللي كيبانو فالموقع |
| `assets/photos/` | الصور الأصلية |

## بغيت نبدل شي حاجة

- **الثمن ولا الرقم:** بدلو فـ `assets/js/config.js`. بدلو حتى فصفحات HTML (`baqat.html` و`matjar.html` بثلاث لغات)، حيت مكتوبين فيها كاحتياط، وGoogle كيقراهم منها.
- **نخبي الأثمنة:** دير `showPrices: false` فـ `config.js`.
- **نص:** بدلو فصفحة HTML ديال كل لغة.
- **لون:** بدلو فـ `assets/css/tokens.css`.
- **منتج ولا ثمن فمتجر ZYAN:** بدلو فـ `amtila/zyan/data/products.json`.
- **منتج، ثمن، ولا ثمن التوصيل فمتجر 3ADDA:** بدلو فـ `amtila/snack/data/products.json`. النصوص الأخرى فـ `amtila/snack/js/lang.js`.

## ملي تشري دومين

الرابط `https://wajiha-digital.github.io/` خاصو يتبدل بالدومين الجديد فكل الملفات
(فـ VS Code: ‏`Ctrl+Shift+H`). كاين فصفحات HTML، و`robots.txt`، و`sitemap.xml`.

## الحقوق

- الصور من Unsplash، والمصادر فـ `assets/photos/CREDITS.tsv`.
- صور المتجر ZYAN Style خاصة بهاد النموذج.
- صور المتجر 3ADDA مصاوبين بالذكاء الاصطناعي لهاد النموذج، والسمية واللوغو من تصميم واجهة.
- الخطوط برخصة SIL Open Font License، والرخص فـ `assets/fonts/`.
