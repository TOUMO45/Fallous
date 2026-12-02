// Onboarding, roles, batch tabs, undo.
export default {
  ar: {
    onboarding: {
      welcome: 'مرحبًا {name}',
      intro: 'لنبدأ: أنشئ مزرعتك، أو ادخل مزرعة بالرمز الذي أعطاك إياه صاحبها.',
      createFarm: 'إنشاء مزرعتي',
      haveCode: 'لدي رمز دعوة',
      farmName: 'اسم المزرعة',
      farmNameExample: 'مثال: مدجنة الواحة',
      ownerName: 'اسم المربي',
      yourName: 'اسمك',
      create: 'إنشاء',
      code: 'رمز الدعوة',
      codeHint: 'يجده صاحب المزرعة في الإعدادات ← الأعضاء.',
      join: 'دخول المزرعة',
      err: {
        badCode: 'هذا الرمز غير موجود. تحقق منه مع صاحب المزرعة.',
        expired: 'انتهت صلاحية هذا الرمز. اطلب رمزًا جديدًا.',
      },
    },
    roles: {
      owner: 'صاحب المزرعة',
      worker: 'عامل',
      viewer: 'مشاهد',
      null: '',
    },
    batchTabs: {
      summary: 'ملخص',
      daily: 'اليومي',
      health: 'الصحة',
      money: 'المال',
      sales: 'البيع',
      report: 'التقرير',
    },
    undo: {
      reason: 'تراجع فوري',
      done: 'تم التراجع',
    },
  },
  fr: {
    onboarding: {
      welcome: 'Bienvenue {name}',
      intro: "Pour commencer : créez votre ferme, ou rejoignez-en une avec le code donné par son responsable.",
      createFarm: 'Créer ma ferme',
      haveCode: "J'ai un code d'invitation",
      farmName: 'Nom de la ferme',
      farmNameExample: 'Exemple : Élevage El Waha',
      ownerName: "Nom de l'éleveur",
      yourName: 'Votre nom',
      create: 'Créer',
      code: "Code d'invitation",
      codeHint: 'Le responsable le trouve dans Paramètres → Membres.',
      join: 'Rejoindre la ferme',
      err: {
        badCode: "Ce code n'existe pas. Vérifiez-le avec le responsable.",
        expired: 'Ce code a expiré. Demandez-en un nouveau.',
      },
    },
    roles: {
      owner: 'Responsable',
      worker: 'Ouvrier',
      viewer: 'Lecteur',
      null: '',
    },
    batchTabs: {
      summary: 'Résumé',
      daily: 'Quotidien',
      health: 'Santé',
      money: 'Argent',
      sales: 'Ventes',
      report: 'Rapport',
    },
    undo: {
      reason: 'Annulation immédiate',
      done: 'Annulé',
    },
  },
}
