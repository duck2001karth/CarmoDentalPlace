// Public content belongs to this repository. No remote CMS or database is used.
const site = require('../public/site-content.json')

function siteBookingReady(content = site) {
  const privacy = typeof content.privacy === 'string' ? content.privacy.trim() : ''
  const phone = typeof content.contact?.phone === 'string' ? content.contact.phone.trim() : ''
  const whatsapp = typeof content.contact?.whatsapp === 'string' ? content.contact.whatsapp.trim() : ''
  return content.privacyReviewed === true && !!privacy &&
    !privacy.toLowerCase().includes('la clínica debe completar su aviso oficial') &&
    (!!phone || /^\+?[0-9]{7,15}$/.test(whatsapp))
}

module.exports = {site, siteBookingReady}
