// Editing, archiving and deleting a batch.
export default {
  ar: {
    batchAct: {
      edit: 'تعديل',
      editTitle: 'تعديل {name}',
      archive: 'أرشفة',
      unarchive: 'إرجاع',
      archiveMsg: 'تختفي «{name}» من الرئيسية والجولة والتنبيهات، وتبقى في «الأرشيف» بكل بياناتها وتقاريرها.',
      unarchiveMsg: 'ترجع «{name}» إلى قائمة الكوطات.',
      delete: 'حذف',
      deleteTitle: 'حذف {name}',
      deleteMsg: 'تُلغى الكوطة و{n} عملية تابعة لها وحدها (الكتاكيت، النفوق، البيع، مصاريفها، تلقيحاتها). المصاريف المشتركة مع كوطات أخرى تبقى، وحصّتها منها تنتقل إلى تلك الكوطات. كل شيء يبقى في سجل التعديلات مع السبب.',
      reasonHint: 'مثال: خطأ في العدد',
      archivedTab: 'الأرشيف',
      archivedNone: 'لا توجد كوطات في الأرشيف.',
    },
    batch: { err: { receivedBelowUsed: 'العدد لا يمكن أن يكون أقل من النافق والمباع والخارج ({used}).' } },
  },
  fr: {
    batchAct: {
      edit: 'Modifier',
      editTitle: 'Modifier {name}',
      archive: 'Archiver',
      unarchive: 'Restaurer',
      archiveMsg: "« {name} » disparaît de l'accueil, de la tournée et des alertes, et reste dans « Archives » avec toutes ses données et rapports.",
      unarchiveMsg: '« {name} » revient dans la liste des bandes.',
      delete: 'Supprimer',
      deleteTitle: 'Supprimer {name}',
      deleteMsg: "La bande et {n} saisies qui ne concernent qu'elle (poussins, mortalité, ventes, ses dépenses, ses vaccinations) sont annulées. Les dépenses partagées avec d'autres bandes restent, et sa part passe à ces bandes. Tout reste dans le journal des modifications avec le motif.",
      reasonHint: 'Exemple : erreur de nombre',
      archivedTab: 'Archives',
      archivedNone: 'Aucune bande archivée.',
    },
    batch: { err: { receivedBelowUsed: 'Le nombre ne peut pas être inférieur aux morts, ventes et sorties ({used}).' } },
  },
}
