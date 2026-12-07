import { HERO_IMAGE_HINT, PHOTO_HINT } from '../imageHint'

/** Uputstvo za urednike (popup iz trake editora). Nativni <dialog>: Esc ga zatvara, uvek je iznad forme. */
const SECTIONS: { title: string; steps: string[] }[] = [
  {
    title: 'Veličina fotografija',
    steps: [
      `<b>Naslovna slika:</b> ${HERO_IMAGE_HINT}`,
      `<b>Slike u tekstu i galeriji:</b> ${PHOTO_HINT}`,
      'Originale sa fotoaparata (4000 px i više) prvo smanji. Sliku manju od 1600 × 900 px izbegavaj za naslovnu, biće mutna.',
    ],
  },
  {
    title: 'Jedna slika u tekstu',
    steps: [
      'Postavi kursor na mesto u tekstu gde slika treba da stoji.',
      'Klikni <b>Slika</b> i izaberi sliku iz biblioteke, ili <b>Kreiraj novo</b> za sliku sa računara.',
      'Može i bez dugmeta: prevuci sliku sa računara u tekst ili je nalepi (Ctrl/Cmd + V).',
      'Opis ispod slike i raspored (puna širina, centrirano, levo, desno): pređi mišem preko slike i klikni olovku.',
    ],
  },
  {
    title: 'Galerija (više fotografija)',
    steps: [
      'U praznom redu otkucaj <b>/</b> i izaberi <b>Galerija slika</b>.',
      'Prevuci sve fotografije odjednom u okvir, ili klikni <b>Izaberi iz biblioteke</b> pa <b>Dodaj izabrane</b>.',
      'Redosled se menja prevlačenjem sličica, a × uklanja fotografiju iz galerije.',
      'Izaberi prikaz: <b>Mreža</b> ili <b>Slajder</b>. Posetilac klikom uvećava fotografiju i lista levo-desno.',
      'Opis ispod fotografije u galeriji je njen <b>Alt tekst</b> iz biblioteke.',
    ],
  },
  {
    title: 'Naslovna slika',
    steps: [
      'Polje <b>Naslovna slika</b> (iznad teksta) prikazuje se na naslovnoj, u listi vesti i na vrhu vesti.',
      'Ne mora se ponovo ubacivati u tekst.',
    ],
  },
  {
    title: 'Video i ostalo',
    steps: [
      'Otkucaj <b>/</b> za video (YouTube/Vimeo), tabelu, citat, obaveštenje, dugme ili listu dokumenata.',
    ],
  },
  {
    title: 'Pre objave',
    steps: [
      '<b>Sačuvaj nacrt</b> čuva bez prikazivanja na sajtu.',
      '<b>Objavljivanje</b> postavlja na sajt. Izmena se vidi za oko minut.',
    ],
  },
]

export function openEditorHelp() {
  if (document.querySelector('dialog.kss-help')) return
  const dialog = document.createElement('dialog')
  dialog.className = 'kss-help'
  dialog.setAttribute('aria-label', 'Kako dodati slike i galeriju')
  // sadržaj je stalan tekst iz ovog fajla, bez unosa korisnika
  dialog.innerHTML = `
    <div class="kss-help__head">
      <h2>Kako dodati slike i galeriju</h2>
      <button type="button" class="kss-help__close" aria-label="Zatvori">×</button>
    </div>
    <div class="kss-help__body">
      ${SECTIONS.map((s) => `<section><h3>${s.title}</h3><ol>${s.steps.map((x) => `<li>${x}</li>`).join('')}</ol></section>`).join('')}
    </div>`
  // klik na ×, ili na zatamnjenje oko prozora
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog || (e.target as HTMLElement).closest('.kss-help__close')) dialog.close()
  })
  dialog.addEventListener('close', () => dialog.remove())
  document.body.appendChild(dialog)
  dialog.showModal()
}
