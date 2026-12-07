import { createServerFeature } from '@payloadcms/richtext-lexical'

/** Vidljivo dugme „Slika“ u traci sa alatima (inače je skriveno u padajućem meniju „+“). */
export const ImageButtonFeature = createServerFeature({
  key: 'kssImageButton',
  feature: { ClientFeature: '/editor/imageButton/client#ImageButtonFeatureClient' },
})
