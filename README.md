<div dir="rtl">

# فلّوس | Fallous

**من أول يوم… حتى تعرف مصروفك وربحك**

تطبيق لتسيير دفعات دجاج اللحم («الكوطة») من استقبال الكتاكيت حتى آخر بيع وإغلاق الدورة.
يعمل على الهاتف كتطبيق ويب (PWA) بالعربية والفرنسية، ويشتغل بدون إنترنت ثم يرسل العمليات عند رجوع الاتصال.

| صاحب المزرعة | دعوة عامل | العامل لا يرى أي مبلغ | العلف (Français) | تقرير الدورة (Français) |
|---|---|---|---|---|
| ![](docs/screenshots/01-owner-home-ar.jpg) | ![](docs/screenshots/02-invite-worker-ar.jpg) | ![](docs/screenshots/03-worker-home-no-money-ar.jpg) | ![](docs/screenshots/04-feed-stock-fr.jpg) | ![](docs/screenshots/05-batch-report-fr.jpg) |

## ماذا يفعل

- **الكوطة:** السلالة (Cobb 500، Hubbard Efficiency Plus، Arbor Acres، Ross 308، أخرى، غير معروفة)، عدد الكتاكيت وثمنها، تاريخ الفقس (يوم الفقس هو اليوم الأول).
- **جولة اليوم:** النفوق نهارًا وليلًا وغير معروف، والعلف المصروف، لكل الكوطات في صفحة واحدة.
- **العلف:** ديماراج وكرواسانس وفينيسيون، مخزون بمتوسط سعر مرجّح، صرف وإرجاع وما بقي في المدجنة.
- **المصاريف:** دواء، تلقيح، عامل، فرشة، كهرباء وغاز… وفاتورة واحدة تُقسَّم على عدة كوطات بدقة السنتيم.
- **الصحة:** برنامج تلقيح (تلقيح 7 أيام، 14 يومًا، 21 يومًا افتراضيًا، قابل للتعديل؛ اسم اللقاح يحدده البيطري)، تذكير قبل يوم وفي اليوم، علاجات ومدة الانتظار قبل البيع.
- **النمو:** أوزان العينات، التجانس، معامل التحويل، تكلفة الكيلو.
- **البيع والديون:** بيع جزئي أو كامل، بالكيلو أو بالطائر، ما قُبض وما بقي، ديون الزبائن والموردين والعمال.
- **الربح الحقيقي:** تكلفة كل طائر بالضبط حتى بعد البيع الجزئي، والربح المحقق، ومحاكاة «لو بعت اليوم».
- **التقارير:** PDF و Excel بالعربية أو الفرنسية، وصورة ملخص للمشاركة.
- **تقرير الخبير:** يقارن الكوطة بأحسن كوطاتك ويقول أين ضاع الربح وكم (النفوق، العلف لكل كيلو، سعر البيع، ثمن العلف والكتاكيت، الدواء، تأخر البيع، الديون، الفراغ الصحي) وماذا تغيّر في الكوطة القادمة. اقتراحات من أرقامك، ليست تشخيصًا.
- **المصاريف:** كل مصروف في بطاقته بأيقونة ولون بنده (علف، دواء، ضو، غاز…)، مع المجموع وأكبر بند.
- **الإدخال بالصوت (بالدارجة أو الفرنسية):** تقول الجملة («جابولي 2500 فلوس روس بـ 25 مليون»، «ماتو 5 فالليل و3 فالنهار»، «خلصت الضو بمليون ونص»)؛ إذا كان كل شيء واضحًا يُحفظ وحده مع زر «تراجع»، وإلا تظهر بطاقة تسألك فقط عن الناقص. يفهم «المليون» بالسنتيم (10 000 دج) و«الألف» بالسنتيم حسب السعر المعقول.
- **الأدوار:** صاحب المزرعة، عامل (يسجل النفوق والوزن والعلف والتلقيح ولا يرى أي مبلغ)، مشاهد.
- **لا حذف:** كل عملية تُلغى مع سببها وتبقى في سجل التعديلات.

## التشغيل على حاسوبك

يلزم Node.js 20 أو أحدث. للمحاكي (emulator) يلزم Java 21.

```bash
npm install
npm run demo          # نسخة تجريبية بمزرعة جاهزة، بدون Firebase: http://localhost:5190
```

### مع محاكي Firebase (بدون أي مشروع حقيقي)

```bash
npm run emulators     # في نافذة أولى
npm run dev:emulator  # في نافذة ثانية: http://localhost:5191
```

حسابات تجريبية للمحاكي فقط: [docs/emulator-test-accounts.md](docs/emulator-test-accounts.md).

### مع مشروع Firebase حقيقي

1. أنشئ مشروعًا في Firebase (خطة Spark المجانية تكفي، بدون بطاقة بنكية).
2. فعّل **Authentication → Email/Password** و **Firestore**.
3. انسخ `.env.example` إلى `.env` واملأ قيم تطبيق الويب.
4. انشر قواعد الحماية: `firebase deploy --only firestore:rules --project <معرف المشروع>`
5. `npm run build` ثم انشر مجلد `dist` (مثلًا Firebase Hosting).

حسابات الهاتف تستعمل رمزًا سريًا من 6 أرقام. نسيان الرمز: صاحب المزرعة يغيّره بـ `scripts/reset-pin.mjs` (التعليمات في أول الملف).

## الاختبارات

```bash
npm test              # كل الاختبارات (الحسابات، الصوت، التقارير، الواجهة)
npm run test:rules    # قواعد Firestore على المحاكي
```

النتائج: [docs/TEST-RESULTS.md](docs/TEST-RESULTS.md).

## حدود معروفة

- **الصوت** يحتاج الإنترنت ومتصفح Chrome أو Edge. جمل الاختبار (88 جملة) كتبها من بنى التطبيق، وليست تسجيلات مربين حقيقيين بعد.
- **تنبيهات الهاتف** حين يكون التطبيق مغلقًا غير مضمونة: المتصفح يقرر التوقيت. التنبيهات داخل التطبيق تظهر دائمًا.
- **لا توجد منحنيات نمو رسمية** للسلالات داخل التطبيق؛ المقارنة تكون بين دوراتك أنت.
- برنامج التلقيح والعلف هو برنامجك أنت وليس بروتوكولًا طبيًا. التطبيق لا يصدر شهادة صلاحية للذبح.
- نسخة أندرويد (APK) لاحقًا.

## الرخصة

مصدر مفتوح للاطلاع، **غير تجاري**: الاستعمال مجاني للمربي في مزرعته، وأي استعمال تجاري يحتاج إذنًا مكتوبًا. التفاصيل في [LICENSE](LICENSE).

</div>

---

## Français (résumé)

**Fallous** suit une bande de poulets de chair de la réception des poussins jusqu'à la dernière vente :
mortalité jour/nuit, aliment (démarrage, croissance, finition) au coût moyen pondéré, dépenses partagées,
vaccinations et délais d'attente, pesées, ventes partielles et dettes, coût exact par sujet et bénéfice réel,
rapports PDF/Excel en arabe ou en français, saisie vocale en darija ou en français (brouillon à confirmer).
Application web (PWA), fonctionne hors ligne. Rôles : responsable, ouvrier (ne voit aucun montant), lecteur.

```bash
npm install
npm run demo                               # démo sans Firebase : http://localhost:5190
npm run emulators && npm run dev:emulator  # émulateurs Firebase : http://localhost:5191
npm test && npm run test:rules
```

Pour un vrai projet Firebase (plan Spark gratuit) : copier `.env.example` vers `.env`, activer
Authentication (e-mail/mot de passe) et Firestore, publier `firestore.rules`, puis `npm run build`.

Limites : la voix demande Internet et Chrome/Edge ; les notifications avec l'application fermée ne sont pas
garanties ; pas de courbes de croissance officielles intégrées ; le corpus vocal de test (88 phrases) a été écrit par
le développeur. Licence : source disponible, usage non commercial — voir [LICENSE](LICENSE).
