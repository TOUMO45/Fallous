// Alerts panel and phone notifications.
export default {
  ar: {
    alerts: {
      title: 'تنبيهات اليوم',
      feedSwitch: '{when} الانتقال إلى علف {stage} (اليوم {n}) لـ{batch}، حسب برنامجها.',
      when: { dayBefore: 'غدًا', dayOf: 'اليوم' },
      stockLow: 'مخزون {type} منخفض',
      stockNegative: 'مخزون {type} بالسالب: سجّل شراء العلف',
    },
    notify: {
      title: 'التنبيهات على الهاتف',
      hour: 'ساعة التذكير: {h}:00 بتوقيت الجزائر',
      inApp: 'التنبيهات داخل التطبيق تظهر دائمًا في الصفحة الرئيسية.',
      background: 'هذا الهاتف يسمح بالفحص في الخلفية، لكن المتصفح يقرر التوقيت: قد يتأخر التنبيه إذا كان التطبيق مغلقًا.',
      noBackground: 'هذا المتصفح لا يفحص في الخلفية: يظهر التنبيه عند فتح التطبيق. ثبّت التطبيق على الشاشة الرئيسية في Chrome لتحسين ذلك.',
      deniedHelp: 'رفضت الإشعارات. لتفعيلها: إعدادات المتصفح ← الموقع ← الإشعارات ← سماح.',
      enable: 'تفعيل الإشعارات',
      state: {
        granted: 'مفعّلة',
        denied: 'مرفوضة',
        default: 'غير مفعّلة',
        unsupported: 'غير مدعومة في هذا المتصفح',
      },
    },
    debts: {
      overdueAlert: '{n} ديون متأخرة',
    },
  },
  fr: {
    alerts: {
      title: "Alertes du jour",
      feedSwitch: '{when} passage à l’aliment {stage} (jour {n}) pour {batch}, selon son plan.',
      when: { dayBefore: 'Demain', dayOf: "Aujourd'hui" },
      stockLow: 'Stock de {type} bas',
      stockNegative: "Stock de {type} négatif : saisissez l'achat d'aliment",
    },
    notify: {
      title: 'Notifications sur le téléphone',
      hour: 'Heure du rappel : {h}:00, heure d’Alger',
      inApp: "Les alertes dans l'application s'affichent toujours sur l'accueil.",
      background: "Ce téléphone permet la vérification en arrière-plan, mais le navigateur choisit le moment : une notification peut être en retard si l'application est fermée.",
      noBackground: "Ce navigateur ne vérifie pas en arrière-plan : la notification apparaît à l'ouverture. Installez l'application sur l'écran d'accueil avec Chrome pour améliorer cela.",
      deniedHelp: 'Notifications refusées. Pour les activer : réglages du navigateur → site → notifications → autoriser.',
      enable: 'Activer les notifications',
      state: {
        granted: 'Activées',
        denied: 'Refusées',
        default: 'Non activées',
        unsupported: 'Non prises en charge par ce navigateur',
      },
    },
    debts: {
      overdueAlert: '{n} dettes en retard',
    },
  },
}
