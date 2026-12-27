const site = require('../public/site-content.json')

module.exports = function (req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'GET') return res.status(405).json({error:'Método no permitido.'})
  const {hero, about, services, professionals, gallery, articles, faq, seo} = site
  return res.json({content:{hero, about, services, professionals, gallery, articles, faq, seo}})
}
