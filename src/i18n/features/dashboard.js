// Dashboards, charts, insights.
export default {
  ar: {
    kpi: {
      active: 'كوطات نشطة',
      vaccines: 'تلقيحات قادمة / متأخرة',
      withdrawal: 'مدد انتظار جارية',
    },
    charts: {
      daily: 'مصروف اليوم',
      cumulative: 'المتراكم',
      feedTypes: 'ديماراج وكرواسانس وفينيسيون',
      sales: 'المبيعات عبر الزمن',
      closed: 'مقارنة الدورات المكتملة',
      age: 'العمر عند آخر بيع',
      perBird: 'تطور تكلفة الطائر',
      costs: 'المصاريف اليومية والتراكمية',
      compareNote: 'تختلف الدورات في الحجم والعمر والسلالة وطريقة البيع: قارن بحذر.',
    },
    insight: {
      title: 'قراءة سريعة',
      biggest: 'أكبر بند مصروفات هو {cat} بقيمة {amount} ونسبة {pct} %.',
      perBirdUp: 'ارتفعت تكلفة الطائر من {from} إلى {to}.',
      perBirdDown: 'انخفضت تكلفة الطائر من {from} إلى {to}.',
      mortality: 'لولا النفوق لكانت تكلفة الطائر {without} بدل {now} (فرق {delta}).',
    },
    dashboard: {
      title: 'لوحة المزرعة',
    },
  },
  fr: {
    kpi: {
      active: 'Bandes en cours',
      vaccines: 'Vaccinations à venir / en retard',
      withdrawal: "Délais d'attente en cours",
    },
    charts: {
      daily: 'Dépense du jour',
      cumulative: 'Cumul',
      feedTypes: 'Démarrage, croissance et finition',
      sales: 'Ventes dans le temps',
      closed: 'Comparaison des cycles terminés',
      age: 'Âge à la dernière vente',
      perBird: 'Évolution du coût par sujet',
      costs: 'Dépenses journalières et cumulées',
      compareNote: 'Les cycles diffèrent par la taille, l’âge, la souche et le mode de vente : comparez avec prudence.',
    },
    insight: {
      title: 'Lecture rapide',
      biggest: 'Le premier poste de dépense est {cat} : {amount}, soit {pct} %.',
      perBirdUp: 'Le coût par sujet est passé de {from} à {to}.',
      perBirdDown: 'Le coût par sujet a baissé de {from} à {to}.',
      mortality: 'Sans la mortalité, le coût par sujet serait {without} au lieu de {now} (écart {delta}).',
    },
    dashboard: {
      title: 'Tableau de bord de la ferme',
    },
  },
}
