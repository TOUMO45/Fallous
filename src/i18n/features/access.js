// Signing out with saves not yet sent; a person removed from the farm.
export default {
  ar: {
    signout: {
      unsentTitle: 'عمليات لم تُرسل بعد',
      unsentMessage: '{n} عمليات محفوظة على هذا الهاتف فقط ولم تصل بعد. إذا خرجت الآن تضيع. اتصل بالإنترنت وانتظر حتى تختفي من «عمليات لم تُحفظ»، ثم اخرج.',
      force: 'خروج رغم ذلك',
    },
    removed: {
      title: 'لم تعد عضوًا في هذه المزرعة',
      message: 'صاحب المزرعة أزالك أو لم يعد الدخول ممكنًا. اطلب منه رمز دعوة جديدًا، أو اخرج ليدخل شخص آخر.',
    },
  },
  fr: {
    signout: {
      unsentTitle: 'Saisies pas encore envoyées',
      unsentMessage: "{n} saisies sont seulement sur ce téléphone et ne sont pas encore arrivées. Si vous vous déconnectez maintenant, elles seront perdues. Connectez-vous à Internet et attendez qu'elles disparaissent de « Saisies non enregistrées », puis déconnectez-vous.",
      force: 'Se déconnecter quand même',
    },
    removed: {
      title: "Vous n'êtes plus membre de cette ferme",
      message: "Le responsable vous a retiré ou l'accès n'est plus possible. Demandez-lui un nouveau code d'invitation, ou déconnectez-vous pour laisser une autre personne se connecter.",
    },
  },
}
